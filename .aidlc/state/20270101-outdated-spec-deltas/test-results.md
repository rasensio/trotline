# Test results: fail the tests when a spec delta is out of date

All acceptance criteria are covered, and everything passes. No fault in the reader or the check was found. One test was added for a boundary that had none.

## Results

Run on 2027-01-01, on macOS with Node.js 24.15.0.

| Check | Result |
|---|---|
| `npm run build` and `npm test` on this branch | Pass: 123 files, 4,877 tests |
| `spec-deltas.test.ts` alone | 45 tests: the 44 of implementation and the new one |
| This branch merged with `origin/main` (`de3dad6`), in a copy outside the repository | Merges without conflict. `npm run build` and `npm test` pass: 4,889 tests. Run before the new test was added |
| Dependency audit (`npm audit`) | 0 vulnerabilities |
| The five stored files against `fbb720f` | Same Git hashes |

The first run of the merged copy failed because the copy had no `.git`, which other tests need. With a new repository in it, all passed.

## Coverage

| Criterion | Tests in `tools/src/__tests__/spec-deltas.test.ts`, and checks by hand |
|---|---|
| AC-1 | The repository; faulty entries; finished changes |
| AC-2 | The repository; the Okta case; faulty entries, all named in one run |
| AC-3 | Missing requirement, missing spec, unusable spec name, and no, two or an unreadable base; the name of 65 characters |
| AC-4 | The Okta case |
| AC-5 | The repository; also the merged copy above |
| AC-6 | Spaces and blank lines, requirements, entries, and every file in the archive; the comparison below |
| AC-7 | The reader imports only three modules of Node.js. Implementation also ran the file without `aidlc` and without `.git` |
| AC-8 | Finished changes, and changes without an entry that has a base |

## Comparison with the parsers of `aidlc`

A temporary test, not kept, ran the reader and the modules of `aidlc` 2.118.0 on the specs and requirements of this repository, on 299 random variations of each, and with Windows line ends. The variations added, removed and repeated lines, among them headings, `Base:` lines and code block markers.

- **Requirements of a spec:** the same names and revisions every time.
- **Entries of a delta:** every entry that `aidlc` accepts was read with the same operation, spec, name, base and revision. 13,513 inputs had no error in `aidlc`.
- **Windows line ends:** `aidlc` finds no requirement in such a spec and no delta in such a `requirements.md`, and the reader does the same. So an outdated entry in such a file is not reported here, and `aidlc` skips the delta with a warning. No file in the repository has Windows line ends. Review added a test that states this.
- **Inputs that `aidlc` rejects,** for example with a second `## Spec delta` section, can be read differently. The requirements leave such refusals out.

## Security tests

The check reads files and builds a path from the name of a spec. Tests cover a name with `../` and, new here, a name over 64 characters. The new test fails when the length limit is removed from the reader.

## Not covered

- Linux: CI will be the first run.
- A pull request is not tested again when `main` changes after its last run. The roadmap item accepts this.

No system diagram applies: nothing in the product changed.
