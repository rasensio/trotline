import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { LocalBundleBackend } from "../../tools/src/backends/local-bundle.js";
import type { AnswerKey } from "../types.js";

const root = resolve(__dirname, "../..");
const bundle = join(root, "evidence/demo-incident");
const key = JSON.parse(
  readFileSync(join(root, "evaluation/answer-keys/demo-incident.json"), "utf-8"),
) as AnswerKey;
const backend = new LocalBundleBackend(bundle);
const all = { limit: 1000 };

describe("demo incident", () => {
  it("is what the generator produces", () => {
    const out = mkdtempSync(join(tmpdir(), "trotline-demo-"));
    try {
      execFileSync(process.execPath, [join(root, "demo/generate.mjs"), "--out", out]);
      for (const file of readdirSync(out)) {
        expect(readFileSync(join(out, file), "utf-8"), file).toBe(readFileSync(join(bundle, file), "utf-8"));
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });

  it("contains every indicator in the answer key", () => {
    const evidence = readdirSync(bundle)
      .filter((f) => /\.jsonl?$/.test(f))
      .map((f) => readFileSync(join(bundle, f), "utf-8"))
      .join("\n");
    for (const ioc of key.expected.iocs) expect(evidence, ioc.value).toContain(ioc.value);
  });

  it("uses only reserved or private addresses", () => {
    for (const file of readdirSync(bundle).filter((f) => /\.jsonl?$/.test(f))) {
      const text = readFileSync(join(bundle, file), "utf-8").replace(/"user_?[aA]gent":\s*"[^"]*"/g, "");
      for (const [ip] of text.matchAll(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g)) {
        expect(ip, file).toMatch(/^(10\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.|0\.0\.0\.0$)/);
      }
    }
  });

  it("supports the facts in the answer key", async () => {
    const signIns = (await backend.searchEvents({ eventName: "ConsoleLogin", principal: "vendor.support", ...all }))
      .map((e) => (e.raw.responseElements as { ConsoleLogin: string }).ConsoleLogin);
    expect(signIns).toEqual([...Array(14).fill("Failure"), "Success"]);
    expect(await backend.searchS3AccessLogs({ sourceIP: "203.0.113.88", ...all })).toHaveLength(40);

    for (const eventName of ["CreateUser", "StopLogging"]) {
      const events = await backend.searchEvents({ eventName, ...all });
      expect(events.map((e) => e.errorCode), eventName).toEqual(["AccessDenied"]);
    }
  });

  it("keeps its deliberate gaps", async () => {
    expect(await backend.searchS3AccessLogs({ contains: "riverbend-finance-archive", ...all })).toEqual([]);
    expect(await backend.searchDnsQueries({ sourceIP: "10.40.9.23", ...all })).not.toEqual([]);
    expect(await backend.searchFlowLogs({ sourceIP: "10.40.9.23", ...all })).toEqual([]);
  });
});
