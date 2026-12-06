"""Synthetic security checks for the disposable native service supervisor."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import socket
import tempfile
import threading
import unittest
from unittest.mock import patch

from scripts.acceptance import i11_native_services as services
from scripts.acceptance.i11_native_services import (
    FRONTEND, NODE, ROOT, authenticated_ready, reserve, validate_asset_paths,
)


class _RunningChild:
    def poll(self) -> None:
        return None


class _WrongProof(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(b'{"proof":"wrong-process"}')

    def log_message(self, *_args: object) -> None:
        pass


class NativeServicesTest(unittest.TestCase):
    def test_debug_assets_are_confined_to_reviewed_tree(self) -> None:
        self.assertTrue(validate_asset_paths(ROOT, FRONTEND, NODE))
        with tempfile.TemporaryDirectory() as temp:
            escaped = Path(temp) / 'particle-preview'
            escaped.symlink_to(FRONTEND, target_is_directory=True)
            self.assertFalse(validate_asset_paths(ROOT, escaped, NODE))

    def test_prebound_loopback_listener_rejects_collision(self) -> None:
        with socket.socket() as probe:
            probe.bind(('127.0.0.1', 0))
            port = probe.getsockname()[1]
        listener = reserve(port)
        try:
            with self.assertRaises(OSError):
                reserve(port)
        finally:
            listener.close()

    def test_wrong_service_identity_does_not_satisfy_readiness(self) -> None:
        server = HTTPServer(('127.0.0.1', 0), _WrongProof)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with self.assertRaisesRegex(RuntimeError, 'backend_readiness_failed'):
                authenticated_ready(server.server_port, 'backend', 'disposable-secret',
                                    _RunningChild(), attempts=1, delay=0)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

    def test_partial_startup_stops_owned_backend_and_releases_listeners(self) -> None:
        class Listener:
            closed = False

            def fileno(self) -> int:
                return 8

            def close(self) -> None:
                self.closed = True

        class Child:
            stopped = False

            def poll(self) -> int | None:
                return 0 if self.stopped else None

            def terminate(self) -> None:
                self.stopped = True

            def wait(self, timeout: int | None = None) -> int:
                return 0

        child = Child()
        listeners = [Listener(), Listener()]
        with (patch.object(services, 'validate_asset_paths', return_value=True),
              patch.object(services, 'reserve', side_effect=listeners),
              patch.object(services, 'authenticated_ready'),
              patch.object(services.subprocess, 'Popen', side_effect=[child, OSError('synthetic')])):
            self.assertEqual(services.main(), 1)
        self.assertTrue(child.stopped)
        self.assertTrue(all(listener.closed for listener in listeners))


if __name__ == '__main__':
    unittest.main()
