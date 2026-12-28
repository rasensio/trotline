---
name: aidlc-code-review
description: Guides the Review phase — a whole-change review on the review tier's model, security first, tests included
phase: review
priority: 50
---
<!-- aidlc:generated version=2.108.0 sha256=0f3708d178f0 -->
<!-- Generated file — do not edit; the next `aidlc update` overwrites it.
     Framework prose: edit the canonical body in @rasensio/aidlc-content.
     Project prose: edit .aidlc/context/*.md — those survive regeneration. -->
# Review Phase

## Purpose

Review the whole change, tests included, through four lenses: security, adversarial, project
rules and compliance. The review runs in the read-only `aidlc-reviewer` agent, which did not
write the code and runs on the review tier's model. Fixes are tested and reviewed again here,
and the phase ends with a review record the CLI writes, naming the commit the reviewer read.

This is not the `aidlc-review` skill. That one reviews a document on demand; this one is a
phase, and it reviews the code.

**Which order.** An instance whose `instance.yaml` has `review_after_testing: true` reviews
after testing: follow **Instructions**. Without it, review runs before testing, as when the
instance was started: follow **Review before testing**.

## Entry Criteria

- The phase before review is complete: testing, or implementation for review before testing
- The instance is claimed by this session

### Entering in a fresh session

Read only:

- `instance.yaml`
- `requirements.md` — the acceptance criteria the change must meet
- `code-complete.md` — what implementation says it delivered
- `test-results.md`, when it exists
- `tasks.md`, when it exists

The diff is the reviewer's to read, not yours: do not load it into this session before the
reviewer has replied. See **The context rule** (`.aidlc/resources/rules/context.md`).

## Required Artifacts

- `code-review.md` — the summary of the review: what was reviewed, on which model, and each
  finding's title and status, grouped by lens
- `code-review.md.review.md` — the findings, in the findings-file format; the phase gate reads
  this file
- `code-review.md.compliance.md` — only when a compliance pack is installed
- `review-record.json` — written by `aidlc verify <instance> --review`, never by hand; only
  when review follows testing

## Instructions

1. **Commit the docs and the release post.** Before the first pass, make the docs update step 4
   of the deployment skill describes, and, where the project writes them, the release's blog
   post files. Write them from the instance's records, not the diff: the first pass checks them
   against the code. Run the project's docs check (`pnpm lint` here) and commit them, so the
   reviewer reads them with the code, the record names the code that ships, and deployment then
   changes nothing outside `.aidlc/`. Unattended, write the deployment record's release plan now
   as well. An instance whose review runs before testing skips this step.
2. **Start the reviewer.** First collect the results **Check results** below asks for. Run the
   review in the `aidlc-reviewer` agent, in a fresh context. Give it the instance name, the
   base it reviews against (`main`), the check results, and these instructions:
   - Read the whole change with `git diff main...HEAD`, tests included, not one task at a
     time. Read the files it touches where the diff alone does not show enough.
   - Read `requirements.md`, `tasks.md`, the always-read guidance layers from
     `.aidlc/guidance/index.yaml`, `.aidlc/context/constitution.md` when it exists, the
     decision register when it exists, and `.aidlc/context/style-guide.md`.
   - Review through the four lenses below, **in this order**, and reply with
     `code-review.md.review.md` in full, and `code-review.md.compliance.md` in full when
     the brief carries a compliance check result.
3. **Write the reply unchanged.** The reviewer cannot write files. Save each file it replies
   with, exactly as given, in `.aidlc/state/<instance>/`.
4. **Fix what it found, with a test.** Fix every `critical` and `major` finding, whatever its
   lens. The fix commit adds a test that fails on the code before the fix and cites the
   finding: `code-review F3`. A fix no test can show, such as a docs-only change, says why in
   one line on its status instead. Then set the Status to `resolved` with the commit id:
   `- **Status:** resolved (a1b2c3d)`. A `minor` finding may instead be `accepted-risk`, with
   one line saying why. A finding you judge wrong is `rejected`, with the reason.
   Never set a finding `resolved` without the commit that fixed it.
   A fix that corrects a claim first searches this instance's records under
   `.aidlc/state/<instance>/` and, where the project writes them, the release's blog post files
   for the same claim, and corrects every copy in the same commit.
5. **Carry nothing forward.** `code-review.md` holds no list of work for a later phase. A
   finding that needs a test or a check is fixed here and marked `resolved`; anything left is
   a `minor` finding marked `accepted-risk` with its reason.
6. **Run the tests again.** In verified mode, `aidlc verify <instance>`; otherwise the
   project's test command.
7. **Review again.** Start a fresh `aidlc-reviewer` over the whole change from the merge
   base, and tell it this is a re-review. Give it a fresh set of check results, as
   **Check results** says. It confirms each `resolved` finding against its commit and its
   test, and adds a finding for anything new. Write its reply unchanged. A new `critical` or
   `major` finding goes back to step 4.
8. **Write `code-review.md`.** The diff range reviewed, the model the reviewer ran on, a
   count per lens by severity and status, and one line per finding: its id, title, lens and
   status. With no compliance pack installed, the compliance lens says "No pack installed".
   Autopilot posts this file on the pull request.
9. **Write the record.** Run `aidlc verify <instance> --review`, with `--model <id>` when the
   reviewer ran on a model other than the configured review tier. Never write or edit
   `review-record.json` yourself. It refuses with uncommitted changes outside the instance
   state directory: commit first. Committing the record itself is fine. The phase is not done
   while a commit after the record's touches anything outside `.aidlc/state/<instance>/`: that
   means steps 6 to 9 again.
10. **Close the phase.** `aidlc transition <instance>`. A `critical` finding still `open` in
    `code-review.md.review.md` refuses it. In verified mode, so does a missing or stale record,
    or a test receipt that does not match the code; in solo mode those are warnings. With
    `compliance.enforce` on, an open critical control finding or an unaccounted control in
    `code-review.md.compliance.md` refuses it too.

## Review before testing

For an instance without `review_after_testing: true`: do steps 2 and 3, fix each `critical`
and `major` finding as step 4 says but leave its test to the testing phase, then step 8, and
close the phase. The brief carries the same check results. There is no record and no second
pass; testing adds the tests.

## The four lenses

1. **Security — first, always.** Check the diff against the secure-defaults guidance below.
   Name each trust boundary the diff touches: user input, file paths, subprocess and query
   construction, secrets, authentication and authorization, deserialization. A
   vulnerability is `critical`. A secret found in the diff is named by file and line, never
   quoted.
2. **Adversarial.** Correctness and edge cases: inputs the code does not handle, states it
   does not expect, criteria in `requirements.md` the code does not meet, tests that would
   pass with the code removed. Then trace every hunk to a task in `tasks.md`, or, with no
   `tasks.md`, to a criterion in `requirements.md`; an import or test the change needs
   traces. An untraced hunk is a finding whose **Section** names its file and hunk: `minor`
   when it only reformats, `major` when it changes behaviour — a refactor, a rename, a new
   option or abstraction, a deleted line.
3. **Project rules.** The always-read guidance layers, the constitution, the decision
   register and the style guide. Cite the rule a finding breaks.
4. **Compliance.** Only with a pack installed: take the compliance check result from the
   brief and apply each control's fail condition, as written, to this change. Do not copy a
   status from the result: it can come from another instance's file. These findings go to
   `code-review.md.compliance.md` in the format the `aidlc-review` skill describes. Account
   for every control the pack's constraint layer lists in its `Review` row, either as a
   finding or on the `## Controls Checked` list; the check returns every control of the
   pack, not only those. While `compliance.enforce` is off the stream is advisory. With it on, the gate reads
   `code-review.md.compliance.md` like any other phase's compliance file, and refuses leaving
   review on an open critical control finding or on a control the file does not account
   for.

## Check results

The reviewer cannot run a typecheck, a test or a build, so collect the results and put them in
its brief. Run each command from the root of the worktree under review, with everything outside
`.aidlc/state/<instance>/` committed, so the commit names the code that was checked.

- **Typecheck, test and build.** Run the project's own commands. For each, the brief gives the
  command, the commit it ran on, its exit code and, for a failure, the lines that show it. A
  failing check does not stop the review; the reviewer reports it.
- **Reuse the receipt when it matches.** With `verify.command` set, use `receipt.json` instead
  of running that command again only when all four hold: its `exit_code` is 0; `dirty` is
  false; its `command_sha256` is the SHA-256 of the current `verify.command`, trimmed; and
  nothing outside `.aidlc/state/<instance>/` changed since its `commit`, uncommitted and
  untracked files included. When any of them fails or cannot be checked, run
  `aidlc verify <instance>`.
- **A receipt stands only for the checks `verify.command` runs.** Run a typecheck or build
  outside that command.
- **A check that was not run is named, with the reason**, for example that the project has no
  build command.
- **Compliance.** When `aidlc compliance list` shows an installed pack,
  run `aidlc compliance check --diff main` before starting the reviewer and put its whole
  output in the brief. A `failing` or `no-issues` status in it can come from another
  instance's compliance file, so the reviewer judges each control on this change and does not
  copy the status. A `failing` from a pattern match can also come from a line `main` changed after
  the branch left it. The output gives each control's fail condition, which the reviewer applies
  as written.
- **A re-review gets a fresh set**, by these same rules, collected after the last fix is
  committed. Never hand over a result from before a fix as current. The run in step 6 is this
  pass's test result when nothing outside `.aidlc/state/<instance>/` changed since.
- **Never copy a secret** that appears in check output into the brief or a findings file. Write
  `[redacted]` in its place.

## Findings format

`code-review.md.review.md` uses the findings-file format, with one more field, `Lens`, and its
blocks ordered by lens, security first:

```markdown
## F1: Shell command built from the branch name [critical] [open]
- **Lens:** security
- **Severity:** critical
- **Section:** packages/cli/src/autopilot/driver.ts:412
- **Issue:** The branch name reaches `sh -c` unquoted.
- **Suggestion:** Pass it as an argument to `execFile`.
- **Status:** open
```

A lens with nothing to report still gets one block, severity `info`, titled
`No findings — <lens>`, whose Issue says what was checked. A file with no blocks reads to the
gate as a review that never happened.

Number the blocks `F1`, `F2`, … in file order: the record names each finding by its position.
A re-review keeps every earlier block in place, with its status, and adds new ones after them.

## Exit Criteria

- `code-review.md` and `code-review.md.review.md` exist, and the findings cover all four
  lenses, security first
- No `critical` finding is `open`
- Every `resolved` finding names the commit that fixed it
- Review after testing: every resolved `critical` or `major` finding has its test, the
  reviewer has read the whole change again, `code-review.md` carries nothing to a later
  phase, and no commit after the one `review-record.json` names touches anything outside
  `.aidlc/state/<instance>/`

## Guidance

# Style Guide

## Languages

| Language | Files | Percentage |
|----------|-------|------------|
| TypeScript | 19 | 95% |
| Python | 1 | 5% |

## Conventions

- **Indentation**: 2-space
- **Naming convention**: camelCase
- **Import style**: ungrouped

## Frameworks & Tools

- Node.js
- Vitest

You MUST read `.aidlc/guidance/secure-defaults.md` (Security best practices and secure coding defaults) before continuing this phase, and apply it to every artifact you produce.

## Completion

When exit criteria are met, update `phase-review.yaml` status to `complete` and append a
transition record to `transitions.log` — `aidlc transition <instance>` does both.

Unattended (`AIDLC_UNATTENDED=1`), when review follows testing: this is the release boundary.
The release plan and the blog post files were committed in step 1; end the session after the
transition — no push, pull request, merge or release — per
`.aidlc/resources/rules/unattended.md`.

Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says.
