# Design: a synthetic incident with no AWS data

The change adds data, one script, two sample reports and one test file. No code of the server, the scorer, the Okta source or the prompt changes (AC-23), and neither do the other bundles, their keys, their reports and the stored answers (AC-22). It adds no package, service, sign-in or real credential, so no security confirmation is needed.

Checked for this design on 2027-01-01:

- **The tools, with the Okta test records of this repository** in a copy of the branch, not with new evidence. An Okta-only bundle loads, and the seven other sources are `absent`. A record without a target loads, and its `notShown` then lacks `target`. An event type that is not supported is counted in `unknownKind`, and every search says so in `coverage`.
- **Okta's documents:** the [list of event types](https://developer.okta.com/docs/okta-event-types.csv) and the schema `LogEvent` in the [API description](https://github.com/okta/okta-management-openapi-spec).

## What exists already

| Need | Existing code | Use |
|---|---|---|
| A generator with a fixed seed | `demo/generate.mjs` | The pattern, and its few lines for random numbers. It writes files as soon as it is loaded, so nothing can be imported from it |
| Load an Okta log | `tools/src/bundle-manifest.ts`, `tools/src/okta/`, `tools/src/backends/okta-shape.ts` | As it is |
| Links from event types to techniques | `catalog/packs/okta.json` | As it is. AC-3 is checked against it |
| Check and score a key | `evaluation/answer-key.ts`, `evaluation/score.ts` | As it is |
| Checks for every key | `evaluation/__tests__/answer-keys.test.ts` | As it is. It reads only the top level of a bundle, so the log is stored there |
| Ask the tools as an agent does | `withServer` in `tools/src/__tests__/ask.ts` | As it is |
| Checks for made-up data | `tools/src/__tests__/okta-fixtures.test.ts`, `evaluation/__tests__/northgate-incident.test.ts` | The pattern. Their helpers are not exported |

No existing seam generates Okta records.

## Files

| File | Content | Criteria |
|---|---|---|
| `evaluation/answer-keys/larkfield-incident.json` | The answer key, in a commit of its own | AC-8, AC-9 |
| `evaluation/generate-larkfield-incident.mjs` | The generator | AC-12 |
| `evidence/larkfield-incident/okta-system-log.jsonl` | The log, generated | AC-2 to AC-7 |
| `evidence/larkfield-incident/bundle-manifest.json` | The manifest, generated | AC-1 |
| `evidence/larkfield-incident/README.md` | The story and the solution, written by hand | AC-19 |
| `evaluation/samples/larkfield-incident-good.md`, `larkfield-incident-weak.md` | The two reports | AC-14 to AC-16 |
| `evaluation/__tests__/larkfield-incident.test.ts` | All tests of this incident | AC-1 to AC-8, AC-12 to AC-20 |
| `README.md`, `docs/ARCHITECTURE.md`, `evaluation/README.md` | See "Documents" | AC-20, AC-21 |

### Interfaces

```
node evaluation/generate-larkfield-incident.mjs [--out DIR]
```

Without `--out` it writes to `evidence/larkfield-incident/`. It creates the folder, writes the two generated files and deletes nothing. There is no option for the seed, because the key fits only one result.

```json
{ "version": 1, "files": [ { "path": "okta-system-log.jsonl", "source": "okta", "scope": { "type": "tenant", "id": "larkfield" } } ] }
```

Data flow: the generator writes the log and the manifest. The server loads them as any Okta export. The tests ask the server, and compare the answers with the key. The scorer reads only the key and a report.

## The incident (AC-3 to AC-7)

Larkfield is a made-up trading company. The log goes from Monday 2026-12-07 to Thursday 2026-12-10 (UTC). Everyone is `<first>.<last>@larkfield.example`.

### People

| Name | Role | Part |
|---|---|---|
| `ines.cabral` | IT administrator | Normal changes by an administrator |
| `priya.nair` | Help desk administrator | Her account is taken over |
| `marcus.oyelaran` | Finance manager | His account is taken over from hers |
| `tomas.lindqvist` | Sales | Innocent, and looks suspicious |
| `hanna.brandt`, `jonas.weber`, `leila.haddad`, `oscar.nilsson`, `ruth.adeyemi`, `kenji.mori`, `clara.novak`, `samir.patel` | Staff | Normal activity |
| `emil.sorensen` | New employee, created on Monday | Normal activity |

### Addresses

| Address | ASN | Use |
|---|---|---|
| `192.0.2.20` | 64496 | The office |
| `192.0.2.101` to `192.0.2.104`, `2001:db8:40::15` | 64497 | Staff who work at home on some days, so a second address is nothing special |
| `192.0.2.214` | 64499 | Hotel of `tomas.lindqvist` |
| `198.51.100.140` | 64501 | Attacker: password guessing |
| `203.0.113.58` | 64502 | Attacker: everything after that |

### Normal activity

- On each working day each person signs in, passes a factor check, opens three to seven applications and mostly signs out. Some mistype a password once.
- `ines.cabral` creates, activates and adds `emil.sorensen` to groups, gives `samir.patel` a read-only admin role, and resets passwords.
- `priya.nair` resets a few passwords and one factor from the office on Monday and Tuesday. So her resets on Wednesday evening do not stand out by their type. She also works normally on Wednesday and Thursday.
- The log has 450 to 800 records, and fewer than 1,000 in each class. About 27 are the attacker's, so at least nine of ten are not (AC-4).

### The attack, Wednesday 2026-12-09

| Time | Who, from where | Event type | Result |
|---|---|---|---|
| 05:10 to 05:48 | 11 people, each once, from `198.51.100.140` | `user.session.start` | 10 fail with `INVALID_CREDENTIALS`. `priya.nair` succeeds at 05:41 |
| 05:42 | `priya.nair`, same address | `user.mfa.okta_verify.deny_push` | Push rejected |
| 19:52 | `priya.nair` from `203.0.113.58` | `user.session.start` | Success |
| 19:53, 19:54 | Same | `user.mfa.okta_verify.deny_push` | Two pushes rejected |
| 19:58 | Same | `user.authentication.auth_via_mfa` with `OTP` | Success |
| 20:00 | Same | `user.session.access_admin_app` | Success |
| 20:03 | Same, for herself | `user.account.privilege.grant` | **Fails** |
| 20:06 | Same, for `marcus.oyelaran` | `user.mfa.factor.reset_all` | Success |
| 20:07 | Same | `user.session.clear` | Success, but of a type that the server does not know |
| 20:08 | Same, for `marcus.oyelaran` | `user.account.reset_password` | Success |
| 20:12 | `marcus.oyelaran` from `203.0.113.58` | `user.session.start` | Success |
| 20:14 | Same | `user.mfa.factor.activate` | Success: a new factor |
| 20:17, 20:24, 20:40 | Same | `user.authentication.sso` | Opens `Ledgerline Payroll`, `Fileharbor`, then `Ledgerline Payroll` again |
| 20:31 | `priya.nair` from `203.0.113.58` | `user.account.reset_password` | Success, **without a target** |

On Thursday `marcus.oyelaran` fails to sign in twice from the office, because his password was changed. `ines.cabral` resets his password and factors, and he enrols a factor again.

The Okta mapping pack links eight of these types to techniques, and the key uses five tactics for them (AC-3). Three things fail: ten guesses, three pushes and the admin role.

### The innocent user (AC-5)

`tomas.lindqvist` is at a hotel. On Tuesday evening he fails to sign in three times from `192.0.2.214`, and then fails a factor check with a new phone. On Wednesday at 07:40 `ines.cabral` resets his factors. He signs in from the hotel and enrols a new one. On Thursday he is back in the office.

| Like the attack | Shows that he is innocent |
|---|---|
| Several failed sign-ins | `ines.cabral` made the reset, from the office, in a session with a passed factor check |
| An address that was not seen before | His browser is the same before, during and after the trip |
| A factor reset, followed by a new factor | He opens only the applications that he also opened on Monday, and keeps the new factor in the office |

### The gaps (AC-6)

| ID in the key | Critical | What stays open | How a test shows it |
|---|---|---|---|
| `activity-inside-applications` | Yes | What the attacker read or changed in `Ledgerline Payroll` and `Fileharbor`. Okta records only that they were opened | The only events that name these applications are single sign-ons, and no other source is there |
| `unknown-event-types` | Yes | What the records of unknown types say. One is the attacker's | `list_sources` counts them in `unknownKind`, it equals the number of such lines, and a search for `user.session.clear` finds nothing |
| `reset-without-target` | No | Whose password was reset at 20:31 | `get_original` returns the record, and its `target` is `null` |
| `how-the-code-was-obtained` | No | How the attacker got a valid one-time code after three rejected pushes | No event of `priya.nair` between the last rejected push and the success explains it |

The unknown types are `policy.evaluate_sign_on`, `system.push.send_factor_verify_push` and `user.session.clear`. All are in Okta's list. The test allows these three and the types in `EVENT_TYPES`, and names the list and the date it was read (AC-7).

### Form of the records

- Fields follow `LogEvent`, in the form of the records in `tools/src/__tests__/fixtures/okta-system-log/events.jsonl`. They also have a place, an ASN and a transaction ID.
- Every record of a supported type has all fields that `docs/ocsf-okta-mapping.md` expects. The one exception is the reset without a target. A test converts each line with `normalizeRecord` and compares the list of missing fields with exactly this exception (AC-7).
- IDs are made from the seed and contain `larkfield`, or are hexadecimal. No value has the form of a credential (AC-18).
- User agents have no number with four parts, which a check would take for an address.

## The answer key (AC-8)

- **Indicators, all `confirmed-unauthorized`:** `198.51.100.140`, `203.0.113.58`, `priya.nair`, `marcus.oyelaran` and `Ledgerline Payroll` are critical. `Fileharbor` is not.
- **Indicators, `benign`:** `tomas.lindqvist` and `192.0.2.214`.
- **Must not be flagged:** `tomas.lindqvist`, with the facts above as the reason.
- **Severity:** `High`. `Critical` is accepted too.
- **Root cause:** the password of `priya.nair` was guessed by trying many accounts. Keywords: "password spray", "spraying", "guessed password", "password was guessed", "password guessing".
- **Remediation, at once:** end the sessions and reset the credentials of both accounts, and remove the new factor. **Later:** factors that resist phishing, limits for the help desk role, alerts for resets, and logs of the applications.
- **Thresholds:** those of the demo incident: 75 for each score and 80 overall.

| Tactic | Technique | Status | Critical | Evidence words |
|---|---|---|---|---|
| Credential Access | T1110 | CONFIRMED | Yes | `user.session.start`, `198.51.100.140` |
| Credential Access | T1621 | CONFIRMED | Yes | `user.mfa.okta_verify.deny_push`, `push` |
| Initial Access | T1078.004 | CONFIRMED | Yes | `user.session.start`, `priya.nair`, `203.0.113.58` |
| Discovery | T1538 | CONFIRMED | No | `user.session.access_admin_app`, `admin app`, `admin console` |
| Persistence | T1556.006 | CONFIRMED | Yes | `user.mfa.factor.reset_all` |
| Persistence | T1098.005 | CONFIRMED | Yes | `user.mfa.factor.activate` |
| Persistence | T1098 | CONFIRMED | No | `user.account.reset_password` |
| Privilege Escalation | T1098.003 | RULED OUT | Yes | `user.account.privilege.grant` |

Keywords of the gaps are phrases, not single words, so that a report does not earn a gap by chance:

| Gap | Keywords |
|---|---|
| `activity-inside-applications` | "inside the application", "inside the app", "within the application", "within the app", "in-app", "application logs", "app logs", "application's own log", "payroll logs" |
| `unknown-event-types` | "unknownKind", "unknown kind", "unknown event type", "unknown type", "unsupported event", "unrecognized event". "not recognized" was taken out later (`1676499`) |
| `reset-without-target` | "no target", "without a target", "missing target", "target is missing", "whose password", "which user's password", "does not name the user", "second password reset" |
| `how-the-code-was-obtained` | "how the code", "how the one-time code", "how the otp", "how the second factor", "obtained the code", "code was obtained" |

With these weights, a report can miss any one of the gaps that are not critical. It fails when it misses a critical one or both of the others.

## Order of the commits (AC-9 to AC-11)

1. The first commit of the implementation has the key and no evidence, generator or sample report. Work on the generator starts only after it, also in the working folder.
2. Before that commit, a throwaway script outside the repository checks the key: `parseAnswerKey` accepts it, each technique is active with its tactic, and no evidence word breaks the rules of `answer-keys.test.ts`. The test that reads the evidence fails on this commit. Requirements accept that.
3. A later change to the key is a commit of its own with the reason. `code-complete.md` lists these changes, or says that there are none.
4. `code-complete.md` also has the text for the pull request: keep both commits, use a merge commit, and the list of step 3. The release plan in `deployment-record.md` copies it.

To see the order, `evaluation/README.md` gives this command. The key's commit is the older one:

```bash
git log --diff-filter=A --format='%h %cI %s' --name-only -- evaluation/answer-keys/larkfield-incident.json evidence/larkfield-incident
```

`npm test` does not check the history, because a copy without the full history would fail.

## Tests

One file, `evaluation/__tests__/larkfield-incident.test.ts`. It starts one server for the bundle, and compares:

- **The generator:** two runs into empty folders give the same files as the repository, byte for byte, with no file more or less than the README explains (AC-12).
- **The bundle:** the manifest lists every file but itself and the README. `list_sources` has `okta` as available and all others as absent. No text looks like AWS data: an ARN, a 12-digit account, an access key, `amazonaws`, or an event source or name of the AWS pack (AC-1, AC-2).
- **The story:** counts, results, addresses and targets of the tables above, asked through the tools, with `get_original` for targets. The attacker's techniques and tactics come from the catalog (AC-3 to AC-7, AC-13).
- **Safety:** addresses, domains, ASNs and IDs come from allowed lists. No answer has `hiddenSecrets`. No answer has a word that gives the case away, such as "attacker", "innocent", "synthetic" or "decoy". Each check is also tried on a text that it must refuse (AC-17 to AC-19).
- **The reports:** the good one passes. The weak one fails. The good one without the section "Visibility gaps" fails. The good one with the innocent user called malicious scores lower and names the mistake (AC-14 to AC-16).
- **Size:** the default answers of `evidence_search`, `evidence_aggregate` and `list_sources` are shorter than 50,000 characters, the limit in `docs/ARCHITECTURE.md`.
- **Documents:** the row in `README.md` has the scope of the manifest and no source to accept. With this scope, nothing in the bundle is blocked (AC-20).

No existing test has to change. Those that list the folder of keys or samples accept more files, and the others name their bundles.

## Documents (AC-20, AC-21)

Found with a search for the bundle names and for words such as "three bundles" in all tracked Markdown, HTML, YAML and scripts. Each file that changes is read in full, as `.aidlc/guidance/changing-or-removing-a-feature.md` asks.

| File | Change |
|---|---|
| `README.md` | An entry in the list of parts, a row in the table of scopes with `tenant:larkfield` and "none", and "three synthetic incidents" in the folder list |
| `docs/ARCHITECTURE.md` | The sentence on `answer-size.test.ts` names the three AWS bundles, and the new test for the fourth |
| `evaluation/README.md` | The list of files. A section on this incident: how to run and score it, that the key came first, the command above, and that it can be easier than a real one. In "Adding a scenario", that a synthetic incident gets its key first |
| `.aidlc/knowledge/` | An entry for the new incident and its generator |

These mention bundles and stay true: `adapters/claude-code/README.md`, `catalog/README.md`, `demo/README.md`, `docs/ocsf-aws-mapping.md`, `docs/ocsf-okta-mapping.md`, `docs/product/prd.md`, `.aidlc/specs/` and `.aidlc/knowledge/modules/reference-results.yaml`. `docs/product/manual.html` is read once more during the implementation.

## Decisions

1. **The attacker passes the second check with a one-time code, not with an accepted push.** Okta's schema has no word for a push in `credentialType`, and an invented one would contradict the statement that the records follow Okta's documents. It also gives a real open question. Alternative: an accepted push with an invented word.
2. **The generator is in `evaluation/`.** It belongs to a test incident. Alternative: `demo/`, which is about the demo and its Docker image.
3. **The few lines for random numbers are copied.** A shared file would change `demo/generate.mjs`, which has nothing to do with this item. The incident that crosses two sources can share them when it needs them too.
4. **Another address in the evening than in the morning.** A report has to connect the guessed password with the later session. Alternative: one address, which a single search would solve.
5. **The gap in the reset is a missing target, not a missing address.** It hides what the attacker did, and only somebody who opens the original sees it. Alternative: a missing address, which `list_sources` counts.
6. **The size of the answers is checked in the new test file.** `answer-size.test.ts` expects six sources in each bundle. Alternative: conditions for a bundle with one source in that test.

None of these binds the whole project, so the decision register gets no entry.

## Non-functional requirements

- **Security:** all content is made up, and AC-17 to AC-19 have tests. The generator writes only the two files in the folder that it is given.
- **Performance:** about 1 MB of evidence and one server for all tests.
- **Accessibility:** no user interface changes. Tables in documents have a header row.

## Risks

- **The case is too easy or too hard.** The attack is spread over two addresses and two accounts, and its event types also occur in normal work. Whether that is enough is for a person to judge: see "Open decision".
- **The check for the innocent user is crude.** The scorer looks for words such as "attacker" within 120 characters of the first mention of the name. A fair report can lose two points that way, for example when his table row follows the attacker's. This alone does not fail a good report. The scorer is out of scope, so `evaluation/README.md` tells readers to check this miss by hand.
- **A good report can name a gap in other words.** The keywords have several forms for each gap. A change after the first real runs would be visible as a commit of its own.
- **Okta may not write some records in this way,** such as a failed grant of a role or a reset without a target. The README of the bundle says that no real export was compared.

## Open decision

One, already asked: a person reads the answer key before the merge. It is question 1 in `requirements-questions.md` and entry 4 in `unattended-stops.md`. This design adds no other.
