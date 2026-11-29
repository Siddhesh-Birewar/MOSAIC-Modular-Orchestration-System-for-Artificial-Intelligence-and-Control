"""Separate bearer capabilities for owner routes and stateless guest chat."""

from enum import Enum
import hmac

from fastapi import HTTPException, Request


class Capability(Enum):
    OWNER = 'owner'
    GUEST = 'guest'


def valid_bearer(request: Request, expected: str, authorization: str | None = None) -> bool:
    values = request.headers.getlist("authorization")
    if len(values) != 1:
        return False
    header = values[0] if authorization is None else authorization
    if not expected or not header.startswith("Bearer "):
        return False
    supplied = header.removeprefix("Bearer ")
    return supplied.isascii() and hmac.compare_digest(supplied, expected)


def validate_credentials(owner: str, guest: str) -> None:
    for name, credential in (('MOSAIC_API_TOKEN', owner), ('MOSAIC_GUEST_API_TOKEN', guest)):
        if credential and (len(credential) < 32 or not credential.isascii() or
                           not credential.isprintable() or any(c.isspace() for c in credential)):
            raise ValueError(f"{name} must contain at least 32 printable ASCII characters without spaces")
    if guest and (not owner or hmac.compare_digest(owner, guest)):
        raise ValueError("Guest mode requires a distinct configured owner token")


def require_capability(request: Request, capability: Capability, authorization: str | None = None) -> None:
    settings = request.app.state.settings
    expected = settings.api_token if capability is Capability.OWNER else settings.guest_api_token
    if not expected:
        raise HTTPException(503, 'Requested API capability is disabled')
    if not valid_bearer(request, expected, authorization):
        raise HTTPException(401, 'Bearer authentication required')
