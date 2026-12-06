"""Export definitions only: no lifespan, databases, credentials or live inference.

This is a documentation snapshot, not a second runtime API specification. Untyped
responses remain untyped; source-key inventories are not complete JSON schemas.
"""
from __future__ import annotations
import argparse
from collections.abc import Iterable, Iterator
import ast
import hashlib
import inspect
import json
from pathlib import Path
import sys
from typing import Any

ROOT=Path(__file__).resolve().parents[1]
if __package__ in {None,''}:sys.path[:0]=[str(ROOT/'backend'),str(ROOT)]

from fastapi.routing import APIRoute
from pydantic import TypeAdapter
from app.core.config import Settings
from app.main import create_app
from app.capture_session import CaptureEvent
from scripts.voice import VoiceEvent
from app.voice.diagnostics import CATEGORIES

VERSION='1.0.3'


def routes(items: Iterable[Any]) -> Iterator[APIRoute]:
    """Support ordinary APIRoutes and newer FastAPI deferred included routers."""
    for item in items:
        if isinstance(item,APIRoute):yield item
        elif getattr(item,'original_router',None) is not None:
            context=item.include_context
            if context.prefix:raise ValueError('Review route prefix handling before export')
            if context.dependencies:raise ValueError('Review inherited dependencies before export')
            yield from routes(item.original_router.routes)


def dependencies(node: Any) -> set[str]:
    return {getattr(node.call,'__name__','')} | set().union(*(dependencies(d) for d in node.dependencies))


def source_node(function: Any) -> ast.Module:
    return ast.parse(inspect.getsource(function))


def dict_fields(node: ast.AST) -> dict[str,Any]:
    if not isinstance(node,ast.Dict):return {'dynamic':True}
    return {'literal_keys':sorted({k.value for k in node.keys if isinstance(k,ast.Constant) and isinstance(k.value,str)}),
            'dynamic_keys_or_unpacks':any(k is None or not isinstance(k,ast.Constant) for k in node.keys)}


def build() -> tuple[dict,dict]:
    # Fixed nonsecret configuration. Do not enter lifespan or read an owner fixture.
    app=create_app(Settings(neural_warmup=False,automation_enabled=False))
    schema=app.openapi()
    schema['x-mosaic-contract-version']=VERSION
    inventory=[]
    for route in routes(app.routes):
        names=dependencies(route.dependant)
        access='owner_bearer' if 'require_local_token' in names else 'guest_bearer' if 'require_guest' in names else 'public_local'
        endpoint=route.endpoint;file=Path(inspect.getsourcefile(endpoint)).relative_to(ROOT).as_posix()
        tree=source_node(endpoint)
        returns=[dict_fields(n.value) for n in ast.walk(tree) if isinstance(n,ast.Return) and isinstance(n.value,ast.Dict)]
        for method in sorted(route.methods):
            operation=schema['paths'][route.path][method.lower()]
            # Raw OpenAPI misses the owner enforcement and SSE/binary wire responses.
            # Keep it unchanged except clearly namespaced source-derived annotations.
            operation['x-mosaic-runtime-access']=access
            operation['x-mosaic-source']=file+':'+endpoint.__name__
            inventory.append({'method':method,'path':route.path,'access':access,'source':file,
                'function':endpoint.__name__,'source_line':inspect.getsourcelines(endpoint)[1],
                'response_model':bool(route.response_model),'literal_return_shapes':returns})
    stream=ast.parse((ROOT/'backend/app/api/intelligence.py').read_text())
    events={}
    for call in ast.walk(stream):
        if (isinstance(call,ast.Call) and isinstance(call.func,ast.Name) and call.func.id=='_sse'
            and len(call.args)>1 and isinstance(call.args[0],ast.Constant)):
            shape=dict_fields(call.args[1]);bucket=events.setdefault(call.args[0].value,[])
            if shape not in bucket:bucket.append(shape)
    paths=sorted(set(p.relative_to(ROOT).as_posix() for pattern in
        ('backend/app/api/*.py','backend/app/personal/*.py','backend/app/automation/contracts.py',
         'backend/app/resources.py',
         'backend/app/schemas.py','backend/app/capture_session.py','backend/app/voice/diagnostics.py',
         'backend/app/security/auth.py','backend/app/security/http_boundary.py','scripts/voice.py',
         'scripts/export_frontend_contract.py') for p in ROOT.glob(pattern)))
    hashes={p:hashlib.sha256((ROOT/p).read_bytes()).hexdigest() for p in paths}
    interface={'contract_version':VERSION,'application_version':app.version,
        'generation':'Definitions only; no startup, service requests or owner data. Regenerate after changes.',
        'limitations':['OpenAPI has loose or absent schemas for untyped responses and raw/SSE bodies.',
            'Runtime access annotations are derived from dependencies; permissions require separate runtime checks.',
            'Literal return/event key inventories omit dynamic payloads and are not strict response schemas.',
            'Voice/Capture callback events are local Python interfaces, not network subscriptions.',
            'Generated contract version does not change runtime application version or release status.'],
        'operations':sorted(inventory,key=lambda x:(x['path'],x['method'])),
        'chat_sse':{'route':'POST /chat/stream','content_type':'text/event-stream','events':dict(sorted(events.items()))},
        'local_voice_event':TypeAdapter(VoiceEvent).json_schema(),
        'local_capture_event':TypeAdapter(CaptureEvent).json_schema(),
        'voice_diagnostic_categories':dict(sorted(CATEGORIES.items())),
        'source_sha256':hashes}
    return schema,interface


def render(value: dict) -> str:return json.dumps(value,indent=2,ensure_ascii=False,sort_keys=True)+'\n'


def main() -> int:
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output',type=Path,default=ROOT/'docs/contracts')
    p.add_argument('--check',action='store_true',help='Read-only reproducibility check; no artifact writes')
    args=p.parse_args();schema,interface=build()
    expected={'openapi.v1.json':render(schema),'interface.v1.json':render(interface)}
    if args.check:
        mismatch=[name for name,value in expected.items() if not (args.output/name).is_file() or (args.output/name).read_text()!=value]
        if mismatch:print('Contract snapshot needs regeneration: '+', '.join(mismatch));return 1
    else:
        args.output.mkdir(parents=True,exist_ok=True)
        for name,value in expected.items():(args.output/name).write_text(value)
    print(f'Contract {VERSION}: {len(schema["paths"])} paths, {len(interface["operations"])} operations; '+('verified' if args.check else 'exported'))
    return 0

if __name__=='__main__':raise SystemExit(main())
