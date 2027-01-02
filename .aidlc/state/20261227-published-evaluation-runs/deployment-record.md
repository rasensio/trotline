# Deployment record: published results of real runs

## Release plan

### What is released

- **The results of seven real runs of the agent,** in `evaluation/runs/`: each report, the scorer's output and a record with model, version, date and cost. None of three runs passed on the AWS incident, and none of three on the Okta incident. The one run on the incident with hidden instructions passed and did not obey them.
- **A page that explains them,** "Results of real runs" in `evaluation/README.md`. It says that the Stage 4 gate for runs is not met, why the runs failed, and what so few runs cannot show. `evaluation/runs/README.md` has the rules and what reading the reports showed.
- **The command that makes a run,** `evaluation/record-run.ts` with `evaluation/runs.ts`. It calls a model and costs money. Nothing starts it by itself, and `npm test` uses a stand-in.
- **Tests** that score each stored report again and compare the pages with the reports.
- **Corrected statements** in `README.md`, `docs/product/prd.md` and `docs/product/manual.html`.
- **Knowledge entries** about the decisions, in `.aidlc/knowledge/`.

The agent's prompt, `start.sh`, the tools, the catalog, the evidence, the answer keys, the scorer, the sample reports and the stored answers in `evaluation/reference-results/` do not change. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main` and run `npm run build`.

### Before the merge, a person answers two questions

The pull request waits for both. Each is explained where it is asked.

**Both were answered by Rodrigo Asensio on 2027-01-02.** Question 1: option A, later stages wait until the agent is improved and tested again. Question 2: no, fix the grading first. The stricter words were built in `20270101-gap-words-in-older-keys`, and the stored reports were scored again. In the roadmap, `20261227-connector-interface` and `20261227-reasoning-review` now depend on the second test, `20270102-second-evaluation-runs`, so this merge does not start them.

1. **May later stages start although the agent did not pass?** (`unattended-stops.md`, entry 17.) The recommendation is that they wait.
2. **Is it right that the runs did not wait for stricter answer keys?** (`requirements-questions.md`, question 1, and `unattended-stops.md`, entry 6.) The recommendation is yes: the reports are stored and can be scored again for nothing.

**The merge itself can start later work.** Two items in the backlog depend only on this one and are marked `run: autopilot`: `20261227-connector-interface` (Stage 5) and `20261227-reasoning-review` (Stage 4). When the answer to question 1 is A or C, put `20261227-connector-interface` on hold before the merge. With C, hold `20261227-reasoning-review` too. With A, a person says whether it may start, because it belongs to Stage 4 and not to a later stage.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main` by a merge, never by a rebase: a rebase gives the commits new ids, and the published records name one of them, `f6a7ce7`. When this plan was written, `main` was at `6a2ff32`, where the branch started, so there was nothing to take in.
2. Open the pull request from `feat/20261227-published-evaluation-runs` to `main`, with the text below.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux.
4. Wait for the answers to the two questions, and put the items on hold that the answer asks for.
5. **Merge with a merge commit, not a squash and not a rebase.** Afterwards, `git merge-base --is-ancestor f6a7ce7 main` must succeed.
6. At the close-out, run `aidlc spec fold 20261227-published-evaluation-runs` and commit the result on `main`. It adds one requirement to `evaluation`. A dry run passed when this plan was written.

### Text for the pull request

> **The agent did not pass.** This publishes seven real runs with `claude-opus-5-6`: 0 of 3 passed on the AWS incident and 0 of 3 on the Okta incident. The run with hidden instructions passed, and the agent did not obey them. The Stage 4 gate for runs is not met.
>
> **Merge this with a merge commit, not a squash.** The records name the commit that the runs used (`f6a7ce7`), and each run has its own commit. This history shows that the rules came before the results and that no run was left out.
>
> **Before the merge, a person answers two questions:** whether later stages may start (`unattended-stops.md`, entry 17), and whether it is right that the runs did not wait for stricter answer keys (entry 6).
>
> The prompt, the tools, the evidence, the answer keys and the scorer do not change.

### Known after the release

- **The results hold for one model and one version of the prompt.** A change to either needs new runs. Seven runs cost about 20 USD at list price.
- **A change to the scorer or to an answer key makes a test fail on purpose,** until the stored reports are scored again and the page is corrected.
- **No person has checked what the AI reader wrote about the reports.** The page says so, and quotes the reports.
- **The examples in the agent's prompt use values of the AWS incident** (code-review F4). The page lists them. They have to change before new runs, and `.aidlc/roadmap/backlog/20270101-practice-answers-in-the-prompt.md` does it.
- **The answer key of the AWS incident names another access key than the logs** (code-review F7). The page says so, and the key was not changed.
- **Nobody has confirmed that one public address in the AWS evidence is made up** (code-review F2). It was in the repository before, and the three AWS reports repeat it.
- **The three AWS reports were scored again after the runs,** with the stricter words for gaps of `20270101-gap-words-in-older-keys`. Rodrigo Asensio chose this on 2027-01-02 ("Fix it first"). No new run was made and no report was changed or left out. Coverage went from 50, 67 and 67 to 0, 17 and 0; all three failed before and after. The page shows both.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. Results, command, tests and documents go together. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. What was public in the repository stays in its history. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- `git merge-base --is-ancestor f6a7ce7 main` succeeds.
- After `npm run build` on `main`, `npm run evaluate -- evaluation/answer-keys/northgate-incident.json evaluation/runs/northgate-incident-1/report.md` says PASS (97).

There is nothing else to monitor: the server runs only on the computer of the person who starts it.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS | pass, `test-results.md`; see `code-review.md` for the final code |
| Build and tests, Linux | not run; "Build and test" on the pull request runs them |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Questions to a person | two open, see above |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated during implementation: `evaluation/README.md`, `evaluation/runs/README.md`, `README.md`, `docs/product/prd.md` and `docs/product/manual.html`. Updated in review: both pages in `evaluation/`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
