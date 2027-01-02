# Design: fail the tests when a spec delta is out of date

Source: `requirements.md`. Only test files are added. No product code, document or setting changes.

## Overview

1. **A small reader of specs and spec deltas,** `tools/src/__tests__/spec-deltas.ts`. It calculates revisions as `aidlc` does and lists every entry that is out of date. (AC-1 to AC-3, AC-6 to AC-8)
2. **A test that runs it on the repository,** `tools/src/__tests__/spec-deltas.test.ts`. `npm test` fails when the list is not empty, and prints it. (AC-1, AC-2, AC-5)
3. **A stored copy of the Okta case,** so that the same test file shows that the check finds it. (AC-4)
4. **A comparison with the revisions that `aidlc` recorded** in `.aidlc/specs/archive/`, so that an error in the reader shows as such. (AC-6)

## Existing code this builds on

| Need | Existing code | Use |
|---|---|---|
| Comparing a delta with the specs | None in this repository. `aidlc` does it in its modules `spec/corpus.js`, `spec/delta.js` and `spec/fold.js`, and `scanOutsideFences` in `change/parser.js` (read in 2.118.0) | The rules are written again here, because CI does not have `aidlc` (AC-7) |
| The folder of the project, and reading a file of it | `ROOT` and `read` in `tools/src/__tests__/imports.ts` | As they are |
| Helper beside its test | `stray-files.ts` and `stray-files.test.ts` | The same pattern |
| Stored examples | `tools/src/__tests__/fixtures/` | One new folder |
| Recorded revisions | The list "Operations" in each file of `.aidlc/specs/archive/` | Only read |

## The reader (`spec-deltas.ts`)

```ts
interface Entry {
  operation: "ADDED" | "MODIFIED" | "REMOVED";
  spec: string;
  requirement: string;
  bases: string[]; // the value of every `Base:` line, as written
  text: string;    // the rest of the entry
}

export function revisionOf(text: string): string;                         // 8 characters
export function requirementsOf(spec: string): Map<string, string>;        // name in its compared form → revision
export function entriesOf(requirements: string): Entry[];                 // of the section `## Spec delta`
export function outdatedEntries(root: string): string[];           // one message for each entry, in a fixed order
```

The first three take text, and are exported for the tests. Only `outdatedEntries` reads files, and it takes the folder, so it can also read the stored example and temporary folders.

**Rules taken from `aidlc` (AC-6):**

| What | Rule |
|---|---|
| Revision | The first 8 characters of the SHA-256 of the text. Before that, spaces at the end of each line and blank lines at the start and end are removed, and several blank lines become one |
| Text of a requirement | Everything from its heading `### Requirement: <name>` to the next heading of level 1 to 3, without the last line "_Last changed by …_" |
| Name | Compared without regard to letter case and repeated spaces. When a spec has a name twice, the first counts |
| Section | The first heading `## Spec delta`, in any letter case, to the next heading of level 1 or 2 |
| Entry | `### ADDED`, `MODIFIED` or `REMOVED`, then the spec, a colon and the name |
| Base | `Base:`, `**Base:**` or `**Base**:`, then 8 characters `0-9a-f` |
| Code blocks | Headings and `Base:` lines inside them do not count. A block ends only with the same character, at least as often |

**Which instances are read (AC-1, AC-8).** Every folder in `.aidlc/state/`, except:

- those whose `instance.yaml` has the line `status: complete`, not indented;
- those with a file `<date>-<instance>.md` in `.aidlc/specs/archive/`.

A folder without `requirements.md`, or without a delta, has no entries. Files such as `.gitignore` are skipped.

**What is reported (AC-2, AC-3).** Entries that add a requirement are skipped. For the others, the first line that applies:

| Case | Message after `<instance>: <operation> <spec>: <requirement>` |
|---|---|
| The spec or the requirement does not exist, or the name of the spec does not have the allowed form | the requirement is no longer in the spec |
| No `Base:` line, more than one, or one that is not a revision | the entry has no readable base. The current revision is `<current>` |
| The base differs | written against `<base>`, but the text is now `<current>`. Write the entry again against the current text. If `aidlc spec show <spec>` prints `<base>`, `aidlc` calculates revisions in a new way: change `spec-deltas.ts` |

The name of a spec is checked against the form in the requirements, with at most 64 characters, before it becomes part of a path.

## The tests (`spec-deltas.test.ts`)

| Test | Criteria |
|---|---|
| The repository has no entry that is out of date. The messages are also the message of the assertion, one on each line, so they can be read without the comparison below them | AC-1, AC-2, AC-5 |
| The stored Okta case gives exactly one message, with the requirement, `86db6de5` and `22d888eb` | AC-2, AC-4 |
| In temporary folders: a changed base, a missing requirement, a missing spec, a spec name such as `../x`, and no, two or an unreadable base. All are reported in one run | AC-1, AC-2, AC-3 |
| In temporary folders: a complete instance, an archived one, no `requirements.md`, no delta, only added requirements, and a file between the instances. Nothing is reported | AC-1, AC-8 |
| Differences in spaces, blank lines, letter case and bold text, and examples in code blocks, change nothing. A changed word does | AC-6 |
| For every archived entry, the text gives the recorded revision, both as an entry and written into a spec as `aidlc` does. The operations and bases that are read are the recorded ones | AC-6 |
| The reader imports only modules of Node.js, and not `node:child_process` | AC-7 |

**The stored case.** `tools/src/__tests__/fixtures/outdated-spec-delta/` holds `.aidlc/` with five files, unchanged from `fbb720f`: `instance.yaml` and `requirements.md` of `20261227-okta-source`, and the specs `event-format`, `evidence-access` and `technique-catalog`, which its delta names. They have 48 KB. A file in a folder named `.aidlc` is already skipped by the test that reads all guides.

**The archive test covers the specs (AC-6).** Every requirement in the specs was written there by closing an instance, so its text and revision are in the archive. The test does not compare with the specs themselves: somebody may correct a word there by hand, and that is no error of the reader. The comparison with `aidlc spec show` for all requirements is done by hand in implementation.

## Data flow

`.aidlc/state/*/` and `.aidlc/specs/` → `outdatedEntries` → list of messages → `npm test`. Nothing is written in the repository.

## What was tried

On 2027-01-01, with a draft of both files in a copy outside the repository:

| Tried | Result |
|---|---|
| The repository as it is | No entry reported |
| The stored Okta case | One entry, with `86db6de5` and `22d888eb` |
| All 64 requirements, against `aidlc spec show` | The same revisions |
| All 101 archived entries (64 added, 37 modified) | The recorded revisions |
| An added instance with four faulty entries | All four named in one run |
| `npm run build`'s type check, and the whole `npm test` | Pass. The new file took 0.3 seconds or less |

No archived entry removes a requirement. So the tests of `REMOVED` use made-up examples.

The project compiles for ES2022, which has no `findLastIndex`.

## Decisions

1. **Write the rules of `aidlc` again, in a test helper.** Installing `aidlc` in CI is ruled out by the item. Importing its modules would fail where it is not installed.
2. **Read the status with one pattern, not with the package `yaml`.** One line is needed. ADR-0001 keeps that package to `catalog/sigma-files.ts`, and this stays so. If the pattern ever misses a complete instance, its file in the archive still leaves it out.
3. **Compare with the archive, to tell a change of `aidlc` from an outdated entry.** A list of revisions written by hand would have to be kept up to date. The archive grows by itself, with what `aidlc` really calculated. Until the first instance is closed with a new way of calculating, the last sentence of the message says how to tell.
4. **Store the Okta case as files.** CI has no Git history (AC-7). A shortened example would be smaller, but would not show that the real one is found.
5. **Ignore entries that `aidlc` refuses for other reasons,** such as a misspelt operation. The requirements leave them out.

None is project-wide: no dependency or service is added, and one commit undoes them.

## Non-functional requirements

- **Security:** no sign-in, credential, connection or infrastructure changes, so no security confirmation is needed. Names of specs are checked before they are used in a path. Names of instances come from the folder itself.
- **Data safety:** the tests write only in temporary folders, which they remove.
- **Running time:** about a hundred small files, far below a second.
- **Compatibility:** only functions of Node.js 22. Names are sorted, so the order is the same on macOS and Linux.
- **Accessibility:** the message is plain text. Nothing depends on colour.

## Risks

| Risk | What limits it |
|---|---|
| `aidlc` changes how it calculates a revision or writes an entry. | The archive test fails after the next close, and the message names the command that tells the two cases apart. |
| The reader misses an entry that `aidlc` reads. | The archive test compares the number, operation and base of all entries with the recorded ones. |
| A change of the format of the archive makes that test fail or read nothing. | It expects at least one operation in each file, as many as there are entries. |

## Acceptance criteria

| Criterion | Where |
|---|---|
| AC-1, AC-3, AC-8 | The reader: which instances are read, what is reported |
| AC-2 | The reader: what is reported; the first two tests |
| AC-4 | The stored case |
| AC-5 | The first test |
| AC-6 | Rules taken from `aidlc`; the archive test |
| AC-7 | Decisions 1 and 4; the last test |

## Open decisions

Nothing open
