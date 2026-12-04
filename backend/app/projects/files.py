"""Descriptor-authorized bounded discovery. Never runs discovered files."""
import fnmatch
import hashlib
from itertools import islice
import os
from pathlib import PurePosixPath
import stat
from app.knowledge.types import KnowledgeError
from app.tools.builtin.files import FileAccess,is_sensitive_component

EXCLUDED={'.git','node_modules','vendor','target','dist','build','.venv','venv','env','__pycache__',
 '.pytest_cache','.mypy_cache','.ruff_cache','.next','.cache','coverage','site-packages','models','weights'}
EXTENSIONS={'.py':'python','.md':'markdown','.txt':'text','.rst':'text','.js':'javascript_text',
 '.ts':'typescript_text','.tsx':'typescript_text','.jsx':'javascript_text','.java':'java_text',
 '.cpp':'cpp_text','.c':'c_text','.h':'c_text','.rs':'rust_text','.go':'go_text','.toml':'config_text'}

def excluded(name: str) -> bool:
    return name.lower() in EXCLUDED or name.startswith('.') and name not in {'.gitignore'} or is_sensitive_component(name)

def open_root(access: FileAccess, root: str, identity: tuple[int,int] | None = None) -> int:
    try:
        fd,_=access._open(root)
        info=os.fstat(fd)
        if not stat.S_ISDIR(info.st_mode) or identity and (info.st_dev,info.st_ino)!=identity:
            os.close(fd);raise PermissionError
        return fd
    except (OSError,ValueError,PermissionError) as exc:raise KnowledgeError('project_path_denied',403) from exc

def read_at(directory: int,name: str,limit: int) -> bytes:
    fd=os.open(name,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK,dir_fd=directory)
    try:
        info=os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1 or info.st_size>limit:raise KnowledgeError('project_file_limit')
        data=bytearray()
        while len(data)<=limit:
            part=os.read(fd,min(64000,limit+1-len(data)))
            if not part:break
            data.extend(part)
        if len(data)>limit:raise KnowledgeError('project_file_limit')
        return bytes(data)
    finally:os.close(fd)

def discover(access: FileAccess,root: str,identity: tuple[int,int]) -> dict:
    fd=open_root(access,root,identity);files=[];visited=total=0;skipped=0
    def walk(directory: int,relative: str,depth: int,patterns: list[tuple[str,str]]) -> None:
        nonlocal visited,total,skipped
        if depth>12:raise KnowledgeError('project_depth_limit')
        local=list(patterns)
        try:
            ignore=read_at(directory,'.gitignore',32000).decode('utf-8')
            for line in ignore.splitlines():
                line=line.strip()
                if line and not line.startswith(('#','!')):local.append((relative,line))
        except FileNotFoundError:pass
        except (UnicodeError,OSError):raise KnowledgeError('unsafe_ignore_file')
        with os.scandir(directory) as entries:
            allowance = 5000 - visited
            bounded = list(islice(entries, allowance + 1))
            if len(bounded) > allowance:
                raise KnowledgeError('project_entry_limit')
            for entry in sorted(bounded,key=lambda e:e.name):
                visited+=1
                if visited>5000:raise KnowledgeError('project_entry_limit')
                if excluded(entry.name):skipped+=1;continue
                path=f'{relative}/{entry.name}'.lstrip('/')
                ignored=False
                for base,pattern in local:
                    candidate=path[len(base)+1:] if base else path
                    pattern=pattern.rstrip('/').lstrip('/')
                    if fnmatch.fnmatchcase(candidate,pattern) or '/' not in pattern and any(fnmatch.fnmatchcase(p,pattern) for p in candidate.split('/')):ignored=True;break
                if ignored:skipped+=1;continue
                info=os.stat(entry.name,dir_fd=directory,follow_symlinks=False)
                if stat.S_ISLNK(info.st_mode) or stat.S_ISREG(info.st_mode) and info.st_nlink != 1:
                    skipped+=1
                    continue
                if stat.S_ISDIR(info.st_mode):
                    child=os.open(entry.name,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=directory)
                    try:walk(child,path,depth+1,local)
                    finally:os.close(child)
                elif stat.S_ISREG(info.st_mode) and PurePosixPath(path).suffix.lower() in EXTENSIONS:
                    data=read_at(directory,entry.name,256000)
                    if b'\0' in data:skipped+=1;continue
                    try:text=data.decode('utf-8')
                    except UnicodeError:skipped+=1;continue
                    total+=len(data)
                    if len(files)>=300 or total>5_000_000:raise KnowledgeError('project_total_limit')
                    files.append({'path':path,'text':text,'hash':hashlib.sha256(data).hexdigest(),
                                  'language':EXTENSIONS[PurePosixPath(path).suffix.lower()]})
    try:walk(fd,'',0,[])
    except OSError as exc:raise KnowledgeError('project_changed_during_scan',409) from exc
    finally:os.close(fd)
    return {'files':files,'visited':visited,'skipped':skipped,'bytes':total,
            'manifest':hashlib.sha256(repr([(f['path'],f['hash']) for f in files]).encode()).hexdigest()}
