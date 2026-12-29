/**
 * What the lookup answers when a made-up pack is registered before the AWS pack.
 *
 * Verifies: 20261227-mapping-packs/AC-3, 20261227-mapping-packs/AC-17, 20261227-mapping-packs/AC-18
 */

import { describe, expect, it, vi } from "vitest";
import { lookUpEvent, lookUpTechnique } from "../../../catalog/lookup.js";

vi.mock("../../../catalog/packs.js", () => ({ PACKS: ["../../tools/src/__tests__/fixtures/packs/first.json", "aws.json"] }));

describe("a pack that is registered before the AWS pack", () => {
  it("does not hide that an ID was replaced (code-review F4, 20261227-mapping-packs/AC-3, 20261227-mapping-packs/AC-17)", () => {
    const { techniques } = lookUpEvent("cloudtrail:StopLogging");
    expect(techniques).toMatchObject([{ id: "T1685.002", idChanged: expect.stringContaining("T1562.008 was revoked") }]);
  });

  it("shows a CloudTrail event of a technique without an AWS entry by ID too (code-review F3, 20261227-mapping-packs/AC-18)", () => {
    const { technique } = lookUpTechnique("T1621");
    expect(technique).toMatchObject({ cloudtrailEvents: ["example:AskForSecondFactor"] });
    expect(technique).not.toHaveProperty("guidanceSource");
    expect(technique).not.toHaveProperty("otherEvents");
  });
});
