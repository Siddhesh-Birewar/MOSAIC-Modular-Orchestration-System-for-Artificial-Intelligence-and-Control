# Acceptance performance baseline

Per-request software elapsed times appear in [live_acceptance.md](live_acceptance.md).
They include local HTTP round trips on a warm, already running backend. The
synthetic fixture is small and these values cannot predict general workload or
physical audible onset. Existing project measurements from the owner's acceptance
brief are initial indexing 1.017 seconds, unchanged refresh 97.28 milliseconds,
exact symbol lookup 3.59 milliseconds, and project-aware answer 17.09 seconds.
Those measurements were reported before this run and were not remeasured here.

No microphone, speaker, cold model load, battery or sleep/resume benchmark was
collected in this session. The current live runner records each checked API
operation's duration and only labels local-model requests when explicitly enabled.
