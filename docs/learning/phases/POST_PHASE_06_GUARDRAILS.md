# Post-Phase-6: speaking safely and preserving MOSAIC's identity

**Current implementation, not a reconstructed historical decision:** branch
`feature/voice-buffering-identity-guardrails`, based on released v0.6.0 at `9c99713`.
No new milestone, Phase 7 implementation, frontend, model download or dependency install.
Manual acoustic/identity verification is pending; Stable remains the default.

## 1. Problem

The owner wants speech before the whole answer is ready, without repeated, overlapping,
missing or out-of-order audio. Earlier concurrent speech had intermittent static/echo-like
symptoms. Separately, a probabilistic model can confuse MOSAIC's identity with its provider.

## 2. Why it matters

Early speech reduces perceived waiting. Ordering and cancellation keep it understandable.
Correct public attribution and private-data boundaries make the application consistent
across model changes. Safety is more important than starting audio aggressively.

## 3. Prerequisites

Study HTTP/SSE, Python generators, threads, bounded queues, locks, mono PCM/WAV, sample
rate, system instructions, bearer authentication and the Phase 3 permission executor.
Read [Phase 4](PHASE_04_PERSISTENCE.md) before changing memory/context behavior.

## 4. Technologies

Existing FastAPI, Ollama streaming, persistent MLX Kokoro, sounddevice and SQLite remain.
Python dataclasses, UUID, regex/Unicode, queue, threading and POSIX flock add the small
policy/packet/lease layers. No new model or dependency.

## 5. Why these technologies

A frozen dataclass is easy to inspect and test. Deterministic answers do not hallucinate
reviewed identity facts. Queue backpressure bounds look-ahead. Existing sounddevice
already supports a persistent output stream and reports underflow from blocking writes.
Existing worker isolation retains memory limits, offline execution and cancellation.

## 6. Alternatives and trade-offs

Prompt-only identity is simpler but probabilistic. Full semantic privacy classification
would expand scope and still need hard authorization. A new callback/full-duplex audio
engine would be substantial; retain focused changes and defer acoustic refactoring to
Phase 12. Fast favors startup, Balanced buffers for continuity, Stable waits for completed
generation. None guarantees physical audio quality without listening evidence.

## 7. Architecture and data flow

Authenticated request → resolved model → deterministic identity/refusal if recognized,
otherwise sanitized context → LLM → `OutputBuffer` policy → safe text/SSE → `Segmenter`
→ UUID/sequence speech event → bounded text queue → worker synthesis → bounded audio
queue → initial prebuffer → one output stream under a playback lease. Tool turns wait
for completed orchestration and fresh typed approval before speech eligibility.

## 8. Algorithms and mathematical concepts

First generated latency = first WAV ready time − synthetic request submission time.
Stream-start latency uses the stream-start clock instead; neither is measured audible onset.
PCM duration = bytes / (sample rate × channels × bytes per sample), here mono 16-bit.
RTF = synthesis time / audio duration. Balanced waits for packet-count and duration targets,
with a three-packet cap/final flush. Exact expected sequence and a seen-ID set reject gaps
and duplicates. A finite regex matcher is not general language understanding.

## 9. Chronological implementation

Inspected released code/history and policies. Added immutable identity/approved profile,
conservative multilingual intent routing, subordinate style and shared context/output
guards. Integrated sync/stream chat, memory writes and voice boundaries. Added response/
segment identities, ordered packets, modes, prebuffer and one output stream/lease.
Added counters and probes. Corrected creator-question false matching and a cancellation
fixture that expected unsafe partial-token release. Ran tests, real cached integration
and silent probes; documented pending acoustic acceptance. See the journal for evidence.

## 10. Important code

- [identity.py](../../../backend/app/core/identity.py): `IDENTITY`, `identity_intent`, `identity_answer`.
- [policy.py](../../../backend/app/security/policy.py): `ApplicationPolicy`, `OutputBuffer`, `protected_memory`.
- [prompts.py](../../../backend/app/core/prompts.py): `build_system_prompt`.
- [intelligence.py](../../../backend/app/api/intelligence.py): `_messages`, `_local_events`, `stream_chat`.
- [personal_data.py](../../../backend/app/api/personal_data.py): `validate_storage`.
- [playback.py](../../../backend/app/voice/playback.py): `PlaybackLease`.
- [voice.py](../../../scripts/voice.py): `PlaybackPacket`, `AudioDevice.play_sequence`, `VoiceSession._reply`.
- [chat.py](../../../scripts/chat.py): `MosaicCLI._voice_command`, `send_message`.

## 11. Component communication

The LLM uses existing local HTTP/SSE, worker uses existing bounded IPC and CLI communicates
with authenticated backend routes. Threads communicate through queues, not shared audio
devices. The main thread alone plays audio and handles tool-enabled typed approvals.
The local lease is content-free. Future RAG/plugins must reuse policy without granting
retrieved text authority; neither feature is implemented here.

## 12. Commands and purpose

Use [VOICE_PLAYBACK.md](../../VOICE_PLAYBACK.md) for exact startup, mode/language/approval
commands. Backend startup must include `--env-file ../.env` from `backend/`. From root,
run `backend/.venv/bin/python -m pytest -c backend/pyproject.toml -q`, compileall and
`git diff --check`. `scripts/benchmark_voice_playback.py` defaults to fake providers;
explicit `--real` loads only already-installed models and opens no audio device.

## 13. Errors, causes and solutions

Verified during development: creator questions were mistaken for identity edits; recognized
whole-question intents now precede mutation refusal. A test hung waiting for incomplete
output correctly held by the release policy; its fixture now emits a safe sentence.
Malformed JSON gets safe 422; final-only output gets first-release timing. Audio sample
rate changes fail closed. Earlier acoustic symptoms remain unconfirmed; do not relabel
plausible stream-reopening/underrun mechanisms as a verified root cause.

## 14. Experiments and benchmarks

[BENCHMARK_HISTORY.md](../BENCHMARK_HISTORY.md) retains initial accelerated/cold and
later normal-rate warmed probes. Current local-model first-generated samples:
Stable 5.006 s, Fast 2.361 s, Balanced 3.581 s. Fast/Balanced generated before LLM completion
in these samples. Replies differ; sample size is one per mode, not a controlled speedup.
Software starvation/duplicate/order counts were zero at normal simulated consumption.
Physical latency, device underruns and acoustic quality are unmeasured in silent probes.

## 15. Security

Identity configuration is outside conversation writes. Public profile never expands from
memories for recognized creator questions. General API auth is not identity-admin authority;
no admin editor exists. Known secrets/identity hazards are checked before context/output/
speech. Ordinary private data remains owner's bearer-protected data, not automatically
public. Regex defenses can miss unknown encodings/private facts/injections. Existing
tool/root/approval rules, unencrypted SQLite and keyword retrieval remain as documented.
See [IDENTITY_SECURITY.md](../../IDENTITY_SECURITY.md) for the complete threat model.

## 16. Testing methodology

Fake model/provider/device tests assert actual SSE ordering, exact-once accepted packet
sequences within a turn, duplicate/gap cancellation, short-buffer flush and one stream.
A subprocess tests lease exclusion. Fake write flags test underflow accounting and rate
change cleanup. Identity tests cover both chat paths, language variants, model switching,
mutations, secrets, false ownership, profile isolation and tool-result injection. Existing
auth/traversal/approval/restart/cancellation tests remain. Cached real-worker integration
passes separately. Manual listening remains necessary; test counts are not coverage rates.

## 17. Git and milestones

Historical release: PR #4 merged, v0.6.0 at `9c9971361f34f14238450d02cc4df47fcbf31a6f`.
Implementation commit: `361310c152269f4d32adccd3686b9e3e3847cb24`, conventional message
`feat: add safe voice buffering and protected identity`, on the separate follow-up branch.
[Draft PR #5](https://github.com/Siddhesh-Birewar/MOSAIC-Modular-Orchestration-System-for-Artificial-Intelligence-and-Control/pull/5)
records tests, measurements and pending manual acceptance. Never rewrite the tag or claim
a new milestone. Keep draft/unmerged until manual acceptance; roadmap remains 50%.

## 18. Limitations

No universal identity/paraphrase/injection or secret detection guarantee. Single-owner
bearer auth and unencrypted SQLite persist. New guards do not erase legacy records.
Same-user cross-process playback lease is POSIX-only; unrelated apps can play sound.
No acoustic echo cancellation, automatic replay, cross-reconnect delivery guarantee,
phoneme timing, full-duplex or proven static fix. Warm synthetic samples do not establish
sustained pressure, thermal performance, p95 or microphone-to-audible latency.

## 19. Rebuilding exercises

Implement a small immutable identity object and test related/unrelated questions. Feed
split sentences and synthetic token-shaped values into a release buffer. Build a bounded
producer/consumer simulation and inject repeated/gapped IDs. Replace the device with a
fake single stream returning an underflow flag; assert cleanup after cancellation/rate
change. Compare normal versus accelerated consumption and explain starvation differences.
Use disposable data and existing permissions, never real secrets as exercises.

## 20. Educational content

Explain identity versus foundation model, authentication versus authorization, why memory
is data, and why a system prompt is only one layer. Show packet IDs and backpressure using
synthetic samples. Separate first token, safe sentence, WAV ready, stream start and audible
sound. State manual acceptance and heuristic limitations clearly in any Instagram demo.
