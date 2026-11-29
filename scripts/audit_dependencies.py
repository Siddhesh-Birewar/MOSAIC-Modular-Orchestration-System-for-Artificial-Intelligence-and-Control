"""Fetch OSV matches for public PyPI distribution names and versions only."""

from importlib.metadata import PackageNotFoundError, version
import json
from urllib.request import Request, urlopen

OSV_QUERY = 'https://api.osv.dev/v1/querybatch'


def main() -> int:
    # Only established public dependencies are eligible, even in a mixed local environment.
    public = """
        annotated-doc annotated-types anyio attrs certifi cffi click fastapi h11 httpcore
        httptools httpx idna iniconfig jsonschema jsonschema-specifications numpy
        opentelemetry-api packaging pip pluggy psutil pycparser pydantic pydantic-core
        pygments pypdf pypdfium2 pytest python-dotenv pyyaml referencing rpds-py setuptools
        sounddevice starlette typing-extensions typing-inspection uvicorn uvloop watchfiles
        websockets wheel
    """.split()
    packages = []
    for package in sorted(public):
        try:
            packages.append((package, version(package)))
        except PackageNotFoundError:
            continue
    batch = {'queries': [{'package': {'ecosystem':'PyPI','name':name},'version':version}
                       for name, version in packages]}
    req = Request(OSV_QUERY, data=json.dumps(batch).encode(), headers={'Content-Type':'application/json'})
    with urlopen(req, timeout=30) as response:
        results = json.load(response)['results']
    print(f'OSV checked {len(packages)} installed public distribution names and versions')
    found = False
    for (name, installed_version), result in zip(packages, results, strict=True):
        if matches := result.get('vulns'):
            found = True
            print(name, installed_version, ', '.join(sorted(v['id'] for v in matches)))
    return int(found)


if __name__ == '__main__':
    raise SystemExit(main())
