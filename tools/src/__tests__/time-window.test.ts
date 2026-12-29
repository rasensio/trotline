import { describe, it, expect } from "vitest";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { resolveWindow, inWindow } from "../time-window.js";
import { LocalBundleBackend } from "../backends/local-bundle.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const BUNDLE = join(HERE, "fixtures", "mini-bundle");

describe("resolveWindow / inWindow", () => {
  it("treats a date-only until as the end of that day (inclusive)", () => {
    const w = resolveWindow({ until: "2025-01-15" });
    expect(inWindow("2025-01-15T23:59:59Z", w)).toBe(true);
    expect(inWindow("2025-01-16T00:00:00Z", w)).toBe(false);
  });

  it("treats a date-only since as the start of that day", () => {
    const w = resolveWindow({ since: "2025-01-15" });
    expect(inWindow("2025-01-15T00:00:00Z", w)).toBe(true);
    expect(inWindow("2025-01-14T23:59:59Z", w)).toBe(false);
  });

  it("compares offset timestamps by instant, not by string", () => {
    // 2025-01-15T03:10:00-04:00 is 07:10Z, so a 03:30Z event is before it.
    const w = resolveWindow({ until: "2025-01-15T03:10:00-04:00" });
    expect(inWindow("2025-01-15T03:30:00Z", w)).toBe(true);
    expect(inWindow("2025-01-15T07:10:01Z", w)).toBe(false);
  });

  it("rejects an unparseable bound with a helpful message", () => {
    expect(() => resolveWindow({ since: "yesterday" })).toThrow(/Invalid since/);
  });

  it("rejects since after until", () => {
    expect(() => resolveWindow({ since: "2025-01-16", until: "2025-01-15" })).toThrow(/after/);
  });

  it("is unbounded when no window is given", () => {
    expect(inWindow("anything", resolveWindow({}))).toBe(true);
  });

  it("takes milliseconds, and no time at all (20261227-aws-normalizers/AC-8)", () => {
    const w = resolveWindow({ since: "2025-01-15", until: "2025-01-15" });
    expect(inWindow(Date.parse("2025-01-15T00:00:00Z"), w)).toBe(true);
    expect(inWindow(Date.parse("2025-01-14T23:59:59Z"), w)).toBe(false);
    expect(inWindow(Date.parse("2025-01-16T00:00:00Z"), w)).toBe(false);
    expect(inWindow(0, resolveWindow({ until: "2025-01-15" }))).toBe(true);
    expect(inWindow(undefined, resolveWindow({ since: "1900-01-01" }))).toBe(false);
    expect(inWindow(undefined, resolveWindow({ until: "2100-01-01" }))).toBe(false);
    expect(inWindow(undefined, resolveWindow({}))).toBe(true);
  });
});

describe("LocalBundleBackend time filtering", () => {
  const b = new LocalBundleBackend(BUNDLE);

  it("includes the final day when until is date-only", async () => {
    // All 8 fixture events are on 2025-01-15.
    expect((await b.searchEvents({ since: "2025-01-15", until: "2025-01-15" })).records).toHaveLength(8);
  });

  it("still excludes events outside a date-only window", async () => {
    expect((await b.searchEvents({ until: "2025-01-14" })).records).toHaveLength(0);
  });
});
