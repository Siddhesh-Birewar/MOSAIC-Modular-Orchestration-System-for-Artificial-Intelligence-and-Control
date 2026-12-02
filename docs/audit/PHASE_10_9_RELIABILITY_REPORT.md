# Phase 10.9 voice and tool reliability

Starting application revision: `b62578b`. Branch: `audit/pre-phase-11-system-security`.
PR #10 stays draft. Phase 11 remains NO-GO. This is unreleased work.

## A. Owner evidence

The owner confirmed listening cancellation: capture state stopped, outcome
cancelled, escalation none, worker reaped true and capture releasing false.
The 2.563449-second metric measures the entire capture session, not cancellation
latency. A subsequent capture and multiple further captures completed without
native freezing. Ctrl+C during speech stopped playback and restored text.
Endpoint-shutdown cancellation still needs physical verification; UAT-10
remains OWNER_ACCEPTANCE_PENDING.

Individual English and Hindi recognition/response samples passed. Hindi static
was absent in the successful sample. Approximate audible onset was 6–8 seconds
English and 4–5 seconds Hindi. Hinglish intent survived recognition but English
technical terms became misspelled Devanagari, and the response was mostly Hindi.
Auto correctly switched English to Hindi within one conversation. Transcript
rejection worked. These are individual observations, not accuracy benchmarks.

A compound Calculator request produced a promise without a tool or approval.
A subsequent simple request selected `applications_launch`, requested fresh
approval and reported dispatch truthfully; actual Calculator opening was not
independently confirmed. A separate voice action was rejected once and the
assistant reported rejection without asking again.

Music was disabled by default. The owner enabled it, then approved two direct
`music_play_pause` calls and physically confirmed pause and resume. A voice
request during music produced a non-speech Music annotation. A quiet correctly
recognized resume request failed without visible approval; the exact cause is
unknown. Direct rejection was recorded, but continued physical playback after
rejection was not explicitly confirmed. The owner disabled the plugin afterward.
No physical application or Music operation is authorized unattended.

## Owner timing evidence (not comparable trials)

Fast: STT 0.924475 s, endpoint wait 2.134771 s, model load 0.013042 s,
first LLM chunk 3.059941 s, first answer token 8.293746 s, playback start
9.787152 s, capture completion to playback 7.652387 s, generated audio
33.1 s, first buffered audio duration 11.075 s, end-to-end 43.076698 s.

Balanced: STT 0.61636 s, endpoint wait 2.135493 s, model load 10.397282 s,
first LLM chunk 13.910733 s, first answer token 27.229321 s, playback start
32.360555 s, capture completion to playback 30.225064 s, Kokoro initialization
approximately 4.025619 s, generated audio 24.5 s, first buffered audio duration
15.9 s, end-to-end 57.107451 s. The owner's estimated heard delay of 8–9 s
used an unsynchronized reference point. Both modes reported zero duplicates,
sequence errors, underruns and buffer starvations. No relative mode speed claim
is justified by these different load and confirmation conditions.

## Package tracking

- A: owner evidence recorded; endpoint shutdown remains pending.
- B: tool failure investigation and scoped corrections pending.
- C: UAT-14 background audio investigation pending.
- D: controlled software timing and clock clarification pending.
- E: command input reproduction pending.
- F: recognition versus response vocabulary review pending.
- G: playback native lifecycle review pending.
- H: remaining safe acceptance coverage review pending.
