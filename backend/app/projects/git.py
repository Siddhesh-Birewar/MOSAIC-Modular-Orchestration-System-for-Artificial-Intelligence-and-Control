"""Fixed read-only Git operations on a bounded, sanitized metadata snapshot."""
import asyncio
import configparser
import os
from pathlib import Path
import re
import shutil
import stat
import tempfile
import time
from app.knowledge.types import KnowledgeError
from app.projects.files import open_root,read_at,discover

def revision(value: str) -> str:
    if not re.fullmatch(r'HEAD(?:~\d{1,2})?|[0-9a-fA-F]{7,40}|[A-Za-z0-9_][A-Za-z0-9_/.-]{0,100}',value) or any(x in value for x in ('..','@{','//')):
        raise KnowledgeError('invalid_revision')
    return value

async def _finish_file_work(function, *arguments):
    """Wait for local file work before removing its temporary directory."""
    task = asyncio.create_task(asyncio.to_thread(function, *arguments))
    try:
        return await asyncio.shield(task)
    except asyncio.CancelledError:
        await asyncio.gather(task, return_exceptions=True)
        raise


class GitReader:
    def __init__(self,access) -> None:self.access=access;self.executable=shutil.which('git')

    def _snapshot(self,root: str,identity: tuple[int,int],destination: Path) -> None:
        fd=open_root(self.access,root,identity);gitfd=None;count=total=0
        try:
            gitfd=os.open('.git',os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=fd)
            def copy(directory: int,target: Path,depth: int=0) -> None:
                nonlocal count,total
                if depth>12:raise KnowledgeError('git_metadata_limit')
                with os.scandir(directory) as entries:
                    for entry in entries:
                        count+=1
                        if count>20000:raise KnowledgeError('git_metadata_limit')
                        if depth==0 and entry.name not in {'HEAD','index','refs','objects','packed-refs','shallow'}:continue
                        if entry.name in {'alternates','http-alternates','grafts'}:raise KnowledgeError('git_external_objects_denied')
                        info=os.stat(entry.name,dir_fd=directory,follow_symlinks=False)
                        if stat.S_ISLNK(info.st_mode):raise KnowledgeError('git_symlink_denied')
                        if stat.S_ISDIR(info.st_mode):
                            child=os.open(entry.name,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=directory)
                            (target/entry.name).mkdir(mode=0o700)
                            try:copy(child,target/entry.name,depth+1)
                            finally:os.close(child)
                        elif stat.S_ISREG(info.st_mode):
                            data=read_at(directory,entry.name,64_000_000-total);total+=len(data)
                            with (target/entry.name).open('xb') as output:output.write(data)
                            (target/entry.name).chmod(0o600)
                        else:raise KnowledgeError('git_metadata_denied')
            copy(gitfd,destination)
            (destination/'config').write_text('[core]\nrepositoryformatversion = 0\nbare = false\nfilemode = true\n')
        except FileNotFoundError as exc:raise KnowledgeError('not_git_repository',409) from exc
        except OSError as exc:raise KnowledgeError('git_metadata_denied',403) from exc
        finally:
            if gitfd is not None:os.close(gitfd)
            os.close(fd)

    def remotes(self,root: str,identity: tuple[int,int]) -> list[dict]:
        fd=open_root(self.access,root,identity)
        try:
            g=os.open('.git',os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=fd)
            try:data=read_at(g,'config',64000).decode('utf-8')
            finally:os.close(g)
            parser=configparser.RawConfigParser(strict=False);parser.read_string(data)
            result=[]
            for section in parser.sections():
                if section.startswith('remote "'):
                    url=parser.get(section,'url',fallback='')
                    match=re.fullmatch(r'(?:https://github.com/|git@github.com:)([\w.-]+/[\w.-]+?)(?:\.git)?',url)
                    result.append({'name':section[8:-1][:100],'repository':match[1] if match else None,'url_disclosed':False})
            return result[:20]
        except (OSError,ValueError,configparser.Error) as exc:raise KnowledgeError('git_remote_unavailable',409) from exc
        finally:os.close(fd)

    async def read(self,root: str,identity: tuple[int,int],operation: str,*,rev: str='HEAD',base: str | None=None,paths: list[str] | None=None) -> dict:
        if not self.executable:raise KnowledgeError('git_unavailable',503)
        revision(rev)
        if base:revision(base)
        if operation=='remotes':return {'remotes':await asyncio.to_thread(self.remotes,root,identity),'source':'actual_git_config_metadata'}
        operations={
            'status':['status','--porcelain=v1','--untracked-files=normal','--ignore-submodules=all'],
            'branch':['symbolic-ref','--quiet','--short','HEAD'],
            'revision':['rev-parse','--verify',rev+'^{commit}'],
            'branches':['for-each-ref','--count=100','--format=%(refname:short) %(objectname)','refs/heads'],
            'log':['log','--no-show-signature','--no-decorate','-n','10','--format=%H %ct %s',rev,'--'],
            'commit':['show','--no-show-signature','--no-ext-diff','--no-textconv','--no-patch','--format=%H%n%P%n%ct%n%s%n%b',rev,'--'],
            'changed':['diff','--no-ext-diff','--no-textconv','--ignore-submodules=all','--name-only',*( [base,rev] if base else [rev]),'--',*(paths or [])],
            'diff':['diff','--no-ext-diff','--no-textconv','--ignore-submodules=all','--no-color','--unified=3',*([base,rev] if base else [rev]),'--',*(paths or [])],
        }
        if operation not in operations:raise KnowledgeError('git_operation_denied',403)
        if operation in {'diff','changed'} and not paths:return {'text':'','source':'actual_git','note':'no_authorized_text_paths'}
        if any(p.startswith('/') or '..' in Path(p).parts or p.startswith('-') for p in paths or []):raise KnowledgeError('invalid_git_path')
        started=time.monotonic()
        with tempfile.TemporaryDirectory(prefix='mosaic-git-view-') as folder:
            await _finish_file_work(self._snapshot,root,identity,Path(folder))
            tree=Path(folder)/'worktree';tree.mkdir(mode=0o700)
            allowed=set()
            if operation not in {'revision','branch','branches','log','commit'}:
                scan=await _finish_file_work(discover,self.access,root,identity)
                for file in scan['files']:
                    target=tree/file['path'];target.parent.mkdir(parents=True,exist_ok=True)
                    target.write_text(file['text'])
                allowed={f['path'] for f in scan['files']}
            if operation=='status' and not allowed:return {'text':'','source':'actual_git','scope':'no eligible text files'}
            if operation=='status':operations['status']=['status','--porcelain=v1','--untracked-files=all','--ignore-submodules=all','--',*sorted(allowed)] if allowed else ['status','--porcelain=v1','--untracked-files=no']
            env={'PATH':os.defpath,'HOME':folder,'LC_ALL':'C','GIT_CONFIG_NOSYSTEM':'1','GIT_CONFIG_GLOBAL':os.devnull,
                 'GIT_TERMINAL_PROMPT':'0','GIT_OPTIONAL_LOCKS':'0','GIT_NO_REPLACE_OBJECTS':'1','GIT_NO_LAZY_FETCH':'1'}
            command=[self.executable,'--no-pager','--no-optional-locks','--no-replace-objects',
                '--literal-pathspecs','--git-dir='+folder,'--work-tree='+str(tree),'-c','core.fsmonitor=false','-c','core.hooksPath='+os.devnull,
                '-c','protocol.allow=never',*operations[operation]]
            process=await asyncio.create_subprocess_exec(*command,env=env,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.DEVNULL)
            try:
                async with asyncio.timeout(10):
                    output=bytearray()
                    while part:=await process.stdout.read(8192):
                        output.extend(part)
                        if len(output)>128000:raise KnowledgeError('git_output_limit')
                    await process.wait()
                if process.returncode:raise KnowledgeError('git_revision_or_operation_unavailable',409)
            except TimeoutError as exc:raise KnowledgeError('git_timeout',504) from exc
            finally:
                if process.returncode is None:process.kill()
                await process.wait()
        return {'text':output.decode('utf-8',errors='replace'),'source':'actual_git','seconds':time.monotonic()-started,
                'snapshot':'bounded_metadata_and_authorized_text_copy','scope':'eligible_current_text_files; excluded files not assessed'}
