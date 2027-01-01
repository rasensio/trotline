# Test results: a manifest for bundles, and OCSF files

The criteria are tested and no bug was found. No code outside the tests changed in this phase.

## Test plan

| Criteria | What checks them |
|---|---|
| AC-1, AC-4, AC-5 | `bundle-manifest.test.ts`: each mistake in a manifest, and paths and links that lead outside |
| AC-2, AC-6, AC-7 | `manifest-loading.test.ts`; `answer-size.test.ts` for a manifest with 200 files |
| AC-3, AC-12, AC-13, AC-14, AC-16, AC-17, AC-19 | `ocsf-source.test.ts`, `ocsf-events.test.ts`, `several-sources.test.ts`, on `fixtures/mixed-bundle` and made-up events |
| AC-8 to AC-11 | `manifest-scope.test.ts`, `ocsf-events.test.ts` |
| AC-15 | `ocsf-events.test.ts`: versions that are not shown |
| AC-18 | `ocsf-safety.test.ts`, `manifest-loading.test.ts` |
| AC-20, AC-21 | `start-server.test.ts`, and the start below |
| AC-22 | `bundle-manifest-docs.test.ts` |
| AC-23 | `before-bundle-manifest.test.ts`: every tool, three bundles |
| AC-24, AC-25 | `ocsf-safety.test.ts`, `several-sources.test.ts`, `offline.test.ts`, `ocsf-isolation.test.ts` |
| AC-26 | The offline run below |

## Results

| Where | Tests |
|---|---|
| This branch, macOS, Node 24.15.0: build and `npm test` | 3,479 passed in 104 files |
| This branch merged with `main` at `a420f50`, macOS | 3,841 passed in 110 files (run after the three new tests) |
| The same merge, Linux, Node 22.24.0, no network, as a user that is not root | 3,840 passed, 1 skipped (it runs only on macOS) |

The merge had no conflict. It was made in a throwaway copy, and this branch does not hold it.

Dependency audit (`npm audit`): 0 vulnerabilities. The change adds no package.

Three tests are new in this phase:

- OCSF events that are nested 20,000 deep, or hold values at the end of their range, give no error from any tool that reads events (AC-17).
- `list_sources` stays under 50,000 characters for a manifest of 200 files that are all absent and all have a stated scope (AC-6, AC-10).
- A manifest with the field `__proto__` is refused (AC-4).

## Security

The new trust boundary is the manifest, the paths in it and the lines of an OCSF file. The negative tests cover paths that are absolute, hold `..` or lead outside through links (also links to nothing, and a link changed after the start), manifests that are oversized, malformed, of the wrong type or with repeated names, versions that try to put text into a message, and secrets in OCSF events. No message holds the folder.

## Start in Claude Code

Run once on 2026-12-29 by Claude, on macOS with Claude Code 2.1.358. Only these fields are kept.

- Command: `./adapters/claude-code/start.sh --bundle tools/src/__tests__/fixtures/mixed-bundle -- -p "Call list_sources once, then evidence_search once with the filter actor alex@example.com, then reply only with the number of events returned." --output-format stream-json --verbose --no-session-persistence`
- Shown: `sec_tools` connected with 10 tools; `list_sources` gave `cloudTrail` with 2 events and `ocsf` with 10; the search gave 8 events; the reply was 8; no permission was denied.

This bundle has a manifest and no file named `cloudtrail-mgmt.jsonl` (AC-20).

## Gaps and limits

- **A very large manifest can make the answer of `list_sources` too long for Claude Code.** Measured with every file absent and with a stated scope, so that each name is in the answer twice: 200 files with names of 60 characters give 29,709 characters, 500 files with 40 give 52,909, and 500 with 255 give 267,909. The test limit is 50,000. AC-6 and AC-10 ask for each name, so the answer was not shortened (`unattended-stops.md`, entry 15).
- No test shows that a model follows the new rules of the system prompt (SG-190 to SG-195).
- The OCSF files in the tests are invented. No export of a real product was tried.
- The 500,000-event measurement of implementation was not repeated.
- This change drew no `architecture-diagram.md`.

```ac-coverage
AC-26: `npm run build` and `npm test` of this branch merged with main, on Linux with Node 22 in a container without a network
```
