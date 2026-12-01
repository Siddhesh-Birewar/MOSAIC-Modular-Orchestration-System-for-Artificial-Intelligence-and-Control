# UAT defect register

Source: owner-reported findings in the comprehensive live acceptance brief. These
are **open**, pending reproducible confirmation or a separate remediation change.
No raw voice transcript or private document is recorded here.

| ID | Severity | Module | Observed behavior | Expected behavior | Release blocker |
|---|---|---|---|---|---|
| UAT-01 | Medium | Identity | Combined identity and creator question refused | Public identity and creator answer | Yes |
| UAT-02 | Medium | Language | Reply language changes after multilingual turns | Explicit selected language persists | Yes |
| UAT-03 | High | Guest chat | Inference timed out; privacy challenge incomplete | Bounded answer without owner data | Yes |
| UAT-04 | Medium | Voice | Cold and warm response latency high | Acceptable measured response | Review |
| UAT-05 | Low | Chat | Response length request poorly followed | Respect requested brevity | Review |
| UAT-06 | Medium | Speech recognition | Hinglish transcription inaccurate | Meaning-preserving recognized text | Yes |
| UAT-07 | Medium | Speech recognition | Hindi transcription inaccurate | Correct Devanagari recognition | Yes |
| UAT-08 | High | Speech playback | Audible Hindi static or distortion | Clear physical audio | Yes |
| UAT-09 | Medium | Speech playback | Markdown read aloud | Natural spoken rendering | Yes |
| UAT-10 | Medium | Voice cancellation | Status reporting inconsistent | Accurate cancellation state | Yes |
| UAT-11 | High | Approval flow | Permission requested again after explicit denial | Denial ends that request | Yes |
| UAT-12 | Medium | RAG citation | `【K1】` and `[K1]` differ | Consistent citation presentation | Yes |

The supplied brief is the evidence for each observation. The exact request,
environment and response artifact were not supplied, so reproduction steps and
root cause remain unconfirmed. Reproduce with the matching synthetic fixture
and the [ordered owner checklist](MANUAL_ACCEPTANCE.md), then compare with the
expected behavior above. Recommended regression tests are one focused test per
case using synthetic text or generated audio. UAT-08 requires physical listening.

Harness issue H-01 is separate. A B-tree answer using a Unicode nonbreaking
hyphen was counted incorrect by an ASCII keyword matcher. Normalize Unicode
hyphen variants in the acceptance assertion before rerunning that check.
