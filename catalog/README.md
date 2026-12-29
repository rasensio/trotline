# Technique catalog

The threat techniques that `catalog_lookup` and `npm run catalog:list` know, and which recorded events
suggest them. Two data files hold the techniques and are joined by technique ID when they are loaded.
[Mapping packs](#mapping-packs) hold the links from events to techniques, one file per source:

| File | What it holds | Who writes it |
|---|---|---|
| [`attack.json`](./attack.json) | All 706 active techniques of MITRE ATT&CK Enterprise 20.2, its 15 tactics, 149 revoked IDs with their replacements, and 12 deprecated IDs | `npm run catalog:update`, never a person |
| [`ttc.json`](./ttc.json) | The AWS part: detection and mitigation guidance, and 32 techniques that are not in ATT&CK, such as `T1496.A007` | A snapshot. No command rebuilds it |
| [`packs/aws.json`](./packs/aws.json) | The mapping pack for AWS: 138 links from 130 CloudTrail events to techniques | A person |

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
| `source` | Yes | The log that records the event. `cloudTrail` for AWS. Write it the same in every entry: here, letter case matters. The links of a source are all in one pack |
| `event` | Yes | The event match: the whole name of the event. Letter case and blanks around it do not matter. There are no patterns or wildcards |
| `technique` | Yes | An active ATT&CK technique, or one of the 32 extensions. Not a revoked or deprecated ID |
| `reason` | Yes | What the event does that fits the technique. It does not say that the event is malicious, and it claims nothing that the reference or the event itself does not support |
| `reference` | Yes | The page that the link comes from |
| `formerTechnique` | No | Only when the reference names an ID that ATT&CK replaced by `technique`. The answer then says so in `idChanged` |

An event with several techniques has one entry for each. When two packs link the same event, the
answer has the techniques of both, each once.

### Adding a pack

1. Write the file in `catalog/packs/`, with the name of the source, such as `example.json`.
2. Add its file name to the list in [`packs.ts`](./packs.ts). Nothing else changes in the code.
3. Run `npm test`. It checks every pack in `catalog/`, also one that is not in the list. It fails when
   an entry has no source, event, technique, reason or reference, names an unknown, revoked or
   deprecated technique, or repeats a link, and it names the pack, the entry and the problem.
4. When the links come from someone else's work, add the file to [NOTICE](../NOTICE).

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
| Event, such as `iam:CreateAccessKey` | The techniques that the mapping packs link to it |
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

The links in `packs/aws.json` are those of the snapshot, with current technique IDs. `reference` is the
page of the TTC that lists the event. The TTC gives no reason for a single event, so the reasons were
written for this project.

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
  packs.ts               # the list of packs that are loaded
  ATTACK-LICENSE.txt     # MITRE's copyright notice, licence and disclaimers
  attack-source.ts       # version, address and checksum of the ATT&CK data
  update.ts              # catalog:update: downloads, checks and writes attack.json
  reduce.ts              # what is taken from the ATT&CK data
  load.ts                # loads and joins the data files, and indexes the packs
  lookup.ts              # answers by ID, event and tactic
  list.ts                # catalog:list
  types.ts               # types of the files, packs and answers
```
