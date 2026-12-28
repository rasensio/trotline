# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. No accepted differences, so failed sign-ins stay out of `errorsOnly` — errors-only-unchanged

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "Event counts, order, filter matches and group totals match the Stage 0 reference results. Every difference is listed with its reason in `docs/ocsf-aws-mapping.md`."
**Decided:** every row of the differences table keeps today's answer. `errorsOnly` still finds only events with an error code, so it leaves out the 16 failed console sign-ins in `demo-incident`. Their events are still marked as failures.
**Type:** interpretation
**Why:** the item says "results match the stored reference" and "Nothing should look different to the analyst". Keeping the answer needs no approval, and changing it later is small: the filter would read the status instead of the error code, and the stored results would be updated.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Records with an unreadable time are still returned — unreadable-time

**Source:** `docs/ocsf-aws-mapping.md`, "Where results would differ from today", last row
**Instruction:** "It cannot become an event. It is counted instead."
**Decided:** the normalizer reports the record as `unparsed`, and the backend still returns it from its original when no time filter is set, as today.
**Type:** interpretation
**Why:** the count belongs to the next item, `20261227-evidence-honesty`. Until then, dropping the record would hide evidence from the analyst without notice. To switch, stop returning unparsed records and update the tests for them.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. A line that is not a JSON object is skipped — not-an-object

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "Every difference is listed with its reason in `docs/ocsf-aws-mapping.md`."
**Decided:** a log line such as `null` or `42` is skipped like a line that is not valid JSON, and the difference is listed. Today `null` makes the search fail, and `42` becomes a record of empty values.
**Type:** interpretation
**Why:** such a line is no log record, neither sample holds one, and the item allows listed differences. One bad line should not stop an investigation. The next item counts these lines.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. Session ends after requirements — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once requirements were complete; design starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the requirements phase only.

## 6. A call marked read-only is always API Activity — read-only-class

**Source:** `requirements.md`, AC-6
**Instruction:** "The mapping document states the rule, which it leaves open today."
**Decided:** an IAM change or a sign-in marked `readOnly: true` becomes API Activity with Read or List, and not User Management, Role Management or Authentication.
**Type:** interpretation
**Why:** the mapping document already says "Such a call is always API Activity" in one place. `mutatingOnly` then gives today's answer from the event alone. Neither sample holds such a record. To switch, remove the first line of the class rule and read `readOnly` from the original record.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 7. Broken values count as missing, and the differences are listed — broken-values

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "Every difference is listed with its reason in `docs/ocsf-aws-mapping.md`."
**Decided:** values that no AWS log should hold, such as `null` for a port or a list for a name, count as missing. Some answers for such records change, and `design.md`, "What will still differ from today", lists them all.
**Type:** interpretation
**Why:** today an absent port is shown as `0` and an absent flow time as 1970, which are invented values. Neither sample nor the fixture for records with gaps holds such a value, so every stored answer stays the same. To switch, read these values from the original in `aws-shape.ts`.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 8. A refused IAM call without parameters names no user — refused-call-user

**Source:** `docs/ocsf-aws-mapping.md`, User Management (3007)
**Instruction:** "The caller, for calls that AWS documents as acting on the caller when no user is named."
**Decided:** when such a call failed and has no request parameters, the changed user is `not provided by source`, not the caller.
**Type:** interpretation
**Why:** the samples hold six refused calls to other services without parameters, so their absence does not prove that no user was named. Naming the caller could be false. No tool shows this field yet. To switch, drop the condition in `cloudtrail.ts` and in the mapping document.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 9. Session ends after design — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the design was complete; implementation starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the design phase only.

## 10. Two more returned values come from the original — originals-table

**Source:** `design.md`, "Values that come from the original record instead (AC-8)"
**Instruction:** "No other value is read from the original."
**Decided:** two more values come from the original: the end of a flow record when it is not in seconds since 1970, even if it is a readable date, and the HTTP status of an S3 request when it is not a plain number.
**Type:** deviation
**Why:** the event cannot hold either text, and the answer would otherwise lose what the log says. Both are only returned; no filter, group or order uses them. The mapping document lists them. To switch, remove the two fallbacks in `aws-shape.ts`; both are then returned as empty text.

## 11. More broken values give another answer than the design lists — more-differences

**Source:** `design.md`, "What will still differ from today"
**Instruction:** "Neither sample nor the fixture for records with gaps contains any of these. Each becomes a row in the differences table (AC-9, AC-16)."
**Decided:** the mapping document lists more than the design does: `true`, `false` and blank text for a number or a time, ports below 0, numbers as text in some DNS and finding fields, empty text for `eventCategory` and for other fields that can be missing, empty lower-case names in findings, and a fixed error for a `findings.json` that is not a valid list.
**Type:** interpretation
**Why:** they follow the rule of entry 7, that a broken value counts as missing. They were found by comparing the old and the new build on records with one unusual value each. The stored answers stay the same.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 12. Details of the conversion that the design left open — conversion-details

**Source:** `docs/ocsf-aws-mapping.md` and `design.md`, the five normalizers
**Instruction:** none; neither document covered these cases
**Decided:** the DNS answer `BADSIG` is Other (99), because OCSF gives 16 to `BADVERS`. A record without `rcode` gets no `rcode_id`, because 0 means no error. The DNS root name `.` becomes an empty hostname and is not listed as missing. Empty request parameters (`{}`) count as none. An IPv6 address with a zone is not an address.
**Type:** interpretation
**Why:** each choice avoids saying something the record does not say. They change the events, which no tool returns yet.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 13. Session ends after implementation — phase-end-turn

**Source:** `.aidlc/resources/rules/unattended.md`, Every known stop
**Instruction:** "the launch prompt names one phase: end when it completes"
**Decided:** ended the session once the implementation was complete; testing starts in a fresh session.
**Type:** default
**Why:** the launch prompt asks for the implementation phase only.

## 14. Session ends after testing — phase-end-turn

**Source:** `.aidlc/skills/aidlc-testing.md`, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** moved the instance to review and ended the session; review starts in a fresh session.
**Type:** default
**Why:** review follows testing, and the launch prompt asks for the testing phase only.

## 15. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan is in `deployment-record.md`, and the docs were already updated during implementation and testing.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. Earlier instances made the same choice. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 16. Session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** closed the review phase, committed on the instance branch and ended the session. Nothing was pushed, merged or released, and no pull request was opened.
**Type:** default
**Why:** whatever runs the agent owns those steps.
