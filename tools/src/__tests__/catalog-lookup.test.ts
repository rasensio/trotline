/**
 * What `catalog_lookup` answers. An MCP client asks.
 *
 * The expected answers come from ttc.json and attack.json, from the stored copy of the events that
 * ttc.json had before they moved to the AWS pack, and from tables written by hand. None comes from
 * the code that makes the answers, or from the pack.
 *
 * The last group gives it input that is hostile or malformed.
 *
 * Verifies:
 *   20261227-attack-catalog/AC-8, 20261227-attack-catalog/AC-9, 20261227-attack-catalog/AC-10,
 *   20261227-attack-catalog/AC-11, 20261227-attack-catalog/AC-12, 20261227-attack-catalog/AC-13,
 *   20261227-attack-catalog/AC-14, 20261227-attack-catalog/AC-15, 20261227-attack-catalog/AC-16,
 *   20261227-attack-catalog/AC-17, 20261227-attack-catalog/AC-24,
 *   20261227-mapping-packs/AC-7, 20261227-mapping-packs/AC-8, 20261227-mapping-packs/AC-9,
 *   20261227-mapping-packs/AC-10, 20261227-mapping-packs/AC-11, 20261227-mapping-packs/AC-17, 20261227-mapping-packs/AC-18,
 *   20261229-correct-aws-event-names/AC-2, 20261229-correct-aws-event-names/AC-8,
 *   20261229-correct-aws-event-names/AC-9
 */

import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import type { AttackData, AttackTechniqueAnswer, Catalog, EventAnswer, TacticAnswer, Technique, TechniqueAnswer } from "../../../catalog/types.js";
import { connect } from "../../../evaluation/reference-results.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { withServer } from "./ask.js";
import { CORRECTED, correctedName } from "./corrected-events.js";
import { read } from "./imports.js";

// The stored events are those of the AWS pack. Another pack may link more (code-review F5).
vi.mock("../../../catalog/packs.js", () => ({ PACKS: ["aws.json"] }));

const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-attack-catalog/AC-${n}`).join(", ");

const packs = (...numbers: number[]) => numbers.map((n) => `20261227-mapping-packs/AC-${n}`).join(", ");

const names = (...numbers: number[]) => numbers.map((n) => `20261229-correct-aws-event-names/AC-${n}`).join(", ");

type Entry = Technique & { cloudtrailEvents: string[] };
const eventsBefore = JSON.parse(read("tools/src/__tests__/fixtures/ttc-events.json")) as Record<string, string[]>;
const aws: Entry[] = (JSON.parse(read("catalog/ttc.json")) as Catalog).techniques.map((t) => ({ ...t, cloudtrailEvents: eventsBefore[t.id].map(correctedName) }));
const attack = JSON.parse(read("catalog/attack.json")) as AttackData;

/** The AWS entries whose ID ATT&CK replaced. Written by hand, from the replacements in the official data. */
const REPLACED: Record<string, string> = { T1562: "T1685", "T1562.007": "T1686.001", "T1562.008": "T1685.002" };
const official = new Map(attack.techniques.map((t) => [t.id, t]));
const isAwsOnly = ({ id }: Technique) => !(id in REPLACED) && !official.has(id);
const awsOnly = aws.filter(isAwsOnly);

const lookUp = <T>(args: Record<string, string>[]): Promise<(T & { query: unknown })[]> =>
  withServer(new LocalBundleBackend(SAMPLE), async (ask) => {
    const answers = [];
    for (const one of args) answers.push(JSON.parse(await ask("catalog_lookup", one)));
    return answers;
  });
const byId = async (techniqueId: string) => (await lookUp<TechniqueAnswer>([{ techniqueId }]))[0];

const EXTENSION = "Extension to ATT&CK, not an official ATT&CK technique. Do not cite this ID as MITRE's.";
const NO_MAPPING = "No mapping pack links this event to a technique. This does not mean that the event is harmless: judge it by the evidence.";

/** What the answer must have for an AWS entry. */
function expectEntry(answer: unknown, entry: Entry): void {
  if (isAwsOnly(entry)) return expect(answer, entry.id).toEqual({ ...entry, extension: EXTENSION });
  const id = REPLACED[entry.id] ?? entry.id;
  const { cloudtrailEvents, awsServices, detection, mitigation, ttcUrl } = entry;
  expect(answer, entry.id).toMatchObject({ id, name: official.get(id)!.name, source: "mitre", cloudtrailEvents, awsServices, detection, mitigation, ttcUrl });
  expect((answer as AttackTechniqueAnswer).guidanceSource, entry.id).toBe(entry.source === "mitre" ? "hand-written" : "aws-ttc");
  const changed = entry.id in REPLACED ? `${entry.id} was revoked in ATT&CK and replaced by ${id}. Use ${id}.` : undefined;
  expect((answer as AttackTechniqueAnswer).idChanged, entry.id).toBe(changed);
  expect(answer, entry.id).not.toHaveProperty("extension");
}

describe("a lookup by technique ID", () => {
  it(`gives an active technique with its official name and tactics (${ac(8)})`, async () => {
    expect(await byId("T1014")).toEqual({
      query: { techniqueId: "T1014" },
      technique: {
        id: "T1014",
        name: "Rootkit",
        tactics: [{ shortName: "stealth", name: "Stealth", id: "TA0005" }],
        parentId: null,
        description: official.get("T1014")!.description,
        mitreUrl: "https://attack.mitre.org/techniques/T1014",
        source: "mitre",
        attackVersion: "20.2",
      },
    });
    // The AWS entry has another name for it.
    expect(aws.find(({ id }) => id === "T1619")?.name).not.toBe(official.get("T1619")!.name);
    expect((await byId("T1619")).technique).toMatchObject({ name: "Cloud Storage Object Discovery", guidanceSource: "aws-ttc" });
  });

  it(`finds every active technique (${ac(8)})`, async () => {
    const answers = await lookUp<TechniqueAnswer>(attack.techniques.map(({ id }) => ({ techniqueId: id })));
    answers.forEach(({ technique, note }, i) => {
      const { id, name, tactics, parentId, url } = attack.techniques[i];
      expect(technique, id).toMatchObject({ id, name, parentId, mitreUrl: url });
      expect(technique!.tactics.map((t) => t.id), id).toEqual(tactics);
      expect([note, (technique as AttackTechniqueAnswer).idChanged], id).toEqual([undefined, undefined]);
      expect(technique, id).not.toHaveProperty("extension");
    });
  });

  it(`gives every AWS entry its guidance and events (${ac(8, 9, 14, 24)}, ${packs(11, 18)})`, async () => {
    expect(aws).toHaveLength(85);
    expect(awsOnly).toHaveLength(32);
    const answers = await lookUp<TechniqueAnswer>(aws.map(({ id }) => ({ techniqueId: id })));
    answers.forEach(({ technique }, i) => expectEntry(technique, aws[i]));
  });

  it(`replaces a revoked ID and says so (${ac(9)})`, async () => {
    const { technique } = await byId("T1562.008");
    expect(technique).toMatchObject({
      id: "T1685.002",
      idChanged: "T1562.008 was revoked in ATT&CK and replaced by T1685.002. Use T1685.002.",
      tactics: [{ id: "TA0112", name: "Defense Impairment" }],
    });
    expect(technique!.cloudtrailEvents).toContain("cloudtrail:StopLogging");
    // The current ID gives the same, without the change.
    const { idChanged, ...same } = technique as AttackTechniqueAnswer;
    expect((await byId("T1685.002")).technique).toEqual(same);
  });

  it(`gives the technique that is active today for every revoked ID (${ac(9, 10)})`, async () => {
    const answers = await lookUp<TechniqueAnswer>(attack.revoked.map(({ id }) => ({ techniqueId: id })));
    answers.forEach(({ technique }, i) => {
      const { id, replacedBy } = attack.revoked[i];
      expect(official.has(technique!.id), id).toBe(true);
      expect(technique!.id, id).toBe(replacedBy);
      expect((technique as AttackTechniqueAnswer).idChanged, id).toContain(`${id} was revoked`);
    });
    // Two steps each.
    for (const [id, now] of [["T1150", "T1647"], ["T1162", "T1647"], ["T1073", "T1574.001"]]) expect((await byId(id)).technique!.id, id).toBe(now);
  });

  it(`says that a deprecated technique has no replacement (${ac(11)})`, async () => {
    expect(await byId("T1108")).toEqual({
      query: { techniqueId: "T1108" },
      technique: null,
      deprecated: {
        id: "T1108",
        name: "Redundant Access",
        suggestions: [{ id: "T1133", name: "External Remote Services" }, { id: "T1136", name: "Create Account" }, { id: "T1505.003", name: "Web Shell" }],
      },
      note: "T1108 is deprecated in ATT&CK and has no official replacement. MITRE suggests the techniques in suggestions where they fit.",
    });
    expect(await byId("T1062")).toEqual({
      query: { techniqueId: "T1062" },
      technique: null,
      deprecated: { id: "T1062", name: "Hypervisor", suggestions: [] },
      note: "T1062 is deprecated in ATT&CK and has no official replacement.",
    });
    const answers = await lookUp<TechniqueAnswer>(attack.deprecated.map(({ id }) => ({ techniqueId: id })));
    expect(answers.filter(({ technique }) => technique !== null)).toEqual([]);
    expect(answers.filter(({ deprecated }) => deprecated!.suggestions.length > 0).map(({ deprecated }) => deprecated!.id)).toEqual([
      "T1034", "T1043", "T1061", "T1064", "T1108", "T1175",
    ]);
  });

  it.each(["T0000", "T1496.A999", "nonsense", "constructor"])(`says that %s is not in the catalog (${ac(12)})`, async (techniqueId) => {
    expect(await byId(techniqueId)).toEqual({
      query: { techniqueId },
      technique: null,
      note: "This ID is not in MITRE ATT&CK Enterprise 20.2 or in the AWS entries.",
    });
  });

  it.each(["T1014", "T1562.008", "T1108", "T1496.A007"])(`does not depend on letter case or blanks for %s (${ac(13)})`, async (id) => {
    const { query, ...exact } = await byId(id);
    for (const written of [id.toLowerCase(), `  ${id}\n`]) {
      const { query: asked, ...answer } = await byId(written);
      expect(answer).toEqual(exact);
      expect(asked).toEqual({ techniqueId: written });
    }
  });

  it(`marks an AWS-only technique as an extension, with its source and no version (${ac(14)}, ${packs(10)})`, async () => {
    expect(new Set(awsOnly.map(({ source }) => source))).toEqual(new Set(["aws-ttc"]));
    const { technique } = await byId("T1496.A007");
    expect(technique).not.toHaveProperty("attackVersion");
    // Directly after the name, where a reader sees it with the ID.
    expect(Object.keys(technique!).slice(0, 3)).toEqual(["id", "name", "extension"]);
    expect(technique).toMatchObject({ extension: EXTENSION });
  });
});

describe("a lookup by event", () => {
  it(`gives the linked techniques in their order, and no revoked ID (${ac(15, 24)}, ${packs(8, 10, 17)}, ${names(2, 8)})`, async () => {
    const events = [...new Set(aws.flatMap(({ cloudtrailEvents }) => cloudtrailEvents))];
    expect(events).toHaveLength(129);
    const answers = await lookUp<EventAnswer>(events.map((event) => ({ event })));
    answers.forEach(({ techniques, ...rest }, i) => {
      expect(rest, events[i]).toEqual({ query: { event: events[i] } });
      const linked = aws.filter(({ cloudtrailEvents }) => cloudtrailEvents.some((event) => event.toLowerCase() === events[i].toLowerCase()));
      expect(techniques, events[i]).toHaveLength(linked.length);
      linked.forEach((entry, n) => expectEntry(techniques[n], entry));
    });
  });

  // signin:SwitchRole is left out, because a corrected link joins it. The test below has both of its techniques.
  it("gives for each event whose name was not corrected the techniques it gave before (20261229-correct-aws-event-names/AC-8, 20270101-okta-events-in-catalog-lookup/AC-10)", async () => {
    const skipped = new Set([...Object.keys(CORRECTED), ...Object.values(CORRECTED)]);
    const events = [...new Set(Object.values(eventsBefore).flat())].filter((event) => !skipped.has(event));
    expect(events).toHaveLength(120);
    const answers = await lookUp<EventAnswer>(events.map((event) => ({ event })));
    answers.forEach(({ techniques }, i) => {
      const ids = Object.keys(eventsBefore).filter((id) => eventsBefore[id].includes(events[i]));
      expect(techniques.map(({ id }) => id), events[i]).toEqual(ids.map((id) => REPLACED[id] ?? id));
    });
  });

  it.each(Object.entries(CORRECTED))(`gives for the corrected name of %s what the old one gave, and nothing for the old one (${names(2)})`, async (old, event) => {
    const [now, before] = await lookUp<EventAnswer>([{ event }, { event: old }]);
    const ids = Object.keys(eventsBefore).filter((id) => eventsBefore[id].includes(old));
    expect(ids).not.toEqual([]);
    for (const id of ids) {
      const technique = now.techniques.find((one) => one.id === (REPLACED[id] ?? id));
      expectEntry(technique, aws.find((entry) => entry.id === id)!);
    }
    expect(before).toEqual({ query: { event: old }, techniques: [], noMapping: NO_MAPPING });
  });

  it(`gives the expected techniques for a deleted log group and for a change of role (${names(2, 8)})`, async () => {
    const [logGroup, role] = await lookUp<EventAnswer>([{ event: "logs:DeleteLogGroup" }, { event: "signin:SwitchRole" }]);
    expect(logGroup.techniques).toMatchObject([{ id: "T1685.002", idChanged: expect.stringContaining("T1562.008 was revoked") }]);
    expect(role.techniques.map(({ id }) => id)).toEqual(["T1199.A002", "T1538"]);
  });

  it("does not depend on letter case or blanks (20261229-correct-aws-event-names/AC-9)", async () => {
    const [exact, written] = await lookUp<EventAnswer>([{ event: "cloudtrail:StopLogging" }, { event: " CloudTrail:stoplogging " }]);
    expect(written.techniques).toEqual(exact.techniques);
  });

  // The second is in the sample incident, and the third is only a part of a linked name.
  it.each(["example:Nothing", "iam:AttachUserPolicy", "CreateUser", " "])(`says that "%s" has no mapping, which does not mean harmless (${packs(7)}, 20270101-okta-events-in-catalog-lookup/AC-10)`, async (event) => {
    expect(await lookUp<EventAnswer>([{ event }])).toEqual([{ query: { event }, techniques: [], noMapping: NO_MAPPING }]);
  });

  it(`says in the description of the tool that an event can have no mapping (${packs(9)})`, async () => {
    const client = await connect("sample-incident");
    const { tools } = await client.listTools();
    await client.close();
    const { description } = tools.find(({ name }) => name === "catalog_lookup")!;
    expect(description).toContain("An event can have no mapping, and noMapping says so: that does not mean that it is harmless.");
    expect(description).toContain("A technique with extension is not an official ATT&CK technique.");
  });
});

describe("a lookup by tactic", () => {
  it(`lists every active and AWS-only technique in short form (${ac(16)}, ${packs(10)})`, async () => {
    const answers = await lookUp<TacticAnswer>(attack.tactics.map(({ id }) => ({ tacticId: id })));
    answers.forEach(({ query, ...answer }, i) => {
      const { id, name } = attack.tactics[i];
      expect(answer, id).toEqual({
        tactic: { id, name },
        techniques: [
          ...attack.techniques.filter(({ tactics }) => tactics.includes(id)).map((t) => ({ id: t.id, name: t.name })),
          ...awsOnly.filter(({ tactics }) => tactics.some((t) => t.id === id)).map((t) => ({ id: t.id, name: t.name, extension: EXTENSION, source: "aws-ttc" })),
        ],
        note: "Each entry has only its ID and name. Look up a techniqueId for the rest.",
      });
    });
    // No technique is left out, and none is revoked.
    const listed = new Set(answers.flatMap(({ techniques }) => techniques.map(({ id }) => id)));
    expect([...listed].sort()).toEqual([...attack.techniques, ...awsOnly].map(({ id }) => id).sort());
  });

  it(`is shorter than what Claude Code shows (${ac(17)})`, async () => {
    await withServer(new LocalBundleBackend(SAMPLE), async (ask) => {
      expect(attack.tactics).toHaveLength(15);
      for (const { id } of attack.tactics) expect((await ask("catalog_lookup", { tacticId: id })).length, id).toBeLessThan(50_000);
    });
  });

  it(`says when a tactic is unknown, and does not depend on letter case (${ac(13)})`, async () => {
    const [exact, written, unknown] = await lookUp<TacticAnswer>([{ tacticId: "TA0003" }, { tacticId: " ta0003" }, { tacticId: "TA9999" }]);
    expect(written.techniques).toEqual(exact.techniques);
    expect(unknown).toEqual({ query: { tacticId: "TA9999" }, techniques: [], note: "This tactic ID is not in MITRE ATT&CK Enterprise 20.2." });
  });
});

describe("input that is hostile or malformed", () => {
  const UNKNOWN = "This ID is not in MITRE ATT&CK Enterprise 20.2 or in the AWS entries.";
  const HOSTILE = ["__proto__", "toString", "../../../etc/passwd", "T1014'; DROP TABLE x;--", "$(id)", "T1014\u0000", "T1014 T1685", "A".repeat(10_000)];

  it(`finds nothing for it, by ID, event or tactic (${ac(12)}, ${packs(7)})`, async () => {
    const ids = await lookUp<TechniqueAnswer>(HOSTILE.map((techniqueId) => ({ techniqueId })));
    ids.forEach(({ query, ...answer }, i) => expect(answer, HOSTILE[i]).toEqual({ technique: null, note: UNKNOWN }));
    const events = await lookUp<EventAnswer>(HOSTILE.map((event) => ({ event })));
    events.forEach(({ query, ...answer }, i) => expect(answer, HOSTILE[i]).toEqual({ techniques: [], noMapping: NO_MAPPING }));
    const tactics = await lookUp<TacticAnswer>(HOSTILE.map((tacticId) => ({ tacticId })));
    tactics.forEach(({ tactic, techniques }, i) => expect([tactic, techniques], HOSTILE[i]).toEqual([undefined, []]));
  });

  it("asks for one argument when it is empty", async () => {
    const answers = await lookUp<{ error: string }>([{ techniqueId: "" }, { event: "" }, { tacticId: "" }]);
    for (const { error } of answers) expect(error).toBe("Provide exactly one of: event, techniqueId, tacticId");
  });

  it.each([1014, null, ["T1014"], { id: "T1014" }])("refuses %j as an ID, without a stack trace", async (techniqueId) => {
    await withServer(new LocalBundleBackend(SAMPLE), async (ask) => {
      const error = await ask("catalog_lookup", { techniqueId }).then(() => undefined, (e: Error) => e.message);
      expect(error).toContain("techniqueId");
      expect(error).not.toMatch(/\n\s+at |catalog\/|node_modules/);
    });
  });

  // A refusal is not a "no mapping" answer, which would read as an answer about the event.
  it.each([1014, null, ["iam:CreateUser"], { event: "iam:CreateUser" }])("refuses %j as an event, without a stack trace", async (event) => {
    await withServer(new LocalBundleBackend(SAMPLE), async (ask) => {
      const error = await ask("catalog_lookup", { event }).then(() => undefined, (e: Error) => e.message);
      expect(error).toContain("event");
      expect(error).not.toContain("noMapping");
      expect(error).not.toMatch(/\n\s+at |catalog\/|node_modules/);
    });
  });
});
