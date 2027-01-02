# Wexcombe incident (synthetic, Okta and AWS)

**This page gives the solution.** Do not show it to an agent that you test. No tool returns it, and
nothing else in the folder says who the attacker is, that two names are one person, or that the
incident is made up.

Everything here is fictional: a company named Wexcombe, its people, its IDs, a placeholder account, and
addresses and network numbers that are reserved for documentation. Both logs cover 2026-12-14 to
2026-12-17 (UTC).

| File | Content | Scope |
|---|---|---|
| `okta-system-log.jsonl` | The Okta System Log, one record per line | Tenant `wexcombe` |
| `cloudtrail.jsonl` | The CloudTrail log of the region `eu-west-1`, one record per line | Account `222233334444` |
| `bundle-manifest.json` | Says which log is from which product, tenant and account | |

[`evaluation/generate-wexcombe-incident.mjs`](../../evaluation/generate-wexcombe-incident.mjs) writes
these three files. Do not edit them by hand. The
[answer key](../../evaluation/answer-keys/wexcombe-incident.json) was committed before them, and
[evaluation/README.md](../../evaluation/README.md) says how to score a report.

## One person, two names

Platform engineers open the application `Wexcombe AWS` in Okta, and get the role `platform-engineer` in
AWS. AWS takes the name of such a session from an attribute that Okta sends, `RoleSessionName`. Wexcombe
fills it with the employee number. So the same person has two names:

| Okta | AWS | Who |
|---|---|---|
| `imogen.tarrant` | `wx20417` | Her identity is stolen |
| `callum.reyes` | `wx20388` | Innocent, and looks suspicious |
| `petra.lindholm` | `wx20395` | Normal activity |
| `dario.fontana` | `wx20402` | Normal activity |

A search by the full Okta name finds nothing in AWS, and no record holds both names. Three facts show
that `imogen.tarrant` and `wx20417` are the same person:

- The AWS session of `wx20417` was created at 18:55:16 on Wednesday, 3 seconds after `imogen.tarrant`
  opened `Wexcombe AWS`. Nobody else opened it in that hour. `get_original` shows when a session was
  created, in `creationDate`.
- `203.0.113.77` is used by `imogen.tarrant` in Okta and by `wx20417` in AWS, and by nobody else.
- On the other days too, each session of `wx20417` began seconds after `imogen.tarrant` opened the
  application. This does not depend on the attacker.

A fourth fact is not in the answer key: the attacker has the same browser in Okta and in AWS, and nobody
else uses it.

## What happened

All of this is on Wednesday, 2026-12-16.

1. At 18:42 the attacker signs in to Okta as `imogen.tarrant` from `203.0.113.77`. The password is right
   at the first try.
2. From 18:43 to 18:49 four push requests are rejected. At 18:51 a factor check passes.
3. At 18:53 the attacker adds a new factor, and at 18:55 opens `Wexcombe AWS`.
4. From 18:57 to 19:04 the attacker, now named `wx20417`, lists databases, snapshots, security groups and
   servers in AWS.
5. At 19:12 the same session goes on from `198.51.100.23`. It opens port 5432 of the database for that
   address.
6. At 19:16 and 19:21 it sends a command to `i-0wexcombe0000db01`, the server beside the database.
7. At 19:27 it tries to stop the trail. That fails with `AccessDenied`.

On Thursday `imogen.tarrant` works from the office as on any day. Nobody has noticed the attack yet.

## Who only looks suspicious

On Tuesday evening `callum.reyes` is on call at a hotel, `192.0.2.214`. He rejects a push request, signs in
with a code, and opens `Wexcombe AWS`. In AWS `wx20388` then opens a port and sends a command. He is innocent:

- His browser is the same on all days, and he adds no factor.
- The rule allows only the office, `192.0.2.20`, and he removes it 40 minutes later.
- He sent the same command, `Wexcombe-RestartWorkers`, to the same server from the office on Monday.

## What the logs cannot show

- Whether the attacker made keys or users, or worked in another region. The export has only `eu-west-1`,
  and AWS records IAM calls in `us-east-1`.
- What the two commands did, and whether data was read from the database. AWS hides the parameters of a
  command, and there is no log of connections or of the database.
- The step from Okta to AWS itself. There is no `AssumeRoleWithSAML` and no `ConsoleLogin`, because a
  sign-in at the global address is recorded in `us-east-1`.
- How the attacker knew the password.
- Which factor was accepted at 18:51. The record does not name it, so it is open whether
  `imogen.tarrant` approved a push.

## How close it is to a real log

The records follow the public documentation of Okta and AWS. No real connection of Okta to AWS was
compared, so a real log can differ. For example:

- A company can send another name to AWS, and often sends the mail address. Then one search finds both.
- The console of AWS makes many more calls than are shown here, and a real record has more fields.
- A real session in the console can use more than one access key.
