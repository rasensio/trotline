# Tasks

Every task leaves the build and all tests passing. T5 belongs to the testing phase, because its test reads a record that only that phase can make. In implementation it is deferred with that reason, and it is done in testing.

- [x] T1: Name the ten tools in `start.sh` in place of the pattern, and extend `start-server.test.ts`: a stand-in that starts the server from `mcp.json`, the comparison with planted differences, and the unchanged arguments with a case for the scope options (AC-1, AC-2, AC-4, AC-11)
- [x] T2: Compare the full tool names in `prompt-preamble.md` with the server's list in `neutral-prompts.test.ts`, with planted differences, and add the ID of AC-12 to the titles of the two tests that already cover it (AC-3, AC-12)
- [x] T3: Add the notice to `README.md` and `adapters/claude-code/README.md` and the sentence to "Try it now", with `provider-notice.test.ts` and its planted cases (AC-6, AC-7, AC-8, AC-9)
- [x] T4: Correct "No approval prompts", add the maintainer section, then read both guides, `docs/ARCHITECTURE.md` and `docs/product/manual.html` in full for a sentence that is false or contradicts the notice, and record the result in `code-complete.md` (AC-9, AC-10)
- [>] T5: In the testing phase, start the real Claude Code once through `start.sh`, record it in `test-results.md`, and add `start-record.test.ts` (AC-5) (deferred 2026-12-29: the record can only be made in the testing phase, so this task is done there)
