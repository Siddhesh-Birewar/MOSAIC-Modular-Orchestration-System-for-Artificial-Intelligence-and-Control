"""No-inference checks for the isolated real native acceptance profile."""
import importlib
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'backend'))


class RealNativeProfileTest(unittest.TestCase):
    def test_explicit_personal_profile_uses_exact_owner_held_path(self) -> None:
        from scripts.native.personal_path import personal_database
        with tempfile.TemporaryDirectory() as temp:
            home=Path(temp)
            database=personal_database(home,create=True)
            data=home/'run'/'data';data.mkdir(parents=True)
            env={'MOSAIC_NATIVE_TEMP_ROOT':str(data.parent),'MOSAIC_NATIVE_DB_PATH':str(database),
                 'MOSAIC_NATIVE_PERSONAL_DATA':'1','MOSAIC_NATIVE_TRUSTED_DESKTOP':'1',
                 'MOSAIC_API_TOKEN':'synthetic-'+'a'*40}
            with patch.dict(os.environ,env,clear=True), patch('pwd.getpwuid',return_value=SimpleNamespace(pw_dir=temp)):
                module=importlib.import_module('scripts.acceptance.i11_native_real_backend')
                self.assertEqual(module.acceptance_settings(env).database_path,str(database))
                with self.assertRaisesRegex(ValueError,'invalid_personal_storage'):
                    module.acceptance_settings({**env,'MOSAIC_NATIVE_TRUSTED_DESKTOP':'0'})
                with self.assertRaisesRegex(ValueError,'invalid_personal_storage'):
                    module.acceptance_settings({**env,'MOSAIC_NATIVE_DB_PATH':str(data/'mosaic.sqlite3')})
            self.assertFalse(database.exists())

    def test_personal_profile_rejects_symlink_and_shared_app_directory(self) -> None:
        from scripts.native.personal_path import personal_database
        with tempfile.TemporaryDirectory() as temp:
            home=Path(temp);base=home/'Library'/'Application Support'/'MOSAIC'
            personal_database(home,create=True)
            (base/'personal-alpha').rmdir()
            (base/'personal-alpha').symlink_to(home,target_is_directory=True)
            with self.assertRaisesRegex(ValueError,'invalid_personal_storage'):
                personal_database(home)
            (base/'personal-alpha').unlink()
            (base/'personal-alpha').mkdir(mode=0o700)
            base.chmod(0o755)
            with self.assertRaisesRegex(ValueError,'invalid_personal_storage'):
                personal_database(home)

    def test_qwen_profile_preserves_admission_and_disposable_database(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            data = Path(temp) / 'data'
            data.mkdir(mode=0o700)
            env = {'MOSAIC_NATIVE_TEMP_ROOT': temp,
                   'MOSAIC_NATIVE_DB_PATH': str(data / 'mosaic.sqlite3'),
                   'MOSAIC_API_TOKEN': 'synthetic-' + 'a' * 40,
                   'MOSAIC_NATIVE_READY_SECRET': 'b' * 80}
            with patch.dict(os.environ, env, clear=True):
                module = importlib.import_module('scripts.acceptance.i11_native_real_backend')
                config = module.acceptance_settings(env)
            self.assertFalse(config.capture_enabled)
            self.assertEqual(config.allowed_models, ('qwen3:1.7b',))
            self.assertEqual(config.primary_model, 'qwen3:1.7b')
            self.assertEqual(config.database_path, env['MOSAIC_NATIVE_DB_PATH'])
            self.assertEqual(config.ollama_url, 'http://127.0.0.1:11434')
            self.assertEqual(config.resources.model_mb['qwen3:1.7b'], 3072)
            self.assertEqual(config.resources.model_mb['qwen3:8b'], 7168)
            self.assertEqual(config.resources.model_mb['gpt-oss:20b'], 16384)
            self.assertEqual(config.resources.request_mb, 512)
            self.assertEqual(config.resources.reserve_mb, 4096)
            self.assertTrue(config.resources.enabled)
            self.assertFalse(config.resources.exclusive_ollama)
            profile = config.model_profiles['qwen3:1.7b']
            self.assertEqual((profile.context_window, profile.max_output_tokens), (4096, 128))
            self.assertTrue(profile.disable_thinking)
            self.assertFalse(config.neural_warmup)
            self.assertFalse(config.automation_enabled)
            self.assertEqual(config.allowed_roots, ())
            self.assertEqual(config.allowed_applications, ())
            self.assertFalse(Path(env['MOSAIC_NATIVE_DB_PATH']).exists())

    def test_refuses_database_outside_disposable_root(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            data = Path(temp) / 'data'
            data.mkdir(mode=0o700)
            valid = {'MOSAIC_NATIVE_TEMP_ROOT': temp,
                     'MOSAIC_NATIVE_DB_PATH': str(data / 'mosaic.sqlite3'),
                     'MOSAIC_API_TOKEN': 'synthetic-' + 'a' * 40}
            with patch.dict(os.environ, valid, clear=True):
                module = importlib.import_module('scripts.acceptance.i11_native_real_backend')
            with self.assertRaisesRegex(ValueError, 'invalid_disposable_database'):
                module.acceptance_settings({'MOSAIC_NATIVE_TEMP_ROOT': temp,
                    'MOSAIC_NATIVE_DB_PATH': str(ROOT / 'owner.sqlite3'),
                    'MOSAIC_API_TOKEN': 'synthetic-' + 'a' * 40})

    def test_only_trusted_desktop_accepts_explicit_fixed_application_names(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            data=Path(temp)/'data';data.mkdir(mode=0o700)
            env={'MOSAIC_NATIVE_TEMP_ROOT':temp,'MOSAIC_NATIVE_DB_PATH':str(data/'mosaic.sqlite3'),
                 'MOSAIC_API_TOKEN':'synthetic-'+'a'*40,'MOSAIC_NATIVE_TRUSTED_DESKTOP':'1',
                 'MOSAIC_ALLOWED_APPLICATIONS':'Calculator'}
            with patch.dict(os.environ,env,clear=True):
                module=importlib.import_module('scripts.acceptance.i11_native_real_backend')
                self.assertEqual(module.acceptance_settings(env).allowed_applications,('Calculator',))
                with self.assertRaisesRegex(ValueError,'invalid_native_application_allowlist'):
                    module.acceptance_settings({**env,'MOSAIC_ALLOWED_APPLICATIONS':'Terminal'})
                with self.assertRaisesRegex(ValueError,'invalid_native_application_allowlist'):
                    module.acceptance_settings({**env,'MOSAIC_NATIVE_TRUSTED_DESKTOP':'0'})

    def test_voice_profile_uses_existing_local_components_only(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            data = Path(temp) / 'data'; data.mkdir(mode=0o700)
            cache = Path(temp) / '.cache/huggingface/hub/models--mlx-community--Kokoro-82M-bf16'
            (cache / 'refs').mkdir(parents=True)
            (cache / 'refs/main').write_text('a' * 40)
            env = {'MOSAIC_NATIVE_TEMP_ROOT': temp,
                   'MOSAIC_NATIVE_DB_PATH': str(data / 'mosaic.sqlite3'),
                   'MOSAIC_API_TOKEN': 'synthetic-' + 'a' * 40,
                   'MOSAIC_NATIVE_VOICE_ACCEPTANCE': '1'}
            with patch.dict(os.environ, env, clear=True), patch.object(Path, 'is_file', return_value=True), patch.object(os, 'access', return_value=True), patch('scripts.acceptance.i11_native_real_backend.pwd.getpwuid', return_value=SimpleNamespace(pw_dir=temp)):
                module = importlib.import_module('scripts.acceptance.i11_native_real_backend')
                config = module.acceptance_settings(env)
            self.assertEqual(config.tts_provider, 'kokoro')
            self.assertEqual(config.kokoro_model, str(cache / 'snapshots' / ('a' * 40)))
            self.assertEqual(config.neural_python, '/opt/anaconda3/envs/mosaic-voice/bin/python')
            self.assertFalse(config.capture_enabled)  # plain --voice without desktop authority
            self.assertEqual(config.neural_lock_dir, str(Path(temp) / '.cache/mosaic-voice'))
            self.assertFalse(config.tts_fallback)
            self.assertEqual(config.whisper_executable, '/opt/homebrew/bin/whisper-cli')
            self.assertTrue(config.whisper_model.endswith('/AI-Models/Whisper/ggml-small.bin'))
            self.assertEqual(config.resources.reserve_mb, 4096)

    def test_voice_profile_fails_closed_when_local_speech_components_missing(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            data = Path(temp) / 'data'; data.mkdir(mode=0o700)
            env = {'MOSAIC_NATIVE_TEMP_ROOT': temp,
                   'MOSAIC_NATIVE_DB_PATH': str(data / 'mosaic.sqlite3'),
                   'MOSAIC_API_TOKEN': 'synthetic-' + 'a' * 40,
                   'MOSAIC_NATIVE_VOICE_ACCEPTANCE': '1'}
            with patch.dict(os.environ, env, clear=True), patch.object(Path, 'is_file', return_value=False):
                module = importlib.import_module('scripts.acceptance.i11_native_real_backend')
                with self.assertRaisesRegex(ValueError, 'voice_prerequisites_missing'):
                    module.acceptance_settings(env)

    def test_trusted_desktop_keeps_productivity_available_when_optional_voice_is_missing(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            data=Path(temp)/'data';data.mkdir(mode=0o700)
            env={'MOSAIC_NATIVE_TEMP_ROOT':temp,'MOSAIC_NATIVE_DB_PATH':str(data/'mosaic.sqlite3'),
                 'MOSAIC_API_TOKEN':'synthetic-'+'a'*40,'MOSAIC_NATIVE_VOICE_ACCEPTANCE':'1',
                 'MOSAIC_NATIVE_TRUSTED_DESKTOP':'1'}
            with patch.dict(os.environ,env,clear=True),patch.object(Path,'is_file',return_value=False):
                module=importlib.import_module('scripts.acceptance.i11_native_real_backend')
                config=module.acceptance_settings(env)
            self.assertEqual(config.tts_provider,'kokoro')
            self.assertFalse(config.tts_fallback)
            self.assertFalse(config.neural_warmup)
            self.assertEqual(config.allowed_roots,())
            self.assertEqual(config.resources.reserve_mb,4096)
            self.assertEqual(config.database_path,env['MOSAIC_NATIVE_DB_PATH'])


if __name__ == '__main__':
    unittest.main()
