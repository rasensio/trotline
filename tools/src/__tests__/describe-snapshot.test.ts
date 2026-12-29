/**
 * What the local bundle says about the resource snapshot.
 *
 * Verifies:
 * 20261227-list-sources/AC-7, 20261227-list-sources/AC-9, 20261227-list-sources/AC-10, 20261227-list-sources/AC-11
 * 20261227-list-sources/AC-21
 */

import { afterAll, describe, expect, it } from "vitest";
import { chmodSync, mkdirSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { KIND_OF, LocalBundleBackend } from "../backends/local-bundle.js";
import { RESOURCE_TYPES } from "../types.js";
import { writeEvidence } from "./scope-evidence.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-list-sources/AC-${n}`).join(", ");
const FILE = "account-state.json";

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const folderWith = (files: Record<string, string>): string => {
  const folder = writeEvidence(files);
  folders.push(folder);
  return folder;
};
const inFolder = (folder: string) => new LocalBundleBackend(folder).describeSource("accountState");
const of = (snapshot: unknown) => inFolder(folderWith({ [FILE]: JSON.stringify(snapshot) }));
const failed = (reason: string) => ({ state: "failed", reason });

describe("the description of the snapshot", () => {
  it(`has the number of records of each type that is there (${ac(7)})`, async () => {
    expect(await of({ "s3-buckets": [{ id: "a" }, { id: "b" }], "iam-users": { bob: {}, eve: {}, kim: {} }, "iam-roles": [], "ec2-instances": null })).toEqual({
      state: "read",
      scopes: [{ scope: "unknown", records: 5 }],
      content: {
        kind: "snapshot", records: 5, unknownKind: 0,
        types: [{ type: "user", records: 3 }, { type: "role", records: 0 }, { type: "data-store", records: 2 }],
      },
    });
  });

  it(`counts what inventory_search returns (${ac(7)})`, async () => {
    for (const bundle of ["sample-incident", "demo-incident"]) {
      const backend = new LocalBundleBackend(`evidence/${bundle}`);
      const description = await backend.describeSource("accountState");
      if (description.state !== "read" || description.content.kind !== "snapshot") throw new Error("not read");
      const counts = await Promise.all(RESOURCE_TYPES.map(async (type) => ({ type, records: (await backend.queryState(type)).length })));
      expect(description.content.types).toEqual(counts.filter(({ records }) => records > 0));
    }
  });

  it(`counts items under keys that are not known, and never names the keys (${ac(10)})`, async () => {
    const description = await of({ hunter2: [1, {}], "gcp-things": { a: 1 }, version: 3, nothing: null });
    expect(description).toEqual({ state: "read", scopes: [], content: { kind: "snapshot", records: 0, types: [], unknownKind: 3 } });
  });

  it.each([{}, { "iam-users": [] }, { "iam-users": {}, "iam-roles": [] }])(`has no record in %j (${ac(10)})`, async (snapshot) => {
    expect(await of(snapshot)).toMatchObject({ state: "read", scopes: [], content: { records: 0, unknownKind: 0 } });
  });

  it(`says that an absent file is absent (${ac(9)})`, async () => {
    expect(await inFolder(folderWith({}))).toEqual({ state: "absent", absentFiles: [FILE] });
  });

  it(`stays as it was at loading (${ac(9)})`, async () => {
    const folder = folderWith({ [FILE]: '{"iam-users":[{}]}' });
    const backend = new LocalBundleBackend(folder);
    const before = await backend.describeSource("accountState");
    rmSync(join(folder, FILE));
    expect(await backend.describeSource("accountState")).toEqual(before);
  });
});

describe("a snapshot that cannot be loaded", () => {
  it.each(["null", "[]", "[{}]", "3", '"hunter2"', "true"])(`failed when it is %s, and not an object (${ac(11)})`, async (written) => {
    expect(await inFolder(folderWith({ [FILE]: written }))).toEqual(failed("account-state.json is not a JSON object."));
  });

  it(`failed when it is not JSON (${ac(11)})`, async () => {
    for (const written of ["", '{"hunter2": '] ) expect(await inFolder(folderWith({ [FILE]: written }))).toEqual(failed("account-state.json is not valid JSON."));
  });

  it.each(Object.values(KIND_OF))(`failed when %s is not what it has to be (${ac(11)})`, async (key) => {
    for (const value of ["hunter2", 3, 0, true, false, ""]) {
      expect(await of({ [key]: value }), JSON.stringify(value)).toEqual(failed(`account-state.json: "${key}" is neither a list nor an object.`));
    }
    for (const item of ["hunter2", 3, null, ["x"]]) {
      for (const value of [[{}, item], { a: {}, b: item }]) {
        expect(await of({ [key]: value }), JSON.stringify(value)).toEqual(failed(`account-state.json: an item of "${key}" is not an object.`));
      }
    }
  });

  it(`failed when its file cannot be opened (${ac(11)})`, async () => {
    const isFolder = folderWith({});
    mkdirSync(join(isFolder, FILE));
    expect(await inFolder(isFolder)).toEqual(failed("account-state.json could not be opened or read (EISDIR)."));

    const isLink = folderWith({});
    symlinkSync(join(isLink, "gone"), join(isLink, FILE));
    const backend = new LocalBundleBackend(isLink);
    // Unchanged: the inventory has no records then (20261227-list-sources/AC-21).
    expect(await backend.queryState("user")).toEqual([]);
    expect(await backend.describeSource("accountState")).toEqual(failed("account-state.json could not be opened or read (ENOENT)."));
  });

  it.skipIf(process.getuid?.() === 0)(`failed when nobody may read it (${ac(11)})`, async () => {
    const folder = folderWith({ [FILE]: "{}" });
    chmodSync(join(folder, FILE), 0o000);
    expect(await inFolder(folder)).toEqual(failed("account-state.json could not be opened or read (EACCES)."));
  });
});
