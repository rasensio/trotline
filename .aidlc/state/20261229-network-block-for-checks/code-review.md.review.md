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
