# Deployment record: shorten very long values in search results

## Release plan

### What is released

- **The five search tools shorten a very long value.** These are `evidence_search`, `list_findings`, `dns_search`, `network_search` and `data_access_search`. A value of up to 1,024 characters, as written in the answer, stays whole. A longer one starts with `[shortened] ` and shows its beginning.
- **The event says so.** Its new list `shortened` names the field and the full length. A scope ID that is too long is left out whole.
- **Secrets are searched for in the whole value** before it is cut. `secretsNotShown` also names the kinds in the part left out.
- **The tool descriptions, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `README.md` and `adapters/claude-code/README.md`** describe this.
- **Two knowledge entries and two links between entries** in `.aidlc/knowledge/`.

There is no new dependency, version number, package or published image, so nothing is deployed. The stored answers in `evaluation/reference-results/` do not change, so no answer needs approval.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and start the tool server again.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which has moved on since the branch began, and run `npm ci`, `npm run build`, `npm test` and `npm audit` again.
2. Open the pull request from `feat/20270101-very-long-values` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux with Node 22.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20270101-very-long-values` and commit the result on `main`. It changes one requirement in `evidence-access`.

### Known after the release

- **`get_original` has no limit.** For a very long record, its answer can still be too long for the agent to see. The search result then still shows the beginning and the length.
- **`evidence_aggregate` and `inventory_search` have no limit for a value either.** One long value still makes their answers long (`requirements.md`, "Out of scope").
- **`recipientAccountId` can show the beginning of an ID** that the scope of the same event leaves out whole. `docs/ocsf-aws-mapping.md` says that this part is not an account ID.
- **Many events that are each a little long** can still make a long answer. A lower `limit` helps there.
- **A program that reads the answers** and compares a value of more than 1,024 characters now gets only its beginning. The list `shortened` shows when that is so.

## Rollback

Revert the merge commit through a pull request, then run `npm run build` and start the tool server again. One very long value can then make an answer too long for the agent again. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit. It includes one very long value in every returned field of each source, secrets around the cut, and the unchanged stored answers.

There is nothing else to monitor: the server runs only on the computer of the person who starts it. If a shown part looks wrong, see `tools/src/shorten.ts`.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS, Node 24 | pass, 5,695 tests, `test-results.md`; see `code-review.md` for the final code |
| With `main` at `896b7cd7` merged, macOS | pass, 6,011 tests, `test-results.md` |
| Linux, Node 22 | not run; "Build and test" on the pull request runs it |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated during implementation: `docs/ARCHITECTURE.md` ("Compact results", "Hiding secrets"), `docs/ocsf-aws-mapping.md` and `README.md`. The review added `adapters/claude-code/README.md`, "Large results", and a sentence in `docs/ocsf-aws-mapping.md`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
