# Code complete: hide secrets, stay offline and handle large bundles

All ten tasks in `tasks.md` are done, one commit each, and one more commit for T1 with a gap found at the end. They ran in one session: `task_agents` is not set in `.aidlc/config.yaml`, and one session is the recommended mode then (entry 6 in `unattended-stops.md`).

`aidlc cross-check` found no gap between the requirements, the design and the tasks.

## What changed

| Part | Files |
|---|---|
| The kinds of secret, and hiding them | `tools/src/secrets/kinds.ts`, `tools/src/secrets/hide.ts` |
| Hiding in every answer and error, `hiddenSecrets`, descriptions | `tools/src/tools.ts` |
| Loading in blocks, and keeping less for each record | `tools/src/backends/aws-records.ts`, `filter-values.ts`, `local-bundle.ts` |
| Offline check | `tools/src/__tests__/offline.test.ts`, `offline/watch.mjs`, `offline/attempt.mjs`, `compiled-server.ts` |
| Generator and measurement | `evaluation/large-bundle.ts`, `npm run benchmark` |
| Scorer | `evaluation/score.ts` |
| Guides and prompt | `README.md`, `docs/`, `workflow/`, `adapters/claude-code/` |

New tests: `hide-text`, `hide-json`, `hide-answers`, `filter-values`, `block-loading`, `offline` and `offline-safety-docs` in `tools/src/__tests__/`, and `large-bundle` in `evaluation/__tests__/`.

## Existing tests that were changed

| Test | Change | Why |
|---|---|---|
| `evidence-loading` | One line reads `r.open().raw` in place of `r.raw` | A record no longer keeps its parsed form (T4) |
| `start-server` | Its set-up moved to `compiled-server.ts`. No check changed | T6 |
| `score` | The example of a leaked secret now has a value. Before, the name alone with `<redacted-example>` counted as a leak | AC-23 asks for exactly this change |
| `ocsf-mapping` | Also reads a bundle with secrets, and treats `hiddenSecrets` as one field | T9 |

## Checks

- Build and all tests pass on macOS with Node.js 24.15, and on Linux with Node.js 22.24 in the `node:22` container. The Linux run was before the last fix, for an AWS key that follows its name after a space. One test is skipped on Linux, because it is only for macOS, as before.
- No file under `evaluation/reference-results/` or `evidence/` changed, and all stored answers are the same (AC-18).
- No secret was found in the 244 evidence, stored answer and fixture files, so nothing in them is hidden by mistake.
- `npm run benchmark`: loading took 5.5 seconds and the slowest search 0.22 seconds, with a peak of 1.0 GB, and 1.3 GB in an earlier run. `docs/ARCHITECTURE.md`, "Large bundles", has the full table.

## Details that differ from the design

None changes a criterion.

- `find` in `kinds.ts` also gets the name of the field. A short token in a field `Authorization` cannot be recognized without it.
- `valuesOf` gets a second argument, which keeps equal texts once.
- Values that were found clean are remembered within one answer. Answers repeat many values, so hiding became about six times faster.
- A value of only asterisks is not hidden (entry 7 in `unattended-stops.md`).

## For the next phases

- **Very long answers.** The MCP client in the TypeScript SDK closes the connection at an answer over 10 MB. `list_findings` with `limit: 1000` can exceed that with large findings. The tools behaved like this before, and nothing here changes it. The benchmark raises the limit of its own client.
- **Hiding too much.** In plain text, the word after `password:` is hidden, also in a sentence such as "Invalid password: must have …". The design accepts this, and the marker shows it.
- **A URL password with `/`, `?` or `#`** that is not percent-encoded was not recognized here. The review fixed this (code-review F2). Still not recognized: such a password when the part before that character is empty, a number, or begins with a comma or with a number and a comma (code-review F21).
- `workflow/system-prompt.md` is also being changed on `feat/20261228-agent-reads-failed-sign-ins`. Run `adapters/claude-code/compose-prompt.sh` again after a merge.
