"""Validate local model origins independently of HTTP proxy settings."""

from ipaddress import ip_address
from urllib.parse import urlsplit


def local_http_url(url: str) -> str:
    parsed = urlsplit(url)
    try:
        local = parsed.hostname == 'localhost' or ip_address(parsed.hostname or '').is_loopback
        port = parsed.port
    except ValueError as exc:
        raise ValueError('Local services require an HTTP loopback origin with an explicit port') from exc
    if (not local or parsed.scheme != 'http' or not port or parsed.username is not None
            or parsed.password is not None or parsed.path not in ('', '/') or parsed.query or parsed.fragment):
        raise ValueError('Local services require an HTTP loopback origin with an explicit port')
    return url.rstrip('/')
