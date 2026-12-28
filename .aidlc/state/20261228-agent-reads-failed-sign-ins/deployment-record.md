# Deployment record: tell the agent how to recognise a failed sign-in

## Release plan

### What is released

The agent's instructions now say how to tell whether a call failed. Before, they named only the error code, and a failed sign-in to the AWS console often has none, so an agent could report it as a success.

- **The system prompt** (`workflow/system-prompt.md`) says that a call failed when it has an `errorCode`, or when it is a sign-in event whose `responseElements` in `raw` says `Failure`. A missing `errorCode` alone does not prove that a sign-in succeeded.
- **The timeline format** (`workflow/schemas/timeline.md`) defines Result by the same rule and has a new value, `unknown`, for a sign-in that shows no result.
- **The generated prompt** (`adapters/claude-code/prompt.md`) is rebuilt from both.
- **Nine new tests** in `tools/src/__tests__/guides.test.ts`. They fail when either text loses the rule, or names the error code anywhere outside the sentences of the rule.

No tool, stored reference result or evidence file changes. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`; the next agent run that uses the prompt follows it. Nobody has to change a setting.

### Steps, in order

1. Open the pull request from `feat/20261228-agent-reads-failed-sign-ins` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
3. Merge. `main` has newer commits that also change the system prompt and the generated prompt. If the merge reports a conflict in `adapters/claude-code/prompt.md`, rebuild that file with `./adapters/claude-code/compose-prompt.sh` instead of editing it.

No step needs a person.

## Rollback

Revert the merge commit through a pull request. That restores the earlier texts, the generated prompt and the tests together. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the test that the generated prompt is up to date.

There is nothing else to monitor. The effect on a real agent run is not measured, as the roadmap item accepts.

## Checklist

| Check | State |
|---|---|
| Build and tests | see `code-review.md` for the final code |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | see `code-review.md` |
| Code review | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- Updated: none. No page in `docs/` describes these instructions, and `docs/ocsf-aws-mapping.md` already states the rule that they now follow.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
