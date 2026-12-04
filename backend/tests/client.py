"""Exercise the production Host policy by default in in-process HTTP tests."""

from fastapi.testclient import TestClient as _TestClient


class TestClient(_TestClient):
    def __init__(self, app, **kwargs):
        kwargs['headers'] = {'Host': '127.0.0.1', **(kwargs.get('headers') or {})}
        kwargs.setdefault('client', ('127.0.0.1', 50000))
        super().__init__(app, **kwargs)
