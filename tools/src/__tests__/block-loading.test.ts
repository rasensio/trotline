/** Log files are read in blocks. These tests use blocks of a few bytes in place of large files. */

import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import * as fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CLOUDTRAIL } from "../backends/aws-records.js";
import { loadLines, type LoadedFile } from "../backends/records.js";
import { SOURCES } from "../backends/sources.js";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-offline-safety-and-scale/AC-${n}`).join(", ");

const folder = fs.mkdtempSync(join(tmpdir(), "block-loading-"));
afterAll(() => fs.rmSync(folder, { recursive: true, force: true }));
afterEach(() => vi.restoreAllMocks());

const path = join(folder, "cloudtrail-mgmt.jsonl");
const load = (content: string | Buffer, blockSize?: number) => {
  fs.writeFileSync(path, content);
  return loadLines(path, CLOUDTRAIL, undefined, blockSize);
};
const summary = ({ records, counts }: LoadedFile) => ({
  counts, records: records.map((r) => [r.id, r.original, r.timeText, r.values, r.open().raw]),
});
const event = (name: string) => JSON.stringify({ eventTime: "2026-08-28T12:00:00Z", eventName: name });

/** Calls this with the length of every text that is made from bytes. */
function watchTexts(onText: (length: number) => void): void {
  const real = Buffer.prototype.toString;
  const watched = function (this: Buffer, encoding?: BufferEncoding, start = 0, end = this.length): string {
    onText(end - start);
    return real.call(this, encoding, start, end);
  };
  vi.spyOn(Buffer.prototype, "toString").mockImplementation(watched as () => string);
}

describe("a log file that is read in blocks", () => {
  // Characters of one to four bytes, a line longer than the others, blank lines and a broken one.
  const lines = [event("a"), event("é€😀".repeat(5)), "", "{broken", event("x".repeat(200)), "  ", event("a"), event("ü")];

  it.each([["ends without a line break", lines.join("\n")], ["ends with one", `${lines.join("\n")}\n`], ["has Windows line breaks", lines.join("\r\n")], ["starts with a byte order mark", `\uFEFF${lines.join("\n")}`]])(
    `gives the same records for every block size when it %s (${ac(15)})`,
    (_what, content) => {
      const whole = summary(load(content));
      expect(whole.records.map(([, original]) => original)).toEqual(lines.filter((line) => line.startsWith("{\"")));
      expect(whole.counts).toEqual({ notParsed: 1, unknownKind: 0, noUsableTime: 0 });
      const size = Buffer.byteLength(content);
      // Every size up to 64 puts a cut at each byte of a character and of a line.
      for (const blockSize of [...Array.from({ length: 64 }, (_, i) => i + 1), size - 1, size, size + 1]) {
        expect(summary(load(content, blockSize)), `blocks of ${blockSize}`).toEqual(whole);
      }
    },
  );

  it(`names the line of a fault, counted over all blocks (${ac(15)})`, () => {
    fs.writeFileSync(path, [event("a"), "", event("b"), event("bad")].join("\n"));
    const source = {
      ...CLOUDTRAIL,
      normalizer: { convert: (...args: Parameters<typeof CLOUDTRAIL.normalizer.convert>) => {
        if (String(args[0]).includes("bad")) throw new Error("bad");
        return CLOUDTRAIL.normalizer.convert(...args);
      } },
    };
    for (const blockSize of [1, 10, 1000]) expect(() => loadLines(path, source, undefined, blockSize)).toThrow("cloudtrail-mgmt.jsonl, line 4: ");
  });

  it(`gives the same records in every bundle (${ac(15, 18)})`, () => {
    for (const bundle of ["evidence/sample-incident", "evidence/demo-incident", "tools/src/__tests__/fixtures/broken-bundle"]) {
      for (const { fixedFiles, format } of [SOURCES.cloudTrail, SOURCES.dns, SOURCES.flowLogs, SOURCES.s3Access]) {
        for (const file of fixedFiles) {
          const at = join(ROOT, bundle, file);
          const ids = (blockSize?: number) => loadLines(at, format, undefined, blockSize).records.map((r) => r.id);
          expect(ids(1000), at).toEqual(ids());
        }
      }
    }
  });

  it(`never becomes one text (${ac(15)})`, () => {
    let longest = 0;
    watchTexts((length) => (longest = Math.max(longest, length)));
    const { records } = load(Array.from({ length: 100 }, (_, i) => event(`e${i}`)).join("\n"), 256);
    expect(records).toHaveLength(100);
    expect(longest).toBe(event("e10").length);
  });

  it(`counts a line that is longer than the longest text as not parsed, and keeps the others (${ac(15)})`, () => {
    watchTexts((length) => {
      if (length > 150) throw new Error("Cannot create a string longer than 0x1fffffe8 characters");
    });
    const { records, counts } = load([event("a"), event("x".repeat(200)), event("b")].join("\n"), 16);
    expect(counts.notParsed).toBe(1);
    expect(records.map((r) => r.values.operation)).toEqual(["a", "b"]);
  });
});
