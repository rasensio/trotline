# Technique catalog

The threat techniques that `catalog_lookup` and `npm run catalog:list` know. The catalog has two data
files, which are joined by technique ID when they are loaded:

| File | What it holds | Who writes it |
|---|---|---|
| [`attack.json`](./attack.json) | All 706 active techniques of MITRE ATT&CK Enterprise 20.2, its 15 tactics, 149 revoked IDs with their replacements, and 12 deprecated IDs | `npm run catalog:update`, never a person |
| [`ttc.json`](./ttc.json) | The AWS part: which CloudTrail events belong to a technique, AWS detection and mitigation guidance, and 32 techniques that are not in ATT&CK, such as `T1496.A007` | A snapshot. No command rebuilds it |

Some IDs in `ttc.json` were revoked later, such as `T1562.008`. The file keeps them as they are, and
the lookup returns the current technique with that guidance.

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
| ID of an active technique | The official name, tactics, description and page, with the AWS events and guidance when `ttc.json` has any. The longer AWS description in `ttc.json` is not returned |
| Revoked ID | The technique that is active today. `idChanged` names both IDs: `T1562.008` gives `T1685.002` |
| Deprecated ID | No technique. `note` says that there is no official replacement, and `deprecated.suggestions` lists what MITRE's text suggests, if anything |
| AWS-only ID | The entry of `ttc.json` as it is |
| Any other ID | No technique, and a `note` that the ID is not in the catalog |
| Event, such as `iam:CreateAccessKey` | The techniques that `ttc.json` links to it, each revoked one replaced |
| Tactic ID, such as `TA0003` | The ID and name of each active and AWS-only technique of the tactic. Look up an ID for the rest |

Letter case and blanks around an ID or event do not matter.

On a technique, `source` says where it comes from: `mitre` with its `attackVersion`, or `aws-ttc`. When
an ATT&CK technique has AWS guidance, `guidanceSource` says who wrote that.

```bash
npm run build

# Versions and numbers, then all techniques by tactic
npm run catalog:list

# Only techniques with CloudTrail events
npm run catalog:list -- --events

# The techniques for a CloudTrail event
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

## Licences

- **Code and AWS entries:** MIT-0, see [`LICENSE`](../LICENSE). The AWS entries are derived from the
  Threat Technique Catalog for AWS.
- **MITRE's material:** MITRE's own licence, not MIT-0. This is all of `attack.json`, and the names,
  descriptions and links that `ttc.json` took from ATT&CK. The copyright notice, licence and
  disclaimers are in [`ATTACK-LICENSE.txt`](./ATTACK-LICENSE.txt), and they have to go with every copy.

ATT&CK® is a registered trademark of The MITRE Corporation. [NOTICE](../NOTICE) lists the files with
MITRE's material and what was changed.

## Files

```
catalog/
  attack.json            # official techniques, generated
  ttc.json               # AWS events and guidance
  ATTACK-LICENSE.txt     # MITRE's copyright notice, licence and disclaimers
  attack-source.ts       # version, address and checksum of the ATT&CK data
  update.ts              # catalog:update: downloads, checks and writes attack.json
  reduce.ts              # what is taken from the ATT&CK data
  load.ts                # loads and joins the two data files
  lookup.ts              # answers by ID, event and tactic
  list.ts                # catalog:list
  types.ts               # types of the files and answers
```
