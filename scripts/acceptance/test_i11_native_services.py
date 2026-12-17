"""Synthetic security checks for the disposable native service supervisor."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import os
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
    def test_personal_profile_requires_trusted_desktop_before_any_service_starts(self) -> None:
        with patch.dict(os.environ, {'MOSAIC_NATIVE_PERSONAL_DATA':'1'}, clear=True), patch.object(services,'validate_asset_paths',return_value=True), patch.object(services,'reserve') as reserved:
            self.assertEqual(services.main('real'),1)
            reserved.assert_not_called()

    def test_alternate_inspection_rejects_personal_profile_before_binding(self) -> None:
        with patch.dict(os.environ, {
            'MOSAIC_NATIVE_PERSONAL_DATA': '1',
            'MOSAIC_NATIVE_DESKTOP_SESSION': 'a' * 64,
            'MOSAIC_NATIVE_INSPECTION_ALTERNATE_PORTS': '1',
            'MOSAIC_NATIVE_CHAT_UNLOCK': 'b' * 64,
            'MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK': 'c' * 64,
        }, clear=True), patch.object(services, 'validate_asset_paths', return_value=True), patch.object(services, 'reserve') as reserved:
            self.assertEqual(services.main('real'), 1)
            reserved.assert_not_called()

    def test_supervisor_rejects_unreviewed_application_names(self) -> None:
        with patch.dict(os.environ, {'MOSAIC_NATIVE_ALLOWED_APPLICATIONS':'Calculator'}, clear=True):
            self.assertEqual(services.reviewed_applications(), ('Calculator',))
        for value in ('Terminal','Calculator,Calculator','Calculator,Notes,Terminal','Calculator,'):
            with patch.dict(os.environ, {'MOSAIC_NATIVE_ALLOWED_APPLICATIONS':value}, clear=True):
                with self.assertRaisesRegex(ValueError,'invalid_native_application_allowlist'):
                    services.reviewed_applications()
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

    def test_real_mode_requires_separate_printable_unlocks(self) -> None:
        with patch.dict(os.environ, {'MOSAIC_NATIVE_CHAT_UNLOCK': 'c' * 40,
                                     'MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK': 'p' * 40}):
            self.assertEqual(services.real_unlocks(), ('c' * 40, 'p' * 40))
        with patch.dict(os.environ, {'MOSAIC_NATIVE_CHAT_UNLOCK': 'c' * 40,
                                     'MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK': 'c' * 40}):
            self.assertIsNone(services.real_unlocks())
        with patch.dict(os.environ, {'MOSAIC_NATIVE_CHAT_UNLOCK': 'c' * 39 + '\n',
                                     'MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK': 'p' * 40}):
            self.assertIsNone(services.real_unlocks())

    def test_real_runtime_failure_never_starts_fixture_or_frontend(self) -> None:
        class Listener:
            def fileno(self) -> int:
                return 8

            def close(self) -> None:
                pass

        class Child:
            stopped = False

            def poll(self) -> int | None:
                return 0 if self.stopped else None

            def terminate(self) -> None:
                self.stopped = True

            def wait(self, timeout: int | None = None) -> int:
                return 0

        child = Child()
        with (patch.dict(os.environ, {'MOSAIC_NATIVE_CHAT_UNLOCK': 'c' * 40,
                                     'MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK': 'p' * 40}),
              patch.object(services, 'validate_asset_paths', return_value=True),
              patch.object(services, 'reserve', side_effect=[Listener(), Listener()]),
              patch.object(services, 'authenticated_ready'),
              patch.object(services, 'real_runtime_ready', side_effect=RuntimeError('runtime_unavailable')),
              patch.object(services.subprocess, 'Popen', return_value=child) as spawn):
            self.assertEqual(services.main('real'), 1)
        self.assertEqual(spawn.call_count, 1)
        self.assertTrue(any('i11_native_real_backend:app' in part
                            for part in spawn.call_args.args[0]))
        self.assertTrue(child.stopped)

    def test_voice_opt_in_fails_before_spawn_when_speech_components_missing(self) -> None:
        with (patch.dict(os.environ, {'MOSAIC_NATIVE_VOICE_ACCEPTANCE':'1',
                                     'MOSAIC_NATIVE_CHAT_UNLOCK':'c' * 40,
                                     'MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK':'p' * 40}),
              patch.object(services, 'validate_asset_paths', return_value=True),
              patch.object(Path, 'is_file', return_value=False),
              patch.object(services.subprocess, 'Popen') as spawn):
            self.assertEqual(services.main('real'), 1)
        spawn.assert_not_called()


if __name__ == '__main__':
    unittest.main()
