"""No-launch checks for the explicit owner acceptance launcher."""
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from scripts.acceptance import i11_native_owner_launch as launcher


class OwnerLaunchTest(unittest.TestCase):
    def test_rejects_reused_or_short_unlocks(self) -> None:
        self.assertFalse(launcher.valid_unlocks('short', 'p' * 40))
        self.assertFalse(launcher.valid_unlocks('c' * 40, 'c' * 40))
        self.assertFalse(launcher.valid_unlocks('c' * 39 + '\n', 'p' * 40))
        self.assertTrue(launcher.valid_unlocks('c' * 40, 'p' * 40))

    def test_launch_uses_environment_only_and_does_not_print_unlocks(self) -> None:
        class Child:
            def wait(self) -> int:
                return 0

        with tempfile.TemporaryDirectory() as temp:
            binary = Path(temp) / 'native'
            binary.write_bytes(b'fixture')
            output = StringIO()
            with (patch.object(launcher, 'APP', binary),
                  patch.object(launcher, 'getpass', side_effect=['c' * 40, 'p' * 40]),
                  patch.object(launcher.subprocess, 'Popen', return_value=Child()) as spawn,
                  redirect_stdout(output)):
                self.assertEqual(launcher.main(), 0)
            args, kwargs = spawn.call_args
            self.assertEqual(args[0], [str(binary)])
            self.assertEqual(kwargs['env']['MOSAIC_NATIVE_REAL_ACCEPTANCE'], '1')
            self.assertEqual(kwargs['env']['MOSAIC_NATIVE_CHAT_UNLOCK'], 'c' * 40)
            self.assertEqual(kwargs['env']['MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK'], 'p' * 40)
            self.assertNotIn('MOSAIC_NATIVE_MANAGED_FIXTURE', kwargs['env'])
            self.assertNotIn('c' * 40, output.getvalue())
            self.assertNotIn('p' * 40, output.getvalue())

    def test_voice_launch_requires_explicit_flag(self) -> None:
        class Child:
            def wait(self) -> int: return 0
        with tempfile.TemporaryDirectory() as temp:
            binary = Path(temp) / 'native'; binary.write_bytes(b'fixture')
            with (patch.object(launcher, 'APP', binary),
                  patch.object(launcher, 'getpass', side_effect=['c' * 40, 'p' * 40]),
                  patch.object(launcher.subprocess, 'Popen', return_value=Child()) as spawn,
                  redirect_stdout(StringIO())):
                self.assertEqual(launcher.main(['--voice']), 0)
            self.assertEqual(spawn.call_args.kwargs['env']['MOSAIC_NATIVE_VOICE_ACCEPTANCE'], '1')

    def test_desktop_application_allowlist_is_explicit_and_does_not_launch_application(self) -> None:
        class Child:
            def wait(self) -> int: return 0
        with tempfile.TemporaryDirectory() as temp:
            binary = Path(temp) / 'native'; binary.write_bytes(b'fixture')
            with (patch.object(launcher, 'APP', binary),
                  patch.object(launcher, 'device_identity', return_value='fixture-device'),
                  patch.object(launcher, 'launch_credential', return_value='a'*64),
                  patch.object(launcher.subprocess, 'Popen', return_value=Child()) as spawn,
                  redirect_stdout(StringIO())):
                self.assertEqual(launcher.main(['--desktop','--disposable-data','--allow-app','Calculator']), 0)
            self.assertEqual(spawn.call_args.kwargs['env']['MOSAIC_NATIVE_ALLOWED_APPLICATIONS'], 'Calculator')
            self.assertEqual(spawn.call_count, 1)


if __name__ == '__main__':
    unittest.main()
