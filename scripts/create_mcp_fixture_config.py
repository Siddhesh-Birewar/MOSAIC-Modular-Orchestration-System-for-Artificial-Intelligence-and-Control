"""Write an ignored, owner-selected launch configuration for the reviewed synthetic fixture."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import sys


def build() -> dict:
    script = Path(__file__).with_name('mcp_fixture.py').resolve()
    executable = Path(sys.executable).resolve()
    def checksum(path):
        with path.open('rb') as handle:
            return hashlib.file_digest(handle,'sha256').hexdigest()
    return {'servers':[{'id':'fixture','name':'Synthetic fixture','executable':str(executable),
                        'executable_sha256':checksum(executable),'args':['-I',str(script)],
                        'script_sha256':checksum(script),'cwd':str(script.parent),
                        'tools':dict.fromkeys(['echo','delay','oversize','crash','malformed','identity','environment'],'read_only'),
                        'resources':['fixture://note'],'max_bytes':8192,'timeout':3}]}


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,required=True)
    target = parser.parse_args().output
    with os.fdopen(os.open(target,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'w') as out:
        json.dump(build(),out,indent=2)
