# Requirements: record reference results for the AWS evidence

Source: `roadmap-item.md` (PRD requirements FND-004 and FND-006, `docs/product/prd.md:162` and `:164`).

A **reference result** is the stored output of one tool call, for example `evidence_search` with `region: us-west-2` on the sample incident. A **bundle** is one folder of exported logs: `evidence/sample-incident/` or `evidence/demo-incident/`.

## What happens today

Checked in this branch, which matches `main` at `dbaf31b`:

- **There are eight tools**, all registered in `tools/src/tools.ts`: `evidence_search`, `evidence_aggregate`, `list_findings`, `query_state`, `catalog_lookup`, `dns_search`, `network_search` and `s3_access_search`.
- **There are five grouping modes:** `eventName`, `principal`, `sourceIP`, `region` and `eventSource` (`tools/src/types.ts:140`).
- **No reference results exist.** `evaluation/` holds only the scorer, answer keys, sample reports and their tests.
- **The architecture document contradicts itself on the tool count.** `docs/ARCHITECTURE.md:36` says eight and `:75` says the Kiro Crew agent can use five. That agent is allowed the whole server, so all eight (`adapters/kiro-crew/agent.json`, `allowedTools`).
- **The architecture document is wrong about flow logs.** `docs/ARCHITECTURE.md:93` says the tool server does not read them. Offline, `network_search` reads `flow-logs.jsonl` (`tools/src/backends/local-bundle.ts:260`). Live, the AWS backend has no flow-log search, so the tool answers `available: false` with a visibility-gap note (`logResult` in `tools/src/tools.ts`).

Three details of today's behaviour decide whether the results can be trusted:

- **Results are cut at 100 by default** (`local-bundle.ts:170`, `:257`, `:273`, `:289`). The sample has 114 CloudTrail events and the demo has 545, so a search with no `limit` leaves records unseen. The highest allowed `limit` is 1,000, which is enough for both.
- **The output contains the bundle path** (`local-bundle.ts:141`), so an absolute path would make results differ between machines.
- **Some filters prove nothing on one bundle.** The demo has no rejected flows and no S3 errors. The sample's findings all come from one region, and it has no roles, instances or access keys in its account state.

## User stories

- As a maintainer about to replace the internal data format, I want today's answers stored and compared by a test, so that I see every change in behaviour.
- As a reviewer of that refactoring, I want each difference to name the query behind it, so that I can approve or reject it.
- As a reader of the architecture document, I want it to match the code, so that I do not treat flow logs as missing when they are there.

## Acceptance criteria

### What is stored

- AC-1: Reference results are stored under `evaluation/` for all eight tools, for both bundles.
- AC-2: For each bundle, the results cover `evidence_aggregate` in all five grouping modes without filters, and each of its filters with at least one grouping mode.
- AC-3: For each bundle, the results cover every input parameter of every tool, including both values of `mutatingOnly`, both values of `action`, all five `query_state` kinds, and all three `catalog_lookup` inputs. They also cover at least one query that combines several filters.
- AC-4: For each filter that narrows results today, at least one stored query on at least one bundle returns some records but fewer than the same query without that filter. A parameter that has no effect today (`region` on `query_state`, `limit` on `evidence_aggregate`) is stored as having none.
- AC-5: For each bundle, every CloudTrail event, finding, DNS query, flow log, S3 access record and account-state record appears in at least one stored result, so the default limit hides none.

### The comparison

- AC-6: WHEN `npm test` runs, THE SYSTEM SHALL run every stored query against the current code and compare the complete output an MCP client would receive, including record order, with the stored result.
- AC-7: IF any output differs from its stored result, THEN THE SYSTEM SHALL fail the test and print the bundle, the tool and the arguments of each query that differed.
- AC-8: IF a stored result is missing, or a stored result has no matching query, THEN THE SYSTEM SHALL fail the test and name it.
- AC-9: The test never creates, changes or deletes a reference result, whether it passes or fails.
- AC-10: The comparison gives the same result whatever the checkout folder, time zone or current date, and needs no AWS credentials or network.

### Regenerating

- AC-11: WHEN a maintainer runs the one regeneration command, THE SYSTEM SHALL rewrite the reference results for both bundles; with unchanged code and evidence, the files stay byte-for-byte identical.
- AC-12: `evaluation/README.md` documents that command, says when to use it, and says that every resulting difference must be reviewed and approved.

### The architecture document

- AC-13: `docs/ARCHITECTURE.md` gives the number of tools as eight everywhere.
- AC-14: `docs/ARCHITECTURE.md` says that `network_search` reads VPC Flow Logs offline when the bundle includes them, and that in live mode they are not collected and the tool reports a visibility gap.

### Unchanged behaviour

- AC-15: No tool, backend, catalog or evidence file changes: `tools/src/` outside its tests, `catalog/` and `evidence/` are the same as on `main`.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-5 |
| AC-2 | AC-6, AC-7, AC-8, AC-10 |
| AC-3 | AC-9, AC-11, AC-12 |
| AC-4 | AC-13, AC-14 |
| "Out of scope: changing any tool" | AC-15 |

## Decisions

- **Which bundles:** both (`roadmap-item.md`, `## Decisions`).
- **Today's bugs are stored too.** A later fix shows up as a difference to approve (`roadmap-item.md`, `## Challenge`; NOR-010, `docs/product/prd.md:182`).
- **"Each search filter" means every input parameter of every tool**, not only those of `evidence_search`. This is the stricter reading; see entry 2 in `unattended-stops.md`.

## Non-functional requirements

- **Security:** the results copy evidence that is already public and scrubbed, and add no other data. In particular they contain no absolute path, user name or credential from the machine that generated them. No live AWS call is made (AC-10).
- **Compatibility:** the test runs in the existing pull request check, on Linux with Node 22, and on macOS.
- **Performance:** no target. The bundles hold about 2,200 records in total.
- **Accessibility:** not relevant; there is no user interface.

## Out of scope

- Changing any tool, or fixing a bug the results reveal.
- Recording live AWS behaviour, which needs credentials.
- Errors for invalid input, such as a malformed date. The results cover answers, not rejections.
- The same two mistakes in other documents: `workflow/README.md:71` says flow logs are not read, and `adapters/kiro-crew/IMPORT.md:230` and `:241` say five tools. The roadmap item names only `docs/ARCHITECTURE.md`.

## Risks

- **A missed filter lets a regression through.** AC-3, AC-4 and AC-5 are there to prevent this, and tests check them.
- **Full outputs repeat the original records, so the files could become large.** The design chooses a storage form that still meets AC-6 and AC-7.

Nothing open.

## Spec delta

### ADDED reference-results: Detect changes in tool answers

The repository stores the output of all eight tools for both AWS evidence bundles, covering every grouping mode and every input parameter. `npm test` compares current output with the stored results, offline, and fails naming the bundle, tool and arguments of each query that differs. It also fails when a stored result is missing or has no matching query.

### ADDED reference-results: Regenerate only on request

One documented command rewrites the stored results. The test never writes them. With unchanged code and evidence, regenerating leaves the files identical.
