# Deployment record: hide a secret whose name has Markdown around it

## Release plan

### What is released

- **The tool server hides more secrets.** A password, key or token is now also hidden when the name before it is in bold or in backticks, such as `**password:** V` or `` `password`: V ``. `V` stands for the secret.
- **A value in backticks after such a name is hidden as a whole,** together with a word that is joined to the closing backtick.
- **`docs/ARCHITECTURE.md`** says that names also count in bold or in backticks.
- **One knowledge entry:** `.aidlc/knowledge/decisions/closing-signs-need-an-opening-one.yaml`.

There is no new kind of secret, dependency, version number, package or published image, so nothing is deployed. The scorer and the stored answers in `evaluation/reference-results/` do not change.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and start the tool server again.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which has moved on since the branch began, and run `npm ci`, `npm run build`, `npm test` and `npm audit` again.
2. Open the pull request from `feat/20270101-secrets-after-markdown-names` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. Timing tests fail now and then on a busy Linux machine, on `main` too (`test-results.md`). If only a limit of `expectSteadySearch` fails, run the job again. If the same test fails again, look into it.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20270101-secrets-after-markdown-names` and commit the result on `main`. It changes one requirement in `evidence-access`. Since this branch began, `main` has added another requirement to that file, and has not changed this one.

### Known after the release

- **Some words that are no secret are hidden too.** `**Password:** guessed` loses "guessed", as `Password: guessed` did before.
- **These stay readable:** a value after `**Admin password (old):**`, where the name is not the last word, a value after `_**Admin password:**_`, in bold and italic together, or after `1.**Admin password:**`, a secret behind an ARN in the same quotes or backticks, when the text in them has more than 200 characters in all, a value on the line after its name, and a value after `` `--password` `` without `=` or `:`.

## Rollback

Revert the merge commit through a pull request, then run `npm run build` and start the tool server again. Secrets after a name in bold or in backticks then become readable to the AI again. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit. It includes the new forms, the texts that must stay readable, and the time limits for hostile text.

There is nothing else to monitor: the server runs only on the computer of the person who starts it. If evidence that is no secret disappears from an answer, see `closingMarks` in `tools/src/secrets/hide.ts`, which decides which signs belong to a name.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS, Node 24 | pass, `test-results.md`; see `code-review.md` for the final code |
| Build and tests, Linux, Node 22 | the final code with `main` merged passes in 10 of 10 runs; `main` alone failed in 1 of 10 (`code-review.md`) |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated during implementation: `docs/ARCHITECTURE.md`, "Hiding secrets". `README.md`, "Hidden secrets", stays true as it is.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
