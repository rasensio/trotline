# Technique catalog

The threat techniques that `catalog_lookup` and `npm run catalog:list` know, and which recorded events
suggest them. Two data files hold the techniques and are joined by technique ID when they are loaded.
[Mapping packs](#mapping-packs) hold the links from events to techniques:

| File | What it holds | Who writes it |
|---|---|---|
| [`attack.json`](./attack.json) | All 706 active techniques of MITRE ATT&CK Enterprise 20.2, its 15 tactics, 149 revoked IDs with their replacements, and 12 deprecated IDs | `npm run catalog:update`, never a person |
| [`ttc.json`](./ttc.json) | The AWS part: detection and mitigation guidance, and 32 techniques that are not in ATT&CK, such as `T1496.A007` | A snapshot. No command rebuilds it |
| [`packs/aws.json`](./packs/aws.json) | The mapping pack for AWS: 138 links from 129 CloudTrail events to techniques | A person |
| [`packs/okta.json`](./packs/okta.json) | The mapping pack for Okta: 22 links from 21 events of the Okta System Log to techniques | A person |

Some IDs in `ttc.json` were revoked later, such as `T1562.008`. The file keeps them as they are, and
the lookup returns the current technique with that guidance. `metadata.counts.withCloudtrailEvents` in
the file describes the snapshot: its event links are in the AWS pack now.

The tactics in `ttc.json` were updated to the names of ATT&CK 20.2: Stealth or Defense Impairment
replaced Defense Evasion. An AWS-only technique has the one that ATT&CK gives its current parent. All
other tactics are those of the snapshot.

## Mapping packs

A mapping pack says which events of one source suggest which technique. It is a JSON file in
`catalog/packs/`:

```json
{
  "description": "What the events of this pack are and where its links come from.",
  "license": "MIT-0",
  "entries": [
    {
      "source": "cloudTrail",
      "event": "cloudtrail:StopLogging",
      "technique": "T1685.002",
      "reason": "Stops a trail from recording, so later calls are missing from its log.",
      "reference": "https://aws-samples.github.io/threat-technique-catalog-for-aws/Techniques/T1562.008.html",
      "formerTechnique": "T1562.008"
    }
  ]
}
```

Each entry is one link:

| Field | Required | What it holds |
|---|---|---|
| `source` | Yes | The log that records the event. `cloudTrail` for AWS, `okta` for Okta. Write it the same in every entry: here, letter case matters. A source has one pack, and can have a second one for its links from Sigma rules. No link is in both |
| `event` | Yes | The event match: the whole name of the event. Letter case and blanks around it do not matter. There are no patterns or wildcards. An event of `okta` is its event type alone, such as `user.session.start`, and a lookup also finds it with `Okta:` before it |
| `technique` | Yes | An active ATT&CK technique, or one of the 32 extensions. Not a revoked or deprecated ID |
| `reason` | Yes | What the event does that fits the technique. It does not say that the event is malicious, and it claims nothing that the reference or the event itself does not support |
| `reference` | Yes | The page that the link comes from |
| `formerTechnique` | No | Only when the reference names an ID that ATT&CK replaced by `technique`. The answer then says so in `idChanged` |
| `sigmaRules` | Only for a link from Sigma rules | The rules that the link was suggested from. Each has an `id`, `title`, `author`, `license` and `reference`, and `notes` when the reviewer has to know something. Keep them, also after the review: they are the attribution |
| `reviewed` | With `sigmaRules` | `true` when a person [reviewed](#reviewing-suggestions) the link, otherwise `false`. **No lookup uses a link from a Sigma rule unless this is `true`.** Until then `reason` may be empty |

An event with several techniques has one entry for each. When two packs link the same event, the
answer has the techniques of both, each once.

### Adding a pack

A pack for a new source is one step of [Adding a source](../docs/adding-a-source.md), which also says how to
choose a technique. These are the rules for the pack alone:

1. Write the file in `catalog/packs/`, with the name of the source, such as `example.json`.
2. Add its file name to the list in [`packs.ts`](./packs.ts). Nothing else changes in the code, unless
   the events of the pack have no service before them, as those of Okta. Then also add the service that
   `evidence_search` returns for them to `SERVICES` in [`load.ts`](./load.ts), so that a lookup finds
   both forms.
3. Run `npm test`. It checks every pack in `catalog/`, also one that is not in the list. It fails when
   an entry has no source, event, technique, reason or reference, names an unknown, revoked or
   deprecated technique, or repeats a link of its own or another pack, and it names the pack, the
   entry and the problem. It also fails when the service of step 2 is missing for a pack in the list.
4. When the links come from someone else's work, add the file to [NOTICE](../NOTICE).

## Suggestions from Sigma rules

[Sigma](https://sigmahq.io/) is a public format for detection rules. Many rules have tags that name
ATT&CK techniques. A command reads rule files that you already have, and writes suggested entries for a
pack, so that you do not start from an empty file. From the repository root:

```bash
npm run catalog:suggest -- ../sigma/rules/cloud/aws/cloudtrail --out aws-sigma.json --license DRL-1.1
```

| Argument | Required | What it is |
|---|---|---|
| `<file or folder>...` | Yes | The rule files. In a folder, all files ending in `.yml` or `.yaml` are read, also those in its subfolders |
| `--out <file>` | Yes | The file to write. It must not exist, so that no reviewed work is overwritten |
| `--license <id>` | No | The licence of the rule set, for the rules that state none themselves. Without it such an entry says `not stated`. The command does not guess a licence, so look it up |
| `--rules-url <address>` | No | The address of the folder that you name, such as `https://github.com/SigmaHQ/sigma/blob/<commit>/rules/cloud/aws/cloudtrail`. Each entry then refers to the page of its rule, and otherwise to the rule's ID. It needs exactly one path, which is a folder |

The command only reads the files that you name. It uses no network and downloads no rules, and the tool
server cannot start it. The same rules, arguments and packs always give the same file.

For a rule that names `StopLogging` of `cloudtrail.amazonaws.com` and has the tag `attack.t1685.002`, the
suggestion is the link from `cloudtrail:StopLogging` to `T1685.002`. When a pack in `packs.ts` has that
link already, the command says so and does not suggest it. A link of several rules is one entry that
keeps the details of each.

### What is skipped

The command lists everything that gave no suggestion, with the file and the reason, and ends with the
numbers:

- **A file** that cannot be read, is not valid YAML or not a Sigma rule, or is larger than 256 KB. A
  symbolic link in a folder is not followed.
- **A rule** without a tag of a technique, for another log than AWS CloudTrail, or without an exact event
  name together with its service. Patterns such as `Delete*` are not resolved. An event that the rule only
  excludes is not suggested.
- **A kind of rule** that is not supported: correlations, filters, conditions that count events, and
  rules far larger than usual or with more than 100 techniques.
- **What does not fit into the file.** It gets at most 20 MB. Run the command again for the rules that
  were skipped for this reason, with another output file.
- **A technique** that is revoked, deprecated or not in ATT&CK. For a revoked one, the list names the
  technique that replaced it. The other techniques of the rule are still suggested.

### Reviewing suggestions

**Sigma tags describe what a rule detects, not what a single event means.** A rule often needs more than
the event, such as an error or an unusual address. So many suggestions are poor, and you have to reject
them. For each entry:

1. **Compare.** Read the rule at `reference`, the page of the technique in ATT&CK, and what AWS documents
   about the event. Ask whether the event alone, without the other conditions of the rule, fits the
   technique. `notes` says when the rule has such conditions.
2. **Reject** the entry when it does not fit: delete it from the file.
3. **Write the reason** when it fits: what the event does that fits the technique, in your own words. Do
   not copy the title of the rule, which describes the rule and not the event.
4. **Set the mark:** change `"reviewed": false` to `"reviewed": true`. Any other value, such as `"true"`,
   counts as not reviewed.

Then put the file into use:

1. Move it to `catalog/packs/aws-sigma.json`. AWS has its own pack, `aws.json`, and this second one holds
   its links from Sigma rules. Do not put a link into both: `npm test` refuses it.
2. Add `aws-sigma.json` to the list in [`packs.ts`](./packs.ts).
3. Add the text below to [NOTICE](../NOTICE).
4. Run `npm test`. It fails when an entry that is marked as reviewed has no reason, when a rule states no
   licence, when a reviewed entry has lost its `sigmaRules`, and when `NOTICE` does not name the file. An entry that is not reviewed may stay in the file.
   It is checked too, but no lookup uses it.
5. When `npm test` says that stored answers of `catalog_lookup` changed, a new link is for an event of the
   sample incidents. Rewrite them with `npm run reference:update`, and
   [review the difference](../evaluation/README.md#reference-results).

The rules of the public collection SigmaHQ are under the Detection Rule License (DRL) 1.1. It asks you to
keep the author, a link to the rule or rule set where practicable, and a note of the licence. The entries
keep the first two, and this text for `NOTICE` is the third:

```text
Detection Rule License 1.1
--------------------------

The links in this file were made from Sigma rules, and are not the rules themselves:

  catalog/packs/aws-sigma.json

The rules are licensed under the Detection Rule License 1.1:
https://github.com/SigmaHQ/Detection-Rule-License
Each entry of the file names the ID, title and author of its rules, and refers to them.
```

This repository holds no Sigma rules and no links from them. For rules under another licence, follow that
licence. `npm test` knows only this one, so its check has to be extended first.

## Rebuilding the catalog

From the repository root:

```bash
npm run catalog:update
```

The command downloads ATT&CK Enterprise 20.2 (55 MB) from MITRE's repository
[mitre-attack/attack-stix-data](https://github.com/mitre-attack/attack-stix-data), compares its
SHA-256 checksum with the recorded one, and rewrites `attack.json`. The version, the address and the
checksum are in [`attack-source.ts`](./attack-source.ts). The downloaded file is not kept.

When the download fails, the checksum differs or the data has an unexpected form, the command says
which and changes nothing. The same source always gives the same file, so without an upgrade
`git diff` shows no difference.

This command is the only thing here that needs a network connection. Building, testing and using the
project do not, and the tool server cannot start it.

### Upgrading ATT&CK

1. In `attack-source.ts`, change the version, the address and the copyright notice. Use the address of
   a release tag, not of the main branch.
2. Download the file from that address, check that it is the one you want, and record its checksum
   (`shasum -a 256 <file>`).
3. Replace `ATTACK-LICENSE.txt` with `LICENSE.txt` of the same tag.
4. Run the command and review `git diff catalog/attack.json`.
5. Run `npm test`. The tests name the version, the number of techniques and the checksum of the
   licence, so they fail until you change them on purpose. Change the version and numbers in the documents too.

## What a lookup answers

| Question | Answer |
|---|---|
| ID of an active technique | The official name, tactics, description and page, with its linked events, and with the AWS guidance when `ttc.json` has any. The longer AWS description in `ttc.json` is not returned |
| Revoked ID | The technique that is active today. `idChanged` names both IDs: `T1562.008` gives `T1685.002` |
| Deprecated ID | No technique. `note` says that there is no official replacement, and `deprecated.suggestions` lists what MITRE's text suggests, if anything |
| AWS-only ID | The entry of `ttc.json` as it is, with its linked events, and with `extension` |
| Any other ID | No technique, and a `note` that the ID is not in the catalog |
| Event, such as `iam:CreateAccessKey`, `user.session.start` or `Okta:user.session.start` | The techniques that the mapping packs link to it. A link from a Sigma rule that is not reviewed does not count |
| Event that no pack links | No technique, and `noMapping`. **This does not mean that the event is harmless**, only that nobody linked it. Judge it by the evidence |
| Tactic ID, such as `TA0003` | The ID and name of each active and AWS-only technique of the tactic. Look up an ID for the rest |

Letter case and blanks around an ID or event do not matter.

On a technique, `source` says where it comes from: `mitre` with its `attackVersion`, or `aws-ttc`. When
an ATT&CK technique has AWS guidance, `guidanceSource` says who wrote that.

`extension` marks each of the 32 techniques that are not in ATT&CK, in every kind of answer. Their IDs
look official but are not, so do not cite them as MITRE's. No official technique has this field.

`cloudtrailEvents` lists the linked CloudTrail events of a technique. Events of other sources are in
`otherEvents`, with their source. The field is left out when there are none.

```bash
npm run build

# Versions and numbers, then all techniques by tactic
npm run catalog:list

# Only techniques with linked events
npm run catalog:list -- --events

# The techniques for an event, or that it has no mapping
npm run catalog:list -- --event iam:CreateAccessKey

# One technique, with its guidance
npm run catalog:list -- --id T1496.A007
```

In code:

```ts
import { lookUpEvent, lookUpTechnique } from "./catalog/lookup.js";

lookUpEvent("bedrock:InvokeModel").techniques; // -> [T1496.A007]
lookUpTechnique("T1562.008").technique;        // -> T1685.002, with idChanged
```

## Where the AWS part comes from

Each entry of `ttc.json` has a `source`:

| `source` | Meaning | `guidanceSource` in an answer |
|---|---|---|
| `aws-ttc` | From the public [Threat Technique Catalog for AWS](https://aws-samples.github.io/threat-technique-catalog-for-aws/) (TLP:CLEAR), without its deprecated and candidate techniques | `aws-ttc` |
| `mitre` | A technique that the TTC has no AWS content for. A person wrote its guidance, not MITRE | `hand-written` |

`metadata` in the file says when the snapshot was made.

The links in `packs/aws.json` are those of the snapshot, with two changes: they have current technique
IDs, and nine events have another name than in the TTC. `reference` is the page of the TTC that the link
comes from, and it may show the event under its old name. The TTC gives no reason for a single event, so
the reasons were written for this project.

**Some event names differ from the TTC**, because CloudTrail records these events under another name, and
a lookup compares whole names. The name of the API call can differ too: the call
`PutBucketLifecycleConfiguration` is recorded as `s3:PutBucketLifecycle`. So look up the name in the
CloudTrail record. [`aws-event-names.md`](./aws-event-names.md) lists every name with its source, which
ones were wrong, and which could not be confirmed. For three of the nine events, AWS does not fully
confirm the new name either: `cognito-idp:SignUp`, `rds:CopyDBSnapshot` and `signin:SwitchRole`.

To take links from a later snapshot of the TTC, first compare each new name with the AWS documentation
and add it to that list. `npm test` refuses the names that are known to be wrong, and services that are
not in its list.

## Licences

- **Code and AWS entries:** MIT-0, see [`LICENSE`](../LICENSE). The AWS entries and
  the AWS pack are derived from the Threat Technique Catalog for AWS.
- **MITRE's material:** MITRE's own licence, not MIT-0. This is all of `attack.json`, and the names,
  descriptions and links that `ttc.json` took from ATT&CK. The copyright notice, licence and
  disclaimers are in [`ATTACK-LICENSE.txt`](./ATTACK-LICENSE.txt), and they have to go with every copy.

ATT&CK® is a registered trademark of The MITRE Corporation. [NOTICE](../NOTICE) lists the files with
MITRE's material and what was changed.

## Files

```
catalog/
  attack.json            # official techniques, generated
  ttc.json               # AWS guidance, and the techniques that are not in ATT&CK
  packs/aws.json         # which CloudTrail events suggest which technique
  packs/okta.json        # which Okta events suggest which technique
  aws-event-names.md     # the event names of the AWS pack, compared with what CloudTrail records
  packs.ts               # the list of packs that are loaded
  ATTACK-LICENSE.txt     # MITRE's copyright notice, licence and disclaimers
  attack-source.ts       # version, address and checksum of the ATT&CK data
  update.ts              # catalog:update: downloads, checks and writes attack.json
  reduce.ts              # what is taken from the ATT&CK data
  suggest.ts             # catalog:suggest: writes suggested entries from Sigma rules
  sigma-files.ts         # finds, reads and parses files with Sigma rules
  sigma-rule.ts          # the events and techniques of one Sigma rule
  load.ts                # loads and joins the data files, and indexes the packs
  lookup.ts              # answers by ID, event and tactic
  list.ts                # catalog:list
  types.ts               # types of the files, packs and answers
```
