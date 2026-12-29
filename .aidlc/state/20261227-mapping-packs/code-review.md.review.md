---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** catalog/load.ts, catalog/lookup.ts, catalog/packs.ts, tools/src/tools.ts:566-598
- **Issue:** Nothing to report. Trust boundaries the diff touches, and what was checked:
  - **User input:** the `event` argument is trimmed, lower-cased and used only as a key of a `Map` (`catalog/load.ts:49`, `catalog/lookup.ts` `lookUpEvent`). It is never executed, joined into a path or used as an object key, so `__proto__` and `toString` get `noMapping`. `catalog-lookup.test.ts` covers this with hostile strings and with non-string values.
  - **File paths:** pack file names come only from the constant `PACKS` in `catalog/packs.ts`, never from a request (`catalog/load.ts:78`).
  - **Deserialization:** packs are JSON read with `JSON.parse` and hold no code. They are cast, not validated, at load; they ship with the repository and `npm test` checks every one in `catalog/`.
  - **Errors:** the error of a missing pack names `catalog/packs/<name>` and has no stack trace.
  - **Secrets, authentication, subprocess and query construction:** none in the diff. I found no secret in it.
  - **Dependencies:** `package.json` and the lock file are unchanged; `npm audit` on 23d24c2 found 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: Two reasons in the AWS pack say more than the call supports (AC-6) [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/packs/aws.json:836 and catalog/packs/aws.json:310
- **Issue:** I read all 138 reasons against `description` and `detection` of their entry in `catalog/ttc.json`, and object to two. Both objections rest on my knowledge of the AWS API, which I could not look up from this session.
  - **`ecs:DeleteService` → T1578.003 (line 836):** "Deletes an ECS service, whose running containers are then stopped." The call deletes a service that still runs tasks only with `force`; without it, the call is refused until the service is scaled to zero. The reason states the stopping without that condition, where its neighbours write "can". The TTC's text says nothing about it.
  - **`sts:SwitchRole` → T1199.A002 (line 310):** "Changes from the current identity to a role and its permissions." STS has no operation `SwitchRole`; a role switch is recorded by the console sign-in service, as the entry `signin:SwitchRole` at line 618 says. The reason describes as a fact what a call of that name would do. The TTC's text for T1199.A002 does not name the event. This is the weaker objection: the reason follows the event's name.
  The other 136 claim nothing I could not find in the call's purpose or the TTC's text. The reasons are not returned by `catalog_lookup`, so a reader of the pack is the only one misled.
- **Suggestion:** Write the first as "Deletes an ECS service; with `force`, its running tasks are stopped too." Write the second as what the name says and no more, such as "Records a switch to a role; STS has no call of this name, and the console records role switches." Correcting the link itself is out of scope. No test can show either fix: AC-6 is judged by reading.
- **Status:** resolved (1339646). Both facts were checked in the AWS API reference first. No test can show it: AC-6 is judged by reading.

## F3: The deviation that shows CloudTrail events without an AWS entry has no test [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/lookup.ts:52
- **Issue:** `...((aws || cloudtrailEvents.length > 0) && { cloudtrailEvents })` adds a second condition that `design.md` section 4 does not have. `unattended-stops.md` entry 12 records it as a deviation. No test reaches it: every link of the AWS pack has an AWS entry, and the made-up pack in `tools/src/__tests__/fixtures/packs/example.json` uses only the source `exampleLog`. With `|| cloudtrailEvents.length > 0` removed, all tests in the diff would still pass. Unconfirmed: no check result shows this; `npm test` with the condition removed settles it.
- **Suggestion:** Add one entry to the made-up pack with the source `cloudTrail` and a technique that has no AWS entry, and expect `cloudtrailEvents` in the answer by ID. Or drop the condition and entry 12.
- **Status:** resolved (1339646). Test in `mapping-packs-order.test.ts`; it fails with the condition removed.

## F4: Three cases of links across packs are neither handled nor tested [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/load.ts:81-85, tools/src/__tests__/check-packs.ts
- **Issue:** None of these can happen with the AWS pack alone. Each can happen with the second pack that AC-2 promises needs no code change.
  - **`idChanged` depends on the order of `PACKS`.** `linksByEvent` keeps the first link of an event to a technique. If a pack registered before `aws.json` links the same event to `T1685.002` without `formerTechnique`, the AWS link is dropped and the answer loses `idChanged`, which AC-17 requires. `mapping-packs-source.test.ts` only registers the made-up pack after `aws.json`.
  - **The source is compared exactly, the event is not.** `lookup.ts` puts events into `cloudtrailEvents` only when `source` is exactly `cloudTrail`. A pack that writes `cloudtrail` passes `packProblems` and its events land in `otherEvents` without a word.
  - **A link repeated across two packs is listed twice.** `packProblems` finds a repeat only inside one pack. Two packs with the same source, event and technique both push the event into `eventsByTechnique`, so a lookup by ID lists it twice.
- **Suggestion:** Prefer the link that has `formerTechnique` when two packs link the same event to the same technique, and add the reversed order to `mapping-packs-source.test.ts`. For the other two, either check all packs together in `mapping-packs.test.ts` (one spelling per source, no link repeated across packs) or say in `catalog/README.md` that `source` is matched exactly and that each source has one pack.
- **Status:** resolved (1339646). `idChanged` is kept in any order of the packs; its test in `mapping-packs-order.test.ts` fails on the old `load.ts`. For the other two cases `catalog/README.md` now says that letter case matters in `source` and that the links of a source are all in one pack, and `mapping-packs.test.ts` checks that text.

## F5: Two records say that test files are unchanged which the branch changed [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-mapping-packs/code-complete.md:26, .aidlc/state/20261227-mapping-packs/design.md:211-212
- **Issue:** `code-complete.md` lists `score.test.ts` and `unchanged-behaviour.test.ts` under "Not changed", and the test table in `design.md` says "Not changed" for both. Commit 75f5365 changed both, and `reference-results.test.ts`: `git diff main...HEAD` shows the new criteria in their test names. Only names changed, no assertion. `test-results.md` does say that references to AC-19 and AC-20 were added to existing tests, so the records disagree with each other and two of them with the code.
- **Suggestion:** Say in `code-complete.md` that the testing phase later added criteria to the names of tests in these files, or accept the risk: the claim was true at 189a91e. Docs only, so no test can show it.
- **Status:** resolved (1339646). Records only, so no test can show it.

## F6: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing to report. Checked against:
  - **Style guide:** two-space indentation and camelCase in the new code and in the new answer fields `noMapping`, `extension`, `otherEvents` and `formerTechnique`, as the existing `idChanged` and `cloudtrailEvents`.
  - **secure-defaults:** see F1.
  - **api-conventions:** it covers REST APIs. The change adds no endpoint; the new fields are additions to an MCP tool's answer, and `techniques` is still always a list.
  - **accessibility:** there is no user interface. `catalog/list.ts` prints the label and the "no mapping" text as words, not by colour.
  - **lessons-digest:** it has no entries yet.
  - **Constitution and decision register:** `.aidlc/context/constitution.md` does not exist, and I found no decision register. `design.md` says that none of its six decisions goes to one.
  - **Tracing:** every hunk outside the records traces to T1 to T4 in `tasks.md`, to a section of `design.md`, or to the tests added in testing (75f5365). The one behaviour beyond the design is in F3. `workflow/system-prompt.md` and `workflow/guidance/aws.md` are unchanged, as T4 requires.
  - **Check results:** build, typecheck and `npm test` (3108 of 3108) exited 0 on 23d24c2; only `.aidlc/state/20261227-mapping-packs/` changed since.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief says that `aidlc compliance list` shows no installed pack, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
