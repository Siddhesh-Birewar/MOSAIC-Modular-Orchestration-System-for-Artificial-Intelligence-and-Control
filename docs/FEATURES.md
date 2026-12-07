# Planned features

**Personal desktop requirement:** normal presentation uses a trusted app-owned local session with scoped authorization, never manual long per-workspace unlocks. Text/voice share canonical history; English speech stays Kokoro/Bella at default 1.0×. Technical diagnostics belong in Settings → Advanced, and disconnected features never impersonate owner data. `025faaf`/`7a13d49` implement this with disposable data; persistent owner storage, optional native lock and the remaining permissioned feature integrations stay gated.


**Current native status:** use the [49-feature integration inventory](integration/FEATURE_INVENTORY.md) and [traceability matrix](integration/FEATURE_TRACEABILITY_MATRIX.md). The paragraph below describes the original Phase 2 planning snapshot, not the current native alpha.

**Approved voice requirement:** local offline Kokoro `mlx-community/Kokoro-82M-bf16` through Apple MLX/Metal, English `af_bella`, Hindi/Hinglish `hf_alpha`, speed 1.0. The native English voice acceptance path must request Bella explicitly and never substitute macOS speech silently. macOS speech is an optional, explicitly selected provider. Physical Bella acceptance remains open; see the [I03 record](integration/I03_VOICE_PREPARATION.md).

The full product is a local-first personal assistant. Planned capabilities include local AI conversation and model switching; English, Hindi and Hinglish voice; chat history and personal memory; notes, notebooks and learning workspaces; progress, doubts, revision schedules and quizzes; document knowledge base and RAG with OCR; multiple independent software projects and GitHub context; permissioned macOS app/file automation; Apple Music; reminders, scheduling and daily briefings; native plugins and MCP servers; and a desktop dashboard for customization, permissions, and plugin management.

These are roadmap scope, not claims of current implementation. Phases 1 and 2 currently provide backend health, Ollama model discovery and control, single-turn and multi-turn chat, configurable assistant identity, in-memory conversation management, SSE responses, and inference metrics. Persistence, frontend, voice, and tool execution are not implemented.
