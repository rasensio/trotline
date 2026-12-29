import { describe, it, expect } from "vitest";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const MINI = join(HERE, "fixtures", "mini-bundle");
const SAMPLE = join(HERE, "..", "..", "..", "evidence", "sample-incident");

describe("the account of a bundle, as a scope", () => {
  it("reads the account from recipientAccountId in the sample bundle", async () => {
    expect(await new LocalBundleBackend(SAMPLE).scopes("cloudTrail")).toEqual([{ scope: { type: "account", id: "111122223333" }, records: 114 }]);
  });

  // Changed on purpose: a caller can come from another account.
  it("is not taken from the caller ARN when events have no account fields (20261227-typed-scopes/AC-4)", async () => {
    expect(await new LocalBundleBackend(MINI).scopes("cloudTrail")).toEqual([{ scope: "unknown", records: 8 }]);
  });

  it("is not counted for a bundle with no events", async () => {
    expect(await new LocalBundleBackend(join(HERE, "does-not-exist")).scopes("cloudTrail")).toEqual([]);
  });
});
