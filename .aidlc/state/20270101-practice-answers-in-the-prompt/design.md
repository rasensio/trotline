# Design: no answers of a practice incident in the agent's prompt

The examples in three report formats get a new, made-up story. The instructions get one new step and one new rule. A new test compares the prompt with the answer keys, the evidence and the mapping packs. The pages about the runs say which prompt the runs had, and that prompt is stored.

No code outside tests changes. There is no new package, service, store or data flow, so there is no diagram. No sign-in, permission or credential is touched, so no security confirmation is needed. Nothing has a user interface, so the accessibility guidance does not apply.

## What exists already

Read at `d36f0855`.

| Need | Existing code | Use |
|---|---|---|
| The examples and the rules of the formats | `workflow/schemas/indicator-matrix.md`, `technique-coverage.md`, `timeline.md` | Changed |
| The steps of each phase | `workflow/system-prompt.md`, "Phase 4 — Scope Determination" | One step more |
| The prompt | `adapters/claude-code/compose-prompt.sh` writes `adapters/claude-code/prompt.md` | Run again, not changed |
| A list of approved vendor words in examples | `APPROVED` in `tools/src/__tests__/neutral-workflow.test.ts` | Gets 7 entries; the limit of 10 stays |
| Find a whole value in a text | `has` in `evaluation/__tests__/published-runs-docs.test.ts` | The same rule in the new test |
| Which operation belongs to which technique | `loadCatalog().linksByEvent` in `catalog/load.ts` | As it is |
| A list of safeguards, with a test | `docs/workflow-safeguards.md`, `tools/src/__tests__/workflow-safeguards.test.ts` | One entry more |

Nothing compares the prompt with the answer keys today, except for the page about the runs. That test only checks that the page tells the truth, so the comparison is new.

## The new story (AC-1, AC-2, AC-4, AC-8, AC-12)

Somebody uses the account of `greta.olsen`, who edits a web shop, to send text messages at the shop's cost. They change who can use the role `shop-notices`, delete a log group, and send 2,140 messages. No practice incident has a web shop, text messages or any of these names.

`indicator-matrix.md`:

```
| Source IP | source-ip | Office network 10.24.0.0/16 | 2001:db8:9c::4e (unrecognized external) | confirmed-unauthorized | Phase 2 baseline; greta.olsen works from the office network only |
| User agent | user-agent | A browser on macOS | A script library on Linux | suspicious | Phase 2 baseline; different tooling than the identity's norm |
| API pattern | api-pattern | Edits pages of the web shop | `UpdateAssumeRolePolicy` on the role shop-notices | confirmed-unauthorized | No change of a role by greta.olsen in the 90 days before |
```

`technique-coverage.md`:

```
| Persistence | T1098.003 | CONFIRMED | `UpdateAssumeRolePolicy` on the role shop-notices by greta.olsen from 2001:db8:9c::4e at 11:09 |
| Defense Impairment | T1685.002 | CONFIRMED | `DeleteLogGroup` on shop-notices-log by greta.olsen from 2001:db8:9c::4e at 11:14 |
| Impact | T1496.003 | CONFIRMED | `Publish` by shop-notices from 2001:db8:9c::4e, 2,140 text messages from 11:20 to 11:52 |
| Defense Impairment | T1578.005 | RULED OUT | Searched `RequestServiceQuotaIncrease` in all regions from 10:00 to 14:00: 0 results |
| Collection | T1114.002 | VISIBILITY GAP | The source for access to mailboxes is absent; whether the mail of greta.olsen was read cannot be determined |
```

`timeline.md`:

```
| 11:02 | greta.olsen | 2001:db8:9c::4e | `Publish` | region-1 | denied | Impact | First activity from this address; the account may not send text messages |
| 11:05 | site-release | 10.60.8.15 | `UpdateService` | region-1 | success | — | Planned release, as on other days |
| 11:09 | greta.olsen | 2001:db8:9c::4e | `UpdateAssumeRolePolicy` | region-1 | success | Persistence | Lets greta.olsen use the role shop-notices |
| 11:14 | greta.olsen | 2001:db8:9c::4e | `DeleteLogGroup` | region-1 | success | Defense Impairment | Removes shop-notices-log; its earlier records are gone, and a visibility gap begins |
| 11:20 | shop-notices | 2001:db8:9c::4e | `Publish` | region-1 | success | Impact | First of 2,140 text messages |
```

- **The headers, the status words and the number of rows stay.** The sentence about plain words goes from both files.
- **In an example, only operations stand in backticks.** So a test can tell them from accounts.
- **The ruled-out row has a technique that no key has,** with the one operation that the mapping packs link to it.
- **No address is in a network of the evidence.** The incidents use all three IPv4 ranges for documentation, mostly one for attackers and one for harmless people. So the unknown address is an IPv6 one, and the office has a private range. The test compares the first three groups of an address. Two likenesses are left and accepted (code-review F14): the home address of a harmless person in Larkfield is in the same IPv6 range for documentation, `2001:db8::/32`, and `site-release` works from a private address ending in `.15`, as a harmless service user in Northgate does.
- **The gap is a whole source that is absent.** No key has a gap about mailboxes.
- **The same technique IDs as in keys:** T1098.003 and T1685.002, and T1496.003, which counts for T1496 of `demo-incident`. The roadmap item allows this. The operations beside them are none that a key accepts.

**Read beside the five incidents.** Each has other accounts, another aim and another order of events:

| Incident | What it is about | What the new story shares with it |
|---|---|---|
| `sample-incident` | A stolen key of a build account: new administrators, deleted files, AI models | A change of permissions and an attack on logging, with other operations |
| `demo-incident` | A guessed password, copied files, coin mining | Costs for the owner |
| `northgate-incident` | A stolen key, copied files, instructions hidden in the logs | A new address |
| `larkfield-incident` | Okta only: rejected pushes, reset factors, a payroll application | A named person's account |
| `wexcombe-incident` | Okta and AWS: one person with two names, a database server | A named person's account |

What is shared is common to most attacks.

## The instructions

**Names as the source writes them (AC-5).** The same item goes into "Rules" of all three formats:

```
- Write accounts and operations as the source writes them, such as `first.last` and not
  only "First Last". An analyst searches the logs for exactly these names.
```

**What each log covers (AC-6).** A new step in Phase 4 of `workflow/system-prompt.md`, right before "Surface visibility gaps":

```
- [ ] For each kind of log, say which resources it covers and which it does not. Compare the
  resources that the snapshot, the findings and the other logs name with those that have
  records in this log. No records of a resource can mean that nothing happened, or that
  nothing was logged: unless the evidence shows which, the resource counts as not covered.
  Write each one that is not covered as a visibility gap, with what cannot be determined.
```

It stands in Phase 4 because the resources are known only after Phase 2. It says how to find the gap, because no tool reports it. It gets the entry SG-196 in `docs/workflow-safeguards.md`: kind "visibility gap", words "new", and before "none, added by `20270101-practice-answers-in-the-prompt`".

## Why all three AWS reports missed the partial logging (AC-7)

Read for this: "What reading the reports showed" in `evaluation/runs/README.md`, the three stored reports, and the evidence. **The reports do not show why.** They show this:

- **None says anything about it.** No report says that object access is recorded for some buckets and not for others, in the gaps or anywhere else. Run 1 advises to "log object access on sensitive buckets", without saying that it is missing today.
- **Every gap that they name is of another kind:** a log that ends too early, a field or a command text that is missing, a type of resource that the snapshot lacks, a conflict between two sources, records that were not read, or a source that is absent. None is about one resource among several. The coverage report of the prompt asks for most of these kinds, and no instruction asks for a comparison by resource.
- **The evidence has what is needed, in two places.** The snapshot lists six buckets. CloudTrail has object events of two of them, `example-config-backup` and `example-prod-data-lake`. All three reports used the snapshot, and name only these two as affected.
- **No tool says it.** `list_sources` shows CloudTrail as `available`.
- **The hint did not help.** The example in the prompt and the advice for AWS both name such a gap.

So a missing instruction is a likely reason, and not a proven one. AC-6 adds it. Only new runs can show whether it helps. The complete output of the sessions is not published and was not read.

## The stored prompt (AC-3)

`evaluation/runs/prompt-f6a7ce7.md` is a copy of `adapters/claude-code/prompt.md` at commit `f6a7ce7`. Today's file is still the same, so the copy is made before anything else changes. The page about the runs links to it.

- **A test proves that it is the right file, without Git history.** It computes the ID that Git gives to this content and compares it with `c7ee11406f9c094cd8a9463afe1ad24988e94d18`, which is the ID of the file in that commit.
- "code-review F4" in `published-runs-docs.test.ts` reads this copy in place of today's prompt. Its table of values stays.
- The folders of the runs do not change (AC-10).

## The new test

`tools/src/__tests__/prompt-examples.test.ts` runs no model and uses no network. Keys, evidence and packs are read from their folders, so new ones are included. Its checks are functions that take the prompt as text, so that the stored prompt can be put in.

| Check | What it compares | Criteria |
|---|---|---|
| Indicators | The whole prompt with `iocs`, `mustNotFlagAsMalicious[].principal` and `requiredLinks[].names` of each key. Whole values, any letter case. `ssm:SendCommand` counts as `SendCommand` too. A failure names the value and the key | AC-1 |
| Names | Each address, and each name with a dot or a hyphen, in the example rows with every file under `evidence/`. Words that the "Format" section of the file has in backticks are left out, such as `source-ip` | AC-2 |
| Gap words | The example rows with the `keywords` of each gap | AC-2 |
| Networks | The network of each address in the example rows with the addresses under `evidence/` | AC-2 |
| Evidence words | Each row of the technique coverage, in any status, with the `evidenceWords` of the same technique or its parent in a key | AC-2 |
| Operations | Each text in backticks in an example row is the name of an event in a mapping pack, with or without its service. Where the row has a technique, a pack links the two. Each CONFIRMED row and each cell "Event" has at least one | AC-4, AC-8 |
| Sentences | The rule of AC-5 is in each of the three formats, the step of AC-6 is in Phase 4, both are in the prompt, and the sentence about plain words is in no file | AC-4 to AC-6, AC-8 |

**It is shown to fail.** With the stored prompt, the check of indicators gives exactly `ci-deploy-svc`, `backup-monitor-svc`, `198.51.100.42` and `198.51.100.44`, all for `sample-incident`. The other checks fail for it or for a changed row. Guards make sure that each list has entries, so that no check passes on nothing.

**Gap words are checked in the examples only.** The instructions name the field `unknownKind`, which is a gap word of the Larkfield key. That is the name of a field of the tools, and not an example.

## Changes to existing tests

| File | Change | Criteria |
|---|---|---|
| `tools/src/__tests__/neutral-workflow.test.ts` | 7 entries in `APPROVED`: `UpdateAssumeRolePolicy` in all three formats, `DeleteLogGroup` in two, `RequestServiceQuotaIncrease` in the technique coverage, `UpdateService` in the timeline. `Publish` is an ordinary word and needs none. The comment says why the list is no longer empty | AC-11 |
| `tools/src/__tests__/current-tactics.test.ts` | Looks for the row with `DeleteLogGroup` in place of "Turn off audit logging" | AC-12 |
| `tools/src/__tests__/workflow-safeguards.test.ts` | Phase 4 has 8 steps in place of 7, and is among the headings with new safeguards | AC-6 |
| `evaluation/__tests__/published-runs-docs.test.ts` | Reads the stored prompt, checks its ID, and holds the new wording | AC-3, AC-9 |

## The documents (AC-3, AC-9)

| File | What it says afterwards |
|---|---|
| `evaluation/runs/README.md`, "What the agent can see" | In the past tense: what the prompt of the published runs had, with a link to the stored copy. Then: the examples were replaced after the runs, so later results cannot be compared as if only chance differed. Then: the runs also got the advice for AWS in the answer of `list_sources`, with the example "S3 data events not enabled on 3 of 5 buckets", and it is still there |
| The same page, "Why techniques earned nothing" | The format of the runs used plain words, with a link to the stored prompt. Today's format names the operations |
| `evaluation/README.md`, "What these numbers cannot show" | The prompt of these runs used values of the AWS incident. Today's does not |
| `docs/workflow-safeguards.md` | SG-196. No other entry changes, because no quoted words move |

The other files of the table in `requirements.md` are read in full during implementation, and changed only where a statement became untrue. A search for the old names and for statements about the examples found nothing in them.

## Decisions

1. **A new story in place of neutral placeholders.** `<account>` or `user-1` would also give nothing away. Rejected: AC-4 asks for real names of operations, and the agent seems to copy the style of an example.
2. **Operations of one vendor, and 7 approved entries.** Operations of Okta contain no word that the neutral test finds, so they would need no entry. Rejected: the packs link no operation of Okta that turns off or removes logging, and AC-12 needs one. Two of the five incidents also use about half of the linked ones.
3. **The old prompt is stored as a file.** Reading it with `git show` fails in a copy without history, and the clean copies for runs have none. A list of the values alone would not let a reader check the page.
4. **One test file for the prompt and the examples,** beside the other tests of the workflow, because AC-4 asks for this folder.
5. **The new step is in Phase 4 and not in "Coverage report".** That report comes before the resources are known. The final assessment lists all gaps anyway.

None of these binds the whole project, so the decision register gets no entry. `ADR-0001` is not touched.

## Tried out

The new texts, the stored copy and a new prompt were tried in a temporary copy of the repository, with the real tests. Beside an unchanged copy, 13 tests failed, and all of them are in the four files of "Changes to existing tests". The other checks of the new test were run as a short script: nothing was found for the new examples, and the old prompt failed for its indicators, its names, its missing operations and one earned technique. The build passed.

## Quality and security

- **Security:** addresses are from ranges reserved for documentation or private ones. The names are made up, and there is no secret. No safeguard loses a word. The stored prompt passed the existing check for personal data and credentials.
- **Cost and speed:** the new test only reads files.
- **Accessibility and performance:** not affected.

## Risks

| Risk | What is done |
|---|---|
| The agent looks for these operations in a case of another vendor | They stand only in examples, and the format says to use the names of the source |
| The step of AC-6 produces many gaps that do not matter | It asks for resources that the evidence names, and not for all that could exist. New runs will show it |
| A later pass on `sample-incident` is weaker proof, because AC-6 was written after its gap was missed | The page says that the prompt changed. `20270102-second-evaluation-runs` says it too |
| A later incident uses a name of the examples | The new test fails and names it |
| Two stories are alike in a way that no test finds | The table above compares them, and the review phase reads them again |

## Criteria

| Criterion | Where |
|---|---|
| AC-1, AC-2 | The new story, The new test |
| AC-3 | The stored prompt, The documents |
| AC-4, AC-8 | The new story, The new test |
| AC-5, AC-6 | The instructions, The new test |
| AC-7 | Why all three AWS reports missed the partial logging |
| AC-9 | The documents |
| AC-10 | Only new or listed files change. The branch is compared with `main` in the last task |
| AC-11 | Changes to existing tests. The headers and safeguards are held by existing tests |
| AC-12 | The new story, `current-tactics.test.ts` |

The question about the advice for AWS in `requirements-questions.md` still waits for a person. This design follows its option A. The design itself adds no question.

Nothing open
