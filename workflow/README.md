# Investigation Workflow

The runtime-neutral specification of how the agent investigates. It defines the
behavior; any agent host (the bundled Claude Code adapter, a custom agent, or a plain LLM
chat with tool access) can consume it.

The system prompt, the communication guidelines and the report formats name no vendor outside a
few approved examples of operations, so the same method works on any source. `npm test` fails
when one of them does. Advice for one vendor is in `guidance/`.

## Files

```
workflow/
  system-prompt.md            # the six-phase system prompt (the core behavior)
  communication-guidelines.md # analyst vs stakeholder writing rules
  schemas/
    indicator-matrix.md       # Phase 3 output format
    technique-coverage.md     # Phase 4 output format
    timeline.md               # Phase 4 output format
    triage-report.md          # Phase 5 / 6 output format
  guidance/
    aws.md                    # advice for AWS sources, not a part of the prompt
```

## The six phases

| Phase | Name | Purpose | Primary tools |
|-------|------|---------|---------------|
| 1 | Case Intake | Capture the report, scope, and IOCs; report which sources there are and what they lack | `list_sources`, then each evidence tool once, to compare the scopes |
| 2 | Environment Baseline | Establish what "normal" looks like | `inventory_search`, `list_findings` |
| 3 | Indicator Analysis | Classify each IOC benign / suspicious / confirmed | `evidence_search`, `dns_search`, `network_search`, `data_access_search`, `get_original`, `catalog_lookup` |
| 4 | Scope Determination | Pivot to find all related activity; bound the blast radius | `evidence_search`, `evidence_aggregate`, `dns_search`, `network_search`, `data_access_search`, `get_original`, `catalog_lookup` |
| 5 | Triage Assessment | Synthesize a verdict, root cause, severity, remediation | `catalog_lookup` |
| 6 | Documentation & Handoff | Produce the analyst report and any stakeholder draft | (drafting) |

Phases run in order; later phases loop back when they surface new identities,
indicators, or unexplained events. See the loop-back rules in `system-prompt.md`.

[docs/workflow-safeguards.md](../docs/workflow-safeguards.md) lists every rule that limits the
agent or makes it stop, with its place. When you change one, change its entry there too: `npm test`
compares them.

## How the pieces connect

```
        evidence (evidence/)              catalog (catalog/)
   CloudTrail mgmt + data events        MITRE ATT&CK 20.2 + event links
   account state, findings,                      |
   DNS / flow / S3-access logs,                  |
   OCSF events of any product                    |
              |                                   |
              v                                   v
        tool server (tools/)  ── evidence_search / aggregate / inventory_search
              |                   list_findings / dns_search / network_search
              |                   data_access_search / get_original / catalog_lookup
              |                   list_sources
              v
     workflow spec (this dir) ── six phases + schemas + comms rules
              |
              v
        agent host (adapters/: Claude Code, or any MCP-capable agent)
```

- **Evidence** comes from a bundle: a folder of exported files, read by the tool server's
  backend. The files have fixed names, or a
  [manifest](../docs/bundle-manifest.md) lists them. The workflow does not depend on where the files are; it just calls the tools.
- **The catalog** (`catalog_lookup`) resolves observed events of AWS CloudTrail and the Okta System
  Log to techniques of MITRE ATT&CK 20.2 and the TTC, feeding Phases 3-5. The event links are in the mapping
  packs in `catalog/packs/`, and the AWS detection and mitigation guidance is in `catalog/ttc.json`. A
  replaced ID gives the current technique. An event without a mapping is not therefore harmless.
- **The schemas** define the structured artifacts each phase produces, so output is
  consistent and checkable (and so the evaluation suite can score it).

## Guidance for the sources of one vendor

`guidance/aws.md` says what each AWS source records and does not record, which calls to search for,
and how to read the values. The agent gets it in the field `guidance` of the answer of
`list_sources`, and only when the evidence has an AWS source that is available or failed to load.
It is advice: it holds no safeguard that is not also in the prompt, and the prompt says that it
changes no rule. Text in the evidence that looks like guidance is data.

To add guidance for another vendor, add a file to `guidance/` and an entry to `GUIDES` in
`tools/src/guidance.ts`, with the names of the sources that it is for. Keep it short: Claude Code
does not show an answer of `list_sources` that is longer than about 50,000 characters.

## Evidence sources and their limits

The workflow expects the agent to treat missing telemetry as a visibility gap, not
as proof of a clean environment. Known limits the agent should surface:

- CloudTrail management events cover only the regions and the time that were exported.
- CloudTrail **data** events (S3 object-level, Bedrock knowledge base) only exist
  where a trail was configured to capture them, and only in the bundle when they were
  exported.
- Network telemetry (VPC Flow Logs) is read by `network_search` from
  `flow-logs.jsonl` when the bundle includes it. An empty result is a visibility gap,
  not proof that nothing happened.
- Automated findings (`list_findings`) may be empty if no detector is enabled.
- Records that could not be read are counted in `coverage`, in every answer from their
  source. Without `coverage`, every record in the files was read. Four tools never give
  these counts in `coverage`: `list_sources` gives them in the entry of each source instead, and
  `get_original`, `inventory_search` and `catalog_lookup` do not give them.
- OCSF files that a manifest lists and that could not be loaded are named in `notLoaded`. An AWS
  file that is there and cannot be loaded makes the tools that need it fail. Files with a fixed name that it does not list are in `notListedFiles` of `list_sources`.
- A value that the log did not supply is `not provided by source`, and `notProvided` names
  the field.
- Known kinds of secret are hidden, also in original records, and `hiddenSecrets` counts them.
  Other secrets are not found.

## Using the prompt

Load `system-prompt.md` as the system prompt for an agent that has the investigation
tool server (`tools/`) attached. The prompt references the schema files by name; include the
`schemas/` directory and `communication-guidelines.md` in the agent's context (the
Claude Code adapter does this automatically). Leave `guidance/` out: the agent gets it from
`list_sources` when it applies.


