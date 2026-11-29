"""Local request authority and transport budgets shared by every HTTP route."""

from ipaddress import ip_address
import re

from fastapi import HTTPException
from starlette.datastructures import Headers
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send

from app.knowledge.types import Limits
from app.voice.audio import MAX_AUDIO_BYTES

LOCAL_HOST = re.compile(r'(localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?\Z', re.IGNORECASE)
JSON_BYTES = 256 * 1024


class LocalHTTPBoundary:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope['type'] != 'http':
            await self.app(scope, receive, send)
            return
        peer = scope.get('client')
        try:
            loopback = peer is not None and ip_address(peer[0]).is_loopback
        except ValueError:
            loopback = False
        if not loopback:
            await JSONResponse({'detail': 'Only loopback peers are allowed'}, 403)(scope, receive, send)
            return
        headers = Headers(scope=scope)
        hosts = headers.getlist('host')
        origins = headers.getlist('origin')
        if len(hosts) != 1 or LOCAL_HOST.fullmatch(hosts[0]) is None:
            await JSONResponse({'detail': 'Invalid local host'}, 400)(scope, receive, send)
            return
        origin = f"{scope.get('scheme', 'http')}://{hosts[0].lower()}"
        if origins and origins != [origin]:
            await JSONResponse({'detail': 'Only same-origin browser access is allowed'}, 403)(scope, receive, send)
            return

        path = scope['path'].rstrip('/')
        if path == '/voice/transcribe':
            ceiling = MAX_AUDIO_BYTES
        elif path == '/knowledge/documents' or path.startswith('/knowledge/documents/'):
            media = headers.get('content-type', '').split(';', 1)[0]
            ceiling = Limits.max_bytes if media == 'application/octet-stream' else JSON_BYTES
        else:
            ceiling = JSON_BYTES
        declared = headers.get('content-length')
        if declared is not None and (not declared.isascii() or not declared.isdecimal() or
                                     len(declared) > 10 or int(declared) > ceiling):
            await JSONResponse({'detail':'Request body exceeds the local limit'}, 413)(scope, receive, send)
            return
        size = 0

        async def bounded_receive():
            nonlocal size
            message = await receive()
            if message['type'] == 'http.request':
                size += len(message.get('body', b''))
                if size > ceiling:
                    raise HTTPException(413, 'Request body exceeds the local limit')
            return message

        await self.app(scope, bounded_receive, send)
