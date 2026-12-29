# Investigation Workflow

The runtime-neutral specification of how the agent investigates. It defines the
behavior; any agent host (the bundled Claude Code adapter, a custom agent, or a plain LLM
chat with tool access) can consume it.

## Files

```
workflow/
  system-prompt.md            # the six-phase system prompt (the core behavior)
  communication-guidelines.md # analyst vs stakeholder writing rules
  schemas/
    indicator-matrix.md       # Phase 3 output format
    ttc-coverage.md           # Phase 4 output format
    timeline.md               # Phase 4 output format
    triage-report.md          # Phase 5 / 6 output format
```

## The six phases

| Phase | Name | Purpose | Primary tools |
|-------|------|---------|---------------|
| 1 | Case Intake | Capture the report, scope, and IOCs; surface data gaps | (analyst input) |
| 2 | Environment Baseline | Establish what "normal" looks like | `inventory_search`, `list_findings` |
| 3 | Indicator Analysis | Classify each IOC benign / suspicious / confirmed | `evidence_search`, `dns_search`, `network_search`, `data_access_search`, `get_original`, `catalog_lookup` |
| 4 | Scope Determination | Pivot to find all related activity; bound the blast radius | `evidence_search`, `evidence_aggregate`, `dns_search`, `network_search`, `data_access_search`, `get_original`, `catalog_lookup` |
| 5 | Triage Assessment | Synthesize a verdict, root cause, severity, remediation | `catalog_lookup` |
| 6 | Documentation & Handoff | Produce the analyst report and any stakeholder draft | (drafting) |

Phases run in order; later phases loop back when they surface new identities,
indicators, or unexplained events. See the loop-back rules in `system-prompt.md`.

## How the pieces connect

```
        evidence (evidence/)              catalog (catalog/)
   CloudTrail mgmt + data events        public TTC + MITRE mappings
   account state, findings,                      |
   DNS / flow / S3-access logs                   |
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
  backend. The workflow does not depend on where the files are; it just calls the tools.
- **The catalog** (`catalog_lookup`) resolves observed CloudTrail events to TTC/MITRE
  techniques with detection and mitigation guidance, feeding Phases 3-5.
- **The schemas** define the structured artifacts each phase produces, so output is
  consistent and checkable (and so the evaluation suite can score it).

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
  source. Without `coverage`, every record in the files was read. Four tools never have
  `coverage`: `list_sources` gives these counts in the entry of each source instead, and
  `get_original`, `inventory_search` and `catalog_lookup` do not give them.
- A value that the log did not supply is `not provided by source`, and `notProvided` names
  the field.
- Known kinds of secret are hidden, also in original records, and `hiddenSecrets` counts them.
  Other secrets are not found.

## Using the prompt

Load `system-prompt.md` as the system prompt for an agent that has the investigation
tool server (`tools/`) attached. The prompt references the schema files by name; include the
`schemas/` directory and `communication-guidelines.md` in the agent's context (the
Claude Code adapter does this automatically).


