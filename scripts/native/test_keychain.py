"""Disposable credential fixtures; never touch the owner Keychain or launch services."""
import unittest
from unittest.mock import patch
from scripts.native.keychain import launch_credential, CredentialUnavailable
from scripts.acceptance import i11_native_owner_launch as launcher

class NativeCredentialTest(unittest.TestCase):
    def test_launch_authority_is_fresh_and_not_device_key(self):
        first=launch_credential(b'x'*32);second=launch_credential(b'x'*32)
        self.assertEqual(len(first),64)
        self.assertNotEqual(first,second)
        self.assertNotEqual(first,(b'x'*32).hex())
        with self.assertRaises(CredentialUnavailable):launch_credential(b'x')

    def test_desktop_launch_never_prompts_for_manual_unlocks(self):
        with patch.object(launcher.APP.__class__,'is_file',return_value=True), patch.object(launcher,'applications',return_value=()), patch.object(launcher,'device_identity',return_value=b'x'*32), patch.object(launcher,'getpass') as prompt, patch.object(launcher.subprocess,'Popen') as spawn:
            spawn.return_value.wait.return_value=0
            self.assertEqual(launcher.main(['--desktop']),0)
            prompt.assert_not_called()
            env=spawn.call_args.kwargs['env']
            self.assertEqual(len(env['MOSAIC_NATIVE_DESKTOP_SESSION']),64)
            self.assertNotEqual(env['MOSAIC_NATIVE_CHAT_UNLOCK'],env['MOSAIC_NATIVE_PRODUCTIVITY_UNLOCK'])
            self.assertNotIn('x'*32,str(spawn.call_args.args))

    def test_keychain_denied_does_not_launch_or_substitute(self):
        with patch.object(launcher.APP.__class__,'is_file',return_value=True), patch.object(launcher,'device_identity',side_effect=CredentialUnavailable('keychain_access_denied')), patch.object(launcher.subprocess,'Popen') as spawn:
            self.assertEqual(launcher.main(['--desktop']),2)
            spawn.assert_not_called()
