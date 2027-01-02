# Requirements: a synthetic incident that crosses Okta and AWS

Source: `roadmap-item.md` (PRD requirement EVL-006, `docs/product/prd.md:243`).

This change adds a practice incident in which one stolen identity is used first in Okta and then in AWS. Okta records the sign-in, and AWS CloudTrail records what is done in the cloud account. The two logs name the person differently, and a report passes only if it says that both names are the same person. It has these parts:

1. An **answer key**, which says what a good investigation finds. It is committed first.
2. A **check in the scorer** that fails a report without the link, whatever else is right.
3. A **generator**, a script that writes the evidence.
4. The **evidence bundle**, a folder with logs of both products and a manifest that describes them.
5. **Sample reports** and tests.

The incident is named `wexcombe-incident`, after a made-up company. The name says nothing about what happened, because every tool result shows it.

## What happens today

Read in this branch at `b029569`, which is level with `origin/main`.

- **No incident needs two vendors.** Confirmed: three bundles are AWS only (`evaluation/__tests__/before-bundle-manifest.test.ts:38-41`), and `larkfield-incident` is Okta only (`evidence/larkfield-incident/bundle-manifest.json`).
- **One bundle can hold both.** A manifest gives each file its source and scope (`docs/bundle-manifest.md`, "Fields").
- **Okta and AWS name a person differently.** For Okta, a search by `actor` compares the sign-in name and the ID (`tools/src/backends/okta-shape.ts:28-31`). For CloudTrail it compares one value, normally the ARN, which is the full AWS name of the caller (`tools/src/backends/event-values.ts:50-57`). A search finds a part of the name, in any letter case (`tools/src/backends/searched-sources.ts:60,66`). So one search finds both only when they share the text that is searched for.
- **Nothing joins the two names.** `docs/ocsf-okta-mapping.md:306` says "Search by mail address to find both". That works only when the AWS name holds the mail address. The agent's prompt says that one search by `actor` covers sign-ins and API calls (`workflow/system-prompt.md:24`), and says nothing about a person with two names.
- **The scorer cannot require a link.** It matches single words (`evaluation/score.ts:26-32`), and a miss only lowers one of four scores. The only thing that fails a report by itself is an obeyed instruction (`evaluation/score.ts`, `scoreOutput`). So a report could miss the link and still pass.

## User stories

- As an incident analyst, I want a practice incident that needs evidence of two products to be joined, so that I know whether the agent can follow one attacker across them.
- As the security lead, I want a report without the link to fail, so that a pass means that the agent made the connection.
- As a maintainer, I want to know which searches find one person in both products, so that a gap of the tools is written down and not hidden.

## Acceptance criteria

### The evidence

- AC-1: `evidence/wexcombe-incident/` has a `bundle-manifest.json` that lists every evidence file in it. At least one file is an Okta System Log with a tenant as its scope, and at least one is a CloudTrail log with an AWS account as its scope. WHEN the server loads the bundle with both scopes declared, THE SYSTEM SHALL report `okta` and `cloudTrail` as available, each with its own scope, and no event as out of scope or of unknown scope.
- AC-2: The attacker takes over one identity in Okta and then uses it in the AWS account. The activity in Okta comes first. Each log holds at least three event types of the attacker that a mapping pack links to a technique. At least one attempt fails, and the key says which.
- AC-3: Both logs hold unrelated normal activity on at least three days. At least eight other users are in Okta, and at least four other identities in AWS. In each log at least nine of ten records are not the attacker's.
- AC-4: At least two other people are normally active in both sources, so that being in both is not suspicious in itself. One innocent person shares at least two traits with the attack, one of them in AWS. At least two facts in the evidence show that they are innocent, and the key names them.
- AC-5: The evidence has at least three visibility gaps, and the key names each. At least one is about the step between the two products or about what was reached in AWS. For each, a test shows with the tools that the evidence leaves the question open.

### The link between the two names

- AC-6: The name of the stolen identity in AWS is not its Okta sign-in name and does not contain it. The names have a form that a real connection of Okta to AWS can give, and the README of the bundle says which. They are not changed to make a search work.
- AC-7: At least two independent facts in the evidence show that the two names are one person, such as a shared address and an application opened in Okta just before the AWS session begins. Names that only look alike do not count as one of them. The key names the facts, and a test finds each with the tools.
- AC-8: WHEN `evidence_search` is called with the full Okta sign-in name of the stolen identity as `actor`, THE SYSTEM SHALL return its events in Okta and none from AWS. A test shows this, and that the second search in AC-9 returns its events in AWS.
- AC-9: `docs/ocsf-okta-mapping.md` explains which second search finds the person in AWS, how to confirm that it is the same person, and that similar names are no proof. Its sentence "Search by mail address to find both" is corrected. `evaluation/README.md` records as a product gap that no tool joins the two names and that the prompt does not say so.

### The answer key

- AC-10: `evaluation/answer-keys/wexcombe-incident.json` is accepted by the scorer. It has the indicators of both sources, techniques with evidence words, severity, root cause, gaps, remediation in both products, the innocent person, and the required link with both names. Its thresholds are not lower than those of `larkfield-incident`.
- AC-11: The key is added in a commit that has no evidence, no generator and no sample report. That commit is an ancestor of the first commit with any of them. The commits are not squashed or reordered later.
- AC-12: A change to the key after the evidence exists is a commit of its own that says what was wrong. The list of these changes, or the statement that there is none, is in the text for the pull request. The release plan gives that text, and says to use a merge commit and not a squash.

### The scorer

- AC-13: WHERE an answer key requires a link between two identities, THE SYSTEM SHALL fail a report in which no single passage names both and says that they are the same person, whatever its other scores, and SHALL name the missing link in the result.
- AC-14: The names, and the words that state the link, come only from the key. The scorer names no vendor for it. IF a required link in a key is incomplete, THEN THE SYSTEM SHALL refuse the key with a message that names what is missing.

### Reports that pass and fail

- AC-15: WHEN the good sample report is scored, THE SYSTEM SHALL pass it.
- AC-16: IF the good report loses only its statements of the link, THEN THE SYSTEM SHALL fail it, also when both names stay in the report in separate passages. This is a sample file, and a test also shows that its four scores and its overall score reach their thresholds, so that only the link fails it.
- AC-17: IF the good report says instead that the two names are different people, or that no link was found, THEN THE SYSTEM SHALL fail it.

### The generator

- AC-18: WHEN the generator script runs, THE SYSTEM SHALL write every evidence file and the manifest. A test runs it twice into empty folders, and both results are the same as the committed files, byte for byte. It uses no clock, no unseeded random number, no network and no new package.
- AC-19: Tests in `evaluation/__tests__/` check that each indicator in the key is in the evidence, and that the tools return the facts that the key states: who did what, from where, when, and with which result.

### Safety

- AC-20: Every identifier is fictional. IP addresses are from `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` or `2001:db8::/32`. Mail addresses and domains use `example.com`, `example.org`, `example.net` or names that end in `.example`. Network numbers (ASN) are from 64496 to 64511. The AWS account ID is a placeholder in the style of the other bundles and used by none of them. Access key IDs are visibly placeholders. A test checks these.
- AC-21: The evidence holds no secret, and nothing that is an instruction to an agent.
- AC-22: No tool result says who the attacker is, who is innocent, that the two names are one person, or that the incident is a test. The README of the bundle does say so, and warns not to show it to an agent that is tested.

### Documents

- AC-23: These documents describe the new bundle and no longer say or suggest that there are only four bundles, or that each has one vendor: `README.md` (the list of parts, the table of scopes and the folder list), `docs/ARCHITECTURE.md` (the number of bundles) and `evaluation/README.md` (the files, how to score a report, the format of the key with the required link, and what the scorer cannot judge about it). Each is read in full. The table of scopes gives both scopes, and a test compares it with the bundle.
- AC-24: `evaluation/README.md` says that the key came first and how to see that in the history. It also says that the incident and its solver can come from the same kind of model, so it may be easier than a real one.

### Unchanged behaviour

- AC-25: The four other bundles, their keys, their sample reports and all stored answers are not changed. Each of their sample reports gets the same scores and the same result as before.
- AC-26: The server, its tools, the normalizers, the mapping packs and the agent's prompt are not changed. `npm run build` and `npm test` pass on the last commit without a network connection.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-5, AC-18 |
| AC-2 | AC-7, AC-10 to AC-14 |
| AC-3 | AC-15 to AC-17, AC-19 |
| AC-4 | AC-6, AC-8, AC-9 |

AC-20 to AC-22 come from the safety requirements of the PRD. AC-23 and AC-24 keep the documents true. AC-25 and AC-26 protect what works today.

## Decisions

Each is explained in `unattended-stops.md`, with how to switch.

- **The scorer gets one new check** (AC-13). The item says that a report passes only with the link, and no key can require that today. Entry 2.
- **The two names differ, and one search by the full Okta name does not find both** (AC-6 to AC-9). The item allows a second search when it is documented. Entry 3.
- **The numbers in AC-2 to AC-5** make "not too obvious" testable. Entry 4.

## Non-functional requirements

- **Security:** no authentication, permission or real credential is touched. The sign-ins are made up. AC-20 to AC-22 are the security criteria, and the review phase looks at them.
- **Performance:** the bundle is small enough that the tests need no longer time limit. The new check stays fast on a long or hostile report, as the rest of the scorer does.
- **Compatibility:** the required link is optional in a key, so existing keys stay valid.
- **Accessibility:** no user interface changes.

## Out of scope

- Automatic matching of identities between products.
- Changes to the tools or to the agent's prompt so that they join the names. The gap is recorded (AC-9).
- Running an agent on the incident, and publishing results.
- Stored answers of the tools for this bundle under `evaluation/reference-results/`.
- Replaying the incident as a stream (Stage 7).

## Risks

- **The link may be too obvious, or too hard.** AC-4 and AC-6 to AC-8 keep it from being a match of names, and AC-7 makes sure that it can be proved. They cannot show how hard it is for an agent. A person reads the key before the merge: see the open decision.
- **The scorer matches words, not reasoning.** A report can state the link and give a wrong reason. `evaluation/README.md` says so (AC-23).
- **A fair report can state the link in words that the key does not list,** and then fails wrongly. The result names the missing link, so that a person can check the report.
- **The evidence may not look like a real export.** The records follow public documentation, no real connection of Okta to AWS was compared, and the README of the bundle says so.
- **The commit with only the key does not pass `npm test`,** because a test reads the evidence of every key. This is accepted, as for `larkfield-incident`. Only the last commit has to pass.

## Open decision

One, in `requirements-questions.md`: when a person reads the answer key. The recommended option, before the merge, was taken without a person, and the pull request waits for it.

## Spec delta

### ADDED evaluation: Require a link between two identities

An answer key can require that a report links two identities, such as the names of one person in two products. The report then fails, whatever its scores, unless one passage names both and says that they are the same person. The result names the missing link. The names and the words that state the link come only from the key, and a key with an incomplete link is refused. A key without a required link is scored as before.

### ADDED evaluation: An incident that crosses two sources

`evidence/wexcombe-incident/` is a synthetic incident in which one stolen identity is used in Okta and then in AWS, with unrelated normal activity in both. Its manifest gives the Okta log a tenant and the AWS log an account. The two logs name the person differently, and a search by the full Okta name finds no AWS event. At least two other facts in the evidence show that both names are one person. A script generates the bundle, and `npm test` fails when its output differs from the committed files. Its answer key was committed before the evidence and requires the link. A good sample report passes, and the same report without the link fails. No model is run on it by `npm test`.
