# The hand-off rule

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

This file is the only statement of the rule. Skills and the other rules point here instead of restating it.

**A step you hand to a person stands on its own.** They should be able to do it on the first read, without scrolling back, opening another file or asking what you meant.

## When it applies

Any step you ask a person to carry out: a command in their terminal, a sign-in, a file upload, clicks in an admin screen or a cloud console, a job to re-run. A decision is not a hand-off; ask it through the **Question Protocol** (`.aidlc/resources/rules/question-protocol.md`).

## What a hand-off states

Written out in the hand-off itself, in this order:

1. **What and why.** What the thing is and why it is needed, in one plain sentence.
2. **Where.** The app or site, the account or login to use, full absolute file paths, and the URL when you know it.
3. **How.** The literal command in a copyable block, or the click path from the page they land on, with any keyboard help they need.
4. **Preconditions first.** A login that has probably expired goes first, as its own step. Anything that must already exist (a PR, a deploy, an earlier step) you check yourself before handing the step over.
5. **When, and in what order.** Now, after X, or not until you confirm Y.
6. **Success, and what to send back.** What they see when it worked, and what to paste back to you, with anything sensitive (keys, tokens, passwords) stripped from it.
7. **No pointer in place of the step.** Never "see step 5", "as in my previous message" or "per the runbook" instead of the step. A link may be added; it never replaces the step.
8. **When it does not match.** What to do if what they see differs: which message to look for, and what to send you instead.

## When autopilot asks before parking

Unattended, when the launch prompt says autopilot asks before parking (`AIDLC_ASK_BEFORE_PARK=1`), a hard stop's log entry carries these lines after **Why:**, one each, so the question autopilot puts to a person names both sides and where a value goes:

- **Needs:** what the item needs to carry on.
- **Clashes with:** for a design clash, the rule or decision and its file.
- **Recommend:** the way on, and why.
- **Secret:** for a value only a person may hold, `file <path>` — a path in this worktree that git ignores, preferred — or `env <NAME>`. Never the value, or a hint of it.

Then release the claim and end with outcome `parked`; do not run `aidlc roadmap park`. The person places the value or gives guidance, and autopilot relaunches the item.

## Example — the 2026-10-30 certificate

**Bad:**

> Upload the certificate (step 5), then revoke the old tokens (step 6).

**Good:**

> Salesforce needs the public certificate of the new signing key, so the ingest job can sign in without a password. Do this after I confirm the deploy finished.
>
> 1. Sign in to Salesforce at `https://login.salesforce.com` as `<admin-login>` (org `<org-name>`). If you were signed in yesterday, sign in again; the session has probably expired.
> 2. Click the gear icon, top right → **Setup** → type **App Manager** in Quick Find → on the `<app-name>` row, the arrow at the far right → **Edit** → tick **Use digital signatures** → **Choose File**.
> 3. Pick `/Users/<you>/projects/<repo>/certs/<name>.crt`. The `certs` folder is hidden in the file chooser on macOS: press `Cmd+Shift+.` to show it.
> 4. Click **Save**. Success: the page shows **Digital Signature: <name>.crt** under API settings. Send me that line.
>
> If **Use digital signatures** is missing, OAuth is turned off for the app: send me a screenshot of the API settings box, with nothing else on screen.
