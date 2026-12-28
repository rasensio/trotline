# Tasks

Every task leaves the build and all tests passing, and changes no file under `evidence/`. Each task includes its tests. All IDs in tests are invented.

- [x] T1: Add `scope.ts` with the five types and the rule for equal scopes, export it from `types.ts`, use it in the normalizer interface, and treat other types and blank parts as unknown (AC-1, AC-5, AC-8)
- [x] T2: Add the policy with its five statuses, read `SEC_SCOPES` and `SEC_ACCEPT_UNKNOWN_SCOPE` at start, and refuse wrong entries with a message that names them (AC-6, AC-7, AC-8, AC-9, AC-12)
- [x] T3: Keep the scope of each record at loading, and count the scopes of each source and of `account-state.json`, without a change to any answer (AC-3, AC-4)
- [x] T4: Replace `account` in every evidence result by the `scopes` block and by `scope` and `scopeStatus` on each record, remove the fallback to the caller, update the tour, the mapping document and the stored results, and check that nothing else in them changed (AC-2, AC-3, AC-4, AC-5, AC-7, AC-9, AC-12, AC-13, AC-19, AC-20, AC-21, AC-22, AC-23)
- [x] T5: Count out-of-scope and blocked events in each group of `evidence_aggregate`, with a row in the mapping document (AC-10, AC-19)
- [x] T6: Check the longest answers of all five search tools on both bundles against the limits in the prompt, and lower a limit where needed (AC-24)
- [x] T7: Add `--scope` and `--accept-unknown-scope` to `start.sh`, check the settings before Claude Code starts, and show both settings in the MCP host set-up in `README.md` (AC-11)
- [x] T8: Write the "Evidence scope" section of the system prompt, point Phase 1, the guardrails, "Blocked phase", the assessment and the report schema to it, rebuild the prompt, and test every rule (AC-14, AC-15, AC-16, AC-17)
- [x] T9: Explain scopes in `README.md`, the architecture document, the adapter, the demo and the tool descriptions, say which sources of each sample bundle need accepting, and accept them in the opening message of the demo (AC-18, AC-20)
- [ ] T10: Repeat the measurement with 500,000 events and record it in `docs/ARCHITECTURE.md` (AC-25)
