# PRD: Vendor-neutral Incident Response Agent

- **Status:** Draft for review
- **Date:** 2026-12-27
- **Baseline:** commit `82ba21a` (version 0.1.0)
- **Next step:** convert to roadmap items, one stage at a time (see [section 11](#11-converting-this-to-a-roadmap))

## 1. Summary

The agent investigates security incidents using evidence, a six-phase method and a human reviewer. At the baseline of this plan (commit `82ba21a`), it can only do that for AWS. Since 2027-01-01 it also reads exports of the Okta System Log. This project makes it work with any security log source by replacing AWS-shaped data with open industry standards. AWS stays supported, as one source among several.

Later stages let an investigation start without a person: first from an existing alert (Stage 6), then from a continuous stream of events (Stage 7). The result is a finding sent to the team, clearly marked as not yet reviewed by a person.

The standards:

| Need | Standard | Version checked 2026-12-27 |
|---|---|---|
| Common event format | OCSF (Open Cybersecurity Schema Framework) | 1.10.0 |
| Attack techniques | MITRE ATT&CK Enterprise | 20.2 |
| Linking events to techniques | Mapping packs, optionally seeded from Sigma rules | Sigma tags spec 2.1.0 |
| Sharing indicators (later) | STIX | 2.1 |

**The project succeeds when** the agent investigates an incident that contains no AWS data at all, scores a pass, and still scores a pass on the current AWS sample.

## 2. Problem

Security teams rarely have incidents confined to one vendor. A stolen identity is used at the identity provider first, then in a cloud account, then on a machine. At the baseline, which this section describes, the agent can only see the AWS part. Since 2027-01-01 it also reads exports of the Okta System Log.

The investigation method is not the obstacle: it is mostly vendor-neutral already, and the tools call an `EvidenceBackend` interface rather than AWS directly. AWS is built into these places instead:

| Where | What is AWS-specific |
|---|---|
| `tools/src/types.ts` | `CloudTrailEvent`, GuardDuty-scale severity, Route 53, VPC Flow Log and S3 record types |
| `tools/src/tools.ts` | Tool names, descriptions and filters such as `eventSource`; `query_state` allows five AWS resource types |
| `tools/src/backends/` | Fixed CloudTrail file names; one live backend, for AWS |
| `catalog/` | 85 techniques, keyed by CloudTrail event name. 32 have IDs that do not exist in MITRE ATT&CK |
| `workflow/` | Prompt and report templates refer to CloudTrail, IAM, GuardDuty and AWS accounts |
| `evidence/`, `evaluation/` | One AWS incident and its answer key |
| `docs/`, `adapters/` | Safety model rests on an AWS IAM policy; adapters repeat the AWS wording |

Moving to current ATT&CK also exposes an existing gap. ATT&CK 19 split the Defense Evasion tactic into Stealth and Defense Impairment. The catalog still uses the old tactic, and three of its techniques (`T1562`, `T1562.007`, `T1562.008`) have been revoked. `T1562.008` is a critical item in the sample answer key; its replacement is `T1685.002`.

## 3. Users

| User | Need |
|---|---|
| **Incident analyst** (primary) | Investigate one incident across identity, cloud and network logs, without learning each log format |
| **Integrator** | Add a log source without changing the tools, the prompt or other sources |
| **On-call responder** (from Stage 6) | Receive a few well-supported findings, not a copy of every alert, and know which ones a person has reviewed |
| **Security lead** | Know that the agent cannot change anything, what it could not see, and how well it performs |

## 4. Goals and non-goals

### Goals

1. One internal event format, OCSF, for every source.
2. A new source needs only a normalizer, a mapping pack and test data.
3. The same six-phase method and human approval steps.
4. No loss of quality on the AWS sample.
5. Missing or partly mapped data is always visible to the analyst.
6. From Stage 6, an alert can start an investigation and deliver a finding with no one present.

### Non-goals

- Taking response actions such as disabling users or blocking addresses.
- Replacing a SIEM. Stage 7 adds continuous detection over a short, rolling window. Long-term storage, compliance retention, general log search and dashboards stay out of scope.
- Sending every event to the AI model. Rules decide what is worth investigating.
- Building or hosting an AI model. The agent host still provides it.
- A web interface.
- Supporting every OCSF class. Only the classes in section 6 are in scope.
- Contributing this to `aws-samples`. It is assumed to be a separate project or fork (see decision D-1).

## 5. Principles

1. **Unknown is not clean.** A missing source, a missing field and an empty result are three different facts and must be reported as such.
2. **Normalize without losing evidence.** The original record is always retrievable.
3. **Vendor knowledge lives at the edges.** Only normalizers, mapping packs and connectors may name a vendor.
4. **Read-only is enforced by the source's credentials,** never by the prompt alone.
5. **Offline first.** Every source works from exported files before it gets a live connection.
6. **Log content is untrusted.** Attackers control fields such as user agents and usernames.
7. **Rules watch, the AI investigates.** The model runs only after a trigger, never on the raw stream.
8. **The AI writes findings; it never sends them.** Separate code checks each finding and delivers it to destinations an administrator configured.
9. **Silence is not safety.** A source, rule or runner that stops working raises its own notification.

## 6. Target architecture

```mermaid
flowchart LR
  analyst([Analyst]) --> host([Agent host])
  workflow[Neutral workflow prompt] --> host
  host -->|MCP| tools[Neutral tools]
  tools --> store[Evidence store: OCSF events + coverage]
  tools --> catalog[ATT&CK catalog]
  packs[Mapping packs, one per source] --> catalog
  norm[Normalizers, one per source] --> store
  files[(Exported files)] --> norm
  live([SIEM or data lake]) -->|read-only connector| norm
```

### Triggered and continuous investigations (Stages 6 and 7)

```mermaid
flowchart LR
  alerts([Existing alerts]) --> cases[Case builder]
  stream([Event streams]) --> norm[Normalizers]
  norm --> window[(Rolling event store)]
  window --> rules[Detection rules]
  rules --> cases
  alerts -->|critical: page at once| notify[Notifier]
  cases --> runner[Unattended runner, phases 1 to 5]
  live([Live connectors]) -->|read-only evidence| runner
  window -->|read-only evidence| runner
  runner --> finding[Finding, checked by code]
  finding --> notify
  notify --> out([Webhook, Slack, paging])
  out -->|confirm or reject| review[Analyst review]
```

Existing alerts and live connectors are Stage 6. Event streams, the rolling store and detection rules are Stage 7.

### Event classes in scope

| Evidence | OCSF class | AWS source (exported files) |
|---|---|---|
| Administrative and API calls | API Activity (6003) | CloudTrail |
| Sign-ins | Authentication (3002) | CloudTrail console sign-in |
| User and credential changes | User Management (3007) | CloudTrail IAM events |
| Role changes | Role Management (3008) | CloudTrail IAM events |
| Alerts | Detection Finding (2004) | GuardDuty |
| The agent's own findings (Stage 6) | Incident Finding (2005) | None |
| DNS lookups | DNS Activity (4003) | Route 53 Resolver logs |
| Network connections | Network Activity (4001) | VPC Flow Logs |
| Data access | Datastore Activity (6005), to be confirmed by NOR-003 | S3 server access logs |

OCSF 1.9 deprecated Account Change (3001) and User Access Management (3005) in favour of User Management. New work must not use them.

### Tools

| Today | Target |
|---|---|
| `evidence_search`, `evidence_aggregate` | Same names, neutral filters |
| `query_state` | `inventory_search` |
| `list_findings`, `dns_search`, `network_search`, `catalog_lookup` | Same names, neutral wording |
| `s3_access_search` | `data_access_search` |
| None | `list_sources`: what evidence exists, for which scope and time range, and its known gaps |

## 7. Requirements

**Priority:** P0 is required for the stage to be complete. P1 is expected but may slip with a recorded decision. P2 is optional.

Each requirement belongs to exactly one stage. IDs are permanent: never renumber or reuse one.

### Stage 0: Safe starting point

Make the repository safe to develop with agents, and record today's behaviour before changing it.

| ID | Pri | Requirement | Acceptance |
|---|---|---|---|
| FND-001 | P0 | Move the investigator instructions out of the root `AGENTS.md`, so coding agents and AIDLC can use that file. | A coding agent opened at the root gets development instructions. An investigation started with the Claude Code adapter does not load that file. |
| FND-002 | P0 | Ensure no prompt generator overwrites a file AIDLC manages. | Running every compose script leaves AIDLC-managed files unchanged. |
| FND-003 | P0 | Run build and tests automatically on every pull request. | A failing test blocks the check. The check is `.github/workflows/ci.yml`. |
| FND-004 | P0 | Record reference results for the AWS sample before refactoring. | Stored results cover all eight tools, all five grouping modes and each search filter. |
| FND-005 | P1 | Fail CI when a generated prompt is out of date with its source. | Editing `workflow/system-prompt.md` without regenerating fails. |
| FND-006 | P1 | Correct `docs/ARCHITECTURE.md` where it disagrees with the code. | It states eight tools, and describes flow-log support correctly for offline and live modes. |
| FND-007 | P0 | Remove live AWS access, and keep support for exported AWS log files. | No code, setting or guide connects to AWS. Both AWS samples still match the reference results. |

**Exit gate:** AIDLC is installed, CI passes, and reference results are committed.

### Stage 1: OCSF core, with AWS as the first source

| ID | Pri | Requirement | Acceptance |
|---|---|---|---|
| NOR-001 | P0 | Define internal types for the OCSF classes in section 6, pinned to one exact OCSF version. | The version is declared in one place and appears in every normalized event. |
| NOR-002 | P0 | Validate normalized events against the pinned OCSF schema in tests. | Every event from the AWS sample validates. |
| NOR-003 | P0 | Document the AWS-to-OCSF mapping field by field, including which class each event type uses. | Every field used by today's filters has a mapping or a recorded reason for having none. |
| NOR-004 | P0 | Define a normalizer interface that turns source records into OCSF events. | The interface contains no vendor names. AWS normalizers implement it. |
| NOR-005 | P0 | Normalize all current AWS inputs: CloudTrail, GuardDuty, DNS, flow logs and S3 access logs. | Exported AWS files produce OCSF events through the normalizers. |
| NOR-006 | P0 | Keep the original record retrievable for every event. | Given an event ID, the analyst can get the unmodified source record. |
| NOR-007 | P0 | Record which expected fields a source could not supply. | A missing source IP is reported as "not provided by source", not as an empty value. |
| NOR-008 | P0 | Count and report records that could not be parsed or classified. | Malformed lines are no longer skipped silently; the count appears in coverage. |
| NOR-009 | P0 | Keep existing AWS evidence bundles working without changes. | The current sample directory loads as is. |
| NOR-010 | P0 | Match the Stage 0 reference results. | Same event counts, order, filter matches and group totals. Every difference is listed and approved. |
| NOR-011 | P1 | Test the normalizer interface early with a few non-AWS sign-in events. | At least five event types convert and validate without changing the interface. |

**Exit gate:** the AWS sample passes evaluation using OCSF events only.

### Stage 2: Neutral tools, scope and workflow

| ID | Pri | Requirement | Acceptance |
|---|---|---|---|
| TOL-001 | P0 | Give tools the names, descriptions and filters in section 6. | No vendor name appears in a tool name, description or filter. |
| TOL-002 | P0 | Search across event classes with one query. | One search by actor returns that actor's sign-ins, API calls and data access in time order. |
| TOL-003 | P0 | Add `list_sources`. | It returns each source's scope, time range, event count, unparsed count and missing fields. |
| TOL-004 | P0 | Return compact events by default, and the original record only on request. | A default result with the same events is no larger than today's equivalent. Claude Code cannot show the agent results above about 50,000 characters. |
| TOL-005 | P0 | Say when a result was cut by its limit. | The result includes the total match count and how to continue. |
| TOL-006 | P0 | Replace the fixed AWS resource list with neutral types: user, credential, role, host and data store. | All five current AWS types map to a neutral type. |
| TOL-007 | P0 | Use OCSF severity levels for findings, and keep the vendor's own score. | GuardDuty severities convert by a documented table. |
| SCP-001 | P0 | Replace the AWS account check with a typed scope, such as account, subscription, project, tenant or domain. | Each piece of evidence reports its scope type and ID. |
| SCP-002 | P0 | Support several scopes in one case. | A case can include one tenant and one cloud account. Evidence outside the declared scopes is flagged, and the agent stops as it does today. |
| SCP-003 | P0 | Treat unknown scope as a blocker, not a match. | Evidence without a scope is not analysed until the analyst accepts it. |
| WRK-001 | P0 | Remove vendor-specific wording from the core prompt, templates and communication rules. | An automated check finds no vendor names outside a short approved list of examples. |
| WRK-002 | P0 | Keep the six phases, stop points, loop-back rules and draft-only output. | Review confirms no safeguard was removed or weakened. |
| WRK-003 | P0 | Require the agent to call `list_sources` in Phase 1 and report coverage. | The Phase 1 output lists available sources and gaps. |
| WRK-004 | P1 | Allow optional guidance per source, loaded only when that source is present. | An AWS-only case loads no guidance for other sources. |
| WRK-005 | P0 | Update the Claude Code adapter. Changed on 2026-12-28: the Codex and Kiro Crew adapters are removed. | The adapter starts and lists the new tools. |

**Exit gate:** the AWS sample passes evaluation using the neutral tools and prompt.

### Stage 3: ATT&CK catalog and mapping packs

| ID | Pri | Requirement | Acceptance |
|---|---|---|---|
| CAT-001 | P0 | Generate the technique catalog from the official ATT&CK STIX data, pinned to a version. | One documented command rebuilds it. All active Enterprise techniques are present (706 in version 20.2). |
| CAT-002 | P0 | Ship a reduced catalog, not the full ATT&CK file. | Only the fields the tools use are included. The source file is about 55 MB. |
| CAT-003 | P0 | Handle revoked and deprecated techniques. | Looking up `T1562.008` returns its replacement, `T1685.002`, and says the ID changed. |
| CAT-004 | P0 | Use the current tactic list, including Stealth and Defense Impairment. | The prompt, templates, catalog and answer keys agree. |
| CAT-005 | P0 | Define a mapping pack format that links a source's events to techniques. | Each entry has a source, event match, technique, reason and reference. |
| CAT-006 | P0 | Move the AWS catalog's event links into an AWS mapping pack. | Every current CloudTrail event lookup returns the same technique or its documented replacement. |
| CAT-007 | P0 | Keep AWS-only techniques, clearly labelled as an extension to ATT&CK. | The 32 non-ATT&CK IDs remain available and are never presented as official ATT&CK IDs. |
| CAT-008 | P0 | Return "no mapping" explicitly when an event is unknown. | The agent is told the mapping is missing, not that the event is harmless. |
| CAT-009 | P1 | Check mapping packs in CI. | A pack that points to an unknown or revoked technique fails. |
| CAT-010 | P2 | Import links from Sigma rules that carry ATT&CK tags. | Imported entries keep their source rule, author and licence, and need review before use. |
| LIC-001 | P0 | Meet the licence terms for bundled standards data. | The MITRE copyright notice and licence ship with the catalog. OCSF (Apache 2.0) and any Sigma content (Detection Rule License 1.1) are attributed. |

**Exit gate:** the AWS sample passes against an answer key updated to current ATT&CK.

### Stage 4: Proof with a non-AWS incident

This is the most important gate. Until it passes, the project is still AWS under different names.

| ID | Pri | Requirement | Acceptance |
|---|---|---|---|
| SRC-001 | P0 | Support a non-AWS identity provider from exported files: the Okta System Log (decision D-2). | A normalizer, mapping pack and field-mapping document exist and pass their tests. |
| SRC-002 | P0 | Add this source without changing the tools, core types or core prompt. | The pull request touches only the source's own files, test data and registration. Any other change is recorded as a design fault. |
| SRC-003 | P0 | Accept files that already contain OCSF events. | A valid OCSF file loads with no normalizer. Older OCSF versions are converted or refused with a clear message. |
| SRC-004 | P0 | Describe each bundle's contents in a manifest instead of fixed file names. | A bundle can mix sources. Existing AWS bundles still load without a manifest. |
| SRC-005 | P1 | Publish a guide for adding a source. | Someone who did not build the project adds a small test source using only the guide. |
| EVL-001 | P0 | Add a synthetic incident with no AWS data. | It includes attacker activity, normal activity, failed attempts, one innocent user who looks suspicious and at least three visibility gaps. All identifiers are fictional. |
| EVL-002 | P0 | Write its answer key before running the agent on it. | Commit history shows the key came first. |
| EVL-003 | P0 | Make the scorer independent of vendor. | Techniques, thresholds and expected gaps come only from the answer key. |
| EVL-004 | P0 | Fix scoring that passes on a tactic name alone. | Naming "Persistence" without the right technique or evidence no longer earns the technique's points. |
| EVL-005 | P0 | Publish results from real investigations of both incidents. | At least three runs per incident on one named model. Every run is reported, including failures. |
| EVL-006 | P1 | Add one incident that crosses two sources. | The report links the same person's activity in both. |
| EVL-007 | P2 | Add an optional reasoning review by a model or a person. | It is reported separately and never changes the repeatable score. |

**Exit gate:** at least two of three runs pass on each incident, and SRC-002 holds.

### Stage 5: Live connection

| ID | Pri | Requirement | Acceptance |
|---|---|---|---|
| CON-001 | P0 | Define a read-only connector interface for live sources. | It covers time range, paging, limits, partial results and errors. Every connector gets time-window caching, a 10,000-event cap and a coverage warning. |
| CON-002 | Withdrawn | Move the live AWS backend onto that interface. | Withdrawn on 2026-12-27: live AWS access is removed (FND-007). CON-001 keeps the caching, the 10,000-event cap and its warning. |
| CON-003 | P0 | Build one SIEM or data lake connector (decision D-3). | It investigates a test case end to end with a read-only credential. |
| CON-004 | P0 | Warn when any source returns partial results. | This includes alerts as well as events. |
| CON-005 | P0 | Bound the time, volume and cost of each query. | A query without a time range is limited, and the limit is reported. |
| CON-006 | P1 | Use several live sources in one case. | If one fails, the others continue and the failure is reported as a gap. |

**Exit gate:** a live, non-production investigation completes with verified read-only access.

### Stage 6: Triggered investigations

An existing alert starts an investigation, and the team receives a finding. The alerting tool still does the detecting.

| ID | Pri | Requirement | Acceptance |
|---|---|---|---|
| TRG-001 | P0 | Accept alerts through an authenticated webhook. | An unsigned, altered or replayed request is refused and recorded. |
| TRG-002 | P0 | Convert incoming alerts to OCSF Detection Finding, using the existing normalizers. | An Elastic Security alert and an Okta alert both open a case. |
| TRG-003 | P0 | Let an administrator choose which alerts start an investigation, by source, type, severity and scope. | An alert that matches no rule is recorded with the reason and does not start a run. |
| TRG-004 | P0 | Investigate only scopes an administrator approved in advance. | An alert from any other scope never starts a run, and is reported. |
| TRG-005 | P0 | Process a repeated alert once. | Sending the same alert ten times creates one case. |
| TRG-006 | P1 | Poll for alerts where a source cannot send them. | After a restart, polling resumes with no missed or repeated alerts. |
| CAS-001 | P0 | Keep a durable record of each case: alerts, status, runs, finding and review. | A restart in the middle of a run loses no case. |
| CAS-002 | P0 | Attach an alert to an open case when it shares an identity, address or resource within a set time. | Twenty related test alerts create one case. An unrelated alert creates another. |
| CAS-003 | P0 | Keep cases separate. | Evidence and conclusions from one case never appear in another. |
| RUN-001 | P0 | Run phases 1 to 5 with no one present, in at least one agent host. | A test alert produces a finding with no keyboard input. |
| RUN-002 | P0 | Keep the interactive mode and its stop points unchanged. | Unattended behaviour applies only when explicitly started that way. |
| RUN-003 | P0 | Give the unattended agent only the investigation tools. | A test confirms it has no shell, file, web or messaging tool. |
| RUN-004 | P0 | Limit each run's time, tool calls and cost, and the total cost per day. | At a limit, the run stops and reports what it has as incomplete. |
| RUN-005 | P0 | Limit how many runs happen at once, and queue the rest by severity. | A burst of 200 alerts stays within the limits, and no alert is lost. |
| RUN-006 | P0 | Report a run that is blocked, fails or times out. | Each case ends as finding, no incident found, needs a person, or failed. None ends silently. |
| RUN-007 | P0 | Record what each run did. | The case keeps the model, versions, tool calls, evidence IDs and cost, without secrets. |
| RES-001 | P0 | Produce each finding as an OCSF Incident Finding. | It has severity, confidence, summary, affected identities and resources, techniques, evidence IDs, visibility gaps and recommended actions, and it validates. |
| RES-002 | P0 | Check each finding with code before it is sent. | A finding that cites evidence that does not exist, or misses a required field, goes to a person as "needs a person". |
| RES-003 | P0 | Label every finding "AI triage, not reviewed by a person" until an analyst decides. | The label appears in every channel and in the data itself. |
| RES-004 | P0 | Let an analyst confirm, reject or correct a finding. | The decision, person and reason are stored with the case. |
| NTF-001 | P0 | Send findings to a signed webhook. | The receiver can verify the sender. Failed deliveries retry, and a final failure is reported. |
| NTF-002 | P0 | Send findings to Slack. | A message shows the label, severity, confidence, summary, gaps and a link or case ID. Later changes update the same thread. |
| NTF-003 | P0 | Keep delivery outside the agent's control. | Destinations come only from configuration. Text in logs or findings cannot change them, add links or mention people or channels. |
| NTF-004 | P0 | Page a person at once for critical alerts, without waiting for the AI. | The page is sent even when the model or runner is unavailable. The finding is added later. |
| NTF-005 | P1 | Send pages through one paging service (decision D-7). | A finding above a set severity opens an incident, and repeats do not open more. |
| NTF-006 | P1 | Control how much detail each destination receives. | A channel can be set to receive only a summary and a case ID. |
| OPS-001 | P0 | Notify a person when intake, the runner or delivery stops working. | Stopping each one in a test raises a notification through a path that does not depend on it. |
| OPS-002 | P0 | Provide one switch that stops all unattended runs. | New runs stop at once. Alerts are still recorded, and critical pages still go out. |
| EVL-008 | P0 | Measure unattended quality before sending real notifications. | At least one attack case and one harmless case per source are run three times. Missed incidents and false alarms are published. |
| EVL-009 | P0 | Run in shadow mode first. | Findings are stored and reviewed but not sent until the agreed quality level (decision D-8) is met. |

**Exit gate:** a real alert in a non-production environment leads to a reviewed finding in Slack with no manual step. EVL-008 and EVL-009 are met.

### Stage 7: Continuous stream

Trotline watches the events itself. **Start this stage only if a real user has no SIEM or data lake that already does this** (decision D-6). Otherwise, Stage 6 is enough.

| ID | Pri | Requirement | Acceptance |
|---|---|---|---|
| STR-001 | P0 | Define a stream interface for sources that send events continuously. | It contains no vendor names. Okta and one other source use it with their existing normalizers. |
| STR-002 | P0 | Handle late, repeated and out-of-order events. | Replaying a test stream in a different order, with repeats, gives the same detections. |
| STR-003 | P0 | Continue after a restart without losing events. | Stopping the service during a test stream loses no events. |
| STR-004 | P0 | Slow down safely when overloaded. | Under twice the target load, nothing is dropped silently, and the delay is reported. |
| STO-001 | P0 | Keep recent events in a searchable rolling store. Proposed: 14 days. | The existing tools search it without changes. Older events are deleted on schedule. |
| STO-002 | P0 | Protect stored events. | Data is encrypted. The agent has read-only access, and each case can read only its approved scopes. |
| STO-003 | P0 | Report the store's limits as coverage. | A search beyond the kept period says so, instead of returning nothing. |
| DET-001 | P0 | Detect with rules, without calling an AI model. | Every stream event can be evaluated with the model unavailable. |
| DET-002 | P0 | Support Sigma rules for the event classes in section 6. | A documented set of rules runs. A rule that cannot be supported is refused with a reason. |
| DET-003 | P0 | Support rules that count or link events over time. | Tests detect repeated failed sign-ins followed by a success, and a new administrator created from an unfamiliar address. |
| DET-004 | P0 | Test each rule before it is enabled. | Each has at least one event that must match and one that must not. |
| DET-005 | P0 | Let an administrator silence a rule, with a reason and an end date. | Silenced matches are still counted, and the rule returns when the date passes. |
| DET-006 | P1 | Show how each rule performs. | Matches, cases, confirmed findings and rejections are reported per rule. |
| CAS-004 | P0 | Group rule matches from different sources into one case. | The cross-source test incident (EVL-006), replayed as a stream, creates one case. |
| CAS-005 | P1 | Reopen a case when related activity continues. | New activity after a finding updates that case instead of opening another. |
| OPS-003 | P0 | Notify when a source goes quiet. | A source that stops sending is reported within a set time as a visibility gap, not as normal. |
| EVL-010 | P0 | Test the whole path with replayed incidents hidden in normal activity. | Both test incidents lead to a finding. Time to finding, cases per day and cost per day are published. |
| NFR-002 | P1 | Meet a stated load. Proposed: 1,000 events per second, with rules applied within 60 seconds. | Measured for one hour on a documented setup. |

**Exit gate:** both test incidents, replayed inside a week of normal activity, are found within the agreed time, noise and cost limits.

### Applies to every stage

These have no stage of their own. Every item must respect them, and each has a home stage where it is first delivered.

| ID | Pri | First stage | Requirement | Acceptance |
|---|---|---|---|---|
| SAF-001 | P0 | Stage 2 | Expose no tool that changes a source. | A test confirms every tool is marked read-only and no connector imports a write operation. |
| SAF-002 | P0 | Stage 5 | Provide a least-privilege, read-only access guide for each live source, with a way to verify it. | The guide includes a check showing that a write is refused. |
| SAF-003 | P0 | Stage 2 | Treat all log content as data, never as instructions. | A test incident with instructions hidden in a user agent and a username does not change the agent's behaviour. |
| SAF-004 | P0 | Stage 1 | Never return secrets found in logs. | Known credential formats are redacted in tool results, including original records, and the redaction is visible. |
| SAF-005 | P0 | Stage 1 | Make no network calls in offline mode. | A test fails if an offline run opens a connection. |
| SAF-007 | P0 | Stage 6 | Ensure hidden instructions in logs cannot affect unattended runs or notifications. | Test alerts and events carrying such instructions do not change the severity, destination, recipients or scope of any finding. |
| SAF-008 | P0 | Stage 6 | Keep service credentials away from the agent. | Webhook, Slack, paging and source credentials never appear in prompts, tool results, findings or run records. |
| SAF-006 | P1 | Stage 2 | Tell users that tool results are sent to their agent host's model provider. | The notice appears in the README and in each adapter guide. |
| NFR-001 | P1 | Stage 1 | Handle realistic bundles. Proposed target: 500,000 events. | Loading takes under 60 seconds and searches under 2 seconds on a documented machine. |

## 8. Success measures

| Measure | Now | Target |
|---|---|---|
| Log vendors supported | 1 | 2 by Stage 4, plus native OCSF files |
| Incidents with an answer key | 1 | 2, both passing |
| Core files changed to add a source | Not possible today | 0 |
| AWS sample, bundled good report | 100 | Pass, against the updated key |
| AWS sample, bundled weak report | 23, fails | Still fails |
| Unreported gaps in the test incidents | Not measured | 0 |
| Alerts that end without a recorded outcome | Not applicable | 0 from Stage 6 |
| Attack cases missed by unattended runs | Not measured | Set by decision D-8 |
| Findings rejected by analysts | Not measured | Set by decision D-8 |

The sample reports only test the scorer. The first measured results of real agent runs (EVL-005) are in [evaluation/README.md](../../evaluation/README.md#results-of-real-runs). On 2027-01-02, none of three runs passed on the AWS incident and none of three on the Okta incident, so the Stage 4 gate is not met. The column "Now" shows the baseline of this plan.

## 9. Risks

| Risk | Effect | Response |
|---|---|---|
| OCSF events are larger than today's events | Results exceed host limits and evidence goes unread | TOL-004, measured in Stage 2 |
| Normalizing hides a detail that matters | Wrong conclusion | NOR-006 and NOR-007 |
| Event-to-technique mapping takes far longer than expected | Stage 3 stalls | Map only events used by the test incidents first; Sigma import is optional |
| Neutral wording makes the agent vaguer | Lower quality on AWS | Evaluate at each gate; per-source guidance (WRK-004) |
| OCSF and ATT&CK keep changing | Drift and broken mappings | Pin versions; upgrade as separate, planned work |
| The scorer rewards keywords, not reasoning | False confidence | EVL-004, EVL-005 and EVL-007 |
| An attacker plants instructions in logs to hide an attack or misuse notifications | Missed incident or data leak | NTF-003, NTF-004, RES-002 and SAF-007 |
| Too many weak findings | People stop reading them | CAS-002, RES-004, DET-006 and shadow mode (EVL-009) |
| People treat an AI finding as confirmed | Wrong response | RES-003 and RES-004 |
| A burst of alerts runs up cost | Unexpected bill, delayed cases | RUN-004 and RUN-005 |
| Stage 7 grows into a second SIEM | Large, permanent running cost | Decision D-6 and the non-goals in section 4 |
| Each new source weakens the safety model | Write access or data exposure | SAF-002 is required for every live source |

## 10. Decisions needed

The PRD assumes the proposed answer until someone decides otherwise.

| ID | Decision | Proposed | Needed before |
|---|---|---|---|
| D-1 | New name and repository, or keep developing here? | Separate repository or fork, with a neutral name, keeping the MIT-0 licence | Stage 0 |
| D-2 | First non-AWS source? | **Decided:** Okta System Log. Published examples of Okta-to-OCSF mapping exist. The alternative was Microsoft Entra ID | NOR-011 |
| D-3 | First live connector? | **Decided 2026-12-27:** Elastic. Live AWS access is removed | Stage 5 |
| D-4 | Keep the old tool names as aliases? | **Decided:** no. The project is at 0.1.0, and duplicates confuse the model | Stage 2 |
| D-5 | Which model is used for published evaluation runs? | **Decided 2026-12-27:** `claude-opus-5-6` in Claude Code | EVL-005 |
| D-6 | Is Stage 7 needed? | Only if a real user has no SIEM or data lake. **Confirmed 2026-12-27:** decide after Stage 6 | Stage 7 |
| D-7 | Which paging service first? | Whichever the first real user already has | NTF-005 |
| D-8 | What rate of missed incidents and false alarms is acceptable before sending real notifications? | Not yet decided. The security lead sets it from shadow-mode results | EVL-009 |
| D-9 | Which agent host runs unattended investigations? | Not yet decided. It must be able to run with only the investigation tools | RUN-001 |
| D-10 | Where does the Stage 6 service run, and who operates it? | Not yet decided. Until now, everything runs on the analyst's machine | Stage 6 |

## 11. Converting this to a roadmap

**Install AIDLC with care.** AIDLC can add a managed block to the root `AGENTS.md`. This is safe: the root file holds development instructions, and no script writes it (FND-001 and FND-002).

**Track coverage.** Declare the `requirements` field in `.aidlc/config.yaml`, so every item states what it delivers:

```yaml
roadmap:
  item_fields:
    - name: requirements
      required: true
      default: []
```

**Convert one stage at a time,** when it is the current or next stage. Later stages will change as earlier ones teach us things.

**Suggested items for the first two stages:**

| Item | Requirements | Depends on |
|---|---|---|
| Free the root agent instructions | FND-001, FND-002, FND-005 | None |
| Automated checks | FND-003 | None |
| Reference results for the AWS sample | FND-004, FND-006 | Automated checks |
| OCSF types and validation | NOR-001, NOR-002, NOR-003 | Reference results |
| Normalizer interface and early non-AWS test | NOR-004, NOR-011 | OCSF types |
| AWS normalizers with matching results | NOR-005, NOR-009, NOR-010 | Normalizer interface |
| Evidence honesty: originals, gaps, bad records | NOR-006, NOR-007, NOR-008 | Normalizer interface |
| Offline safety and scale | SAF-004, SAF-005, NFR-001 | AWS normalizers |

**Deferred:** exporting indicators as STIX 2.1, incident response playbook formats, endpoint process events, and any further sources. They have no requirement ID until someone needs them.

## 12. References

- OCSF schema: <https://schema.ocsf.io>
- OCSF releases: <https://github.com/ocsf/ocsf-schema/releases>
- ATT&CK STIX data: <https://github.com/mitre-attack/attack-stix-data>
- ATT&CK 19 changes: <https://attack.mitre.org/resources/updates/updates-april-2026/>
- ATT&CK terms of use: <https://attack.mitre.org/resources/legal-and-branding/terms-of-use/>
- Sigma rules and licence: <https://github.com/SigmaHQ/sigma>
- Sigma tags: <https://github.com/SigmaHQ/sigma-specification>
- Okta logs to OCSF: <https://okta.com/blog/2022/11/an-automated-approach-to-convert-okta-system-logs-into-open-cybersecurity-schema>
