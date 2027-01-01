# Requirements: give the guidance on changing a feature a name that fits

Source: `roadmap-item.md`.

"The page" is `.aidlc/guidance/removing-a-feature.md`. It says how to change or remove a feature without leaving outdated text behind. The **index** is `.aidlc/guidance/index.yaml`. An agent that enters a phase is told to read every page in the index that is not marked `on_demand: true`.

## Is the rename needed?

The roadmap item says to check this first: if the requirements sessions of at least three items that change a feature all read the page, nothing is renamed. The check was done on 2027-01-01. **One of three did not read it, so the rename goes ahead.**

A session counts as having read the page when a sentence from its body is in the result of a command in the session transcript. All six sessions below started after the page became always-read, and the index they read lists it without `on_demand`.

| Item | Changes a feature? | Requirements session | Read the page |
|---|---|---|---|
| `20261229-correct-aws-event-names` | Yes: links in the catalog are corrected | `05dcf6e5` | Yes |
| `20261229-presigned-urls-in-reports` | Yes: the scorer finds more secrets | `777b8b10` | Yes |
| `20261227-okta-source` | Yes: evidence and catalog cover more than AWS | `241a9ac1` | **No** |
| `20261229-network-block-for-checks` | No: adds instructions | `dabe5477` | Yes |
| `20261229-stray-files-in-tests` | No: changes three tests | `a284206a` | Yes |
| `20270101-specs-in-change-guidance` | Not counted: it is about the page | `a9fc9527` | Yes |

- **To repeat the check:** the transcripts are on the maintainer's computer, not in the repository, in `~/.claude/projects/<folder of the item's worktree>/<session>*.jsonl`. Search the command results (`tool_result`) in each file for "A word search finds only the wording someone thought of", a sentence from the page. This was done again in review on 2027-01-01, with the same six results. All six sessions started that day, between 18:05 and 19:46 UTC.
- **The miss had a cost.** The requirements of `20261227-okta-source` have no list of the texts about the feature. Its review phase read the page and found such texts, among them `catalog/README.md` and a sentence in `evaluation/README.md` that had become false (`code-review.md.review.md` of that item, on its branch).
- **The result does not show that the name is the cause.** Five of six sessions opened the page under its present name, and the session that did not gives no reason. The new name may not help.

## What happens today

Read in this branch at `cb85042`, which is level with `origin/main`.

- **The name speaks only of removing.** This is so for the file, for `name` in its front matter (`.aidlc/guidance/removing-a-feature.md:2`) and for the entry in the index (`.aidlc/guidance/index.yaml:15-16`). The description and the heading of the page already name both cases.
- **The requirements skill names only `secure-defaults.md`,** as the item says (`.aidlc/skills/aidlc-requirements.md:116`).
- **The test has the old name in three places:** the constant `FILE`, the two expected index entries, and the expected front matter (`tools/src/__tests__/guidance.test.ts:8`, `:86`, `:95`, `:107`).
- **Seven knowledge entries have the old name:** one module and six decisions, listed below.
- **The item's table of 31 sessions was not counted again.** It comes from `retrospective.md` of `20261229-read-change-guidance-early`.

## User story

- As a maintainer, I want the name of the page to say that it is also about changing a feature, so that an agent that changes one has no reason in the name to skip it.

## Acceptance criteria

- AC-1: Before the rename, the requirements sessions of at least three items that started after 2026-12-29 and change a feature are checked, and the result is recorded. If all of them read the page, nothing is renamed. The result is above: one of three did not.
- AC-2: The page is `.aidlc/guidance/changing-or-removing-a-feature.md`. Its `name` and the `file` and `name` of its index entry match, and no file or index entry has the old name.
- AC-3: `tools/src/__tests__/guidance.test.ts` and the entries in `.aidlc/knowledge/` use the new name. The test fails when the old name is in the front matter or in the index.

### Unchanged behaviour

- AC-4: Apart from `name`, this change alters no text of the page: description, heading and instructions stay.
- AC-5: The page is in the index exactly once, without `on_demand`, and the other entries do not change.

AC-1 to AC-4 are those of the roadmap item. AC-5 keeps what `20261229-read-change-guidance-early` did; its AC-5 also asked for the same file and name, and this change replaces that part.

## Files that have the name

The page asks for this list.

| File | What happens to it |
|---|---|
| `.aidlc/guidance/removing-a-feature.md` | Renamed, and its `name` changes: AC-2. |
| `.aidlc/guidance/index.yaml` | Changes: AC-2. |
| `tools/src/__tests__/guidance.test.ts` | Changes: AC-3. |
| `.aidlc/knowledge/modules/feature-removal-guidance.yaml` | Changes: its description and `source`. Its ID stays, because two relationships point to it. |
| `.aidlc/knowledge/decisions/`: `guidance-change-in-same-steps.yaml`, `guidance-corrected-statement-in-step-one.yaml`, `guidance-index-entry-test.yaml`, `guidance-names-real-files.yaml`, `guidance-prompt-example-in-words.yaml`, `guidance-read-on-entry.yaml` | Change: the file name in each description. |
| `.aidlc/roadmap/backlog/20270101-specs-in-change-guidance.md` | Stays: that item is being built on its own branch. See "Risks". |
| `.aidlc/roadmap/backlog/20261229-name-for-change-guidance.md` | Stays: it is the roadmap item of this rename. |
| `.aidlc/guidance/lessons.md`, finished instances and finished roadmap items | Stay: they record the old name. |
| `CLAUDE.md`, `AGENTS.md`, `.aidlc/resources/`, the skills, `.aidlc/specs/` | Stay: a search finds no mention of the page. |

## Non-functional requirements

- **Security:** no product code, permission, credential or data handling changes.
- **Accessibility, performance and compatibility:** not affected.

## Out of scope

- The always-read rule and the phase skills, which `aidlc update` overwrites.
- The names of other pages, and the IDs of knowledge entries.
- A line in `AGENTS.md` or `CLAUDE.md` that names the page.
- Finding out why a session leaves a page out.

## Risks

- **`20270101-specs-in-change-guidance` changes the same page and the same test,** and its AC-5 keeps the old file name. Whichever is merged second has to bring in `main`, keep the new name together with the new text, and run the tests. A second copy of the page under the old name would fail the test of AC-3.
- **Tags in older lessons point to a file that no longer exists.** The roadmap item accepts this.
- **The new name may not change what agents read.** The roadmap item accepts this too.

No spec delta: the product behaves as before. Only guidance for the people and agents who build it changes.

Nothing open.
