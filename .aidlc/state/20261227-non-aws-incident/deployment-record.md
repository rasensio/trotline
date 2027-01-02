# Deployment record: a synthetic incident with no AWS data

## Release plan

### What is released

- **A fourth practice incident,** `evidence/larkfield-incident/`. Its only source is an Okta System Log: the record of who signed in, and who changed a user, a role or an application. It has an attacker, normal users, failed attempts, an innocent user who looks suspicious, and four questions that the log cannot answer.
- **Its answer key,** `evaluation/answer-keys/larkfield-incident.json`, which was committed before the evidence.
- **The script that writes the evidence,** `evaluation/generate-larkfield-incident.mjs`.
- **Two sample reports and a test file.** The good report passes with 100, and the careless one fails with 23.
- **Documents:** `README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md` describe the incident.
- **Knowledge entries** about the decisions, in `.aidlc/knowledge/`.

The server, its tools, the scorer, the agent's prompt, the other incidents and the stored answers in `evaluation/reference-results/` do not change. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main` and run `npm run build`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main` by a merge, never by a rebase: a rebase gives the commits new ids, and the text below names two of them. `main` has moved on since the branch began. In the review, a copy of the branch merged with `main` at `988fa5d` had no conflict and passed the build and all tests. Then run `npm ci`, `npm run build`, `npm test` and `npm audit` again.
2. Open the pull request from `feat/20261227-non-aws-incident` to `main`, with the text below.
3. Wait for "Build and test" on the pull request. It must pass.
4. Wait until a person has read the answer key and agrees with it. This is the one open question (`unattended-stops.md`, entry 4, which says what to read and what counts as a pass). It also gives four points that the code review left for this person. If the key has to change, the change is a commit of its own that says what was wrong, and the text below lists it.
5. **Merge with a merge commit, not a squash and not a rebase.** Afterwards, `git merge-base --is-ancestor b77e085 041f080` and `git merge-base --is-ancestor 041f080 main` must both succeed.
6. At the close-out, run `aidlc spec fold 20261227-non-aws-incident` and commit the result on `main`. It adds one requirement to `evaluation`. A dry run passed when this plan was written.

### Text for the pull request

> **Merge this with a merge commit, not a squash.** Keep both the commit with the answer key (`b77e085`) and the one with the evidence (`041f080`), in this order. The history is the proof that the answers were written before the evidence.
>
> Adds `evidence/larkfield-incident/`, a synthetic incident whose only source is an Okta System Log. It has an attacker, normal users, failed attempts, an innocent user who looks suspicious, and four visibility gaps. A script writes the evidence, and `npm test` fails when the result differs.
>
> **Changes to the answer key after the evidence existed:** one. `1676499` takes the phrase "not recognized" out of the gap about unknown event types, because a report could use it without naming the gap. No fact changed.
>
> **Before the merge, a person has to read the answer key** (`unattended-stops.md`, entry 4): `evaluation/answer-keys/larkfield-incident.json`, with the story in `evidence/larkfield-incident/README.md` beside it.
>
> One test fails on the commit that has only the key, because it reads the evidence of every key. All tests pass on the last commit.

### Known after the release

- **The incident may be easier than a real one.** An AI model wrote it, and the agent that solves it can use the same kind of model.
- **No agent was run on it.** That is the item `20261227-published-evaluation-runs`.
- **No real Okta export was compared with the evidence.** It follows Okta's public documentation.
- **Five people forget a password that they had used earlier the same day.** An agent could find that suspicious (code-review F17).
- **Three loose phrases stay in the key** (code-review F5, F13): "second password reset", "whose password" and "application logs". A report with only these gets 50 in the score for gaps, where 75 is enough.
- **A report that only blames the innocent user still passes,** with a lower score. The scorer was not to change here (`unattended-stops.md`, entry 2).
- **`docs/product/manual.html` still says that today's evidence is AWS logs only.** This has been out of date since the Okta source was added, and says nothing about the incidents.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The evidence, the key, the script, the reports, the tests and the documents go together. If the spec was already folded, revert that commit too. Nothing else uses the incident yet. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- The two commands in step 5 succeed on `main`.
- After `npm run build` on `main`, `npm run evaluate -- evaluation/answer-keys/larkfield-incident.json evaluation/samples/larkfield-incident-good.md` says PASS (100), and the same with `larkfield-incident-weak.md` says FAIL (23).

There is nothing else to monitor: the server runs only on the computer of the person who starts it.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS | pass, `test-results.md`; see `code-review.md` for the final code |
| Build and tests, Linux | not run; "Build and test" on the pull request runs them |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Questions to a person | one open: a person reads the answer key, step 4 |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated during implementation: `README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
