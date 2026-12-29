/** How records are loaded: their exact text, their IDs, and the counts of what cannot be used. */

import { afterAll, describe, expect, it } from "vitest";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CLOUDTRAIL,
  FLOW_LOGS,
  GUARDDUTY,
  RESOLVER_DNS,
  S3_ACCESS,
} from "../backends/aws-records.js";
import { loadLines, loadList, type SourceFormat } from "../backends/records.js";
import { itemTexts } from "../json-text.js";

const BROKEN = fileURLToPath(new URL("fixtures/broken-bundle", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-evidence-honesty/AC-${n}`).join(", ");

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
function newFolder(): string {
  const folder = mkdtempSync(join(tmpdir(), "evidence-loading-"));
  folders.push(folder);
  return folder;
}

/** Load a file with this content. */
function load(content: string, source: SourceFormat = CLOUDTRAIL, file = "cloudtrail-mgmt.jsonl", folder = newFolder()) {
  writeFileSync(join(folder, file), content);
  return (file === "findings.json" ? loadList : loadLines)(join(folder, file), source);
}

const event = (name: string) => `{"eventTime":"2026-08-28T12:00:00Z","eventName":"${name}"}`;
const idsOf = ({ records }: ReturnType<typeof loadLines>) => records.map((r) => r.id);

// Counted by hand in the files.
const FILES: [string, SourceFormat, { notParsed: number; unknownKind: number; noUsableTime: number }, number][] = [
  ["cloudtrail-mgmt.jsonl", CLOUDTRAIL, { notParsed: 2, unknownKind: 0, noUsableTime: 1 }, 3],
  ["cloudtrail-data.jsonl", CLOUDTRAIL, { notParsed: 1, unknownKind: 0, noUsableTime: 1 }, 2],
  ["dns-queries.jsonl", RESOLVER_DNS, { notParsed: 4, unknownKind: 0, noUsableTime: 2 }, 3],
  ["flow-logs.jsonl", FLOW_LOGS, { notParsed: 1, unknownKind: 0, noUsableTime: 3 }, 4],
  ["s3-access.jsonl", S3_ACCESS, { notParsed: 5, unknownKind: 0, noUsableTime: 2 }, 4],
  ["findings.json", GUARDDUTY, { notParsed: 5, unknownKind: 0, noUsableTime: 2 }, 4],
];
const loadBroken = (folder: string) =>
  FILES.map(([file, source]) => (file === "findings.json" ? loadList : loadLines)(join(folder, file), source));

describe("counts of records that cannot be used", () => {
  it.each(FILES)(`are right for %s (${ac(12)})`, (file, source, counts, usable) => {
    const loaded = (file === "findings.json" ? loadList : loadLines)(join(BROKEN, file), source);
    expect(loaded.counts).toEqual(counts);
    expect(loaded.records).toHaveLength(usable);
  });

  it(`leave out blank lines and a missing file (${ac(12)})`, () => {
    const none = { records: [], counts: { notParsed: 0, unknownKind: 0, noUsableTime: 0 }, scopes: [], missingFields: [] };
    expect(load("\n  \n\t\r\n")).toEqual(none);
    expect(loadLines(join(newFolder(), "cloudtrail-mgmt.jsonl"), CLOUDTRAIL)).toEqual(none);
    expect(loadList(join(newFolder(), "findings.json"), GUARDDUTY)).toEqual(none);
    expect(load("[]", GUARDDUTY, "findings.json")).toEqual(none);
  });

  it.each(["with a time", "without a time"])(`count a record of an unknown kind once, and keep the others: %s (${ac(13)})`, (kind) => {
    // This normalizer looks at the time first, so the kind shows only once there is a time.
    const timeFirst = kind === "without a time";
    const source: SourceFormat = {
      ...CLOUDTRAIL,
      normalizer: {
        convert: (original, context) => {
          const result = CLOUDTRAIL.normalizer.convert(original, context);
          const isOdd = String(original).includes("Odd");
          return isOdd && !(timeFirst && result.outcome === "unparsed") ? { outcome: "unclassified", reason: "unknown kind" } : result;
        },
      },
    };
    const odd = timeFirst ? '{"eventName":"Odd"}' : event("Odd");
    const { records, counts } = load([event("A"), odd, event("B")].join("\n"), source);
    expect(counts).toEqual({ notParsed: 0, unknownKind: 1, noUsableTime: 0 });
    expect(records.map((r) => r.open().raw.eventName)).toEqual(["A", "B"]);
  });

  it(`do not hide a normalizer that gives no event (${ac(19)})`, () => {
    const source: SourceFormat = { ...CLOUDTRAIL, normalizer: { convert: () => ({ outcome: "no-event", reason: "hunter2" }) } };
    expect(() => load(event("hunter2"), source)).toThrow(
      new Error("cloudtrail-mgmt.jsonl, line 1: the record could not be converted. This is a fault in the tool server."),
    );
  });
});

describe("the ID of a record", () => {
  it(`is short, and no two records share one (${ac(1)})`, () => {
    const ids = loadBroken(BROKEN).flatMap(idsOf);
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{32}$/);
  });

  it(`differs for the same text in one file and in two files (${ac(1)})`, () => {
    const content = [event("A"), event("A"), '{"eventName":"A"}', '{"eventName":"A"}'].join("\n");
    const ids = [...idsOf(load(content)), ...idsOf(load(content, CLOUDTRAIL, "cloudtrail-data.jsonl"))];
    expect(new Set(ids).size).toBe(8);
  });

  it(`stays the same in another folder (${ac(2)})`, () => {
    const copy = newFolder();
    cpSync(BROKEN, copy, { recursive: true });
    expect(loadBroken(copy).map(idsOf)).toEqual(loadBroken(BROKEN).map(idsOf));
  });

  it(`stays the same when records are added before and after it (${ac(2)})`, () => {
    const before = idsOf(load([event("A"), event("B"), event("A")].join("\n")));
    const after = idsOf(load(["{broken", event("C"), event("A"), event("B"), event("A"), event("A"), event("D")].join("\r\n")));
    expect(after.slice(1, 4)).toEqual(before);

    const finding = (id: string) => `{"Id":"${id}","CreatedAt":"2026-08-28T12:00:00Z"}`;
    const one = idsOf(load(`[${finding("1")}]`, GUARDDUTY, "findings.json"));
    expect(idsOf(load(`[ null,\n${finding("2")} , ${finding("1")}\n]`, GUARDDUTY, "findings.json"))[1]).toBe(one[0]);
  });

  it(`has a fixed value, so that a stored ID still works after an update (${ac(2)})`, () => {
    // printf 'cloudtrail-mgmt.jsonl\n0\n{"eventName":"A"}' | shasum -a 256
    expect(idsOf(load('{"eventName":"A"}'))).toEqual(["ad6578f7fae61c068dbfa1ed709f513d"]);
  });
});

describe("the text of a record", () => {
  it(`is the line without its line break and the white space around it (${ac(3)})`, () => {
    const odd = '{ "eventName" : "\\u0041", "big": 12345678901234567890, "n": 1.0, "n": 2 }';
    const { records } = load(`\uFEFF${event("A")}\r\n \t${odd}  \r\n`);
    expect(records.map((r) => r.original)).toEqual([event("A"), odd]);
    expect(records.map((r) => r.file)).toEqual(["cloudtrail-mgmt.jsonl", "cloudtrail-mgmt.jsonl"]);
  });

  it(`is cut out of a list at the right places (${ac(3)})`, () => {
    const items = [
      '{ "a": "],[{}\\"", "b": [1, [2, {"c": "\\\\"}]] }', "12345678901234567890", '"x, \\\\\\", y"', "[ ]", "{}", "null", "1.0e2", '"]"',
      '{"a": 1, "a": 2}',
    ];
    const list = `\n[ ${items.join(" ,\n\t")} ]\n`;
    expect(itemTexts(list)).toEqual(items);
    expect(itemTexts(list).map((text) => JSON.parse(text))).toEqual(JSON.parse(list));
    for (const empty of ["[]", " [ \n ] "]) expect(itemTexts(empty)).toEqual([]);
  });
});
