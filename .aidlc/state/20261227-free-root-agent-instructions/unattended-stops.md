# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input.
**Type:** default
**Why:** the item exists and states its success, criteria, scope and decisions.

## 2. Codex investigations must not load the root file — codex-instruction-isolation

**Source:** `roadmap-item.md`, `## Challenge`
**Instruction:** "The design must show that the investigator instructions win, or start Codex from a folder where the root file is not read."
**Decided:** the requirement (AC-4) is that the root file is not loaded at all. How to start Codex is left to the design.
**Type:** interpretation
**Why:** the item allows either. This one can be checked by listing what Codex loads, and it keeps "write code" instructions away from a read-only investigator. To switch, retire AC-4 and require only that the investigator instructions take precedence.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 3. Correct every reference the move makes false — reference-scope

**Source:** `roadmap-item.md`, acceptance criterion 5
**Instruction:** "References to the old location in `README.md`, `adapters/claude-code/start.sh` and `CONTRIBUTING.md` are correct."
**Decided:** AC-9 also covers the other files that describe the old location: `adapters/claude-code/README.md`, `adapters/codex/config.toml` and `docs/product/prd.md`. `CONTRIBUTING.md` has no such reference today, so it needs no correction.
**Type:** interpretation
**Why:** the item's success needs a "documented new location", and these files would otherwise send readers to the wrong place. It changes wording only.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 4. The documented Codex start covers the CLI only — codex-cli-only

**Source:** `roadmap-item.md`, `## What success looks like`
**Instruction:** "the Codex investigation still works from its documented new location"
**Decided:** the documented way is the Codex CLI with a profile. The IDE extension and desktop app are not covered. `adapters/codex/config.toml` mentions them today, but only to explain the launcher; the Codex guide has always described the CLI alone.
**Type:** interpretation
**Why:** both would read the root `AGENTS.md`, which is now for development, and whether they can use a profile was not checked. Existing CLI users must redo a short setup, which the guide will explain.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 5. Stop after the design phase — phase-end-turn

**Source:** aidlc-design, Completion, and the launch prompt
**Instruction:** "Complete the design phase only, commit on this branch, and stop."
**Decided:** complete the design, commit, release the claim and end the session.
**Type:** default
**Why:** the launch prompt names one phase.

## 6. All tasks done in one session — open-question

**Source:** aidlc-implementation, Instructions, step 4, and `.aidlc/resources/rules/task-agents.md`
**Instruction:** "Unattended, take the recommendation as the open-question default — so autopilot follows the repo."
**Decided:** one session. Recorded in `implementation-questions.md`.
**Type:** default
**Why:** `.aidlc/config.yaml` does not set `task_agents`, and neither the item nor the launch prompt names a mode.

## 7. Stop after the implementation phase — phase-end-turn

**Source:** aidlc-implementation, Completion, and the launch prompt
**Instruction:** "Complete the implementation phase only, commit on this branch, and stop."
**Decided:** complete the implementation, commit, release the claim and end the session.
**Type:** default
**Why:** the launch prompt names one phase.

## 8. A real investigation start is left to a person — codex-real-start

**Source:** `design.md`, `## Checked while designing`, and aidlc-testing, `## Security Confirmation`
**Instruction:** "Testing should start the documented command once and record the result."
**Decided:** not run. Loading was checked with `codex debug prompt-input`, which calls no model.
**Type:** open-question
**Why:** a real start needs the owner's Codex sign-in, and unattended sessions use no real credentials.
**Check:** Claude Code is now the only host, so this checks that the other adapters are gone and that this one still starts. If you may be signed out, run `claude auth login` first. In a terminal run `cd /Users/rodrigo/projects/trotline-20261227-free-root-agent-instructions && npm ci && npm run build && npm test && test ! -e adapters/codex && test ! -e adapters/kiro-crew && echo 'FOLDERS GONE' && ./adapters/claude-code/start.sh`. It uses the bundled sample and no AWS account. In Claude Code type `/mcp`, look at `sec_tools`, then leave with `/exit`. Pass: all tests pass, `FOLDERS GONE` is printed, Claude Code starts, and `/mcp` shows `sec_tools` connected with eight tools. If it stops earlier or shows something else, send back the last lines printed, or what `/mcp` shows.
**Review:** failed 2026-12-28T13:29:58.035Z at 40483e8297d637a6f8878edb7b81356d128624f6 (by Rodrigo Asensio in the autopilot watcher): Not run: requirement changed. Rodrigo decided on 2026-12-28 to support Claude Code only. On this branch delete adapters/codex and adapters/kiro-crew (deletion approved) and every Codex or Kiro mention in code, tests, README, docs and PRD; amend the requirements to match. Keep evidence/ and evaluation/reference-results/ unchanged: kiro there is log data. Replace this Check with: both folders are gone, npm test passes, and adapters/claude-code/start.sh starts and lists eight tools.

## 9. Stop after the testing phase — phase-end-turn

**Source:** aidlc-testing, Completion, and the launch prompt
**Instruction:** "Complete the testing phase only, commit on this branch, and stop."
**Decided:** complete testing, run the transition to review without starting that phase, commit, release the claim and end the session.
**Type:** default
**Why:** the launch prompt names one phase, and review follows testing here.

## 10. No release blog post — release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "write the deployment record's release plan and the release's blog post files and commit them"
**Decided:** wrote the release plan and no blog post.
**Type:** interpretation
**Why:** the skill asks for posts only "where the project writes them". This repository has no blog, no post files and no instruction to write them, and starting one would go beyond the roadmap item. The previous item decided the same. To switch, say where posts belong and add one.
**Review:** kept 2026-12-28 (kept by the autopilot watcher, not a person)

## 11. The amendment is written but not recorded by the CLI — amendment-needs-person

**Source:** aidlc-requirements, Amending a Completed Phase, step 4
**Instruction:** "From testing onwards it requires" a confirmation "which only a person can give"
**Decided:** wrote Amendment 1 in `requirements.md` and did the work it describes. The amendment command was not run, so no phase is reopened and `transitions.log` does not show the amendment. `design.md`, `tasks.md`, `code-complete.md` and `code-review.md` still describe the Codex work as it was done; Amendment 1 says so.
**Type:** interpretation
**Why:** the person who failed entry 8 asked for the amendment, but only a person may confirm the command. Recording it reopens every phase from design on, and they must then be completed again. A person who wants that runs the amend command for this instance in their own terminal, with its confirmation option.
