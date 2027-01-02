---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: The stated limit names only name lookups, but the rules also let traffic out through any local service [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** AGENTS.md:37-38 and AGENTS.md:56; .aidlc/knowledge/decisions/network-block-check-first.yaml (description); .aidlc/state/20261229-network-block-for-checks/requirements.md, AC-5 and "Risks"
- **Issue:** The rules allow every connection to `localhost:*` and to every unix socket. The probe is a direct TCP connection to `1.1.1.1:443`, so it prints `EPERM` even when a program on this computer forwards traffic: an HTTP or SOCKS proxy or a VPN client that listens on localhost, or a daemon reached through a socket file, such as Docker or an SSH agent. A test that uses one of these reaches other computers while the first line says `EPERM`. `AGENTS.md` gives one limit only, "Names can still be looked up under these rules", and the knowledge entry says "an open network cannot give a run that counts". Both claim more than the probe shows. This follows from the rule text; no run in the brief or the records tried a local proxy. Node does not use a proxy unless a test or the environment asks for one, and no test is known to, so this is a limit of the statement, not a fault seen in a run.
- **Suggestion:** Widen the last sentence of the section to the true limit, for example: "These rules stop direct connections to other computers only. Names can still be looked up, and a program on this computer that forwards traffic, such as a proxy, can still be reached." Correct the knowledge entry's last sentence in the same commit, and the wording of AC-5 and the risk in `requirements.md` if the criterion is amended. Docs-only: no test can show it.
- **Status:** resolved (2d24289) — docs-only, so no test can show it; a trial through a local forwarder is in `test-results.md`

## F2: The section does not name the result an agent gets inside its own sandbox [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** AGENTS.md:47-51
- **Issue:** `design.md` ("Tried on 2027-01-01") and `test-results.md` record that the block, run inside another `sandbox-exec`, prints `sandbox_apply: Operation not permitted` with exit code 71, and the checks do not start. Agents that build roadmap items are one of the two audiences of the section, and an agent whose shell is already sandboxed gets exactly this. The third bullet covers it only as "Any other result", with two error codes as examples. "Operation not permitted" is the text of `EPERM`, so a reader can take it for the refusal the first bullet describes, although no check ran. The outcome is safe, because the exit code is not 0, but the reader is not told what happened or what to do.
- **Suggestion:** Add the case to the third bullet or as a fourth, for example: "`sandbox_apply: Operation not permitted` means that the shell is already inside a sandbox. The checks do not start; run the block from a shell that is not." Docs-only: no test can show it.
- **Status:** resolved (2d24289) — docs-only, so no test can show it; the run inside a sandbox is in `test-results.md`

## F3: The block as written was recorded only from a script file run by `zsh` [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-network-block-for-checks/test-results.md, "Results"; code-complete.md, "Checks"; AGENTS.md:33 (the fence says `bash`)
- **Issue:** AC-6 asks that the commands were run "exactly as `AGENTS.md` gives them". The run that ends in exit 0 (the brief, on `19f2fa8`; `test-results.md`, on `876a5d8`; `code-complete.md`) is the block copied to a file and run with `zsh`. The fence is labelled `bash`, and the text says "copy this whole block", which means a paste into an interactive shell. The rows for `bash` and for an interactive `zsh` used the rules of the first row only, and two rows give the exit code as "not recorded". So no record shows the four rules reaching `EPERM` and the checks in `bash` or from a paste. The block uses nothing outside POSIX shell, so a failure is unlikely; the gap is in the evidence, and entry 9 of `unattended-stops.md` shows that an interactive shell already behaved differently once.
- **Suggestion:** Run the block as written once in `bash` and once pasted into an interactive `zsh`, and add both rows, with exit codes, to `test-results.md`. No automated test can show it: it needs macOS and CI runs on Linux.
- **Status:** resolved (1db3490) — no automated test can show it, because it needs macOS and CI runs on Linux; both runs are in `test-results.md`

## F4: The release plan puts the person's answer before the pull request that waits for it [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-network-block-for-checks/deployment-record.md, "Steps, in order", steps 1 and 5
- **Issue:** The steps are "in order", and step 1 is to get the answer to question 1 before step 3 opens the pull request. Step 5 gates the merge on the same answer a second time. `requirements-questions.md` says for the same question: "option 1 is built, and the pull request waits for your answer", which means the pull request is open while the answer is pending. Read literally, step 1 stops the run before the pull request exists, and "Build and test" on Linux with Node 22, which the checklist lists as not run, is never reached.
- **Suggestion:** Remove step 1 and keep the condition on the merge step only: open the pull request, wait for "Build and test", and merge once question 1 is answered. Docs-only: no test can show it.
- **Status:** resolved (2d24289) — docs-only, so no test can show it

## F5: No findings — adversarial, criteria and hunk tracing [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 53261810185ef12fde1b66cab5de5e175ae47828
- **Issue:** Beyond F2 to F4, nothing to report. Checked: AC-1 to AC-5 against the text of `AGENTS.md` (four rules after `(version 1)`; `npm ci` first and outside; probe to an address joined to the checks by `&&`; the three results; the paragraph on names; macOS only). AC-6 against `code-complete.md` and the brief: the block extracted from `AGENTS.md` and run with `zsh` on 19f2fa8 gave `EPERM`, then `npm run build` and `npm test`, 114 files and 4,027 tests, exit 0; with the first-row rules it printed `CONNECTED: the network is open`, exit 1. AC-7: `git diff --stat main...HEAD` shows `AGENTS.md` (30 lines added, none removed) and files under `.aidlc/` only; `npx tsc --noEmit` on 19f2fa8 exit 0. `git diff d70d1a1 HEAD -- AGENTS.md` is empty, so every recorded run is of the text that ships. The probe's logic: only `EPERM` exits 0; a connect, any other error, or a failing `sandbox-exec` stops the chain. The figures 114 and 4,027, the dates, the versions and the commit `0d43caa` cited in `requirements.md` agree across the records, and the lesson cited at `.aidlc/guidance/lessons.md:299` says what `requirements.md` reports. Tracing: the `AGENTS.md` hunk traces to T1; the knowledge entry traces to design decision 1; the rest are the instance's records. No automated test guards the section (design decision 4, `unattended-stops.md` entry 12): every test passes with the section removed, but the probe checks the rules on each use, so this is judged sound and is not a finding. Not shown by any result: the `ENETUNREACH` and `ETIMEDOUT` paths, which `test-results.md` states, and "Build and test" on Linux with Node 22.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 53261810185ef12fde1b66cab5de5e175ae47828
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`: no secret, credential, input handling, query or dependency in the diff; the block needs no administrator rights and only removes rights; `npm audit` on 19f2fa8 exit 0 with 0 vulnerabilities, and no dependency changed. The trust boundaries the diff touches are a subprocess command, which is fixed text with no interpolated input, and one outbound TCP connection to `1.1.1.1:443` that sends no data. `accessibility.md` and `api-conventions.md`: no interface or API in the change; the results are text and do not depend on color. `lessons-digest.md` has no entries. `removing-a-feature.md` does not apply: nothing is removed or corrected, and `CONTRIBUTING.md` says nothing about running checks without a network, as `deployment-record.md` states. Decision register: no new dependency, service or one-way door, so no entry is needed, and ADR-0001 is not touched. There is no constitution. Style guide: the one-line Node snippet uses camelCase and 2-space indentation. The rule in `AGENTS.md`, "Add or update a test with every change in behavior", does not apply, because no behaviour of the product changes. Compliance lens: no pack installed (`aidlc compliance list`), so there is no compliance file.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at e17497b965634f77786948e872f2ece61934a3af
- **Issue:** Re-review; nothing new to report. Read the whole change again from the merge base. Trust boundaries the diff touches: a subprocess command in `AGENTS.md:34-44`, which is fixed text with no interpolated input, since `$rules` is a literal set in the same block; and one outbound TCP connection to `1.1.1.1:443` that sends no data. No secret, credential, user input, file path from input, query, authentication or deserialization is in the diff. The rules only remove rights and need no administrator rights. F1 is confirmed against 2d24289: `AGENTS.md:58-62` now says that the rules stop only direct connections and names both limits; the knowledge entry no longer says "an open network cannot give a run that counts"; AC-5 and the risk in `requirements.md`, the release plan and the `ac-coverage` line for AC-5 carry the same limit. The new statement rests on results in the brief: `curl` to `https://1.1.1.1` under the four rules, exit 7, and the same through a forwarder on 127.0.0.1 outside the rules, HTTP 301, exit 0. No test can show a docs-only fix, as its status says. Dependencies: `npm audit` on 2d242897fb2d958130267bd8c5aa428ea6e1995f, exit 0, 0 vulnerabilities; no dependency or lock file is in the diff.
- **Suggestion:** None.
- **Status:** open

## F8: Three sentences in the records were not brought in line with the fixes [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-network-block-for-checks/test-results.md, "Run again in review, on `2d24289`"; design.md, the table under "The new section", row AC-3; requirements.md, second paragraph
- **Issue:** Step 4 of the review skill asks that a fix which corrects a claim corrects every copy in the instance's records. Three places are left. (1) `test-results.md` puts the two `curl` rows under the heading "on `2d24289`" and the sentence "These runs use the block of the final `AGENTS.md`". The brief gives these two runs as "run on 19f2fa8's identical rules", and a `curl` run does not use the block, only its rules. The result stands, because `git diff 0506e34 2d24289 -- AGENTS.md` changes only the text around the block; the commit named for the two rows is wrong. (2) `design.md` says AC-3 is met by "the first `sandbox-exec` command, and the three results". 2d24289 added a fourth result to the same file, so the section it quotes now has four. (3) `requirements.md` defines the block as one that "stops connections to other computers and allows connections to this one". After F1, `AGENTS.md` and AC-5 say that it stops only direct connections. None of the three changes what ships or what a criterion asks for.
- **Suggestion:** In `test-results.md`, say that the two `curl` rows ran on `19f2fa8` with the same four rules. In `design.md`, write "the four results". In `requirements.md`, write "stops direct connections to other computers". Records only: no test can show it. Or mark it `accepted-risk`, since `AGENTS.md` and the criteria are right.
- **Status:** resolved (3a2b126) — records only, so no test can show it; the two `curl` rows ran on `5326181`, not on `19f2fa8` as the brief said

## F9: No findings — adversarial, re-review of criteria, fixes and hunk tracing [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at e17497b965634f77786948e872f2ece61934a3af
- **Issue:** Beyond F8, nothing new to report. Resolved findings, each checked against the commit it names. F2, 2d24289: `AGENTS.md:50-51` names `sandbox_apply: Operation not permitted`, says that the checks do not start and what to do; the brief shows that run with exit 71 and no build or test. F3, 1db3490: `test-results.md` has a row for the block as written in a file run by `bash` 3.2 and one for a paste into an interactive `zsh`, both with exit 0, and the rows that were "not recorded" now have 71 and 1; these agree with the brief's results on 2d242897fb2d958130267bd8c5aa428ea6e1995f (`EPERM` first, then `npm run build` and `npm test`, 114 test files and 4,027 tests, exit 0, in both shells). F4, 2d24289: `deployment-record.md` has four steps, and the person's answer is a condition of the merge step only. Each status gives one line on why no test can show it, and F3's commit subject cites `code-review F3`. All four stay `resolved`. Criteria: AC-1 to AC-4 read again against `AGENTS.md:28-56`; AC-5, as amended in 2d24289 and recorded in `unattended-stops.md` entry 15, against `AGENTS.md:30` and `:58-62`; AC-6 against `code-complete.md` and the rows above; AC-7 against `git diff --stat main...HEAD`, which shows `AGENTS.md` with 36 lines added and none removed, and files under `.aidlc/` only, and `npx tsc --noEmit` on 2d24289, exit 0. `git diff 2d24289 HEAD --stat` lists only files under the instance's state directory, so the results in the brief are of the code that ships. Open-network control: with the first-row rules the block printed `CONNECTED: the network is open`, exit 1, in `zsh` and in `bash`. Tracing: the `AGENTS.md` hunk traces to T1, and its review additions to F1 and F2; the knowledge entry traces to design decision 1; every other file is a record of the instance. The release plan, `requirements-questions.md` and `test-results.md` agree that question 1 is open and that the merge waits for it. Not shown by any result: the `ENETUNREACH` and `ETIMEDOUT` paths, which `test-results.md` states; and "Build and test" on Linux with Node 22, which the pull request runs, so a failure of the `AGENTS.md` tests on that platform is unconfirmed until then.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at e17497b965634f77786948e872f2ece61934a3af
- **Issue:** Re-review; nothing new to report. Always-read layers from `.aidlc/guidance/index.yaml`. `secure-defaults.md`: see F7; least privilege holds, because the block only removes rights. `accessibility.md`: the four results and the two limits are text in lists, and no meaning depends on color. `api-conventions.md`: no API in the change. `lessons-digest.md` and `removing-a-feature.md`: nothing in the change is removed from the product, and the sentences corrected in review were never on `main`. `.aidlc/context/constitution.md` does not exist. Decision register: the change adds no dependency, service, one-way door or change to a stated constraint, so no entry is needed; ADR-0001 is not touched; the smaller decision is in the knowledge graph, as the register's first paragraph asks. Style guide: the Node snippet uses 2-space indentation and camelCase. `AGENTS.md` rules: "Add or update a test with every change in behavior" does not apply, since no behaviour of the product changes, and design decision 4 gives the reason for no test; "Safety" holds, since no network access or credential is added to the tool server. The wording rules that `tools/src/__tests__/generated-prompts.test.ts` puts on `AGENTS.md` hold on the final text: `npm test` on 2d242897fb2d958130267bd8c5aa428ea6e1995f, exit 0, 4,027 tests passed. Not run, as the brief says: lint or a docs check, because the project has neither.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at e17497b965634f77786948e872f2ece61934a3af
- **Issue:** No pack installed. `aidlc compliance list` in the brief reports none, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — security, after amendment 1 [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at ff439d1d7718f41230e809a028f9602b491dbbd9
- **Issue:** Re-review after amendment 1; nothing new to report. Read the whole change again from the merge base. Trust boundaries the diff touches are the same two: a subprocess command in `AGENTS.md:33-44`, which is fixed text with no interpolated input, since `$rules` is a literal set in the same block; and one outbound TCP connection to `1.1.1.1:443` that sends no data. No secret, credential, user input, file path from input, query, authentication or deserialization is in the diff. Amendment 1 (e666074) only takes one `allow` rule away, so the block removes more rights than the version reviewed before, and it still needs no administrator rights. The brief's results on ff439d1 agree with the text: the block extracted from `AGENTS.md` printed `EPERM` and exited 0 after the build and the tests; with the first-row rules it printed `CONNECTED: the network is open`, exit 1; `dns.lookup("example.org")` gave `ENOTFOUND` under the rules and an address without them. F1 still holds on the final text: the limit it asked for, a local program that passes traffic on, is stated in `AGENTS.md:61-62` and in the knowledge entry, and the other limit F1 named, name lookups, is now closed, not stated. Judged and not raised: `(allow default)` leaves inbound connections and requests to system services other than a socket file open. Neither is a direct outbound connection, the knowledge entry says that the rules "do not show that nothing gets out", and no test is known to use either. Dependencies: `npm audit` on ff439d1, exit 0, 0 vulnerabilities; no dependency or lock file is in the diff.
- **Suggestion:** None.
- **Status:** open

## F13: "Looking up a name fails" is wider than the recorded results: `localhost` is still found [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** AGENTS.md:59; .aidlc/state/20261229-network-block-for-checks/requirements.md, AC-8 and AC-9; .aidlc/knowledge/decisions/network-block-check-first.yaml (description)
- **Issue:** `AGENTS.md` says "Looking up a name fails too, so a test that only looks up a name fails", with no exception. `test-results.md` and `design.md` both record that `dns.lookup("localhost")` gives `::1` under the three rules, and that a connection to a server on this computer by the name `localhost` works. So the sentence is not true for `localhost`, and by the same path probably not for any name the computer's own hosts file holds; only the `localhost` case is in a record. The fault is one of wording only: nothing gets out, because a connection to any address other than this computer is still refused. A reader could take it to mean that a test which uses `localhost` fails under the block, which the 4,027 passing tests contradict.
- **Suggestion:** Say which names fail, for example: "Looking up a name other than `localhost` fails too, so a test that only looks up such a name fails." Correct the knowledge entry in the same commit. Docs-only: no test can show it. Or mark it `accepted-risk`, because the wider statement errs on the strict side and the exception is in `test-results.md`.
- **Status:** accepted-risk — the sentence errs on the strict side: `localhost` stays on this computer, nothing gets out because of it, and `test-results.md` records the exception

## F14: The release plan's new step 2 does not say what follows when the run fails [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-network-block-for-checks/deployment-record.md, "Steps, in order", steps 1 to 3
- **Issue:** Step 2, added in ff439d1, runs the code block again on macOS after the merge with `main`, and says: "A test that looks up a name or uses a local socket file would fail." It does not say what whoever runs the plan does then. Step 3 opens the pull request without a condition, and step 4 waits only for "Build and test" on Linux, which does not run the block. Read literally, a failure in step 2 stops nothing, and the checklist row "`EPERM`, then the build and 4,027 tests in 114 files pass … on `e9143a2`" would go out with the pull request although it no longer holds for the merged code. The premise of the step is right: `origin/main` has 231 commits the branch lacks (brief), so the tests of `main` have not run under three rules. The rest of step 1 is confirmed: one of those commits, e63d90b, changes `AGENTS.md`, in "Build and test" only, and the trial merge in the brief found no conflict.
- **Suggestion:** Give step 2 its two outcomes, for example: "It must print `EPERM` and exit 0. If a test fails under the rules, stop before the pull request and report the test; do not merge." Also say that the counts in the checklist are those of `e9143a2`, before the merge. Docs-only: no test can show it.
- **Status:** resolved (ed36f4d) — records only, so no test can show it

## F15: Two records still point to a four-rule trial that `test-results.md` no longer holds [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261229-network-block-for-checks/code-complete.md, "Checks", the sentence after the probe table; design.md, "How AC-6 to AC-9 are checked", AC-9
- **Issue:** `code-complete.md` says: "That a local program can pass traffic on was tried in review, with four rules (`test-results.md`). The rule it depends on is the same, so it was not tried again." `design.md` says the same for AC-9. Testing (b55f1c3) then rewrote `test-results.md`: the four-rule trial is gone from it, into the git history, and the file now has a trial through a forwarder under the three rules, with a reply from the far side. So the pointer leads to a different run from the one the sentence describes, and "it was not tried again" is no longer true of the records as a whole. The new result is the stronger one, and `AGENTS.md`, the criteria and the `ac-coverage` line for AC-9 are right. `removing-a-feature.md` asks, when a statement is corrected, for every other file that repeats it. The other places that still describe four rules are covered: `requirements.md` by the last sentence of amendment 1, and the roadmap item as the source that design decision 5 says it departs from.
- **Suggestion:** In both files, say that the trial was repeated in testing under the three rules and is in `test-results.md`. Records only: no test can show it. Or mark it `accepted-risk`, since nothing that ships or that a criterion asks for depends on it.
- **Status:** resolved (ed36f4d) — records only, so no test can show it

## F16: No findings — adversarial, re-review after amendment 1 of criteria, fixes and hunk tracing [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at ff439d1d7718f41230e809a028f9602b491dbbd9
- **Issue:** Beyond F13 to F15, nothing new to report. Resolved findings, each checked against the commit it names and against the final text. F1, 2d24289: see F12. F2, 2d24289: `AGENTS.md:49-50` still names `sandbox_apply: Operation not permitted`, and e666074 did not touch it. F3, 1db3490: the commit added the `bash` and paste rows; `test-results.md` now gives the same three runs for the three rules on `e9143a2`, each exit 0. Only the `zsh` file run was repeated in this pass (brief, ff439d1, exit 0); the `bash` and paste runs rest on the record, and `git diff e666074 HEAD` shows no change outside the instance's state directory, so the recorded text is the text that ships. F4, 2d24289: the condition was moved to the merge step; after the answer the plan has no condition left, and `requirements-questions.md` carries the answer. F8, 3a2b126: "the four results" and "stops direct connections" are in place, and the `curl` rows it corrected were replaced by the three-rule tables. Each status gives one line on why no test can show it. All five stay `resolved`. Active criteria against `AGENTS.md:28-62`: AC-2, `npm ci` first and outside, and the last command runs both checks under the rules; AC-3, the probe goes to an address, is joined by `&&`, and the four results are explained; AC-4, `:54-55`; AC-8, exactly the three rules after `(version 1)` and none for local sockets, with `ENOTFOUND` in the brief; AC-9, `:30` and `:59-62`; AC-6, `code-complete.md` "Checks" gives both outputs for the three rules, and the brief repeats both on ff439d1; AC-7, `git diff --stat main...HEAD -- . ':!.aidlc'` shows `AGENTS.md` only, 36 insertions and no deletions, and `npx tsc --noEmit` exit 0. AC-1 and AC-5 are retired by amendment 1 and were not applied. Tracing: the e666074 hunks in `AGENTS.md` trace to T2 and match the section in `design.md` word for word; the knowledge entry's change traces to design decisions 1 and 5; every other file is a record of the instance. The release plan against the code and the records: "What is released", the checklist, "Docs" and the answered question agree with `AGENTS.md`, `test-results.md` and `requirements-questions.md`; the figure 231 and the trial merge agree with the brief. Not settled by any result: the records give macOS 27.2.1 and the brief gives kernel version 27.2.0, which is not the same number and need not be; the `ENETUNREACH` and `ETIMEDOUT` paths; and "Build and test" on Linux with Node 22, which needs the pull request.
- **Suggestion:** None.
- **Status:** open

## F17: No findings — project rules, after amendment 1 [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at ff439d1d7718f41230e809a028f9602b491dbbd9
- **Issue:** Re-review after amendment 1; nothing new to report beyond the rule cited in F15. Always-read layers from `.aidlc/guidance/index.yaml`. `secure-defaults.md`: see F12; least privilege holds, and no dependency changed. `accessibility.md`: the four results and the three points under "What to expect" are text in lists, and no meaning depends on color. `api-conventions.md`: no API in the change. `lessons-digest.md` has no entries. `removing-a-feature.md` applies to amendment 1, which changes what the block covers: `AGENTS.md`, the knowledge entry, `design.md`, `test-results.md` and the release plan were brought in line, and what is left is F15. The lesson at `.aidlc/guidance/lessons.md:299` describes only the open block and stays true. `.aidlc/context/constitution.md` does not exist. Decision register: not found at `.aidlc/context/decisions.md`, and not located in this pass; the earlier passes read it and found one entry, ADR-0001 about reading YAML. The change adds no dependency, service or one-way door, so none is needed, and design decision 5 records the owner's choice with the amendment. Style guide: the Node snippet uses 2-space indentation and camelCase. `AGENTS.md` rules: "Add or update a test with every change in behavior" does not apply, since no behaviour of the product changes, and `unattended-stops.md` entry 22 records the choice of no test file after the amendment. The wording rules that `tools/src/__tests__/generated-prompts.test.ts` puts on `AGENTS.md` hold on the final text: `npm test` inside the block on ff439d1, exit 0, 4,027 tests passed. Not run, as the brief says: lint or a docs check, because the project has neither.
- **Suggestion:** None.
- **Status:** open

## F18: No findings — compliance, after amendment 1 [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at ff439d1d7718f41230e809a028f9602b491dbbd9
- **Issue:** No pack installed. `aidlc compliance list` in the brief reports none, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
