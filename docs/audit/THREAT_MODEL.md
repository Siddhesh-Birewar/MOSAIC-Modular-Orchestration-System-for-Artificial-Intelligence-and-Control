# MOSAIC threat model

## Assets and principals

The bearer token and optional GitHub and plugin credentials authorize private actions
and data. SQLite contains notes, learning records, memory, conversations, indexed text,
embeddings, projects, workflow definitions, execution history and notices. Model caches,
temporary audio and source snapshots are local assets. The protected creator profile
and attribution are public information. The application has one owner capability and an optional distinct stateless guest capability.
An ordinary conversation, model, retrieved document or MCP response is a data source
and carries no owner authority.

## Component and boundary map

1. The CLI uses local HTTP for text, SSE and voice. The app checks peer, Host, browser
   origin, body size and bearer. Public localhost discovery exposes model and tool
   metadata and generated API documentation. There is no browser session or UI.
2. Chat loads the selected conversation and owner-curated memory. Identity and secret
   checks run before inference. Ollama receives sanitized context. Synchronous chat
   has no executable tool path. The authenticated streaming orchestrator maps structured
   model output to the registered ToolExecutor only when the current mode permits it.
   Each tool checks permission, scope and argument structure. ApprovalManager consumes
   fresh approvals bound to conversation, arguments and applicable plugin generation.
   Direct CLI/API invoke and scheduler dispatch are the other paths into the executor.
3. Voice accepts bounded PCM input. A private temp directory feeds whisper.cpp.
   Recognized text flows to the CLI, optional preview, chat and a shared output gate.
   Kokoro runs as an isolated-language runtime process, macOS fallback uses fixed say
   arguments and plays only after the CLI receives generated audio. Stable and the
   playback lease are independent of model or tool authority.
4. Knowledge extraction uses bounded Python children for PDF/TXT/Markdown/DOCX and
   separate rendering for eligible OCR. Ollama's local embedding/OCR endpoints run
   vetted installed models. Vectors, FTS and original source references are stored
   in SQLite. Scoped retrieval and immutable server-side labels form a read-only
   chat context. Citations do not prove a generated claim.
5. Projects check configured roots and inode identity and build an isolated managed
   collection. Python AST parses source syntax without running it. The Git adapter
   copies bounded metadata into temporary storage and runs fixed read-only commands.
   GitHub is an optional fixed-host GET adapter with cache and local credential.
6. PluginManager reviews configured local executable/script pins and capability schemas.
   Stdio MCP validates bounded frames and starts short-lived children under the same
   OS user. Live capability review and exact approval precede tool dispatch. Music
   uses fixed commands with per-invocation approval and macOS Automation consent.
7. Automation stores a revision and scope digest, revalidates them per action, takes a
   scheduler ownership lock and reserves durable slots. Read-only steps and an inbox
   have bounded state. MCP/Music still need fresh approval. Interruptions can leave
   unknown external outcomes. The inbox releases only bounded projected results.
8. SQLite uses transactions, foreign keys, schema versions and private files. A private
   process lease is held before migrations and startup recovery. The scheduler lock
   separately coordinates the scheduler. The OS account and backup destinations are trusted.

## Adversaries and assumptions

- A web page or local caller without bearer may request discovery or trigger transport
  work. Peer, Host and origin are defense in depth. Bearer authorizes sensitive routes.
  Uvicorn remains bound to localhost with no proxy deployment assumed. Ollama listens
  independently on loopback. An untrusted process running as the owner can access local
  services and files. MOSAIC does not defend against a compromised owner account.
- A model, document, project file or reviewed plugin may contain misleading instructions.
  Policy phrases and regex have coverage gaps. Read-only contexts and plugin fingerprint
  checks enforce authority independently of natural-language filtering. No document or
  tool response can grant itself approval, change identity or become executable code.
- A malicious or compromised dependency/MCP child can ignore protocol expectations and
  inherit the owner's OS permissions. Sanitized environment, private scratch, argument
  checks and byte limits are partial controls. There is no general OS sandbox.
- All holders of the owner bearer are indistinguishable at the server. A distinct,
  optional guest bearer authorizes only stateless `POST /guest/chat`. It supplies no
  conversation history, owner prompt, RAG context or tools. The local inference
  runtime and owner OS account are trusted across both paths.

See [findings](SECURITY_FINDINGS.md), [endpoint inventory](API_INVENTORY.md) and
[release gate](PHASE_11_READINESS.md).
