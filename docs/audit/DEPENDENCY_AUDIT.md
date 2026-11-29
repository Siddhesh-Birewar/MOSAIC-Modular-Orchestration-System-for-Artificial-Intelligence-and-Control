# Dependency, licensing and distribution audit

The baseline inventory is in [BASELINE.md](BASELINE.md). The scan queried OSV only with
public PyPI names and installed versions. It returned 41 results for 41 baseline distributions
on 2026-11-29. Mirrored PYSEC entries did not represent additional independent vulnerabilities.

- Baseline pip 26.1.1 matched CVE-2026-13346 and CVE-2026-8643. The latter is
  fixed at 26.1.2 and the former at 26.2.0. Installation tooling is outside the
  app's authenticated runtime. [First advisory](https://github.com/advisories/GHSA-qwm4-qh6w-59xr) · [Second advisory](https://github.com/advisories/GHSA-wf93-45jw-7689)
- Baseline pytest 8.4.2 matched CVE-2025-71176. Patched at 9.0.3. The backend
  dev extra now requires at least this version. [Advisory](https://github.com/advisories/GHSA-6w46-j5rx-g56g)
- The isolated overlay used pip 26.3 and pytest 9.2.0. Repeating the same
  public-package query returned no matches across 41 distributions. The original
  local packages remain installed. Use a private test temporary directory while
  updating existing environments. Avoid running installs against untrusted indexes.
- Ollama, whisper.cpp, Apple binaries, model weights, native driver libraries and
  the separate MLX runtime are outside that Python package query. Ollama server
  0.40.16 and client 0.24.0 were independently reported and loopback was observed.
  The audit did not establish the server binary provenance, advisory applicability
  for its exact build or a current coverage guarantee. Review reviewed and
  unreviewed advisories without testing exploit payloads. [Ollama security](https://github.com/ollama/ollama/security)
- Ranges in `pyproject.toml` and editable metadata are not a reproducible lock.
  Generate a reviewed hash-locked distribution manifest per platform and pin the
  precise model artwork/weights and converted assets before publishing installers.

## Licensing

GPT-OSS, Qwen3-8B, Nomic Embed v1.5 and downstream Kokoro are attributed to their
respective authors. Retain Apache 2.0 licenses, model terms and required notices
for the exact redistributed variants. Whisper code and weights and the whisper.cpp
engine use MIT. Review the exact GLM-OCR and Kokoro MLX conversions as separate
redistributable objects. [GPT-OSS](https://github.com/openai/gpt-oss/blob/main/LICENSE) ·
[Qwen3-8B](https://huggingface.co/Qwen/Qwen3-8B) ·
[Nomic](https://huggingface.co/nomic-ai/nomic-embed-text-v1.5) ·
[GLM-OCR](https://huggingface.co/zai-org/GLM-OCR) ·
[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) ·
[Whisper](https://github.com/openai/whisper#license) ·
[whisper.cpp](https://github.com/ggml-org/whisper.cpp/blob/master/LICENSE)

Retain runtime license files and third-party notices from installed wheels in any
bundled distribution. Review Apache, MIT, BSD, MPL and bundled PDFium/native components
individually. The current source audit did not scan all transitive native package
licenses or assign MOSAIC its own redistribution license. A public repository
provides visibility. The owner should choose distribution terms explicitly.

## CI and repository

The proposed workflow runs on a standard hosted Linux runner and pins checkout
and setup-python to verified release SHAs. It sets read-only contents permission,
does not retain checkout credentials, and performs no real model, audio or personal
service calls. It runs compile, dependency consistency, historical secret pattern
checks, deterministic tests and the public-version OSV query. No secrets or paid
runner are required. Local equivalents ran on macOS. GitHub-hosted status is recorded
separately in the audit summary. [Public runner billing](https://docs.github.com/en/actions/concepts/billing-and-usage)

GitHub public repo visibility and default branch main were verified. The public
branch-protection endpoint returned 401. Protection settings were not inspected.
Current and reachable historical paths were scanned locally with redacted fingerprints.
The scan is not exhaustive over deleted/unreachable objects, all personal information,
every credential scheme, dependency provenance or previously cloned copies. Keeping
the public source repository is reasonable if the owner wants public review and
maintains secret scanning and separate private data. Rotate any later confirmed
credential exposure before considering history remediation.

Installed metadata identifies FastAPI, jsonschema and sounddevice as MIT.
HTTPX, Uvicorn, psutil and pypdf report BSD-3-Clause. NumPy declares multiple
bundled licenses including BSD-3-Clause, 0BSD, MIT, Zlib and CC0-1.0. pypdfium2
reports BSD-3-Clause, Apache-2.0 and dependency licenses. GLM-OCR upstream uses MIT
and lists Apache 2.0 for the separately integrated layout pipeline. Kokoro upstream
publishes its weights under Apache 2.0 and lists training source attribution separately.
