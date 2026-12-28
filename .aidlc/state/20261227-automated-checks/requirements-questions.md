# Requirements questions

## 1. Which Node version should the check use?

**What it is.** The check installs one version of Node, the program that runs this project, and then builds and tests with it. For example, with Node 22, a pull request that uses a feature found only in Node 24 gets a failed check.

**Why it matters.** The roadmap item asks for "the Node version required by `package.json`", but that file gives a range, not one version. A poor choice hides breakage from people on another allowed version.

**What the repo already says.** `package.json:13` says `>=22`. `demo/README.md:20` says "Node.js 22 or later". `Dockerfile:6` uses Node 24. `roadmap-item.md`, `## Decisions`, allows one version only.

- **A. Node 22 (recommended).** A change that breaks the oldest supported version fails the check. A problem that appears only on Node 24, which the demo image uses, is not caught.
- **B. Node 24.** The check matches the demo image. A change that breaks Node 22 passes, although the project says it supports 22.
- **C. The newest version in the range.** The version changes when Node publishes a release, so a check can start failing with no change here.

**Why A:** it is the only option that tests the minimum the project promises. Changing it later is a one-line edit.

**If you say nothing:** A.

[Answer]: A. Node 22 (unattended default)

## 2. How do we get proof that a failing test fails the check?

**What it is.** The roadmap item wants the pull request description to show that the check really goes red. For example, someone pushes a test saying that 1 equals 2, GitHub marks the check failed, and the description links to that run.

**Why it matters.** The item's main risk is a check that passes without running anything. The proof needs a push to GitHub, and the unattended agent is not allowed to push.

**What the repo already says.** `roadmap-item.md`, acceptance criterion 3, requires the evidence. `.aidlc/resources/rules/unattended.md`, "The release boundary", forbids the agent to push or open pull requests.

- **A. A person opens a throwaway draft pull request (recommended).** The failed run stays available as a link, and the real branch never contains the failing test. It takes a person a few minutes before the merge.
- **B. Push a failing test to the real branch, then revert it.** The proof sits in the same pull request, but its history keeps a deliberate failure, and autopilot may react to the red check.
- **C. Accept a local failure as proof.** Nobody has to do anything, but it does not show that GitHub reports the failure, so the item's criterion is not met.

**Why A:** it meets the criterion and leaves the delivered branch clean.

**If you say nothing:** A, and the pull request waits until the check below is done. The steps are in entry 3 of `unattended-stops.md`.

[Answer]: A. A person opens a throwaway draft pull request (unattended default)
