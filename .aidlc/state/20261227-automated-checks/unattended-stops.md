# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. Node version for the check — node-version

**Source:** aidlc-requirements, Instructions, step 7; question 1 in `requirements-questions.md`
**Instruction:** "take the recommended option, write it into `[Answer]:` followed by `(unattended default)`, and log it"
**Decided:** Node 22, the oldest version `package.json` allows.
**Type:** default
**Why:** it is inside the item's scope and tests the minimum the project promises. To switch, change the version in the workflow file.

## 3. Proof on GitHub that a failing test fails the check — failing-test-evidence

**Source:** aidlc-requirements, Exit Criteria; question 2 in `requirements-questions.md`
**Instruction:** "When it is something the person must do by hand before the merge, and not a choice, the entry also has a `**Check:** <what to do>. Pass: <what a pass looks like>` line"
**Decided:** a person opens a throwaway draft pull request after the real one is open, and links its failed run in the real description.
**Type:** open-question
**Why:** the proof needs a push, which this run may not do. Nothing is delivered or undone by waiting. To switch, choose another option in question 2.
**Check:** This proves that GitHub marks a pull request red when a test fails. Do it once the pull request for `feat/20261227-automated-checks` is open. (1) In a terminal, run `gh auth status`; if it does not show you signed in to github.com with write access to `rasensio/trotline`, run `gh auth login`. (2) Run `cd "$(mktemp -d)" && gh repo clone rasensio/trotline . && git switch -c ci-probe/failing-test origin/feat/20261227-automated-checks && printf 'import { it, expect } from "vitest";\nit("fails on purpose", () => expect(1).toBe(2));\n' > tools/src/__tests__/ci-probe.test.ts && git add tools/src/__tests__/ci-probe.test.ts && git commit -m "test: fail on purpose" && git push -u origin ci-probe/failing-test && gh pr create --repo rasensio/trotline --draft --base main --head ci-probe/failing-test --title "Throwaway: failing test" --body "Proves the check fails. Do not merge." && sleep 30 && gh pr checks ci-probe/failing-test --repo rasensio/trotline --watch`. (3) Open the failed check's link, confirm that the test step failed on "fails on purpose", and copy the page address. (4) On the real pull request's page, choose the three dots at the top right of the description, then Edit, add the line `Failing-test evidence: <address>`, and save. (5) In the same terminal, run `gh pr close ci-probe/failing-test --repo rasensio/trotline --delete-branch`. If no check appears after two minutes, or it fails in another step, do not merge; send back the output of `gh pr checks ci-probe/failing-test --repo rasensio/trotline`. Pass: the throwaway pull request's check failed in the test step on "fails on purpose", and the real description links to that run
**Review:** passed 2026-12-28T03:12:30.389Z at 938dff52b80f4e73e7db742705bc6978bfbe4e43 (by Rodrigo Asensio in the autopilot watcher): Run by Claude at Rodrigo's request, not by Rodrigo in person. Throwaway draft pull request #3 added one failing test: install and build succeeded, and the check failed in the Test step on 'fails on purpose' (expected 1 to be 2; 1 failed, 63 passed). Run: https://github.com/rasensio/trotline/actions/runs/52214973362. The link is in the description of pull request #2, whose own check passed. The throwaway pull request is closed and its branch deleted.

## 4. Which actions must be pinned — pin-scope

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "pins third-party actions to a commit"
**Decided:** "third-party" covers every action from another repository, including GitHub's own `actions/*`.
**Type:** interpretation
**Why:** it is the stricter reading, stays inside the item, and costs only a longer version reference.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. The workflow states its own token permissions — workflow-permissions

**Source:** `.aidlc/resources/rules/unattended.md`, Hard stop, item 3; aidlc-design, Security Confirmation
**Instruction:** "Changing authentication, secrets, permissions or CI tokens, or handling real credentials."
**Decided:** not a hard stop. The new workflow file declares `contents: read` and nothing else.
**Type:** interpretation
**Why:** acceptance criterion 2 of the roadmap item asks for exactly this. The repository's default workflow token is already read-only, so the file narrows access. It changes no existing permission, repository setting, secret or credential. A reviewer who reads the rule more strictly should reject this entry before the merge.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 6. All tasks run in one session — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"; question 1 in `implementation-questions.md`
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** one session.
**Type:** default
**Why:** `.aidlc/config.yaml` does not set `task_agents`, so the rule recommends one session. It changes how the work is done, not what is built.

## 7. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** wrote none. The release plan and one docs correction (`docs/product/prd.md`, FND-003) are written.
**Type:** interpretation
**Why:** the repository has no blog, no blog post files and no instruction to write them. Starting one would go beyond the roadmap item. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)
