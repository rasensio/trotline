# Design: tell the agent how to recognise a failed sign-in

Source: `requirements.md`.

## Summary

Two sentences in the agent's instructions are replaced, the generated prompt is rebuilt, and a test guards the new rule. The rule is the one the tools already use. No tool, evidence file or dependency changes.

## Existing code this builds on

| What exists | What happens to it |
|---|---|
| `workflow/system-prompt.md`, "Core assumptions", the item on failed calls | Rewritten. |
| `workflow/schemas/timeline.md`, "Format", the item on Result | Rewritten. |
| `adapters/claude-code/compose-prompt.sh` | Run as it is. It writes `adapters/claude-code/prompt.md`. |
| `tools/src/__tests__/guides.test.ts` | Gets one new group of tests. It uses the existing helpers `read` and `oneLine`. |
| `tools/src/__tests__/generated-prompts.test.ts` | Unchanged. It already fails when the generated prompt is out of date. |
| `readStatus` in `tools/src/aws/cloudtrail.ts` | Unchanged. The texts follow its rule. |

A search of `workflow/` and `prompt-preamble.md` for "fail", "error" and "success" found no other text that says how to tell a failed call.

## Components

### 1. The system prompt (AC-1, AC-2, AC-6)

The item becomes:

```markdown
- Failed calls are evidence, not noise — they often reveal an actor probing for
  permissions they do not have. A call failed when it has an `errorCode` (e.g.
  AccessDenied), or when it is a sign-in event (`signin.amazonaws.com`) whose
  `responseElements` in `raw` says `Failure`. A missing `errorCode` alone does not
  prove that a sign-in succeeded: it succeeded only when `responseElements` says
  `Success` and there is no `errorCode`. When it shows neither a failure nor
  `Success`, the result is unclear; say so.
```

### 2. The timeline format (AC-3, AC-6)

The item becomes:

```markdown
- **Result** — `denied` for a failed call: one with an `errorCode`, or a sign-in
  event (`signin.amazonaws.com`) whose `responseElements` in `raw` says `Failure`,
  even without an `errorCode`. `unknown` for a sign-in event that shows neither a
  failure nor `Success`. `success` for every other call.
```

The rule to include denied calls and the example table stay as they are.

### 3. The generated prompt (AC-4)

`./adapters/claude-code/compose-prompt.sh` is run and its output committed together with the texts. Otherwise two existing tests fail in that commit.

### 4. The test (AC-5, AC-6)

A new group in `guides.test.ts` checks each of the two files in two ways:

- **The rule is there.** The text, with line breaks removed, contains each sentence of the rule. For the system prompt that includes the sentence that failed calls are evidence, not noise. For the timeline it includes "Include denied calls."
- **Nothing else contradicts it.** `errorCodeOnly(text)` returns each paragraph, list item or table row that mentions the error code, also written as "error code", outside the sentences of the rule. The result must be empty. (Changed in review, F2: the first version accepted any item that held the parts of the rule, and so missed a wrong sentence added to that item.)

```ts
/** The paragraphs, list items and table rows that name the error code outside the sentences of the rule. */
function errorCodeOnly(text: string): string[]
```

`errorCodeOnly` is also run on both of today's sentences and on a sentence in other words ("A call without an error code succeeded."). It must report each one. It must also report the rule's own list item when a wrong sentence is added to it.

## Data flow

`evidence_search` → `raw.errorCode` and `raw.responseElements` → the agent applies the rule → Result in the timeline, and the conclusions. Only the rule changes.

## What was checked first

The change was tried in a temporary copy, which is not part of this branch:

- The type check and all 1,025 tests passed with the new texts, the rebuilt prompt and the new tests.
- With today's text put back in one file at a time, the new test for that file failed.
- The rebuilt prompt differs from the present one only in the two items.
- The 23 sign-in events in `demo-incident` have no `errorCode`. By the rule, 16 are failed and 7 successful, as `requirements.md` says.

No agent was run. The effect on a real investigation stays unmeasured, as the item accepts.

## Decisions

1. **The whole rule stands in one list item in each file.** The test can then require that every mention of the error code comes with the sign-in rule. Rejected: a separate item for sign-ins, because the item on failed calls would still name only the error code when read alone.
2. **The rule is written in both files.** Rejected: the timeline refers to the system prompt. AC-3 asks for the definition there, and each file is also read alone.
3. **The test compares whole sentences.** Rejected: checking only for some words, because a sentence with the opposite meaning can hold the same words. The cost is that anyone who rewords the rule must also change the test. `20261227-neutral-workflow` will have to do this.
4. **The instructions say "unclear" and the timeline says `unknown`.** The first describes the result, the second is the value to write.

## Non-functional requirements

- **Security:** no sign-in code, permission, credential, network use or infrastructure is involved, so no security confirmation is needed. The agent reads one more field of `raw`, which stays untrusted evidence.
- **Size:** the generated prompt grows by 8 lines.
- **Compatibility:** no parameter, returned field or dependency changes.
- **Accessibility:** no user interface.

## Tests

| Criterion | How it is shown |
|---|---|
| AC-1, AC-2, AC-3 | The new test compares the sentences. |
| AC-4 | The existing test in `generated-prompts.test.ts`. |
| AC-5 | The tests of `errorCodeOnly`. The testing phase also puts today's text back in each file, in a temporary copy, and sees the test fail. |
| AC-6 | The new test, and the diff: the lines around both items do not change. |
| AC-7 | `git diff --stat main...HEAD` shows no change to tool code, stored reference results or `evidence/`. `npm test` passes. |

## Risks

| Risk | What limits it |
|---|---|
| A contradiction that does not mention the error code, such as "a sign-in with no error succeeded", is not found | The right rule must still be present. The limit is accepted. |
| The rule in the texts and the rule in the tools drift apart | Nothing compares them. The tools' rule has its own tests, and the mapping document describes it. |

Nothing open.
