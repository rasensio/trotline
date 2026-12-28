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
