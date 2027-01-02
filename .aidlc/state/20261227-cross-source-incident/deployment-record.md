# Deployment record: a synthetic incident that crosses Okta and AWS

## Release plan

### What is released

- **A fifth practice incident,** `evidence/wexcombe-incident/`. One stolen identity is used first in Okta, which records the sign-in, and then in AWS, where CloudTrail records what is done in the account. The two logs name the person differently: `imogen.tarrant` and `wx20417`.
- **Its answer key,** `evaluation/answer-keys/wexcombe-incident.json`, which was committed before the evidence.
- **A new check in the scorer,** `evaluation/links.ts`. An answer key can require that a report says that two names are one person. A report without this fails, whatever its scores. Keys that do not ask for it are scored as before.
- **The script that writes the evidence,** `evaluation/generate-wexcombe-incident.mjs`.
- **Two sample reports and two test files.** The good report passes with 100. The same report without the link also scores 100, and fails.
- **Documents:** `docs/ocsf-okta-mapping.md` explains how to find one person in both products. `README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md` describe the incident and the check.
- **Knowledge entries** about the decisions, in `.aidlc/knowledge/`.

The server, its tools, the agent's prompt, the other incidents and the stored answers in `evaluation/reference-results/` do not change, so no stored answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main` and run `npm run build`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main` by a merge, never by a rebase: a rebase gives the commits new ids, and the text below names two of them. When this plan was written, `main` was at `6a2ff32`, and the branch had it. If `main` has moved, run `npm ci`, `npm run build`, `npm test` and `npm audit` again after the merge.
2. Open the pull request from `feat/20261227-cross-source-incident` to `main`, with the text below.
3. Wait for "Build and test" on the pull request. It must pass.
4. Wait until a person has read the answer key and agrees with it. This is the one open question (`unattended-stops.md`, entry 5, which says what to read and what counts as a pass). If the key has to change, the change is a commit of its own that says what was wrong, and the text below lists it.
5. **Merge with a merge commit, not a squash and not a rebase.** Afterwards, `git merge-base --is-ancestor 9089bdc 3fe7e6c` and `git merge-base --is-ancestor 3fe7e6c main` must both succeed.
6. At the close-out, run `aidlc spec fold 20261227-cross-source-incident` and commit the result on `main`. It adds two requirements to `evaluation`.

### Text for the pull request

> **Merge this with a merge commit, not a squash.** Keep both the commit with the answer key (`9089bdc`) and the one with the evidence (`3fe7e6c`), in this order. The history is the proof that the answers were written before the evidence.
>
> Adds `evidence/wexcombe-incident/`, a synthetic incident in which one stolen identity is used in Okta and then in AWS. The two logs name the person differently. The scorer can now require that a report links two names, and a report on this incident fails without the link, whatever its scores. Keys without a required link are scored as before.
>
> No tool joins the two names. `docs/ocsf-okta-mapping.md` explains which second search finds the person in AWS, and `evaluation/README.md` records the gap.
>
> **Changes to the answer key after the evidence existed:** one. `8416970` adds two ways to state the link, "imogen.tarrant is wx20417" and "AWS session name of imogen.tarrant", because a report that used only these failed although it was right. No fact changed.
>
> **Before the merge, a person has to read the answer key** (`unattended-stops.md`, entry 5): `evaluation/answer-keys/wexcombe-incident.json`, with the story in `evidence/wexcombe-incident/README.md` beside it.
>
> One test fails on the commit that has only the key, because it reads the evidence of every key. All tests pass on the last commit.

### Known after the release

- **The incident may be easier than a real one.** An AI model wrote it, and the agent that solves it can use the same kind of model.
- **No agent was run on it.** That is the item `20261227-published-evaluation-runs`.
- **No real connection of Okta to AWS was compared with the evidence.** It follows public documentation.
- **The most direct way to say the link can fail.** The key has "`wx20417` is `imogen.tarrant`", but not "`imogen.tarrant` is `wx20417`" (code-review F4). The person who reads the key decides whether to add it.
- **The scorer matches words, not reasoning.** A fair report can state the link in words that the key does not have, and then fails. A report can also deny or doubt the link in words that the scorer does not know, and then passes. Examples (code-review F20): "We believe that" and "the same person (most likely)" pass, and "are the same person, but it is unclear whether data was read" fails. `evaluation/README.md` tells people to read the report in both cases.
- **The agent's prompt still says that one search by `actor` covers sign-ins and API calls.** That is true only when both logs use the same name. The prompt was not to change here.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The evidence, the key, the check, the script, the reports, the tests and the documents go together. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- The two commands in step 5 succeed on `main`.
- After `npm run build` on `main`, `npm run evaluate -- evaluation/answer-keys/wexcombe-incident.json evaluation/samples/wexcombe-incident-good.md` says PASS (100). The same with `wexcombe-incident-no-link.md` says FAIL (100) and names the missing link.

There is nothing else to monitor: the server runs only on the computer of the person who starts it.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS | pass, 5,280 tests in 128 files, on `dd799f4`; see `code-review.md` for the final code |
| Build and tests, Linux | not run; "Build and test" on the pull request runs them |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Questions to a person | one open: a person reads the answer key, step 4 |
| Deferred tasks | none in `tasks.md` |

## Docs

- **Updated during implementation:** `docs/ocsf-okta-mapping.md`, `docs/ARCHITECTURE.md`, `README.md` and `evaluation/README.md`.
- **Updated in review:** `README.md`, which says when one search by actor is enough, `docs/ocsf-aws-mapping.md`, which promised the same of every log, and `evaluation/README.md` and `evidence/wexcombe-incident/README.md`.
- **Release blog post:** none. This project does not write them.
- **System diagram:** none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
