# technique-catalog

What the system does today for `technique-catalog`. Changed only by folding a finished
instance's spec delta (`aidlc spec fold`).

## Requirements

### Requirement: Build from the official ATT&CK data
One documented command downloads ATT&CK Enterprise 20.2, checks it against a recorded checksum and rebuilds the catalog in `catalog/`. When the download, the checksum or the form of the data is wrong, it stops and changes nothing. The same source always gives the same files. Building and testing the project needs no download, and the server cannot start one.

_Last changed by 20261227-attack-catalog, 2026-12-29._

### Requirement: Hold every active technique
The catalog holds all 706 active techniques of ATT&CK Enterprise 20.2, with ID, name, tactics, parent, official page and a short description, and the revoked and deprecated IDs. The AWS event links and guidance, and the 32 AWS-only techniques, are kept beside it and are marked with their source.

_Last changed by 20261227-attack-catalog, 2026-12-29._

### Requirement: Resolve replaced and withdrawn IDs
`catalog_lookup` returns the active replacement for a revoked ID, also through several replacements, and says that the ID changed. For a deprecated ID it says that there is no official replacement, and lists the techniques that MITRE suggests, if any. For an unknown ID it says that the ID is not in the catalog. A lookup by event or tactic never returns a revoked ID as current.

_Last changed by 20261227-attack-catalog, 2026-12-29._

### Requirement: List a tactic in short form
A lookup by tactic returns the ID and the name of every active technique of the tactic, and of the AWS-only techniques that have it, in fewer than 50,000 characters. The details of one technique come from a lookup by its ID.

_Last changed by 20261227-attack-catalog, 2026-12-29._

### Requirement: Ship the MITRE licence
MITRE's copyright notice, licence and disclaimers are in `catalog/`, next to the data. `NOTICE` attributes MITRE and OCSF and names the files that hold MITRE's material.

_Last changed by 20261227-attack-catalog, 2026-12-29._
