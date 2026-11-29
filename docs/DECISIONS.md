# Architecture decisions

- **Modular monolith:** one Python/FastAPI backend with clear modules avoids distributed complexity while preserving extension points.
- **Local Ollama HTTP adapter:** isolates runtime API details and keeps inference local; URL and model are configurable.
- **SQLite planned, not yet added:** suitable for local persistence, but Phase 1 has no data model or migration needs.
- **Independent frontend:** React/TypeScript and eventual Tauri client communicate through the API rather than importing backend code.
- **Permission gate before tools:** integrations must validate and authorize every action; unrestricted shell execution is excluded.
- **Environment config and private logs:** avoids hard-coded machine-specific settings and prevents user content from entering logs.
- **In-memory conversations in Phase 2:** provides multi-turn and isolated contexts without prematurely introducing persistence; SQLite remains Phase 4.
- **Bounded prompt context:** configurable message count limits prompt growth while always prepending MOSAIC system instructions.
- **SSE plus Ollama stream adapter:** forwards answer content progressively while omitting model reasoning fields; cancellation closes the HTTP stream.
- **Serialized model activation:** inference and unload operations share a process lock, and another loaded model is unloaded before switching to limit unified-memory pressure.
- **Opt-in benchmark:** the script reports timing and token metrics only; it is never invoked by startup or tests.
- **Bearer token for local actions:** authenticated action endpoints avoid treating loopback binding as authorization. Tools are omitted from model requests unless a valid CLI token is present; the token never enters model context.
- **No filesystem roots by default:** explicit narrow roots are required. Descriptor-based no-follow opens, sensitive-name denial, regular-file checks, and size limits provide defense in depth.
- **Application approval every time:** launches remain fixed to known application paths and cannot run until a short-lived, one-use, argument-bound user approval is consumed.
- **Bounded in-memory audit:** audit events contain outcome metadata only and use a fixed-size ring; durable audit storage requires a later privacy and retention decision.

- **Phase 5 deferred, Phase 6 accepted:** preserve phase numbering and frontend prototypes. Phase 6 closes at v0.6.0 after practical-use acceptance; Phase 7 branch preparation does not begin its implementation.
- **Local speech adapters:** Whisper.cpp for existing approved multilingual weights; installed macOS voices provide an initial TTS adapter without speech model downloads. Kokoro/IndicF5 evaluation is in VOICE.md.
- **Half-duplex voice and explicit activation:** capture never overlaps playback; `/voice on` explicitly enables repeated listening. Ctrl+C is the supported interruption path. All voice text passes through the existing authenticated conversation/tool pipeline and typed approval.

- **Persistent isolated neural worker:** retain the existing Python 3.12 MLX environment; private bounded pipes and a per-model file lock avoid an unauthenticated service or a model process per sentence. Enforce offline assets rather than completing a partially downloaded repository.
- **Explicit speech safety modes:** default tools-on waits for final orchestration; explicit tools-off mode permits sentence streaming. Failed tools produce deterministic noncompletion speech, and raw thinking/tool JSON never enters playback.
- **Reasoning controls from installed metadata:** validate low/medium/high against Ollama /api/show; default omits think. Avoid unreliable automatic reasoning/model switches.
- **Preserve actual cached precision:** BF16 in a repository label does not override F32 tensor metadata. Do not silently convert shared weights; report loaded dtypes and measured resource use.

- **Whisper Small and tools-on at closeout:** the same 9.495 s Hindi clip favored Small for retained language/intent despite slower execution and phonetic errors. Low reasoning and completed-orchestration playback are recommended; overlap artifacts remain unconfirmed Phase 12 work, not permanently fixed. See VOICE_CLOSEOUT.md.


## 2026-11-28 — post-release identity and playback follow-up

Keep v0.6.0 immutable and use a separate feature branch/draft PR. Use frozen identity
plus deterministic common answers instead of relying only on model instructions. Share
context/output policy while retaining deterministic tool authorization. Keep style separate
from identity. Reuse the persistent worker; add ordered bounded packets and one device
stream instead of replacing the audio engine. Stable stays default until physical manual
verification. See [learning decisions](learning/ARCHITECTURE_DECISIONS.md) for trade-offs.


## Phase 7 knowledge implementation — acceptance pending

Use SQLite plus bounded NumPy exact cosine batches and FTS5/RRF, without a vector server or native SQLite extension. Reuse installed Nomic/GLM-OCR; choose 500 estimated tokens/75 overlap as a measured starting point, not an optimum. Isolate parsers, retain extracted pages for reindex, and make all RAG turns hard read-only. Source metadata is validated independently of model claims; omitted inline labels are visibly distinguished from model citations. See [learning decisions](learning/ARCHITECTURE_DECISIONS.md).


## Phase 8 implementation — acceptance pending

Use AST syntax-only parsing, existing vector storage and atomically switched managed collections; record scoped owner facts separately. Use restricted clean Git snapshots instead of trusting repo config. Gate GitHub explicitly and retain a read-only provider interface; no MCP/Graphify/write tools. Project turns are hard read-only and tagged so unrelated context cannot reuse them. See learning decisions.
