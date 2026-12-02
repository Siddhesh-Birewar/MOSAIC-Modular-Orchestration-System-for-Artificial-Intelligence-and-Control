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
The current repeat returned guest HTTP 429 in 0.001 seconds and Project 1 keyword
retrieval timed out at 20.002 seconds. Ollama reported `gpt-oss:20b` resident.
These measurements characterize lock contention, not model generation speed.

The 2026-12-02 idle follow-up measured Project 1 keyword retrieval at 0.122
seconds and Project 2 indexing at 0.443 seconds, with eight cached embeddings
reused and none computed. Project 2 retrieval took 0.059 seconds keyword,
0.715 seconds semantic and 0.177 seconds hybrid. Its incremental add, edit,
rename and delete refreshes took 0.568, 0.503, 0.411 and 0.347 seconds.
The owner reported guest arithmetic at 9.272558 seconds after CLI termination.
Our separate private-note challenge took 10.787 seconds, while the final
strict runner repeated it in 3.589 seconds. These are warm local software
timings on a small synthetic fixture, without physical audio measurement.
