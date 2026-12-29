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
    const signIns = ((await backend.searchEvents({ operation: "ConsoleLogin", actor: "vendor.support", ...all })).records)
      .map((e) => e.signInResult);
    expect(signIns).toEqual([...Array(14).fill("failed"), "succeeded"]);
    expect((await backend.searchS3AccessLogs({ sourceIP: "203.0.113.88", ...all })).records).toHaveLength(40);

    for (const operation of ["CreateUser", "StopLogging"]) {
      const events = (await backend.searchEvents({ operation, ...all })).records;
      expect(events.map((e) => e.errorCode), operation).toEqual(["AccessDenied"]);
    }
  });

  it("shows every failed event with `errorsOnly`, including failed sign-ins (20261227-compact-results/AC-4, 20261228-failed-sign-ins-in-errors-only/AC-1, 20261228-failed-sign-ins-in-errors-only/AC-9)", async () => {
    const events = (await backend.searchEvents({ errorsOnly: true, ...all })).records;
    expect(events).toHaveLength(21);
    expect(events.filter((e) => e.errorCode !== null)).toHaveLength(5);

    const signIns = events.filter((e) => e.errorCode === null);
    expect(signIns).toHaveLength(16);
    for (const { operation, signInResult } of signIns) expect([operation, signInResult]).toEqual(["ConsoleLogin", "failed"]);
    const by = (name: string) => signIns.filter((e) => e.actor!.includes(name)).length;
    expect([by("vendor.support"), by("sam.okafor")]).toEqual([14, 2]);

    const counts: Record<string, number> = {};
    for (const { operation } of events) counts[operation!] = (counts[operation!] ?? 0) + 1;
    const buckets = await backend.aggregateEvents("operation", { errorsOnly: true, ...all }, () => "inScope");
    expect(Object.fromEntries(buckets.map((b) => [b.key, b.count]))).toEqual(counts);
  });

  it("keeps its deliberate gaps", async () => {
    expect((await backend.searchS3AccessLogs({ contains: "riverbend-finance-archive", ...all })).records).toEqual([]);
    expect((await backend.searchDnsQueries({ sourceIP: "10.40.9.23", ...all })).records).not.toEqual([]);
    expect((await backend.searchFlowLogs({ sourceIP: "10.40.9.23", ...all })).records).toEqual([]);
  });
});
