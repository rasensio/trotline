import { describe, it, expect } from "vitest";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const MINI = join(HERE, "fixtures", "mini-bundle");
const SAMPLE = join(HERE, "..", "..", "..", "evidence", "sample-incident");

describe("LocalBundleBackend.account", () => {
  it("reads the account from recipientAccountId in the sample bundle", async () => {
    expect(await new LocalBundleBackend(SAMPLE).account()).toBe("111122223333");
  });

  it("falls back to the caller ARN when events have no account fields", async () => {
    expect(await new LocalBundleBackend(MINI).account()).toBe("111122223333");
  });

  it("returns unknown for a bundle with no events", async () => {
    expect(await new LocalBundleBackend(join(HERE, "does-not-exist")).account()).toBe("unknown");
  });
});
