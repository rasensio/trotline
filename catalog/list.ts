/**
 * catalog:list — human-readable view of the technique catalog.
 *
 * Usage:
 *   npm run catalog:list                 # summary + techniques grouped by tactic
 *   npm run catalog:list -- --events     # only techniques that have linked events
 *   npm run catalog:list -- --event iam:CreateAccessKey   # lookup by event
 *   npm run catalog:list -- --id T1496.A007               # lookup by technique id
 */

import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { eventKey, loadCatalog } from "./load.js";
import { lookUpEvent, lookUpTactic, lookUpTechnique } from "./lookup.js";
import type { CatalogTechnique } from "./types.js";

type Print = (line: string) => void;

function printTechnique(t: CatalogTechnique, print: Print, indent = ""): void {
  const source = "attackVersion" in t ? `ATT&CK ${t.attackVersion}` : t.source;
  print(`${indent}${t.id}  ${t.name}  [${source}]`);
  if ("extension" in t) print(`${indent}  note:    ${t.extension}`);
  if ("idChanged" in t) print(`${indent}  changed: ${t.idChanged}`);
  print(`${indent}  tactics: ${t.tactics.map((x) => x.name).join(", ") || "(none)"}`);
  if (t.cloudtrailEvents?.length) print(`${indent}  events:  ${t.cloudtrailEvents.join(", ")}`);
  for (const { source, events } of t.otherEvents ?? []) print(`${indent}  events of ${source}: ${events.join(", ")}`);
  const url = t.ttcUrl ?? t.mitreUrl;
  if (url) print(`${indent}  ref:     ${url}`);
}

function listEvent(event: string, print: Print): void {
  const { techniques, noMapping } = lookUpEvent(event);
  print(`Techniques for event "${event}": ${techniques.length}`);
  if (noMapping) print(`  ${noMapping}`);
  for (const t of techniques) printTechnique(t, print, "  ");
}

function listId(id: string, print: Print): void {
  const { technique, deprecated, note } = lookUpTechnique(id);
  if (technique) {
    printTechnique(technique, print);
    if (technique.description) print(`  description: ${technique.description}`);
    if (technique.detection) print(`  detection:   ${technique.detection}`);
    if (technique.mitigation) print(`  mitigation:  ${technique.mitigation}`);
    return;
  }
  print(`No current technique for ${id}. ${note}`);
  for (const suggestion of deprecated?.suggestions ?? []) print(`  suggested: ${suggestion.id}  ${suggestion.name}`);
}

function listAll(eventsOnly: boolean, print: Print): void {
  const { attack, aws, awsOnly, packs } = loadCatalog();
  const { counts, generatedAt, license } = aws.metadata;
  print("Technique catalog");
  print(`  ${attack.source.name} ${attack.source.version}`);
  print(`    license:     ${attack.licenseFile}. ${attack.copyright}`);
  print(`    techniques:  ${attack.techniques.length} active, ${attack.revoked.length} revoked, ${attack.deprecated.length} deprecated`);
  print("  AWS guidance (catalog/ttc.json)");
  print(`    generated:   ${generatedAt}`);
  print(`    license:     ${license}, except MITRE's material. See catalog/README.md`);
  print(`    entries:     ${counts.total} (${awsOnly.size} not in ATT&CK)`);
  print("  Links from events to techniques (catalog/packs/)");
  for (const [name, { entries }] of packs) {
    print(`    ${name}: ${entries.length} links for ${new Set(entries.map(({ event }) => eventKey(event))).size} events`);
  }
  print("");

  // A technique with several tactics is under each of them, as in a lookup by tactic.
  for (const { id, name } of attack.tactics) {
    const techniques = lookUpTactic(id)
      .techniques.map((t) => lookUpTechnique(t.id).technique!)
      .filter((t) => !eventsOnly || t.cloudtrailEvents?.length || t.otherEvents);
    if (techniques.length === 0) continue;
    print(`== ${name} (${id}, ${techniques.length}) ==`);
    for (const t of techniques) printTechnique(t, print, "  ");
    print("");
  }
}

export function list(args: string[], print: Print): void {
  const valueOf = (option: string) => {
    const value = args[args.indexOf(option) + 1];
    if (!value) throw new Error(`${option} needs a value.`);
    return value;
  };
  if (args.includes("--event")) listEvent(valueOf("--event"), print);
  else if (args.includes("--id")) listId(valueOf("--id"), print);
  else listAll(args.includes("--events"), print);
}

// Run only when invoked directly.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    list(process.argv.slice(2), console.log);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
