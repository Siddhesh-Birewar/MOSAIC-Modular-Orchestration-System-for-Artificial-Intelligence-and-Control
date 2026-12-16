"""Opt-in native acceptance backend: real Ollama, disposable data, no devices.

Imported only by the native supervisor's explicit real-acceptance mode.
No model request is initiated during startup or readiness checks.
"""
import hashlib
import hmac
import os
import re
from collections.abc import Mapping
from pathlib import Path
import pwd

from dataclasses import replace
from fastapi import Request
from fastapi.responses import JSONResponse

from app.core.config import ModelRuntimeProfile, Settings
from app.main import create_app
from app.resources import ResourceBudgets
from scripts.native.personal_path import personal_database

MODEL = 'qwen3:1.7b'


def owner_kokoro_model() -> str:
    """Resolve the approved offline cache despite the supervisor's disposable HOME.

    This is a path lookup only. Missing assets are reported by /voice/status and
    synthesis; startup never downloads, loads, or silently changes providers.
    """
    root = Path(pwd.getpwuid(os.getuid()).pw_dir) / '.cache/huggingface/hub/models--mlx-community--Kokoro-82M-bf16'
    try:
        revision = (root / 'refs/main').read_text().strip()
    except OSError:
        revision = ''
    if not re.fullmatch(r'[0-9a-f]{40,64}', revision):
        revision = 'unavailable'
    return str(root / 'snapshots' / revision)


def acceptance_settings(env: Mapping[str, str]) -> Settings:
    """Construct a closed profile; never inherit an owner's normal DB or tools."""
    root = Path(env['MOSAIC_NATIVE_TEMP_ROOT']).resolve(strict=True)
    database = Path(env['MOSAIC_NATIVE_DB_PATH'])
    personal = env.get('MOSAIC_NATIVE_PERSONAL_DATA') == '1'
    if personal:
        if env.get('MOSAIC_NATIVE_TRUSTED_DESKTOP') != '1' or database != personal_database(Path(pwd.getpwuid(os.getuid()).pw_dir)):
            raise ValueError('invalid_personal_storage')
    elif (database.name != 'mosaic.sqlite3' or not database.parent.is_dir()
          or database.is_symlink() or database.parent.is_symlink() or database.parent.resolve() != root / 'data'):
        raise ValueError('invalid_disposable_database')
    base = ResourceBudgets()
    resources = replace(base, enabled=True, exclusive_ollama=False,
                        reserve_mb=4096, request_mb=512,
                        model_mb={**base.model_mb, MODEL: 3072})
    voice = env.get('MOSAIC_NATIVE_VOICE_ACCEPTANCE') == '1'
    executable = Path('/opt/homebrew/bin/whisper-cli')
    voice_model = Path(pwd.getpwuid(os.getuid()).pw_dir) / 'AI-Models/Whisper/ggml-small.bin'
    if voice and env.get('MOSAIC_NATIVE_TRUSTED_DESKTOP') != '1' and (not executable.is_file() or not os.access(executable, os.X_OK) or not voice_model.is_file()):
        raise ValueError('voice_prerequisites_missing')
    from app.tools.builtin.applications import APPLICATION_CANDIDATES
    raw_apps = env.get('MOSAIC_ALLOWED_APPLICATIONS', '')
    allowed_apps = tuple(name for name in raw_apps.split(',') if name)
    if raw_apps != ','.join(allowed_apps) or len(set(allowed_apps)) != len(allowed_apps) or any(name not in APPLICATION_CANDIDATES for name in allowed_apps) or (allowed_apps and env.get('MOSAIC_NATIVE_TRUSTED_DESKTOP') != '1'):
        raise ValueError('invalid_native_application_allowlist')
    idle_seconds = int(env.get('MOSAIC_NATIVE_MODEL_IDLE_SECONDS','60')) if personal else 300
    if not 5 <= idle_seconds <= 300:
        raise ValueError('invalid_native_model_retention')
    return Settings(
        api_token=env['MOSAIC_API_TOKEN'],
        desktop_actions_enabled=env.get('MOSAIC_NATIVE_TRUSTED_DESKTOP')=='1',
        capture_enabled=voice and env.get('MOSAIC_NATIVE_TRUSTED_DESKTOP')=='1',
        database_path=str(database),
        ollama_url='http://127.0.0.1:11434',
        primary_model=MODEL,
        allowed_models=(MODEL, 'qwen3:8b', 'gpt-oss:20b') if personal else (MODEL,),
        model_profiles={
            MODEL: ModelRuntimeProfile(context_window=4096, max_output_tokens=128,
                                       prompt_safety_tokens=512, disable_thinking=True),
            **({
                'qwen3:8b': ModelRuntimeProfile(context_window=4096, max_output_tokens=384,
                                               prompt_safety_tokens=512, disable_thinking=True),
                'gpt-oss:20b': ModelRuntimeProfile(context_window=4096, max_output_tokens=512,
                                                  prompt_safety_tokens=512),
            } if personal else {}),
        },
        keep_alive=f'{idle_seconds}s' if personal else '5m',
        resources=resources,
        neural_warmup=False,
        whisper_executable=str(executable) if voice else '',
        whisper_model=str(voice_model) if voice else '',
        tts_provider='kokoro',
        neural_python=Settings.neural_python,
        kokoro_model=owner_kokoro_model() if voice else '',
        neural_lock_dir=str(Path(pwd.getpwuid(os.getuid()).pw_dir) / '.cache/mosaic-voice') if voice else '',
        tts_fallback=False,
        automation_enabled=personal, reminders_only=True,
        allowed_roots=(),
        allowed_applications=allowed_apps,
        request_timeout=180,
        max_orchestration_seconds=180,
    )


app = create_app(acceptance_settings(os.environ))


@app.get('/native/ready')
async def native_ready(request: Request):
    secret = os.environ.get('MOSAIC_NATIVE_READY_SECRET', '')
    nonce = request.query_params.get('nonce', '')
    if len(secret) < 64 or not re.fullmatch(r'[a-f0-9]{32}', nonce):
        return JSONResponse({'error': 'unavailable'}, status_code=404)
    proof = hmac.new(secret.encode(), f'backend:{nonce}'.encode(), hashlib.sha256).hexdigest()
    return JSONResponse({'proof': proof}, headers={'Cache-Control': 'no-store'})


if os.environ.get('MOSAIC_NATIVE_TRUSTED_DESKTOP')=='1' and os.environ.get('MOSAIC_NATIVE_VOICE_ACCEPTANCE')=='1':
    expiry=os.environ.get('MOSAIC_NATIVE_SESSION_EXPIRES','')
    if expiry.isascii() and expiry.isdigit() and len(expiry)==13:
        app.state.native_wake_expiry=int(expiry)/1000

if os.environ.get('MOSAIC_NATIVE_PERSONAL_DATA') == '1':
    from scripts.native.personal_permissions import applications, desktop_permissions
    owner_home = Path(pwd.getpwuid(os.getuid()).pw_dir)
    app.state.personal_applications = lambda names: applications(owner_home, names)
    app.state.personal_desktop_permissions = lambda selection: desktop_permissions(owner_home, selection)
