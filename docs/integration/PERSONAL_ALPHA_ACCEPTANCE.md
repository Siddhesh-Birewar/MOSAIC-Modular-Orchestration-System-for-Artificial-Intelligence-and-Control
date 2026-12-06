# Personal alpha — owner acceptance checklist

**Status:** pending. Run only from the isolated `integration/mosaic-personal-alpha`
checkout after reviewing the [candidate record](PERSONAL_ALPHA_CANDIDATE.md).
The agent has not initiated inference, accessed owner records, installed Rust or
used physical audio. Stop after any admission deferral; do not lower the 3072 MiB
Qwen3 1.7B model estimate, 512 MiB request allowance or 4096 MiB host reserve.

1. **Actual local chat:** Owner starts the existing bounded I02 owner runner with
   `--serve --model qwen3:1.7b` from this checkout, follows its fresh private-chat
   unlock prompt and opens its printed loopback URL. Confirm contract 1.0.3,
   authentication, selected model and an admitted request. The runner does not
   trigger inference until the owner submits a prompt. See [I02 instructions](I02_CHAT.md).
2. **Streaming and history:** Submit once: `Reply with exactly I02 OK.` Observe
   progressive visible text, Thinking/Responding, a completed canonical user and
   assistant turn, and the same history after reopening. Imperfect wording is a
   quality result, not a transport failure. Record deferral or cancellation without
   sharing private text or credentials. Do not automatically retry.
3. **Ordinary private productivity:** In a separate owner-controlled, disposable
   local-data session, configure a distinct 32+ character
   `MOSAIC_PRODUCTIVITY_UNLOCK` for the matching frontend process. Unlock the I05
   private collection separately. Create and edit a disposable note, check keyword
   search/revisions/export, create and complete a manual task, and verify explicit
   memory deletion confirmation. Review backend records and then remove only that
   disposable test data. Do not use real owner notes for the first acceptance.
4. **Native WebView:** Rust is now installed and the isolated
   [Tauri feasibility spike](../spikes/I11_PERSONAL_ALPHA_NATIVE.md) rendered the
   disposable frontend. Review its captured native visuals and unresolved
   minimized CPU/performance findings. Runtime origin denial, reduced motion,
   app-owned process cleanup and persisted screenshots remain open; this is not
   production native acceptance.
5. **Rendering performance:** Compare the same viewport/display scale, graphics
   settings and idle/animated conditions in browser and WebView. Record frame
   timing, CPU, host available memory and pressure separately; do not add process
   RSS and GPU figures to unified-memory totals. Do not claim a native advantage
   from a single run.
6. **Voice and Capture:** Only after I02 and security acceptance, separately
   authorize physical microphone, playback and recording tests. I03 Speaking must
   follow actual playback-start; I04 Capture must retain raw/cleaned transcript,
   provenance, cancellation and review/approval boundaries. Fixture passes are not
   physical acceptance.

Keep main and draft PRs #10/#11 unchanged until each gate is reviewed. No release
tag or production claim follows from this candidate.
