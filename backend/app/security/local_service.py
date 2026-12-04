"""Validate local model origins independently of HTTP proxy settings."""

from ipaddress import ip_address
import re
from urllib.parse import urlsplit


def local_model_name(name: str) -> str:
    """Accept bounded local tag names, never origins, paths or cloud selectors."""
    if (not isinstance(name, str) or not 1 <= len(name) <= 128
            or re.fullmatch(r'(?:[A-Za-z0-9][A-Za-z0-9_-]*/)?[A-Za-z0-9][A-Za-z0-9._-]*(?::[A-Za-z0-9][A-Za-z0-9._-]*)?', name) is None
            or '..' in name or 'cloud' in re.split(r'[-._/:]', name.casefold())):
        raise ValueError('Invalid local OCR model identifier')
    return name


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
