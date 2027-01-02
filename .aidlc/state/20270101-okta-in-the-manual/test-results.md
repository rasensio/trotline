# Test results: say in the manual that Okta logs work today

## Test plan

- **The statement about today's evidence (AC-7)** has an automated test, `tools/src/__tests__/manual-docs.test.ts`. It also shows the ways it fails: the statement about each name taken out of the cell, the row or cell missing, each source missing from the server.
- **The menu and the sections (AC-8)** have one new test in the same file: the section IDs are the expected ones, in their order, and the menu leads to each. This test goes beyond the design, which planned one for the sources only. It compares with a written list since code-review F3. The existing tests that read the manual run unchanged.
- **The other text (AC-1 to AC-6)** was checked by reading the whole manual as text. The design gives these no test, because fixed sentences would fail on every rewording.

## Results

| Check | Result |
|---|---|
| `npm run build` | passed |
| `npm test` | 5,018 tests in 127 files passed |
| `npm audit` | 0 vulnerabilities; this change touches no package file |
| `manual-docs.test.ts` with the manual of `main` | 5 of 8 tests fail, 3 pass. The menu test is meant to pass there (unchanged behaviour) |

No bug was found. No product code changed, and the change touches no trust boundary, so there are no new security tests.

## What was read

| Criterion | Found in the manual |
|---|---|
| AC-1 | Row "Evidence", today: AWS logs, the Okta System Log and OCSF files, and that the last two need a manifest. The planned column no longer names a first source outside AWS |
| AC-2 | "Use your own evidence" and "If something goes wrong" say when `cloudtrail-mgmt.jsonl` is required. The first links to `docs/bundle-manifest.md`, which exists. The message in the second row agrees with `adapters/claude-code/start.sh:61` |
| AC-3 | D-5: `claude-opus-5-6` in Claude Code, decided on 2026-12-27 |
| AC-4 | D-2, D-3 and D-4 are marked "Decided", and since the review D-2 and D-4 say that the PRD still lists them as proposals; D-6 is decided after Stage 6. The heading and the introduction fit both kinds of row |
| AC-5 | Phase 1, "Use your own evidence" and "If something goes wrong" say "account or tenant" |
| AC-6 | Stage 4 says the source and the incident exist, and that the stage is not finished |
| AC-8 | The section IDs and menu links are the same as on `main`. Two links are new, to `../bundle-manifest.md` and, since the review, to `../ocsf-okta-mapping.md`. Both files exist |

```ac-coverage
AC-1: read in the manual, see "What was read"
AC-2: read in the manual, see "What was read"
AC-3: read in the manual, see "What was read"
AC-4: read in the manual, see "What was read"
AC-5: read in the manual, see "What was read"
AC-6: read in the manual, see "What was read"
```

## Coverage notes

- The page was not looked at in a browser again. `code-complete.md` records that check, at 375 and 1280 pixels in the light theme. The review changed the text of three sections after that, and these were looked at again at the same widths. The dark theme was not looked at; no color or style changed.
- The tests do not cover the other statements of the manual, so these can become outdated again. `requirements.md`, "Risks", accepts this.
- The living system diagram is not touched: the template has a deployment phase.
