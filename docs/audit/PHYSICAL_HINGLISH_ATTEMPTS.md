# Hinglish physical attempts — recognition failures and unresolved repair

2026-12-04; application source remains unchanged from 923242c. These are
**two separate owner-reported attempts**, not agent microphone/model reruns.
Reference: **CPU और RAM का difference आसान भाषा में समझाओ।**
UAT-06 remains OPEN; neither recognition attempt passed. PR #10 draft,
Phase 11 NO-GO. No remediation or configuration change was started.

## Attempt 1 — inaccurate preview rejected

Actual: **सिप्यो और रेम का दिखरन्स आसान भाशा में समजाव**

Recognition and technical-term preservation: **FAIL**. Hindi spelling was also
inaccurate. The owner rejected the preview and confirmed return to idle. Record
preview rejection/idle as successful for this attempt only. Response generation,
correction and playback quality were **NOT REACHED**; they are not a speech-quality
failure or a playback PASS. Do not transfer this idle result to attempt 2.

## Attempt 2 — STT failed; playback completed; spoken Hindi, not Hinglish

Actual: **सी पी उ और राम कर दिफ्रन्स आसन भाशा में समजाओ**

Recognition and technical-term preservation: **FAIL**, despite owner acceptance.
Hindi spelling was inaccurate. The owner reports a technically correct but
lengthy, predominantly Hindi response. The exact full answer and its word/sentence
count were not supplied; do not invent a quantitative verbosity benchmark or
classify final code-switch composition from that summary alone.

The CLI displayed **“Voice language mismatch: response-only correction attempted;
tools are not repeated.”** Final correction outcome, final Hinglish compliance,
and audible quality were initially unverified. The latest owner confirmation
establishes final spoken **Hindi, not Hinglish**, so spoken Hinglish compliance
fails; physical acoustic quality remains unverified. In the completion update,
playback finished and returned idle, with capture reaped and both releasing flags
false. That resolves completion/recovery for this attempt, not corrected-language
or acoustic-quality acceptance. See the measured follow-up below; no new attempt
or inference replay was required.

## Source inspection — verified path versus causal hypothesis

[VoiceSession.once](../../scripts/voice.py) maps selected hinglish to the
transcription query language **hi**. [WhisperCpp.transcribe](../../backend/app/voice/providers.py)
accepts auto/en/hi and sends the selected value as **-l hi**, with no translation
flag. This is the current adapter contract, not proof that mixed-language speech
is unsupported or that this parameter caused the observed mistakes.

**Hypothesis only:** Hindi pinning may affect English acronym/spelling preservation.
No same-audio comparison with auto/other eligible modes was performed. The
original input audio was not retained by MOSAIC; model limitations, pronunciation,
capture conditions and decoding remain possible contributors. Do not declare
mapping the root cause, switch to English/auto, change parameters, download or
replace Small, or silently normalize ambiguous terms into an apparent STT PASS.

The response path is distinct: `VoiceSession._reply` sends voice_language from
self.language, so it remains **hinglish**, not hi. Backend
[stream_chat](../../backend/app/api/intelligence.py) uses explicit selection and
[voice_instruction](../../backend/app/voice/language.py) requests Devanagari Hindi
mixed with English technical vocabulary, preserving terms, and concision by
default. The mapping does not by itself show that the LLM was told Hindi-only.

## Warning and validation scope

`stream_chat.speech_events` classifies each speech segment; a mismatch starts
buffering the unspoken tail. It emits voice_warning **before** awaiting
[repair_response](../../backend/app/voice/response.py). The CLI translates the
warning into the quoted message. The rewrite can return no result, including
before model dispatch when input/budget checks fail, or end in a safe notice.
Therefore the warning is evidence of entering recovery, **not successful repair**.

The rewrite uses tools=[], bounded time/text and no conversation mutation;
those source safeguards are retained, not newly verified physical action
outcomes. Original response history is appended before speech repair, so history
alone cannot establish what final corrected speech the owner actually heard.
Done repair-attempt/time metrics, if later supplied, still would not prove sound
quality or human heard onset.

Three pure predicate observations, with no network/model/hardware calls:
Devanagari-only text is accepted for selected hinglish; a Latin-only technical
fixture returns script_mismatch; mixed Devanagari/Latin is accepted. Explicit
resolve_language remains hinglish in all three. Segment source_has_devanagari can
exempt a technical chunk's script mismatch. The current predicate does not measure
word accuracy, acronym preservation, required technical vocabulary or concise
style. A Hindi-heavy summary alone cannot explain the exact warning-triggering
segment. Latin-only segments or unsupported characters are candidate paths;
the actual triggering segment was not provided, so its cause is unconfirmed.

Concision is requested in system instructions, not established by a dedicated
voice word/sentence budget in the inspected plain-voice path. Safety text/segment
bounds are not a brevity guarantee. These findings inform later investigation;
no guard, generation budget or prompt was changed.

## Consolidated findings only — implementation deferred

- **UAT-06:** two failed Hinglish previews, including rejected and accepted paths.
  Preserve recognition failures separately from downstream inference success.
- **Terminology preservation:** English technical labels CPU/RAM and mixed
  vocabulary were not accurate. Investigate mapping/decoding/capture only with
  controlled, authorized evidence, without reference-answer prompt leakage.
- **UAT-02 response consistency:** owner observed Hindi-heavy text and a repair
  warning; final correction and final mixed-language compliance are unverified.
- **UAT-05 voice brevity:** owner reports a lengthy answer. Future work must balance
  concise speech with accurate teaching, requested detail and truthful tool receipts.

[Consolidated source targets and proposed checks](REMEDIATION_PLAN.md#current-physical-voice-findings--consolidation-only).
No fixes, model loads/downloads/replacements, decoder/endpoint changes, service
restarts or regression suites occurred. Only source inspection and three pure
predicate observations were executed. UAT-07 Hindi STT, Hindi acoustic quality,
OBS-03 and independent human audible timing stay open. English functional PASS
is preserved. [Separate structured attempts and provenance](physical_hinglish_attempts_owner_results.json).

## Attempt 2 completion update — one event, no recognition PASS

The owner supplied the same completion block twice; it is recorded once, not as
attempt 3. Speaking completed and idle recovery is owner-confirmed. Hinglish STT
and term preservation remain FAIL. One language repair attempt took **20.032484 s**;
the owner subsequently confirmed the spoken result was **Hindi, not Hinglish**.
Hinglish language compliance therefore fails. Exact internal repair return/notice
mechanism is unknown; acoustic quality and independent heard onset are unverified.

Owner diagnostics: transcription **0.915719 s**, endpoint **2.132874 s**; software
playback start **64.910059 s**, response **153.061370 s**, reported end-to-end
**159.064868 s**; first answer/safe token **20.209640/55.597169 s**. LLM total
**49.547881 s**, model load **8.069940 s**, output **388 tokens**. Kokoro init
**7.789479 s**, synthesis pipeline **21.287211 s**, audio **93.375 s**, played
segments **10**, device underruns **4**. No fallback, clipping, duplicates or
sequence errors; capture reaped true and capture/transport releasing false.
These overlapping stage clocks are not added together. Software playback start
is not independently measured heard onset; that remains unmeasured.

Consolidate excessive spoken length, repair delay and device underruns as P1
usability/resource findings. An underrun counter alone does not establish what
was heard or its cause. This completed case does not close endpoint-shutdown
cancellation or broader crash/recovery gates. No model comparison or tuning was
performed. The owner's revised MVP priority sequence is proposed in
[the roadmap](../ROADMAP.md#proposed-mvp-development-sequence--planning-only);
no implementation begins during this strategy assessment. Mandatory release
gates remain, PR #10 draft, Phase 11 NO-GO.
