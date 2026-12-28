# Requirements: tell the agent how to recognise a failed sign-in

Source: `roadmap-item.md`.

The agent's instructions say that a call failed when its record has an `errorCode`. Failed sign-ins to the AWS console often have none, so an agent that follows the instructions can report a failed sign-in as a success. This change corrects the instructions. It changes no tool.

## What happens today

Read in this branch at `78d3a0f`; the counts come from the evidence files.

- **The system prompt names only the error code.** "Failed calls (`errorCode` present, e.g. AccessDenied) are evidence, not noise" (`workflow/system-prompt.md:48`).
- **The timeline format does the same.** Result is "`success` or `denied` (from `errorCode`)" (`workflow/schemas/timeline.md:17`). It has no value for an unclear result.
- **The generated prompt repeats both** (`adapters/claude-code/prompt.md:101` and `:534`). `compose-prompt.sh` builds it from the two files above, and `tools/src/__tests__/generated-prompts.test.ts` checks that it is up to date.
- **The tools already use the right rule.** An event failed when it has an error code, or when it comes from `signin.amazonaws.com` and a value in its `responseElements` is `Failure`. A sign-in event that shows neither a failure nor `Success` is unknown (`tools/src/aws/cloudtrail.ts:80-93`; `docs/ocsf-aws-mapping.md:175-179`).
- **The description of `errorsOnly` carries the warning**: "a missing errorCode does not mean success" (`tools/src/tools.ts:47-50`). The instructions do not.
- **The agent can see the result.** `evidence_search` returns the original record in `raw`, including `responseElements`. It does not return the status itself.
- **`demo-incident` holds 16 failed console sign-ins**, all with `"ConsoleLogin": "Failure"`, an error message and no error code. It also holds 7 successful ones, and none without a result. `sample-incident` holds no sign-in events.
- **Unconfirmed:** whether an agent has made this mistake in a real run. The item says that none was checked.

## User stories

- As an incident analyst, I want failed sign-ins shown as failed in the timeline and the conclusions, so that I can trust what the report says about an attack on a password.
- As the agent that investigates for the analyst, I want one rule for failed, successful and unclear sign-ins, so that I do not have to choose between my instructions and the tool description.

## Acceptance criteria

- AC-1: `workflow/system-prompt.md` says that a call failed when it has an `errorCode`, or when it is a sign-in event (`signin.amazonaws.com`) whose `responseElements` in `raw` says `Failure`.
- AC-2: `workflow/system-prompt.md` says that a missing `errorCode` alone does not prove that a sign-in succeeded: a sign-in succeeded only when its response says `Success` and it has no `errorCode`, and is unclear when the response says neither.
- AC-3: `workflow/schemas/timeline.md` defines Result by the same rule: `denied` for a failed call, including a failed sign-in without an `errorCode`; `unknown` for a sign-in that shows no result; `success` for every other call.
- AC-4: `adapters/claude-code/prompt.md` is regenerated with `adapters/claude-code/compose-prompt.sh` and holds the new text of both files.
- AC-5: IF `workflow/system-prompt.md` or `workflow/schemas/timeline.md` again names `errorCode` as the only sign of a failed call, THEN a test in `tools/src/__tests__/guides.test.ts` SHALL fail. The test is shown to reject both of today's sentences.

### Unchanged behaviour

- AC-6: The system prompt still says that failed calls are evidence, not noise, and that they often reveal an actor probing for permissions. The timeline format still says to include denied calls.
- AC-7: No tool, stored reference result or file under `evidence/` changes, and `npm test` passes.

## Roadmap criteria

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-2 |
| AC-2 | AC-3 |
| AC-3 | AC-4 |
| AC-4 | AC-5 |
| AC-5 | AC-7 |

AC-6 states what the item implies: the correction must not weaken the advice around it.

## Decisions

- **The new Result value is `unknown`.** The item asks for a value and does not name it. `unknown` is the word that the tools' own status uses. See entry 2 in `unattended-stops.md`.
- **A failed sign-in is `denied`, not a new value `failed`.** `denied` already stands for every call with an `errorCode`. See entry 3 in `unattended-stops.md`.

## Non-functional requirements

- **Security:** no credential, permission, network use or sign-in code is touched. Text in `raw` stays untrusted evidence: the agent reads the result from it and follows no instruction in it.
- **Size:** the prompt is sent with every run, so the rule is stated briefly.
- **Compatibility:** no parameter, returned field or dependency changes.

## Out of scope

- Any change to a tool or a returned field, such as returning the status itself.
- Removing AWS wording from the workflow (`20261227-neutral-workflow`), which will rewrite these texts later.
- The scoring of agent runs, and a real agent run to measure the effect.
- Sign-in results recorded in other fields than `responseElements`.

## Risks

- **A test on wording misses the same mistake in other words.** An earlier change had this problem (`.aidlc/guidance/lessons.md`, `20261227-remove-live-aws`). AC-5 therefore checks that the right rule is present, not only that today's sentences are gone.
- **The later rewrite of the workflow drops the rule.** The test for AC-5 then fails, so the loss is seen.
- **The effect on a real run is not measured.** The item accepts this. The change removes a contradiction and does not claim a better score.

Nothing open.

## Spec delta

### ADDED agent-instructions: How to tell whether a call failed

The agent's instructions say that a call failed when it has an `errorCode`, or when it is a sign-in event whose response in `raw` says `Failure`. A missing `errorCode` alone does not prove that a sign-in succeeded. In the timeline, Result is `denied` for a failed call, `unknown` for a sign-in that shows no result, and `success` for every other call. `npm test` fails when the system prompt or the timeline format names `errorCode` as the only sign of a failed call.
