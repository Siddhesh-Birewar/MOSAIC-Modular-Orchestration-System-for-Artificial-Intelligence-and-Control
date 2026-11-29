# Independent pre-remediation baseline

Audit basis: `d5315aeeb9994a79079810c172455ffd9a8e6c0d`. Matched remote Phase 10.
Branch `audit/pre-phase-11-system-security` started at that SHA. The Phase 9 base
is `adca014`. Main and the peeled annotated v0.6.0 both resolve to `9c99713`.
Released progress remains 50%, implementation target 88%, Phase 5 deferred.

MacBook Air M4 (Mac16,12), 24 GiB unified memory, macOS 27.2.1.
Python 3.14.5. Ollama reported server 0.40.16 and client 0.24.0.
The local inventory contains GPT-OSS 20B, Qwen3 8B, Nomic embeddings and
GLM-OCR. Existing cached Whisper and Kokoro locations are not printed.
Both live listeners sampled on loopback, FastAPI on port 8000 and Ollama
on 11434. The existing live process was outside the audit fixture.
The local config has bearer and explicit roots configured, Kokoro selected,
Whisper configured, and no configured GitHub credential or MCP config.
Stable is the application default. This records presence only.

A fresh disposable database migrated to schema 5. OpenAPI had 83 path
templates, counted without generated docs endpoints. `pip check` passed.
Editable distribution metadata reported 0.4.0 while source/API declare 0.6.0.
The stale installed label is distinct from the versioned code audited here.

Backend environment dependency inventory, 2026-11-29:

```text
annotated-doc 0.0.7, annotated-types 0.8.0, anyio 4.16.0, attrs 26.1.0
certifi 2026.11.20, cffi 2.1.1, click 8.5.1, fastapi 0.165.0
h11 0.16.0, httpcore 1.0.9, httptools 0.9.0, httpx 0.28.1, idna 3.20
iniconfig 2.3.1, jsonschema 4.26.0, jsonschema-specifications 2025.9.1
numpy 2.5.5, opentelemetry-api 1.45.2, packaging 26.4, pip 26.1.1
pluggy 1.7.0, psutil 7.2.2, pycparser 3.12, pydantic 2.14.4
pydantic_core 2.50.5, Pygments 2.21.0, pypdf 6.21.4, pypdfium2 5.15.2
pytest 8.4.2, python-dotenv 1.2.4, PyYAML 6.0.4, referencing 0.37.0
rpds-py 2026.9.1, sounddevice 0.5.6, starlette 1.10.0
typing_extensions 4.16.0, typing-inspection 0.4.5
uvicorn 0.54.0, uvloop 0.23.0, watchfiles 1.3.0, websockets 17.4
```

Run from repository root, on the baseline SHA:

```sh
backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q
MOSAIC_TEST_RAG=1 backend/.venv/bin/python -m pytest -c backend/pyproject.toml -m integration backend/tests/test_knowledge.py -q
MOSAIC_TEST_NEURAL=1 backend/.venv/bin/python -m pytest -c backend/pyproject.toml -m integration backend/tests/test_neural_voice.py -q
backend/.venv/bin/python -m compileall -q backend/app backend/tests scripts
backend/.venv/bin/python -m pip check
git diff --check
```

Ordinary suite 421 passed, two skipped, one existing Starlette/httpx
deprecation warning, 23.01 s while independent integrations overlapped.
OCR 1 passed, 67 deselected, 7.99 s. Cached neural 1 passed, 50 deselected,
6.89 s. Compilation and whitespace passed. The two default skips are the
only skip decorators and both ran explicitly. Physical voice, actual Music
events, live GitHub and real sleep/power-off remain separate acceptance.
