---
name: aidlc-testing
description: Guides the Testing phase — verifying implementation against requirements
phase: testing
priority: 50
---
<!-- aidlc:generated version=2.108.0 sha256=bd5ef36e13f7 -->
<!-- Generated file — do not edit; the next `aidlc update` overwrites it.
     Framework prose: edit the canonical body in @rasensio/aidlc-content.
     Project prose: edit .aidlc/context/*.md — those survive regeneration. -->
# Testing Phase

## Purpose

Verify that the implementation satisfies all acceptance criteria. Produce evidence of correctness through automated tests and manual verification where needed; a step a person runs is handed over as `.aidlc/resources/rules/handoff.md` says.

## Entry Criteria

- Implementation phase complete
- The instance is claimed by this session

### Entering in a fresh session

Testing averages 344k tokens today, more than twice implementation's start, almost entirely
inherited. Read only:

- `instance.yaml`
- `requirements.md` — the acceptance criteria, which are what tests are traced to
- `code-complete.md` — what implementation says it delivered
- `tasks.md` — which tasks claim which criteria

Not `design.md`: the design's job ended when the code existed, and the test verifies the
code against the *requirements*. Not the implementation conversation.
See **The context rule** (`.aidlc/resources/rules/context.md`).

## Required Artifacts

- Test files covering acceptance criteria
- The artifacts your template's testing phase declares in `required_artifacts` — `test-results.md` for
  every built-in template. Read `phase-testing.yaml` in the instance state dir if unsure. Whatever the
  filename, the content is the test plan, results summary, and coverage notes.

## Instructions

> **gate** — a check that must pass before work moves to the next phase, run by `aidlc gate` in CI or by `aidlc transition` locally.
> **artifact** — a document a phase is required to produce, such as requirements.md or test-results.md, committed alongside the code it describes.

1. **Review acceptance criteria.** Read `requirements.md` (or task description for Micro scope). Each criterion needs at least one test. Read the always-read guidance layers from `.aidlc/guidance/index.yaml` — see **The always-read rule** (`.aidlc/resources/rules/always-read.md`) for which layers those are and when to reach for the full `lessons.md`.
2. **Write automated tests.** Follow the project's existing test patterns:
   - Unit tests for pure logic and edge cases
   - Integration tests for component interactions
   - Property-based tests where inputs have broad domains
   - **Reference AC IDs.** When `requirements.md` defines `AC-n` criteria, each test names the criteria it verifies — in the test name or a comment (e.g. `// AC-3`). The testing-phase gate scans test files for these references and fails on any active criterion with none. If two instances define the same ID, qualify the reference as `<instance>/AC-n`.
   - **Test the shape.** A `WHEN`/`WHILE`/`IF`/`WHERE` criterion names its own test: set up the condition, assert the `SHALL` response. An `IF` criterion is tested by causing the unwanted condition, not by the happy path.
   - **Unchanged behaviour.** Whatever the template, each criterion under that heading in `requirements.md` gets a test that passes before the change and after it. Put `<instance>/AC-n` in that test's name, so the baseline check below lists it as exempt instead of as a test that cannot fail.
3. **Run tests.** Execute the project's test suite. All new tests must pass.
   - **Verified mode.** When `.aidlc/config.yaml` sets `assurance: { default: verified }`, the testing gate accepts only a receipt the CLI wrote. Commit the code under test, then run `aidlc verify <instance>`: it runs `verify.command` and writes `receipt.json` in the instance state directory. The gate refuses a receipt that failed, was taken with uncommitted changes, ran a different command, or predates a later change outside the instance state directory — re-run `aidlc verify` after any such change. Never write or edit `receipt.json` yourself, and never change `verify.command`; a person sets it.
   - **New tests must be able to fail.** When `.aidlc/config.yaml` sets `verify.baseline.command`, commit, then run `aidlc verify <instance> --baseline`. It runs the test files added or changed since the merge base with `main` against the code from before the change, in a temporary worktree, and writes the baseline result, `baseline.json`. It lists every new test that already passes there: such a test proves nothing about the change, so rewrite it to pin the new behaviour, commit, and run it again. A listed test that only exercises a test fake keeps its assertions: move them into a test that also drives the changed code. Never drop an assertion an acceptance criterion asks for to clear the list. A test whose name cites an "Unchanged behaviour" criterion as `<instance>/AC-n` is expected to pass there and is listed as exempt. In verified mode the testing gate refuses without a clean, current result; in solo mode it warns. Never write or edit `baseline.json` yourself, and never change `verify.baseline`; a person sets it.
4. **Document results.** Write the phase's required artifact (see Required Artifacts above) with:
   - Test plan (what was tested and why)
   - Results (pass/fail counts, any notable findings)
   - Coverage notes (which criteria are covered, any gaps)
   - **`ac-coverage` block for indirect coverage.** A criterion verified manually or outside scannable test files is claimed in a fenced code block whose info string is `ac-coverage`, one `AC-<n>: <evidence>` line per entry — the gate unions these with scanned references:

     ```ac-coverage
     AC-7: verified manually — see results table above
     ```
   - **A check only a person can do.** Something a person must do by hand before the merge, which no test here can — a tab drawing in the real app — is handed over as `.aidlc/resources/rules/handoff.md` says. Unattended (`AIDLC_UNATTENDED=1`), log it in `.aidlc/state/<instance>/unattended-stops.md` with **Type:** `open-question` and a `**Check:** <what to do>. Pass: <what a pass looks like>` line, on one line: autopilot asks the person what the check showed once the pull request is open, and does not merge before it passed. Log it once: when an earlier phase's entry has the check, correct that entry's Check line instead. Never write its result yourself, and leave the line out when the question is a choice.
5. **Address failures.** If tests reveal bugs, fix the implementation. Do not skip or weaken tests to force a pass.
6. **Update the living system diagram when there is no deployment phase.** When the instance's
   template has a deployment phase, skip this step: deployment does it. Otherwise this is the last
   phase before merge, so do it here, and only when this instance drew `architecture-diagram.md`:
   - In this instance's own branch, make `.aidlc/architecture/system.md` match what was built, not
     what design planned.
   - When the file does not exist, create it and its folder by copying
     `.aidlc/resources/templates/system.md`, leaving out the `<!-- aidlc:generated … -->` comment under its title. When
     `.aidlc/context/architecture.md` exists and has no line naming `.aidlc/architecture/system.md`,
     add a `## System Diagram` section with the line "The system as it stands is drawn in
     `.aidlc/architecture/system.md`. Read its section headings first, then only the diagrams the
     work touches." — never a diagram.
   - Edit only the diagrams the work touched and leave the rest as written. Never regenerate the
     whole file.
   - Read `.aidlc/guidance/mermaid-diagrams.md` before editing.
   - Name the diagrams changed in the testing artifact, or say none applied. No gate checks it.

## Exit Criteria

- All acceptance criteria have corresponding test coverage
- All tests pass
- Every artifact the template's testing phase requires exists, with a results summary
- No critical bugs remain open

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

## Security Testing

When the work under test touches a trust boundary (user input, auth, file paths,
subprocess or query construction, deserialization), the suite MUST include
negative security tests, not only happy paths:

- Inputs crafted to escape the intended context: injection payloads for shell,
  SQL, path (`../`), and template sinks the code actually has
- Requests without credentials, and with valid credentials for the WRONG user or
  role, asserting they are rejected
- Malformed and boundary inputs (empty, oversized, wrong type) asserting safe
  failure — no stack traces or internals in the response

Run the project's dependency audit (e.g. `npm audit`, `pnpm audit`) once per
testing phase and record newly introduced advisories as findings.

When the instance's review ran before testing (its `instance.yaml` has no
`review_after_testing: true`), read `code-review.md.review.md` in the instance state directory.
For each finding whose Status is `resolved` and whose severity is `critical` or `major`, whatever
its **Lens**, add a test that fails on the code before the fix, and cite the finding in the
test's name or a comment: `code-review F3`. List those tests in the testing artifact. When review
follows testing, the review phase adds those tests with each fix instead.

## Security Confirmation

Unattended (`AIDLC_UNATTENDED=1`): nobody can confirm, so everything this section asks to confirm is a hard stop, per `.aidlc/resources/rules/unattended.md`.

If testing requires:
- Access to production-like environments
- Use of real credentials or sensitive data
- Execution of destructive operations (even in test environments)

You MUST describe the action, confirm it targets a safe environment, and wait for user acknowledgment before proceeding.

## Completion

When exit criteria are met, set each required artifact, and the phase's own `status`, to `complete` in `phase-testing.yaml`, then run `aidlc transition <instance>`. It checks the gate and records the move; until it runs, the instance is still at testing. Never write a `transitions.log` line by hand.

Unattended (`AIDLC_UNATTENDED=1`), when review follows testing (`review_after_testing: true`): the end of testing is not the release boundary. Run the transition to review, commit, and end the session. Running it does not start the next phase, so a prompt that says not to start the next phase does not rule it out.

Unattended, when review does not follow testing: this is the release boundary. After the transition, write the deployment record's release plan and end the session — no push, pull request, merge or release — per `.aidlc/resources/rules/unattended.md`.

Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says.

**Changing a completed phase's artifact.** Do it only through an amendment — append an
`## Amendment <n> — YYYY-MM-DD` section to `requirements.md` with `Retires:`, `Issues:`,
`Reopens:` and `Reason:` bullets, then run `aidlc amend <instance>` (start with `--impact`
to see what still cites the retired criteria). Editing the artifact directly leaves every
gate passing while the requirements and the code disagree.

