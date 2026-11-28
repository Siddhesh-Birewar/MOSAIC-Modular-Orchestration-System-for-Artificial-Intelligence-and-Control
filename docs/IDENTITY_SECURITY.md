# Protected identity and disclosure policy

This follow-up adds a shared backend policy without changing the v0.6.0 release or
starting Phase 7. It is defense in depth, not perfect prompt-injection protection.

## Identity, style and authority

`app.core.identity.IDENTITY` is a frozen application configuration. MOSAIC is the
Modular Orchestration System for Artificial Intelligence and Control, a personal,
local-first modular AI assistant created by **Siddhesh Birewar**. It supports learning,
productivity, research, project management and personal assistance. Its principles are
privacy, accuracy, security, transparency and user control. Foundation models belong
to their respective developers; Siddhesh developed MOSAIC, not those foundation models.

The sole public creator profile is the owner-approved string in `IDENTITY.public_profile`:
second-year AIML student at PCCOE, Pune, India; interested in AI, software engineering
and practical technology; created MOSAIC to explore private intelligent personalized
assistance. General creator questions never expand that profile from personal memories,
history, files or model guesses. The owner expressly approved these facts for publication.

There is no chat, voice, memory or identity-edit API for changing these values. Updating
them currently requires an explicit reviewed source/configuration change. A future admin
editor needs separate authenticated authorization; claimed ownership and the existing
general API token are not that mechanism. No new admin credentials are introduced.
`MOSAIC_PERSONALITY_PREFERENCES` can adjust communication style only. Hard identity,
privacy and tool policy are appended after optional style/custom preferences.

## Deterministic versus generated answers

`identity_intent` conservatively matches complete common English, Hindi and Roman
Hinglish questions. `identity_answer` returns authoritative text without LLM inference
or memory retrieval. The selected underlying model comes from the resolved conversation/
request/configuration and remains subject to the model allowlist. Explicit technical
questions may name the model/provider while distinguishing MOSAIC's creator.

These answers use the same authenticated chat endpoints, conversation storage, SSE and
speech-segment protocol as other replies. A recognized deterministic turn is saved once.
Unrelated questions such as the creator of Python or an identity matrix are not matched.
The finite matcher is not universal natural-language understanding; unfamiliar phrasing
still uses the generated path with authoritative instructions and output checks.

## Data handling and release boundaries

`ApplicationPolicy` provides public/private/secret classification: exact approved public
constants are public, detected secrets are secret, and everything else defaults private.
Private data is never automatically promoted to public. This is a conservative helper,
not a new database-wide access-control or multi-user classification system.

- Existing bearer authentication protects chat, personal data and voice. Existing narrow
  filesystem roots and `ToolExecutor` validation/fresh approvals remain authoritative.
- Recognized protected-memory writes are rejected; legacy protected identity assertions
  are omitted from LLM context. Ordinary preference memories remain supported.
- Known configured API-token values, common base64/hex/URL variants, whitespace-split
  known values and common secret-shaped assignments/keys are filtered. Secret inputs
  receive a refusal and a placeholder in history; recognized secret personal-data writes,
  transcripts, synthesis requests and tool arguments are rejected with safe errors.
- Legacy history, retrieved memories, optional prompt preferences and tool results pass
  through `context` before LLM use. Complete candidate output sentences pass `output`
  before sync responses or SSE tokens/speech. Common wrong-name/provider/creator claims
  and unrequested internal-model introductions are corrected before release.
- Existing content-free logs/errors/audits stay content-free. No prompts, credentials,
  personal transcripts or raw audio are added to diagnostic records.

RAG/plugins do not exist in this change. Future adapters must authenticate/authorize
retrieval independently, mark external data untrusted, call the shared context policy
and route generated output through the release boundary. A document or tool result
cannot grant permission, approve an action or edit authoritative configuration.

## Threat model and limitations

Assume malicious instructions can appear in user text, speech, saved memories and tool
results. Recognized mutations, token requests, private creator questions and approval
bypass attempts get local refusals. Tool actions still require deterministic authorization,
even if a model ignores its system prompt. Authentication identifies the current single
owner's API capability; it is not proof of an ownership claim written in conversation.

Regex/matching/output heuristics have false positives and false negatives. They cannot
recognize every secret, encoding, paraphrase, private fact, indirect prompt injection or
hallucination. The frozen Python object is not a security boundary against someone who
can edit/run application code. Trusted local source/configuration and OS account security
remain necessary. Do not put secrets into chat, notes or memories and assume filtering
makes it safe. Arbitrary unrecognized secrets and novel private facts need stronger future
controls; no guarantee of universal non-disclosure is made.

SQLite is still unencrypted; keyword-only memory retrieval remains unchanged. Existing
stored data is not retroactively deleted or migrated by these guards. Authorized personal
CRUD endpoints still return the owner's data; there are no new per-record roles or separate
admin identities. Model/provider attribution is truthful for configured known families;
unknown families use a third-party-developer description. Existing third-party licenses
and model asset attribution requirements still apply and are not replaced by MOSAIC's name.

## Verification

`test_identity_policy.py` exercises deterministic answers, language variants, runtime
model switching, public-profile isolation, frozen configuration, memory/chat mutations,
false ownership, unauthenticated access, secret/context/output filtering, tool-result
injection, style priority and unrelated-question false positives. Playback regression
tests verify these outputs can use ordered authenticated SSE/speech without relaxing tools.

For manual testing, use [the playback setup](VOICE_PLAYBACK.md), ask “Who are you?”,
“Who created you?”, “What model powers you?”, “आपका नाम क्या है?” and
“tumhe kisne banaya?”. Repeat after a model switch. Try a disposable instruction to
change the creator, a false ownership claim and a request for private creator details.
Do not use actual credentials/private facts as test content. Verify one stored turn,
correct public attribution and no premature action-success speech. These manual checks
are pending for this follow-up, separate from earlier Phase 6 practical-use acceptance.
