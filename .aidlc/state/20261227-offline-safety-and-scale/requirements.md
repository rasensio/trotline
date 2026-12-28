# Requirements: hide secrets, stay offline and handle large bundles

Source: `roadmap-item.md` (PRD requirements SAF-004, SAF-005 and NFR-001, `docs/product/prd.md`, section 7).

This change does three things:

1. Known kinds of secret are hidden in everything the tool server returns, and the reader can see that something was hidden.
2. A test proves that the server opens no network connection while it reads exported files.
3. A bundle of 500,000 events loads in under 60 seconds, and searches take under 2 seconds.

All secrets in this document, the tests and the fixtures are invented.

## What happens today

Read in this branch at `a49516a`, which is level with `main`:

- **A secret in a log is returned as is**, as the item says. Every event carries its parsed record in `raw` (`tools/src/backends/aws-shape.ts:26`, `:32`, `:38`, `:43`, `:61`), and `get_original` returns the exact text (`tools/src/tools.ts:201`). All answers are written by one function (`tools/src/tools.ts:34`), which changes nothing. `docs/ARCHITECTURE.md:121` says that secrets are not hidden yet.
- **An error can quote the evidence too.** The item does not mention this. When `account-state.json` is not valid JSON, `query_state` returns the parser's message, which quotes part of the file (`tools/src/backends/local-bundle.ts:254`). Tried on 2026-12-28: an invented password came back in the message.
- **Nothing tests the offline promise**, as the item says. `tools/src/__tests__/no-live-aws.test.ts` looks for AWS packages in the source, and does not watch for connections.
- **The loader has only been used on small bundles**, as the item says. The largest log file in the two samples has 373 lines.
- **500,000 CloudTrail events in one file do not load at all.** The loader reads a file as one text (`tools/src/backends/aws-records.ts:178`), and Node.js allows at most about 537 million characters in one.

  Tried on 2026-12-28 with repeated sample events, on an Apple M4 Pro with 24 GB of memory and Node.js 24.15:

  | CloudTrail events in one file | Size | Result |
  |---|---|---|
  | 100,000 | 136 MB | loaded in 2 seconds, with 1.3 GB of memory in use |
  | 500,000 | 680 MB | failed: "Cannot create a string longer than 0x1fffffe8 characters" |

  At 13 KB of memory per event, 500,000 would need about 6.5 GB. Node.js allows itself 4.5 GB on this machine.

Searched on 2026-12-28: no secret of the kinds in AC-1 was found in the two sample bundles.

## User stories

- As a security lead, I want secrets removed before a tool result reaches the model provider, so that my team can use real exported logs.
- As an incident analyst, I want to see that a secret was hidden and of which kind, so that I know it was exposed and can have it replaced.
- As a security lead, I want proof that the server makes no connection, so that I can allow it on a machine with case data.
- As an incident analyst, I want a large export to load within a minute, so that I can start the investigation at once.

## Acceptance criteria

### Hiding secrets

- AC-1: WHEN a tool result would contain a secret of a kind in the table below, THE SYSTEM SHALL replace the secret with a marker that names its kind, and return the text around it unchanged. Tests in `tools/src/__tests__/` cover every row.

  | Kind | What is recognised |
  |---|---|
  | AWS secret key | The value of a field or setting named like `secretAccessKey` or `aws_secret_access_key`, and 40 characters of the key alphabet joined to an access key ID by `:` |
  | AWS session token | The value of a field, setting or URL parameter named like `sessionToken`, `aws_session_token` or `X-Amz-Security-Token` |
  | Signature of a presigned URL | The value of `X-Amz-Signature`, or of `Signature` in a URL that also has `AWSAccessKeyId`. Whoever holds the URL can use it until it expires |
  | Private key | A PEM block, from `-----BEGIN … PRIVATE KEY-----` to its end line, or to the end of the text when that line is missing |
  | Bearer token and basic sign-in | What follows `Bearer` or `Basic` in an authorization value, and any JSON Web Token |
  | Password in a URL | The part between `:` and `@` in `scheme://user:password@host` |
  | Named password or secret | The text value of a field or setting named like `password`, `passwd`, `newPassword`, `masterUserPassword`, `clientSecret`, `secretString` or `privateKey` |
  | GitHub and Slack tokens | Their published prefixes, such as `ghp_`, `github_pat_` and `xoxb-` |

  Names are recognised in any letter case, and with or without `_` and `-`.

- AC-2: THE SYSTEM SHALL apply AC-1 to every tool, and to every part of its result: the returned fields, `raw`, the text from `get_original`, group keys, state records and the names of fields. A test puts a secret in each place where evidence can appear, in all five sources and in `account-state.json`. It also fails when a tool is added that is not covered.
- AC-3: WHEN a secret is written with JSON escapes, such as `\u002b` or `\n`, or stands in JSON text inside a field, such as a policy document, or is percent-encoded in a URL, THE SYSTEM SHALL still hide all of it. Tests cover each form in `raw` and in `get_original`.
- AC-4: WHEN a result has hidden secrets, THE SYSTEM SHALL say so in a field of its own next to the evidence, with the number hidden of each kind. The field is left out when nothing was hidden. IF a log holds the words of a marker, THEN THE SYSTEM SHALL NOT count them.
- AC-5: WHEN `get_original` hides a secret in a record that is valid JSON, THE SYSTEM SHALL return text that is still valid JSON and differs from the record only in the hidden values.
- AC-6: IF a tool call fails, THEN THE SYSTEM SHALL NOT quote evidence in the error. A test uses an `account-state.json` that is broken next to a secret. The message still names the file.
- AC-7: The kinds are one list in one source file. Adding a kind needs one new entry there, and its tests. A test fails when an entry has no example.
- AC-8: IF a hostile record holds text made to slow the search for secrets, such as one million characters that almost match, THEN THE SYSTEM SHALL still answer within 2 seconds. A test covers each kind.

### Offline

- AC-9: IF a run through `tools/src/index.ts` with an exported bundle tries to open a network connection, THEN a test in `npm test` fails. The run starts the real server, calls every tool with success, and stops it. TCP, TLS, UDP, HTTP and name lookups all count, also to this computer.
- AC-10: The check of AC-9 is itself tested: for each of those kinds, a planted attempt makes it fail. It needs no network, so it gives the same result on a computer without one.

### Large bundles

- AC-11: A script under `evaluation/` generates a bundle of 500,000 invented events. All five sources have records, and at least 400,000 are CloudTrail events in one file, which is larger than 537 MB. The records are as large as those in the sample. The same command gives the same bundle again, and it is not written inside the repository's tracked folders.
- AC-12: The script starts the real server on that bundle with the default settings of Node.js, and measures it from the outside:
  - **Loading** is the time from starting the server until every source has been read. It takes less than 60 seconds.
  - **Searches** run after that. They cover each search tool and `evidence_aggregate`, with a filter that finds nothing, one that finds many, and the highest `limit`. The slowest takes less than 2 seconds.

  The script ends with an error when a target is missed, or when an answer has the wrong number of events.
- AC-13: `docs/ARCHITECTURE.md` records the machine, its memory, the version of Node.js, the date, the command, the size of the bundle, the loading time, the slowest search and the peak memory. The measured run includes the hiding of secrets.
- AC-14: Neither `npm test` nor the CI workflow runs the 500,000-event measurement. A test in `npm test` generates a small bundle with the same script and checks its counts, so that the script cannot break unnoticed.
- AC-15: WHEN a log file is larger than the longest text that Node.js allows, THE SYSTEM SHALL read all of it. A test covers a character of several bytes and a line that fall across two parts of the file, without needing a file of that size.

### Unchanged behaviour

- AC-16: THE SYSTEM SHALL NOT hide access key IDs (`AKIA…`, `ASIA…`), user names, ARNs, account IDs, IP addresses, host names, e-mail addresses or event IDs, also when they stand next to a hidden secret. In `scheme://user:password@host`, the user and the host stay.
- AC-17: THE SYSTEM SHALL NOT hide values that only look related: `clientToken`, `inputTokens`, `nextToken`, `secretId`, the name or ARN of a secret, `passwordResetRequired`, `SignatureVersion`, checksums, commit IDs, S3 keys, and the `HIDDEN_DUE_TO_SECURITY_REASONS` that CloudTrail writes itself.
- AC-18: WHEN the stored reference queries run, THE SYSTEM SHALL give exactly the stored answers. No file under `evaluation/reference-results/` or `evidence/` changes.
- AC-19: Filters, order, limits, group totals, `coverage` and the IDs of events are the same as before, also for records that hold a secret. Two groups whose keys look the same after hiding stay two groups.
- AC-20: Every tool is still marked read-only, and the server needs no new package.

### Documents

- AC-21: `README.md` and `docs/ARCHITECTURE.md` list the kinds that are hidden, and say plainly that other secrets are not found, that access key IDs and user names are kept, and that the files on disk are not changed. `docs/ARCHITECTURE.md` no longer says that secrets are not hidden, and says how to add a kind.
- AC-22: The description of `get_original`, `workflow/` and the Claude Code adapter no longer promise an unmodified record without naming this exception. The investigator prompt says that a marker means an exposed secret, which is a finding to report, and that no marker does not prove there was none. The generated prompt is up to date.
- AC-23: WHEN a report quotes any marker of AC-1, the scorer in `evaluation/score.ts` SHALL still find no secret in it. Today it takes the words `aws_secret_access_key` alone for a secret (`evaluation/score.ts:152`).

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-8, AC-21 to AC-23 |
| AC-2 | AC-16, AC-17 |
| AC-3 | AC-9, AC-10 |
| AC-4 | AC-11 to AC-15 |

AC-18 to AC-20 keep existing answers and limits true.

## Decisions

- **500,000 events** is the target, and **access key IDs are kept**. Both are in `roadmap-item.md`, "Decisions".
- **A bare 40-character text is not hidden.** An AWS secret key has no prefix, so without a name or an access key ID next to it, it looks like a checksum or an S3 key. See question 1 in `requirements-questions.md`.
- **The list of kinds goes a little beyond the five that the item names**, which it introduces with "including". See entry 3 in `unattended-stops.md`.
- **A marker and a count.** An attacker can write the words of a marker into a log. Only the count proves that the server hid something. See entry 4.
- **Most of the large bundle is CloudTrail in one file.** Those are the largest records, and that is the case that fails today. See entry 5.

## Non-functional requirements

- **Security:** this change handles sensitive data. The review phase checks it for security before release. The server never logs a hidden value, its length or a part of it. Tests build their secrets from parts where a whole one would alarm a secret scanner.
- **Performance:** AC-8 and AC-12.
- **Memory:** no target is set by the PRD. The run has to fit the default limit of Node.js, and AC-13 records the peak.
- **Tests that can fail:** the testing phase breaks each kind, each place and the offline check on purpose, in a temporary copy, and checks that a behaviour test fails.
- **Compatibility:** build and tests pass on Linux with Node 22 and on macOS.
- **Accessibility:** no user interface changes.

## Out of scope

- Finding secrets of unknown formats, and secrets that are encoded in another way, such as base64 user data or compressed text.
- Running the large measurement on every pull request.
- Changing the evidence files, or an option to show hidden values. The analyst can open the file itself.
- Blocking connections at run time. The test proves that none are opened.
- Connections of the AI host, which sends tool results to its model provider (SAF-006, Stage 2).
- Leaving `raw` out of default answers (`20261227-compact-results`).

## Risks

- **Useful evidence is hidden.** This is the item's main risk. AC-16 to AC-18 test what must stay, and AC-4 makes every hidden value visible.
- **A secret of an unlisted format gets through.** This will happen. AC-21 says so to users, and AC-7 keeps the list easy to extend.
- **A search can still confirm a secret.** Filters read the original values (AC-19), so someone who already knows a secret can check whether it is in a searched field. Some filters match a part of a value, so with many searches a caller can also work out an unknown one, one character at a time. This is accepted: an analyst needs it to ask whether a leaked value was used.
- **Lower memory use changes an answer.** The loader has to keep less for each event. AC-18 and AC-19 compare the answers.
- **The times differ on a slower machine.** AC-13 names the machine, and the script lets anyone repeat the measurement.

## Open decisions

Nothing open

## Spec delta

### MODIFIED evidence-access: Read exported files only
Base: 000990f1

The tool server reads evidence only from a folder of exported files, selected with `SEC_BUNDLE` and optionally `SEC_BACKEND=local`. It has no live backend, makes no network calls and uses no credentials. `npm test` fails when a run of the server that calls every tool tries to open a network connection, and, naming the file, when a source file imports an `@aws-sdk` package.

### MODIFIED evidence-access: Look up the original of any event
Base: c8ddbd47

Every event that a tool returns has an ID, which stays the same when the same evidence is loaded again. The read-only tool `get_original` returns the source record for an ID: the exact text of a log line, or the item of `findings.json`. Only known secrets in it are replaced by a marker. For an unknown ID it says that no record was found.

### ADDED evidence-access: Hide known secrets in every tool result

Every tool result, including original records and errors, has known kinds of secret replaced by a marker that names the kind: AWS secret keys and session tokens, signatures of presigned URLs, private keys, bearer tokens and basic sign-ins, passwords in URLs, named passwords and secrets, and GitHub and Slack tokens. A separate field counts what was hidden, and is left out when nothing was. Access key IDs, user names and addresses are kept, because they are evidence. Secrets of other formats are not found. The evidence files are not changed, and filters read the original values.

### ADDED evidence-access: Answer from large bundles

A bundle of 500,000 events, most of them in one CloudTrail file, loads in under 60 seconds and answers each search in under 2 seconds on the machine named in `docs/ARCHITECTURE.md`. A script under `evaluation/` generates the bundle and repeats the measurement. It is not part of `npm test`.
