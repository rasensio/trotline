/**
 * What `catalog_lookup` answers when there is a pack for a second source.
 *
 * Only catalog/packs.ts is replaced here, by one with a line more. That line is all that a real pack
 * needs besides its own file when its events have a service before them, as here. See "Adding a pack" in
 * catalog/README.md for the others.
 *
 * Verifies: 20261227-mapping-packs/AC-2, 20261227-mapping-packs/AC-3, 20261227-mapping-packs/AC-15
 */

import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { loadCatalog } from "../../../catalog/load.js";
import { list } from "../../../catalog/list.js";
import type { AttackTechniqueAnswer, CatalogTechnique, EventAnswer, MappingPack, TechniqueAnswer } from "../../../catalog/types.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { withServer } from "./ask.js";
import { packProblems } from "./check-packs.js";
import { read } from "./imports.js";

vi.mock("../../../catalog/packs.js", () => ({ PACKS: ["aws.json", "../../tools/src/__tests__/fixtures/packs/example.json"] }));

const SAMPLE = fileURLToPath(new URL("../../../evidence/sample-incident", import.meta.url));
const example = JSON.parse(read("tools/src/__tests__/fixtures/packs/example.json")) as MappingPack;

const lookUp = async <T>(args: Record<string, string>): Promise<T> =>
  JSON.parse(await withServer(new LocalBundleBackend(SAMPLE), (ask) => ask("catalog_lookup", args))) as T;
const byEvent = async (event: string) => (await lookUp<EventAnswer>({ event })).techniques;
const byId = async (techniqueId: string) => (await lookUp<TechniqueAnswer>({ techniqueId })).technique!;
const idsOf = (techniques: CatalogTechnique[]) => techniques.map(({ id }) => id);

describe("a pack for a second source", () => {
  it("has no fault, so that this file tests a pack that could be merged", () => {
    expect(packProblems("example.json", example, loadCatalog())).toEqual([]);
  });

  it("answers for its events (20261227-mapping-packs/AC-2)", async () => {
    for (const written of ["app:SignIn", " APP:signin\n"]) expect(idsOf(await byEvent(written))).toEqual(["T1621"]);
    expect(idsOf(await byEvent("app:AskModel"))).toEqual(["T1496.A007"]);
  });

  it("shows its events with their source, apart from those of CloudTrail (20261227-mapping-packs/AC-2)", async () => {
    // Without an AWS entry.
    const signIn = await byId("T1621");
    expect(signIn.otherEvents).toEqual([{ source: "exampleLog", events: ["app:SignIn", "iam:CreateUser"] }]);
    expect(signIn).not.toHaveProperty("cloudtrailEvents");
    // With one, and with an extension.
    for (const [id, event, cloudtrail] of [["T1685.002", "App:TurnOffLog", "cloudtrail:StopLogging"], ["T1496.A007", "app:AskModel", "bedrock:InvokeModel"]]) {
      const technique = await byId(id);
      expect(technique.otherEvents, id).toEqual([{ source: "exampleLog", events: [event] }]);
      expect(technique.cloudtrailEvents, id).toContain(cloudtrail);
      expect(technique.cloudtrailEvents, id).not.toContain(event);
    }
  });

  it("shows them in npm run catalog:list too (20261227-mapping-packs/AC-15)", () => {
    const printed = (...args: string[]) => {
      const lines: string[] = [];
      list(args, (line) => lines.push(line));
      return lines.join("\n");
    };
    expect(printed("--id", "T1621")).toContain("events of exampleLog: app:SignIn, iam:CreateUser");
    // T1621 has no CloudTrail event.
    expect(printed("--events")).toContain("T1621  ");
    expect(printed()).toContain("example.json: 5 links for 4 events");
  });

  it("does not say that an ID was replaced when only the AWS pack names the old one (20261227-mapping-packs/AC-2)", async () => {
    const [ofExample] = await byEvent("app:TurnOffLog");
    const [ofAws] = await byEvent("cloudtrail:StopLogging");
    expect(ofExample.id).toBe("T1685.002");
    expect(ofExample).not.toHaveProperty("idChanged");
    expect((ofAws as AttackTechniqueAnswer).idChanged).toContain("T1562.008 was revoked");
  });

  it("adds its techniques to an event that both packs link, each once (20261227-mapping-packs/AC-3)", async () => {
    expect(idsOf(await byEvent("iam:CreateUser"))).toEqual(["T1136.003", "T1621"]);
    // The link that both have is still shown for both sources.
    const technique = await byId("T1136.003");
    expect(technique.cloudtrailEvents).toContain("iam:CreateUser");
    expect(technique.otherEvents).toEqual([{ source: "exampleLog", events: ["IAM:createuser"] }]);
  });
});
