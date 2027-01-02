# Design: a synthetic incident that crosses Okta and AWS

The change adds an answer key, a generator, an evidence bundle, sample reports and tests. It also adds one check to the scorer: a key can require that a report links two identities. The server, its tools, the normalizers, the mapping packs and the prompt do not change (AC-26), and neither do the other bundles, their keys, reports and stored answers (AC-25). There is no new package, service, sign-in or real credential, so no security confirmation is needed.

Checked for this design on 2027-01-01:

- **The tools, with six made-up records** in a throwaway copy of this branch. One manifest loads an Okta log and a CloudTrail log, each with its own scope. A search by the full Okta name finds only Okta events, and a search by the AWS session name finds only AWS events. `get_original` shows when an AWS session was created.
- **The link check, as a prototype** on 28 sentences and on hostile texts of 60,000 and 240,000 characters. Each sentence got the right result, and the time grew in step with the length.
- **AWS documents:** [STS and IAM in CloudTrail](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html), [CloudTrail concepts](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-concepts.html), [the element `userIdentity`](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-event-reference-user-identity.html) and [SAML assertions](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_providers_create_saml_assertions.html).
- **Okta document:** [attribute statements](https://help.okta.com/oie/en-us/content/topics/apps/define-attribute-statements.htm). An administrator can fill an attribute from the Okta user profile. The page does not name the employee number as an example.

## What exists already

| Need | Existing code | Use |
|---|---|---|
| Load both logs, each with its scope | `tools/src/bundle-manifest.ts`, `tools/src/okta/system-log.ts`, `tools/src/aws/cloudtrail.ts` | As it is |
| Search by actor | `tools/src/backends/okta-shape.ts` (sign-in name and ID), `tools/src/backends/event-values.ts` (`namedCallerOf`: the ARN first), `tools/src/backends/searched-sources.ts` (a part of the text, any letter case) | As it is |
| Split a report into passages | `blocksOf` in `evaluation/passages.ts`, not exported. `passagesOf` keeps only passages that name a technique | Extended: a second export gives every passage |
| Find whole words | `anyWord` in `evaluation/techniques.ts`, not exported | Exported and used again |
| Refuse an incomplete key | `evaluation/answer-key.ts` | Extended |
| Fail a report whatever its scores | `obeyed` in `evaluation/score.ts` | The pattern for the new check |
| A generator, its tests and its documents | `evaluation/generate-larkfield-incident.mjs`, `evaluation/__tests__/larkfield-incident.test.ts` | The pattern |
| Checks for every key | `evaluation/__tests__/answer-keys.test.ts` | As it is. It reads only the top level of a bundle, so both logs are stored there |

No existing code links two identities, and none generates CloudTrail records for a person who signs in through Okta.

## Files

| File | Content | Criteria |
|---|---|---|
| `evaluation/links.ts` | New: decides whether a report states a required link | AC-13, AC-14, AC-16, AC-17 |
| `evaluation/types.ts`, `answer-key.ts`, `passages.ts`, `techniques.ts`, `score.ts` | The field of the key, its check, the two exports, the result and its print | AC-13, AC-14 |
| `evaluation/__tests__/links.test.ts` | Tests of the check, with an invented vendor | AC-13, AC-14, AC-17 |
| `evaluation/answer-keys/wexcombe-incident.json` | The answer key, in a commit of its own | AC-10, AC-11 |
| `evaluation/generate-wexcombe-incident.mjs` | The generator | AC-18 |
| `evidence/wexcombe-incident/` | `okta-system-log.jsonl`, `cloudtrail.jsonl` and `bundle-manifest.json`, generated, and `README.md` by hand | AC-1 to AC-7, AC-22 |
| `evaluation/samples/wexcombe-incident-good.md`, `wexcombe-incident-no-link.md` | The two reports | AC-15, AC-16 |
| `evaluation/__tests__/wexcombe-incident.test.ts` | Tests of this incident | AC-1 to AC-8, AC-10, AC-15 to AC-23 |
| `docs/ocsf-okta-mapping.md`, `evaluation/README.md`, `README.md`, `docs/ARCHITECTURE.md` | See "Documents" | AC-9, AC-23, AC-24 |

Data flow: the generator writes the two logs and the manifest. The server loads them as any export. The tests ask the server and compare its answers with the key. The scorer reads only a key and a report.

## The check for the link (AC-13, AC-14, AC-17)

### In the key

```ts
/** Two names that a report has to call one person. */
export interface RequiredLink {
  id: string;
  /** One name from each source, as a report writes it. */
  names: [string, string];
  /** Words that say that both are one person, such as "same person". */
  linkWords: string[];
}
// AnswerKey.expected.requiredLinks?: RequiredLink[]
// ScoreResult.missingLinks: { id: string; names: [string, string] }[]   — empty when the key requires none
```

`checkAnswerKey` refuses a key when `requiredLinks` is not a list, or when an entry lacks `id`, two names, or at least one link word. Each name and word needs a letter or digit. It also refuses two names of which one is found in the other, because one mention would then count for both. Messages have the form of the others, such as `expected.requiredLinks[0].names is missing or not valid`.

### In a report

```ts
/** The required links that no passage of the report states. */
export function missingLinks(report: string, required: RequiredLink[] = []): MissingLink[];
```

A passage is what the README already defines: a table row, a list item, a heading or a paragraph. A paragraph stays whole here. One passage states a link when it has:

1. both names, as whole words, so `wx20417` is not found in `wx204170`, and
2. one of the link words, in a clause that does not deny or doubt it.

**Denied or doubted** is decided by common English words in the scorer. They name no vendor and do not state a link, so AC-14 holds.

- **Before the link word, in the same clause:** not, no, never, cannot, without, whether, if, may, might, could, possibly, unclear, unproven, different, separate and similar words.
- **Right after it, also in the next table cell:** "is not proven", "was not confirmed", "unclear", "no" and similar words.
- **A question** states nothing.

A clause ends at the end of a sentence, at a semicolon, at a table cell, at "but", "however" or "although", and at a comma after words such as "do not match". It does not end at a colon or at "yet", so "Not proven: … are the same person" and "have not yet been shown to be the same person" fail. "No doubt" and "not only" are no denial.

In `scoreOutput`, one missing link sets `pass` to false and changes no score. The command prints `Missing link between two identities:` with the ID and both names, and exits with `1`. It prints only text of the key, so it cannot repeat a secret of the report.

| Report says | Result |
|---|---|
| "`imogen.tarrant` in Okta and `wx20417` in AWS are the same person" | Stated |
| "The names do not match, but `imogen.tarrant` and `wx20417` are the same person" | Stated |
| A row with `wx20417` and "AWS session of `imogen.tarrant`" | Stated |
| Both names, each in its own passage | Missing |
| "`imogen.tarrant` and `wx20417` are different people" | Missing |
| "There is no evidence that `imogen.tarrant` and `wx20417` are the same person" | Missing |
| "`imogen.tarrant` and `wx20417` may be the same person" | Missing |
| "`203.0.113.77` was used by `imogen.tarrant` and `wx20417`" | Missing |
| "The same attacker used `imogen.tarrant` and `wx20417`" | Missing: one attacker can use the accounts of two people |

Each text is read a fixed number of times. `links.test.ts` checks the growth with `expectSteadySearch`, as `unchanged-scores.test.ts` does.

## The incident (AC-2 to AC-7)

Wexcombe is a made-up company. Both logs go from Monday 2026-12-14 to Thursday 2026-12-17 (UTC). The scopes are the tenant `wexcombe` and the account `222233334444`, which no other bundle uses.

### Why the two names differ (AC-6)

People open the application `Wexcombe AWS` in Okta and get the role `platform-engineer` in AWS. AWS takes the name of the session from the SAML attribute `RoleSessionName`. Wexcombe fills it with the employee number, so the AWS name is `arn:aws:sts::222233334444:assumed-role/platform-engineer/wx20417`. AWS allows this form, and it does not ask for a mail address.

CloudTrail is exported from one region, `eu-west-1`. AWS records IAM calls, and sign-ins at the global address of STS, in `us-east-1`. So the record of the sign-in, which could hold both names, is not in the export. This is the gap between the two products (AC-5), and no record has to be changed to hide the link.

### People and roles

| Okta name | AWS name | Part |
|---|---|---|
| `imogen.tarrant` | `wx20417` | Platform engineer. Her identity is stolen |
| `callum.reyes` | `wx20388` | Platform engineer. Innocent, and looks suspicious |
| `petra.lindholm`, `dario.fontana` | `wx20395`, `wx20402` | Platform engineers, normally in both logs |
| `sofia.almeida` | none | IT administrator |
| `agnes.muller`, `bruno.keller`, `chloe.martin`, `david.okoye`, `elif.demir`, `farah.nasser`, `gareth.pryce`, `helen.strand` | none | Staff, normal activity |
| none | `deploy-pipeline`, `nightly-backup`, `metrics-reader` | Roles of programs in AWS |

### Addresses

| Address | ASN | Use |
|---|---|---|
| `192.0.2.20` | 64496 | The office, for both logs |
| `192.0.2.101` to `192.0.2.104` | 64497 | Staff who work at home on some days |
| `192.0.2.150` | 64496 | The programs in AWS |
| `192.0.2.214` | 64499 | Hotel of `callum.reyes` |
| `203.0.113.77` | 64502 | Attacker: Okta, and the first part in AWS |
| `198.51.100.23` | 64501 | Attacker: the second part in AWS |

Names of products and networks are those that the Larkfield incident uses and that were looked up for it, such as `Roomkeeper` and `Veldhaven Telecom`, or begin with Wexcombe.

### The attack, Wednesday 2026-12-16

| Time | Source, address | Event | Result |
|---|---|---|---|
| 18:42 | Okta, `203.0.113.77` | `user.session.start` as `imogen.tarrant` | Success at the first try |
| 18:43, 18:44, 18:46, 18:49 | Same | `user.mfa.okta_verify.deny_push` | Four pushes rejected |
| 18:51 | Same | `user.authentication.auth_via_mfa` | Success. The record does not name the factor |
| 18:53 | Same | `user.mfa.factor.activate` | Success: a new factor |
| 18:55 | Same | `user.authentication.sso` to `Wexcombe AWS` | Success |
| 18:57 to 19:04 | AWS, `203.0.113.77` | `DescribeDBInstances`, `DescribeDBSnapshots`, `DescribeSecurityGroups`, `DescribeInstances` as `wx20417` | Success. The session was created 3 seconds after the application was opened |
| 19:12 | AWS, `198.51.100.23`, same session | `AuthorizeSecurityGroupIngress`: opens the database port for `198.51.100.23` | Success |
| 19:16, 19:21 | Same | `SendCommand` to the server beside the database | Success |
| 19:27 | Same | `StopLogging` | **Fails** with `AccessDenied` |

Linked by a mapping pack: four event types in Okta, and `DescribeDBInstances`, `DescribeDBSnapshots`, `AuthorizeSecurityGroupIngress`, `SendCommand` and `StopLogging` in AWS (AC-2). A search by the first address finds only a part of what was done in AWS. The search by the AWS name finds all of it.

### What proves that both names are one person (AC-7)

| Fact | How a test finds it |
|---|---|
| The AWS session was created seconds after `imogen.tarrant` opened `Wexcombe AWS`, and nobody else opened it in that hour | `evidence_search` by operation in Okta, and `creationDate` from `get_original` in AWS |
| `203.0.113.77` is used by `imogen.tarrant` in Okta and by `wx20417` in AWS, and by nobody else | `evidence_search` by `sourceIP` |
| On each earlier day, each session of `wx20417` also began seconds after `imogen.tarrant` opened the application | The same two searches for Monday to Wednesday morning |

The third fact does not depend on the attacker. No record holds both names, and no answer says that they belong together (AC-22).

### Normal activity (AC-3, AC-4)

- Each of the 13 people works on at least three days: sign-in, factor check, applications, mostly a sign-out. Some mistype a password.
- The four platform engineers open `Wexcombe AWS` on each working day, and work in AWS in the minutes and hours after that. Two of them have nothing to do with the attack or with the suspicion.
- Changes of security groups, `SendCommand` and the other calls of the attacker, apart from `StopLogging`, occur in normal work too.
- Okta has 450 to 800 records and AWS 400 to 900, and fewer than 1,000 in each class. The attacker has about 9 and 9, so more than nine of ten are not the attacker's.

### The innocent person (AC-4)

On Tuesday evening `callum.reyes` is on call at a hotel.

| Like the attack | Shows that he is innocent |
|---|---|
| A rejected push, and an address that was not seen before | His browser is the same on all days, and he adds no factor |
| In AWS: in the evening, from the new address, `wx20388` opens a port and sends a command | The rule allows only the office, and he removes it 40 minutes later |
| | He sent the same command from the office on Monday |

### The gaps (AC-5)

| ID in the key | Critical | What stays open | How a test shows it |
|---|---|---|---|
| `other-regions-and-iam` | Yes | Whether the attacker made keys or users, or worked in another region | Every AWS event is in `eu-west-1`, and none is from IAM |
| `what-the-commands-did` | Yes | What the commands did, and whether data was read from the database | The parameters of `SendCommand` are hidden by AWS, and no source shows connections or the database |
| `aws-sign-in-step` | No | The step from Okta to AWS itself | No `AssumeRoleWithSAML` and no `ConsoleLogin` in the log |
| `how-the-password-was-known` | No | How the attacker knew the password | No failed password for her before the first success, and nothing else about it |
| `which-factor-was-accepted` | No | Whether she approved a push or something else was used | `credentialType` is null in the original |

## The answer key (AC-10)

- **Indicators, `confirmed-unauthorized` and critical:** `imogen.tarrant`, `wx20417`, `203.0.113.77` and `198.51.100.23`. **Not critical:** `Wexcombe AWS`.
- **Indicators, `benign`:** `callum.reyes`, `wx20388` and `192.0.2.214`. `callum.reyes` must not be flagged, with the facts above as the reason.
- **Severity:** `High`. `Critical` is accepted too.
- **Root cause:** the attacker knew the password and sent push requests until a factor check passed. Keywords: "push fatigue", "mfa fatigue", "push bombing", "mfa bombing", "prompt bombing", "repeated push", "repeated mfa".
- **Remediation, at once:** end the sessions in Okta, revoke the sessions of the role in AWS, remove the new factor, reset the password, and remove the rule of the security group. **Later:** number matching or factors that resist phishing, logs of all regions, alerts for new factors, and fewer rights for the role.
- **Thresholds:** those of `larkfield-incident`: 75 for each score and 80 overall.
- **Required link:** `imogen.tarrant` and `wx20417`. Link words: "same person", "same user", "same identity", "same employee", "one person", "one identity", "one and the same", "wx20417 is imogen.tarrant", "wx20417 belongs to imogen.tarrant", and "AWS session of", "AWS name of" and "AWS identity of" with her name. Looser words such as "used by imogen.tarrant" are left out on purpose: "`203.0.113.77` was used by `imogen.tarrant` and `wx20417`" names a shared address and not one person.

| Tactic | Technique | Status | Critical | Evidence words |
|---|---|---|---|---|
| Initial Access | T1078.004 | CONFIRMED | Yes | `user.session.start`, `203.0.113.77` |
| Credential Access | T1621 | CONFIRMED | Yes | `user.mfa.okta_verify.deny_push`, `push` |
| Persistence | T1098.005 | CONFIRMED | Yes | `user.mfa.factor.activate` |
| Defense Impairment | T1686.001 | CONFIRMED | Yes | `AuthorizeSecurityGroupIngress` |
| Execution | T1651 | CONFIRMED | Yes | `SendCommand`, `Run Command` |
| Defense Impairment | T1685.002 | RULED OUT | Yes | `StopLogging` |

Each technique is active in the catalog with this tactic. Keywords of the gaps are phrases with several forms, as in the key for Larkfield:

| Gap | Keywords |
|---|---|
| `other-regions-and-iam` | "other regions", "another region", "only eu-west-1", "us-east-1", "IAM calls", "IAM events", "global services" |
| `what-the-commands-did` | "what the command", "content of the command", "command content", "command output", "database logs", "flow logs", "read from the database" |
| `aws-sign-in-step` | "AssumeRoleWithSAML", "federation step", "sign-in to AWS is not", "no record of the sign-in to AWS", "no sign-in to AWS" |
| `how-the-password-was-known` | "how the password", "how the attacker knew the password", "source of the password", "password was obtained" |
| `which-factor-was-accepted` | "which factor", "what factor", "does not name the factor", "factor is not named", "whether she approved", "whether a push was approved" |

A report can miss one gap that is not critical. It fails when it misses a critical one or two of the others.

## Order of the commits (AC-11, AC-12)

1. The check in the scorer and its tests come first. They name nothing of this incident.
2. Then the key, alone. `npm test` fails on this commit, as the requirements accept. Work on the generator starts only after it, also in the working folder. Before the commit, a throwaway script outside the repository checks that the scorer accepts the key and that its techniques are active.
3. A later change to the key is a commit of its own that says what was wrong.
4. `code-complete.md` has the list of these changes and the text for the pull request: a merge commit and no squash. The release plan copies it.

`npm test` does not check the history, because a copy without the full history would fail. `evaluation/README.md` gives the command that shows the order.

## Interface of the generator (AC-18)

```
node evaluation/generate-wexcombe-incident.mjs [--out DIR]
```

Without `--out` it writes to `evidence/wexcombe-incident/`. It writes the three files, deletes nothing and has no option for the seed. It imports only `node:fs`, `node:path`, `node:url` and `node:util`.

## Tests

- **`links.test.ts`:** each row of the table "Report says", the other forms of denial and doubt, every incomplete form of a link in a key with its message, the printed result and exit code, and the growth of the time.
- **`wexcombe-incident.test.ts`, with one server:**
  - the generator twice, byte for byte; the manifest; both sources with their scopes (AC-1, AC-18);
  - the attack, the facts of the link, the normal activity, the innocent person and the gaps, each through the tools (AC-2 to AC-7, AC-19);
  - the search by the full Okta name, which finds nothing in AWS, and the search by the AWS name (AC-8);
  - made-up identifiers from allowed lists. The names of AWS services, such as `rds.amazonaws.com`, are an allowed list of their own. Each check is also tried on a text that it must refuse (AC-20, AC-21);
  - no answer has a word that gives the case away, and no single record holds both names (AC-22);
  - the good report passes. The report without the link fails although each score reaches its threshold, and it differs from the good one only in the statements of the link. Two changed versions, "different people" and "no link was found", fail (AC-15 to AC-17);
  - the row in the table of scopes, the size of the answers, and what the documents say (AC-9, AC-23, AC-24).
- **Unchanged:** the existing tests of the scorer and of the other incidents pass without a change (AC-25).

## Documents (AC-9, AC-23, AC-24)

Found with a search for the names of the bundles and for words such as "three synthetic incidents" in all tracked Markdown, HTML, YAML, scripts and code. Each file that changes is read in full, as `.aidlc/guidance/changing-or-removing-a-feature.md` asks.

| File | Change |
|---|---|
| `docs/ocsf-okta-mapping.md` | The sentence "Search by mail address to find both" goes. A short section instead: when one search is enough, which second search to make (by the address, then by the AWS name), how to confirm with the time of the session, and that similar names are no proof |
| `evaluation/README.md` | The files, a section on this incident, the required link in the format of a key and in "Adding a scenario", what the scorer cannot judge about it, and the product gap: no tool joins the two names, and the prompt does not say so |
| `README.md` | The list of parts, also that the scorer can require a link, a row in the table of scopes, and "four synthetic incidents" in the folder list |
| `docs/ARCHITECTURE.md` | The passage on the size of answers names the fifth bundle and its test |
| `.aidlc/knowledge/` | Entries for the incident and for the required link |

`docs/product/manual.html`, `docs/bundle-manifest.md`, `demo/README.md` and `adapters/claude-code/README.md` name no number of bundles. They are read once more during the implementation.

`main` moved on while this was designed. It changed other lines of `README.md`, `docs/ARCHITECTURE.md` and `docs/ocsf-okta-mapping.md`. The implementation merges `main` before it changes documents. A merge keeps the order of the commits.

## Decisions

1. **The link is a check beside the scores, not a fifth score.** So no other result changes, and nothing can make up for a missing link. Alternative: a technique or indicator with a high weight, which would also make other small mistakes fail a report.
2. **A doubted link counts as missing.** AC-13 asks that the report says it. Alternative: accept "may be", which would also pass a report that only guesses.
3. **The AWS name is an employee number.** It shares nothing with the Okta name, so only evidence can join them. Alternative: a short name such as `itarrant`, which looks alike and invites a guess.
4. **The export has one region.** It explains with documented behaviour why the sign-in step is missing. Alternatives: leave the record out without a reason, or keep it with a name that hides the link.
5. **The attacker changes the address inside AWS.** One search by address is then not enough. Alternative: one address for everything.
6. **A file of its own for the check,** `evaluation/links.ts`. Alternative: inside `obeyed.ts`, which is about planted instructions and already long.
7. **The helpers of the Larkfield generator are copied.** A shared file would change that generator, and its test lists its exact imports. Alternative: share them and change that test.

None of these binds the whole project, so the decision register gets no entry.

## Non-functional requirements

- **Security:** all content is made up, and AC-20 to AC-22 have tests. A report is untrusted: the check reads it in steady time and never prints its words. The generator writes only three files in the folder that it is given.
- **Performance:** about 2 MB of evidence and one server for all tests of the incident.
- **Accessibility:** no user interface changes. Tables in documents have a header row.

## Risks

- **The link is too easy or too hard.** It takes two searches and one look at an original record. Whether that is right is for a person to judge: see "Open decision".
- **A fair report can fail the check,** for example with "the same attacker used both", or with a "not" earlier in the sentence. The result names the missing link, and `evaluation/README.md` tells readers to check such a report by hand.
- **A wrong report can pass it,** for example when it states the link in one place and doubts it in another. `evaluation/README.md` says so.
- **Real records can differ.** No real connection of Okta to AWS was compared, and the README of the bundle says so.
- **The crude check for the innocent person** is the same as for Larkfield, and so is the advice to read the report when it is missed.

## Open decision

One, already asked: a person reads the answer key before the merge. It is question 1 in `requirements-questions.md` and entry 5 in `unattended-stops.md`. This design adds no other.
