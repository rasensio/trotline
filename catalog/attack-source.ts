/**
 * The ATT&CK release that `npm run catalog:update` builds the catalog from.
 *
 * The only place with the version. See "Upgrading ATT&CK" in README.md.
 */

import type { AttackSource } from "./types.js";

export const ATTACK_SOURCE: AttackSource = {
  name: "MITRE ATT&CK Enterprise",
  version: "20.2",
  // The tag, because files on the main branch can move.
  url: "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/v20.2/enterprise-attack/enterprise-attack-20.2.json",
  sha256: "3c1241303e9bac247574e1754c37cb0c21358b322fa95e6475c454c279b0a577",
  copyright:
    "© 2026 The MITRE Corporation. This work is reproduced and distributed with the permission of The MITRE Corporation.",
  licenseFile: "catalog/ATTACK-LICENSE.txt",
};
