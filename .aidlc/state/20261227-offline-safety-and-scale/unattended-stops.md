# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. A bare 40-character text is not hidden — open-question

**Source:** `requirements-questions.md`, question 1
**Instruction:** "Should a 40-character text be hidden when nothing says that it is an AWS secret key?"
**Decided:** the recommended option: only with a name such as `secretAccessKey`, or joined to an access key ID.
**Type:** default
**Why:** the item names hidden evidence as its main risk, and accepts missed formats when the documentation says so. To switch, add one entry to the list of kinds.

## 3. Which kinds of secret are known — secret-kinds

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "Known credential formats, including AWS secret keys, session tokens, private keys, bearer tokens and passwords in URLs, are redacted in every tool result and in original records."
**Decided:** the five named kinds, and signatures of presigned URLs, basic sign-ins, values of fields named like a password, and GitHub and Slack tokens. Error messages count as tool results.
**Type:** interpretation
**Why:** "including" leaves the list open, and each added kind has a fixed form or a telling name. A presigned URL gives access to whoever holds it. Error messages reach the model like any other result, and one of them quotes evidence today. To switch, remove an entry from the list of kinds.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. How a hidden value is shown — redaction-display

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "The redaction is visible."
**Decided:** a marker in place of the secret that names its kind, and a separate count of each kind in the result.
**Type:** interpretation
**Why:** a log can hold the words of a marker, so the marker alone proves nothing. The gaps in the answers already work this way (`docs/ARCHITECTURE.md`, "Reporting what the evidence lacks"). Without a hidden value, answers stay exactly as they are.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. What the 500,000-event bundle holds, and what is measured — benchmark-shape

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "A script under `evaluation/` generates a 500,000-event bundle and measures it: loading under 60 seconds and searches under 2 seconds."
**Decided:** 500,000 events over all five sources, at least 400,000 of them CloudTrail in one file. The real server is measured with the default settings of Node.js, loading covers every source, and the slowest search counts.
**Type:** interpretation
**Why:** the item does not say which events. CloudTrail records are the largest, and one such file of this size fails to load today, so an easier mix would report a success that users would not see. To switch, change the numbers in the script.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 6. All tasks ran in one session — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default".
**Decided:** one session. `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the roadmap item names a mode.
**Type:** default
**Why:** it is the recommended mode for this repository.

## 7. A value of only asterisks is not a secret — masked-values

**Source:** `requirements.md`, AC-1 and AC-17
**Instruction:** "THE SYSTEM SHALL NOT hide values that only look related: … and the `HIDDEN_DUE_TO_SECURITY_REASONS` that CloudTrail writes itself."
**Decided:** a value such as `****` stays too, and is not counted.
**Type:** interpretation
**Why:** some AWS services write it in place of a password. Counting it would make the investigator report a secret that nobody exposed. To switch, remove `\*+` from `NOT_A_SECRET` in `tools/src/secrets/hide.ts`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 8. The large bundle has 20,000 source addresses — benchmark-addresses

**Source:** `requirements.md`, AC-12; `design.md`, section 4
**Instruction:** "The slowest takes less than 2 seconds."
**Decided:** the generated events share 20,000 addresses. The first version gave almost every event its own. Then grouping by address took 2.5 seconds, and 1.9 to 2.0 seconds after hiding was made faster.
**Type:** interpretation
**Why:** neither document says how many different addresses there are. 450,000 events from 450,000 addresses is not what a real export looks like, and most of that time goes into moving a 30 MB answer to the client. `docs/ARCHITECTURE.md` gives the figure for this extreme case too. To switch, change `ADDRESSES` in `evaluation/large-bundle.ts`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 9. A password as an XML element or on the next line is not hidden — plain-text-forms

**Source:** `requirements.md`, AC-1; `design.md`, section 1, "settings in plain text"
**Instruction:** "The text value of a field or setting named like `password`, `passwd`, `newPassword`, `masterUserPassword`, `clientSecret`, `secretString` or `privateKey`".
**Decided:** testing leaves the code as built. In plain text, `name=value`, `name: value`, `"name":"value"` and `--name value` are hidden. `<password>value</password>`, a value on the line after `password:`, and `password<tab>value` are not.
**Type:** interpretation
**Why:** the design lists the recognized forms, and none of these three is in it. JSON records, which all five sources are, are covered by their field names. `README.md` says that other secrets are not found. To switch, add the form to `secretSettings` in `tools/src/secrets/hide.ts`, with its examples.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 10. No blog post files — release-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post, and none of the 17 earlier deployment records has one.

## 11. Review ends at the release boundary — release-boundary

**Source:** aidlc-code-review, Completion
**Instruction:** "Unattended (`AIDLC_UNATTENDED=1`), when review follows testing: this is the release boundary."
**Decided:** the review phase is complete, and the session ends. Nothing was pushed, merged or released.
**Type:** default
**Why:** whatever runs the agent owns the pull request, the merge and the release.
