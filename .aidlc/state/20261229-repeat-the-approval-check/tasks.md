# Tasks

Every task leaves the build and all tests passing. T3 belongs to the testing phase: in implementation it is deferred with that reason, and it is done in testing.

- [x] T1: Add the section "For maintainers: checking what Claude Code approves" to `adapters/claude-code/README.md`, with the part of `approval-check-docs.test.ts` that checks it and its planted cases (AC-1, AC-2, AC-3, AC-4, AC-5)
- [x] T2: Add the comment at `CLAUDE_CODE_VERSION` in the `Dockerfile`, with its check and planted cases in `approval-check-docs.test.ts`, and confirm that `start.sh` and the version are unchanged (AC-6, AC-8)
- [>] T3: In the testing phase, follow the steps once exactly as the guide has them and record the version and both results in `test-results.md`; after a correction, follow them again (AC-7) (deferred 2026-12-29: it is done in the testing phase, which follows the finished guide)
