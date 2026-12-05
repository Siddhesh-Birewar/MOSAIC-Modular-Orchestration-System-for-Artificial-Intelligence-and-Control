# First physical English Capture — lifecycle PASS, recognition OPEN

**Owner-reported physical result**, followed by a content-free private-journal
inspection on 2026-12-05. No personal transcript/audio, session UUID, fixture path
or source digest is copied into this repository. No physical test was rerun.

- Recording: **122.2 seconds**, **17 chunks**, 1,955,200 captured/transcribed frames,
  no pending work, completed state and worker reaped. Lifecycle/frame coverage PASS.
- Pause state acknowledged at **63.645649 s**; resuming at **94.980382 s** and new
  recording epoch acknowledged at **95.076205 s**. The paused→recording state
  interval is **31.430556 s**. Media frames are contiguous across epochs, while
  captured wall intervals have a **31.553347 s** gap. No chunk spans recording epochs.
  This confirms the recorded pause/resume lifecycle and exclusion of the pause
  interval from media frames. The owner reports the specified paused sentence is absent.
- Owner reports technical terms largely recognizable, final number 42 correct and
  both genuine repeated test phrases present. These are observations, not general
  STT accuracy PASS. Occasional technical-word substitution, page-count/unit
  substitution, and absent opening test phrase remain recognition findings.
- Every raw chunk has only **one coarse timestamp segment**. Adjacent same-epoch
  windows overlap by 8,000 frames (0.5 s), but repeated words cannot be placed within
  that small interval from coarse segment times. No claim that all apparent
  repetitions are overlap, and no fuzzy deletion. Core removed zero prefix segments.
- First and last chunks are recorded as non-speech annotations; the owner observed
  trailing BLANK_AUDIO. They remain in raw evidence. Their removal from a separate
  reading view is explicitly accounted for, not a claim the opening was recognized.

**Open:** linguistic completeness against original speech; number/term recognition;
opening omission; boundary repetition attribution; cancellation/interruption and
crash recovery; sustained microphone/resource testing; all prior mandatory release
gates. No acoustic or latency measurement is inferred. PR #10/#11 draft, Phase 11 NO-GO.

## Processing increment — isolated verification

A private derivative bundle was created locally: **15 meaningful blocks + 2 annotation
references**. Source-ID coverage and conservative word-preservation checks passed;
raw bytes were verified unchanged. This covers saved transcript checkpoints only,
not missed speech. No personal text is present in this report.

Resource-admitted local formatting was attempted once through the new in-process
disposable backend and stopped at **resource_memory_budget**, with zero reservations
and released inference lock. No model load, fallback, retry or shared service change.
The deterministic cleaned/structured notes remain available; grammar intelligence
is deferred. Personal Markdown/JSON derivatives remain private and Git-ignored.
