/**
 * The mapping pack of Okta, and the answers of `catalog_lookup` about its events.
 *
 * Verifies: 20261227-okta-source/AC-12, 20261227-okta-source/AC-13, 20261227-okta-source/AC-14,
 * 20261227-okta-source/AC-20, 20270101-okta-events-in-catalog-lookup/AC-1,
 * 20270101-okta-events-in-catalog-lookup/AC-2, 20270101-okta-events-in-catalog-lookup/AC-3,
 * 20270101-okta-events-in-catalog-lookup/AC-4, 20270101-okta-events-in-catalog-lookup/AC-6,
 * 20270101-okta-events-in-catalog-lookup/AC-7, 20270101-okta-events-in-catalog-lookup/AC-8,
 * 20270101-okta-events-in-catalog-lookup/AC-9, 20270101-okta-events-in-catalog-lookup/AC-12,
 * 20270101-okta-events-in-catalog-lookup/AC-13, 20270101-okta-events-in-catalog-lookup/AC-14
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { rmSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { keysOf, loadCatalog } from "../../../catalog/load.js";
import type { MappingPack } from "../../../catalog/types.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { EVENT_TYPES } from "../okta/event-types.js";
import { registerTools } from "../tools.js";
import type { Json } from "./aws-convert.js";
import { withServer } from "./ask.js";
import { packProblems } from "./check-packs.js";
import { read } from "./imports.js";
import { listed, manifestOf, writeBundle } from "./manifest-evidence.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-okta-source/AC-${n}`).join(", ");
const forms = (...numbers: number[]) => numbers.map((n) => `20270101-okta-events-in-catalog-lookup/AC-${n}`).join(", ");
const pack = JSON.parse(read("catalog/packs/okta.json")) as MappingPack;
const linked = new Set(pack.entries.map(({ event }) => event));
const lookUp = (args: Json): Promise<Json> => withServer(new LocalBundleBackend("no-such-folder"), async (send) => JSON.parse(await send("catalog_lookup", args)));
/** The answers about these events, in their order, without the event that each one repeats. */
const answersFor = (events: string[]): Promise<Json[]> =>
  withServer(new LocalBundleBackend("no-such-folder"), (send) =>
    Promise.all(
      events.map(async (event) => {
        const { query, ...answer } = JSON.parse(await send("catalog_lookup", { event }));
        expect(query).toEqual({ event });
        return answer;
      }),
    ),
  );
const NO_MAPPING = { techniques: [], noMapping: expect.any(String) };

/** Written by hand from 20261227-okta-source/AC-12 and the design. */
const REQUIRED: [event: string, techniques: string[]][] = [
  ["user.session.start", ["T1078.004", "T1110"]],
  ["user.account.lock", ["T1110"]],
  ["user.mfa.okta_verify.deny_push", ["T1621"]],
  ["user.mfa.factor.activate", ["T1098.005"]],
  ["user.mfa.factor.deactivate", ["T1556.006"]],
  ["user.mfa.factor.reset_all", ["T1556.006"]],
  ["user.lifecycle.create", ["T1136"]],
  ["user.account.privilege.grant", ["T1098.003"]],
  ["group.privilege.grant", ["T1098.003"]],
  ["system.api_token.create", ["T1098"]],
];

describe("the Okta pack", () => {
  it(`is loaded, and passes the checks for packs (${ac(12)})`, () => {
    expect(packProblems("okta.json", pack, loadCatalog())).toEqual([]);
    expect(loadCatalog().packs.get("okta.json")?.entries).toHaveLength(pack.entries.length);
  });

  it(`has the page of the technique, and a reason of its own, for each link (${ac(12)})`, () => {
    for (const { source, event, technique, reference } of pack.entries) {
      expect(source, event).toBe("okta");
      expect(reference, event).toBe(`https://attack.mitre.org/techniques/${technique.replace(".", "/")}/`);
    }
    expect(new Set(pack.entries.map(({ reason }) => reason)).size).toBe(pack.entries.length);
  });

  it(`links only event types that are converted, and the document has a reason for each other one (${ac(13)})`, () => {
    expect([...linked].filter((event) => !EVENT_TYPES.has(event))).toEqual([]);
    const text = read("docs/ocsf-okta-mapping.md");
    const rows = text.split("| Event type without a link | Reason |\n|---|---|\n")[1].split("\n\n")[0].split("\n");
    const reasons = rows.map((row) => row.split("|").slice(1, 3).map((cell) => cell.trim()));
    expect(reasons.map(([event]) => event.replaceAll("`", "")).sort()).toEqual([...EVENT_TYPES.keys()].filter((type) => !linked.has(type)).sort());
    for (const [event, reason] of reasons) expect(reason.length, event).toBeGreaterThan(15);
  });

  it("is in the README of the catalog, with its numbers (code-review F5)", () => {
    const readme = read("catalog/README.md");
    expect(readme).toContain("[`packs/okta.json`](./packs/okta.json)");
    expect(readme).toContain(`${pack.entries.length} links from ${linked.size} events of the Okta System Log`);
  });

  it(`is in the documents that say which events a lookup finds (${forms(7, 9)})`, () => {
    const workflow = read("workflow/README.md").replace(/\s+/g, " ");
    expect(workflow).toContain("resolves observed events of AWS CloudTrail and the Okta System Log to techniques");
    expect(workflow).not.toContain("observed CloudTrail events");
    const readme = read("catalog/README.md");
    expect(readme).toContain("a lookup also finds it with `Okta:` before it");
    expect(readme).toContain("| Event, such as `iam:CreateAccessKey`, `user.session.start` or `Okta:user.session.start` |");
  });

  it(`links no technique that a stored or frozen answer about AWS holds (${ac(20)})`, () => {
    const techniques = new Set(pack.entries.map(({ technique }) => technique));
    for (const technique of ["T1098.001", "T1136.003", "T1078", "T1496.A007"]) expect(techniques, technique).not.toContain(technique);
  });
});

describe("catalog_lookup", () => {
  it.each(REQUIRED)(`gives the techniques of %s (${ac(12, 14)})`, async (event, techniques) => {
    const answer = await lookUp({ event });
    expect(answer.techniques.map(({ id }: Json) => id)).toEqual(techniques);
    expect(answer).not.toHaveProperty("noMapping");
  });

  it(`says that an event without a link has no mapping, which does not mean that it is harmless (${ac(14)})`, async () => {
    for (const event of [...EVENT_TYPES.keys()].filter((type) => !linked.has(type))) {
      const { techniques, noMapping } = await lookUp({ event });
      expect(techniques, event).toEqual([]);
      expect(noMapping, event).toMatch(/harmless|benign/);
    }
  });

  it(`gives the techniques of an event with its service before it too, as the document says (code-review F9, ${forms(6, 8)})`, async () => {
    const { techniques } = await lookUp({ event: "Okta:user.session.start" });
    expect(techniques.map(({ id }: Json) => id)).toEqual(["T1078.004", "T1110"]);
    const text = read("docs/ocsf-okta-mapping.md");
    const section = text.split("\n## Techniques\n")[1].split("\n## ")[0];
    expect(section).toContain("`Okta:user.mfa.factor.reset_all`. Both give the same techniques.");
    expect(section).toContain("Look up `user.authentication.sso` by its type alone");
    expect(text).not.toMatch(/gives\s+`noMapping`/);
  });

  it(`names the events of Okta beside those of AWS for a technique (${ac(14)})`, async () => {
    const answer = JSON.stringify(await lookUp({ techniqueId: "T1098.003" }));
    expect(answer).toContain("user.account.privilege.grant");
    expect(answer).toContain("iam:AttachRolePolicy");
  });
});

describe("an Okta event with a service before it", () => {
  const types = [...linked];
  const upper = (text: string) => text.toUpperCase();

  it(`gives the answer of the event type alone, in any letter case and with blanks around it (${forms(1, 13)})`, async () => {
    const alone = await answersFor(types);
    for (const answer of alone) expect(answer).not.toHaveProperty("noMapping");
    const withService = types.map((type) => `Okta:${type}`);
    for (const asked of [withService, withService.map(upper), withService.map((event) => `  ${event.toLowerCase()}\n`), types.map((type) => ` ${upper(type)} `)]) {
      expect(await answersFor(asked)).toEqual(alone);
    }
  });

  it(`is found with the service and the operation that evidence_search returns (${forms(1)})`, async () => {
    const file = "sso/system-log.jsonl";
    const records = read("tools/src/__tests__/fixtures/okta-system-log/events.jsonl");
    const folder = writeBundle({ [file]: records }, manifestOf(listed(file, "okta", { type: "tenant", id: "example-org" })));
    try {
      const { events } = await withServer(new LocalBundleBackend(folder), async (send) => JSON.parse(await send("evidence_search", { limit: 1000 })));
      const shown = (events as Json[]).filter(({ operation }) => linked.has(operation));
      expect(new Set(shown.map(({ operation }) => operation))).toEqual(linked);
      expect(await answersFor(shown.map(({ service, operation }) => `${service}:${operation}`))).toEqual(await answersFor(shown.map(({ operation }) => operation)));
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it("is found in both forms when its pack writes blanks around it (code-review F2)", () => {
    expect(keysOf({ ...pack.entries[0], event: " user.session.start\n" })).toEqual(["user.session.start", "okta:user.session.start"]);
  });

  it("has a service before it in every pack, in the pack or in SERVICES of catalog/load.ts (code-review F4)", () => {
    const links = [...loadCatalog().packs.values()].flatMap(({ entries }) => entries);
    const without = links.filter((link) => !keysOf(link).some((key) => key.includes(":")));
    expect([...new Set(without.map(({ source, event }) => `${source}: ${event}`))]).toEqual([]);
  });

  it(`has no mapping when no pack links its type (${forms(3)})`, async () => {
    const others = [...EVENT_TYPES.keys()].filter((type) => !linked.has(type));
    const alone = await answersFor(others);
    for (const answer of alone) expect(answer).toEqual(NO_MAPPING);
    expect(await answersFor(others.map((type) => `Okta:${type}`))).toEqual(alone);
  });

  it(`has no mapping with the service of another source (${forms(4)})`, async () => {
    const aws = loadCatalog().packs.get("aws.json")!.entries.map(({ event }) => event);
    const wrong = [...aws.map((event) => `Okta:${event}`), ...aws.map((event) => `Okta:${event.split(":")[1]}`), ...types.map((type) => `iam:${type}`)];
    for (const [i, answer] of (await answersFor(wrong)).entries()) expect(answer, wrong[i]).toEqual(NO_MAPPING);
  });

  it(`has no mapping when the text is hostile or malformed (${forms(14)})`, async () => {
    const hostile = [
      "Okta:", "Okta", ":user.session.start", "Okta: user.session.start", "Okta:Okta:user.session.start", "Okta:__proto__", "Okta:constructor",
      "Okta:user.*", "Okta:user.session.start;iam:CreateUser", `Okta:${"user.session.start".repeat(10_000)}`,
    ];
    for (const [i, answer] of (await answersFor(hostile)).entries()) expect(answer, hostile[i].slice(0, 50)).toEqual(NO_MAPPING);
  });

  it(`is named once and by its type alone in the answer about a technique (${forms(12)})`, async () => {
    for (const technique of new Set(pack.entries.map(({ technique }) => technique))) {
      const { otherEvents } = (await lookUp({ techniqueId: technique })).technique;
      const events = pack.entries.filter((entry) => entry.technique === technique).map(({ event }) => event);
      // Another source can link the same technique.
      expect(otherEvents.filter(({ source }: { source: string }) => source === "okta"), technique).toEqual([{ source: "okta", events }]);
    }
  });
});

describe("the description of the argument event", () => {
  it(`asks for service and operation, and each example in it has a technique (${forms(2)})`, async () => {
    const server = new McpServer({ name: "test", version: "1.0.0" });
    registerTools(server, new LocalBundleBackend("no-such-folder"));
    const client = new Client({ name: "test", version: "1.0.0" });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await server.connect(serverSide);
    await client.connect(clientSide);
    const { tools } = await client.listTools();
    await client.close();

    const tool = tools.find(({ name }) => name === "catalog_lookup")!;
    expect(tool.description, "code-review F3").toContain("event (recorded event -> techniques)");
    const { description } = tool.inputSchema.properties!.event as { description: string };
    expect(description).toMatch(/^Service and operation of a recorded event, /);
    const examples = [...description.matchAll(/e\.g\. (\S+?)(?=\.?(?:\s|$))/g)].map(([, example]) => example);
    expect(examples).toEqual(["signin:ConsoleLogin", "user.session.start"]);
    for (const answer of await answersFor(examples)) expect(answer.techniques).not.toEqual([]);
  });
});
