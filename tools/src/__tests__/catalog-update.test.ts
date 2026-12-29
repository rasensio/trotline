/**
 * The command that rebuilds catalog/attack.json, with a small made-up source and no network.
 *
 * Verifies:
 *   20261227-attack-catalog/AC-1, 20261227-attack-catalog/AC-2, 20261227-attack-catalog/AC-3,
 *   20261227-attack-catalog/AC-4, 20261227-attack-catalog/AC-7, 20261227-attack-catalog/AC-22
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ATTACK_SOURCE } from "../../../catalog/attack-source.js";
import { plainDescription, reduce } from "../../../catalog/reduce.js";
import { updateCatalog } from "../../../catalog/update.js";
import { read } from "./imports.js";

const ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const ac = (...numbers: number[]) => numbers.map((n) => `20261227-attack-catalog/AC-${n}`).join(", ");

type Stix = Record<string, unknown>;

// --- A made-up source -------------------------------------------------------

const page = (id: string) => `https://attack.mitre.org/techniques/${id.replace(".", "/")}`;

function technique(id: string, changes: Stix = {}): Stix {
  return {
    type: "attack-pattern",
    id: `attack-pattern--${id}`,
    name: `Name of ${id}`,
    description: `What ${id} is.\n\nMore about it.`,
    external_references: [{ source_name: "other", external_id: "X1" }, { source_name: "mitre-attack", external_id: id, url: page(id) }],
    kill_chain_phases: [{ kill_chain_name: "mitre-attack", phase_name: "persistence" }],
    ...changes,
  };
}

const tactic = (id: string, name: string, shortName: string): Stix => ({
  type: "x-mitre-tactic",
  id: `x-mitre-tactic--${id}`,
  name,
  x_mitre_shortname: shortName,
  external_references: [{ source_name: "mitre-attack", external_id: id }],
});

const link = (kind: string, from: string, to: string): Stix => ({
  type: "relationship",
  relationship_type: kind,
  source_ref: `attack-pattern--${from}`,
  target_ref: `attack-pattern--${to}`,
});

/** The parts of the source by name, so that a test can change or remove one. */
const parts = (): Record<string, Stix> => ({
  collection: { type: "x-mitre-collection", x_mitre_version: "1.0" },
  ignored: { type: "malware", name: "Not a technique" },
  persistence: tactic("TA0003", "Persistence", "persistence"),
  execution: tactic("TA0002", "Execution", "execution"),
  child: technique("T1002.001"),
  childLink: link("subtechnique-of", "T1002.001", "T1002"),
  parent: technique("T1002", {
    kill_chain_phases: ["persistence", "execution"].map((phase_name) => ({ kill_chain_name: "mitre-attack", phase_name })),
  }),
  oldest: technique("T1000", { revoked: true }),
  oldestLink: link("revoked-by", "T1000", "T1001"),
  older: technique("T1001", { revoked: true, x_mitre_deprecated: true }),
  olderLink: link("revoked-by", "T1001", "T1002.001"),
  withdrawn: technique("T1003", {
    x_mitre_deprecated: true,
    kill_chain_phases: undefined,
    description: `**Please use [B](${page("T1002.001")}) and [A](${page("T1002")}).**\n\nIt was like [C](${page("T9999")}).`,
  }),
  gone: technique("T1004", { x_mitre_deprecated: true }),
});

const bundleOf = (changes: Record<string, Stix | undefined> = {}) => ({
  type: "bundle",
  objects: Object.values({ ...parts(), ...changes }).filter((part) => part !== undefined),
});

const sourceFor = (text: string) => ({ ...ATTACK_SOURCE, version: "1.0", sha256: createHash("sha256").update(text).digest("hex") });
const REDUCE_SOURCE = sourceFor("");

// --- Tests ------------------------------------------------------------------

describe("the command", () => {
  const OLD = '{"old": true}\n';
  let root: string;
  let file: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "trotline-catalog-"));
    mkdirSync(join(root, "catalog"));
    writeFileSync(join(root, "package.json"), "{}");
    file = join(root, "catalog/attack.json");
    writeFileSync(file, OLD);
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const answering = (body: string, init?: ResponseInit) => (async () => new Response(body, init)) as typeof fetch;

  async function expectUnchanged(run: Promise<void>, message: string | RegExp): Promise<void> {
    await expect(run).rejects.toThrow(message);
    expect(readFileSync(file, "utf8")).toBe(OLD);
    expect(readdirSync(join(root, "catalog"))).toEqual(["attack.json"]);
  }

  it(`downloads the recorded address and replaces the catalog (${ac(1, 22)})`, async () => {
    const text = JSON.stringify(bundleOf());
    const asked: unknown[] = [];
    const get = (async (url: unknown) => {
      asked.push(url);
      return new Response(text);
    }) as typeof fetch;
    await updateCatalog({ root, source: sourceFor(text), get });
    expect(asked).toEqual([ATTACK_SOURCE.url]);
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(reduce(bundleOf(), sourceFor(text)));
    expect(readdirSync(join(root, "catalog"))).toEqual(["attack.json"]);
  });

  it(`writes identical files from the same source (${ac(4)})`, async () => {
    const text = JSON.stringify(bundleOf());
    const run = () => updateCatalog({ root, source: sourceFor(text), get: answering(text) });
    await run();
    const first = readFileSync(file, "utf8");
    await run();
    expect(readFileSync(file, "utf8")).toBe(first);
    expect(first.endsWith("}\n")).toBe(true);
  });

  it(`says why a download failed (${ac(2)})`, async () => {
    const failing = (async () => {
      throw new TypeError("fetch failed", { cause: new Error("getaddrinfo ENOTFOUND") });
    }) as typeof fetch;
    await expectUnchanged(updateCatalog({ root, get: failing }), "The download failed: fetch failed (getaddrinfo ENOTFOUND). The catalog was not changed.");
    await expectUnchanged(updateCatalog({ root, get: answering("no", { status: 404 }) }), "The download failed: HTTP 404. The catalog was not changed.");
  });

  it(`refuses another checksum before it reads the data (${ac(2)})`, async () => {
    const got = createHash("sha256").update("not JSON").digest("hex");
    await expectUnchanged(
      updateCatalog({ root, get: answering("not JSON") }),
      `The checksum of the download is ${got}, but ${ATTACK_SOURCE.sha256} is recorded in catalog/attack-source.ts. The catalog was not changed.`,
    );
  });

  it(`refuses data of another form (${ac(3)})`, async () => {
    for (const text of ["not JSON", JSON.stringify(bundleOf({ childLink: undefined }))]) {
      await expectUnchanged(
        updateCatalog({ root, source: sourceFor(text), get: answering(text) }),
        /^The source data does not have the expected form: .+\. The catalog was not changed\.$/,
      );
    }
  });

  it(`leaves no file behind when it cannot write (${ac(2)})`, async () => {
    const text = JSON.stringify(bundleOf());
    // A folder with a file in it cannot be replaced by a file.
    rmSync(file);
    mkdirSync(join(file, "in-the-way"), { recursive: true });
    await expect(updateCatalog({ root, source: sourceFor(text), get: answering(text) })).rejects.toThrow("catalog/attack.json could not be written");
    expect(readdirSync(join(root, "catalog"))).toEqual(["attack.json"]);
  });

  it("stops a download that is too large (code-review F2, 20261227-attack-catalog)", async () => {
    const megabyte = new Uint8Array(1024 * 1024);
    let left = 201;
    const body = new ReadableStream({ pull: (stream) => (left-- > 0 ? stream.enqueue(megabyte) : stream.close()) });
    await expectUnchanged(
      updateCatalog({ root, get: (async () => new Response(body)) as typeof fetch }),
      "The download failed: it is larger than 200 MB. The catalog was not changed.",
    );
  });

  it("stops in dist, which has a folder catalog too (code-review F3, 20261227-attack-catalog)", async () => {
    const text = JSON.stringify(bundleOf());
    rmSync(join(root, "package.json"));
    await expectUnchanged(updateCatalog({ root, source: sourceFor(text), get: answering(text) }), "Run this from the repository root.");
  });

  it("stops outside the repository", async () => {
    rmSync(join(root, "catalog"), { recursive: true });
    await expect(updateCatalog({ root, get: answering("") })).rejects.toThrow("Run this from the repository root.");
  });

  it(`has its version, address and checksum recorded (${ac(1)})`, () => {
    expect(ATTACK_SOURCE.version).toBe("20.2");
    expect(ATTACK_SOURCE.url).toBe("https://raw.githubusercontent.com/mitre-attack/attack-stix-data/v20.2/enterprise-attack/enterprise-attack-20.2.json");
    expect(ATTACK_SOURCE.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.parse(read("package.json")).scripts["catalog:update"]).toBe("npm run build && node dist/catalog/update.js");
  });

  it(`leaves nothing that git would take (${ac(7)})`, () => {
    const names = ["enterprise-attack-20.2.json", "catalog/enterprise-attack.json", "catalog/attack.json.tmp"];
    const { stdout } = spawnSync("git", ["check-ignore", "--no-index", ...names, "catalog/attack.json"], { cwd: ROOT, encoding: "utf8" });
    expect(stdout.trim().split("\n")).toEqual(names);
  });
});

describe("the reduced data", () => {
  it("has each group sorted by ID, and the replacement that is active today", () => {
    expect(reduce(bundleOf(), REDUCE_SOURCE)).toEqual({
      source: { name: ATTACK_SOURCE.name, version: "1.0", url: ATTACK_SOURCE.url, sha256: REDUCE_SOURCE.sha256 },
      copyright: ATTACK_SOURCE.copyright,
      licenseFile: "catalog/ATTACK-LICENSE.txt",
      tactics: [
        { id: "TA0002", name: "Execution", shortName: "execution" },
        { id: "TA0003", name: "Persistence", shortName: "persistence" },
      ],
      techniques: [
        { id: "T1002", name: "Name of T1002", tactics: ["TA0002", "TA0003"], parentId: null, url: page("T1002"), description: "What T1002 is." },
        { id: "T1002.001", name: "Name of T1002.001", tactics: ["TA0003"], parentId: "T1002", url: page("T1002.001"), description: "What T1002.001 is." },
      ],
      revoked: [
        { id: "T1000", name: "Name of T1000", replacedBy: "T1002.001" },
        { id: "T1001", name: "Name of T1001", replacedBy: "T1002.001" },
      ],
      deprecated: [
        { id: "T1003", name: "Name of T1003", suggestions: ["T1002", "T1002.001"] },
        { id: "T1004", name: "Name of T1004", suggestions: [] },
      ],
    });
  });

  it(`does not depend on the order of the source (${ac(4)})`, () => {
    const { objects } = bundleOf();
    expect(reduce({ objects: [...objects].reverse() }, REDUCE_SOURCE)).toEqual(reduce({ objects }, REDUCE_SOURCE));
  });

  const phase = (name: string) => ({ kill_chain_phases: [{ kill_chain_name: "mitre-attack", phase_name: name }] });
  const reference = (changes: Stix) => ({ external_references: [{ source_name: "mitre-attack", external_id: "T1002", url: page("T1002"), ...changes }] });
  const problems: [string, Record<string, Stix | undefined>, string][] = [
    ["another version", { collection: { type: "x-mitre-collection", x_mitre_version: "2.0" } }, "it is version 2.0, not 1.0"],
    ["no version", { collection: undefined }, "it is version unknown, not 1.0"],
    ["a technique without an ID", { parent: technique("T1002", { external_references: [] }) }, "attack-pattern--T1002 has no ATT&CK ID"],
    ["an ID of another form", { parent: technique("T1002", reference({ external_id: "T1002.1" })) }, "attack-pattern--T1002 has no ATT&CK ID"],
    ["a technique without a name", { parent: technique("T1002", { name: "" }) }, "T1002 has no name"],
    ["an ID that is there twice", { again: technique("T1002", { id: "attack-pattern--again" }) }, "T1002 is there more than once"],
    ["a technique without a tactic", { parent: technique("T1002", { kill_chain_phases: undefined }) }, "T1002 has no tactic"],
    ["an unknown tactic", { parent: technique("T1002", phase("impact")) }, "T1002 has the tactic impact, which is not in the data"],
    ["no official page", { parent: technique("T1002", reference({ url: "https://example.com/" })) }, "T1002 has no official page"],
    ["no description", { parent: technique("T1002", { description: "(Citation: A)" }) }, "T1002 has no description"],
    ["a sub-technique without a parent", { childLink: undefined }, "T1002.001 does not have one active parent"],
    ["a parent that is not in the data", { childLink: link("subtechnique-of", "T1002.001", "T9999") }, "T1002.001 does not have one active parent"],
    ["a parent that is not active", { childLink: link("subtechnique-of", "T1002.001", "T1003") }, "T1002.001 does not have one active parent"],
    ["a revoked technique without a replacement", { oldestLink: undefined }, "T1000 is revoked and does not have one replacement"],
    ["two replacements", { second: link("revoked-by", "T1000", "T1002") }, "T1000 is revoked and does not have one replacement"],
    ["replacements that form a loop", { olderLink: link("revoked-by", "T1001", "T1000") }, "the replacements of T1000 form a loop"],
    ["a replacement that is deprecated", { olderLink: link("revoked-by", "T1001", "T1003") }, "T1000 is replaced by T1003, which is not active"],
    ["an unknown suggestion", { gone: technique("T1004", { x_mitre_deprecated: true, description: `Use [D](${page("T9999")}).` }) }, "T1004 suggests T9999, which is not in the data"],
  ];
  it.each(problems)(`is not made from %s (${ac(3)})`, (_, changes, message) => {
    expect(() => reduce(bundleOf(changes), REDUCE_SOURCE)).toThrow(message);
  });

  it.each([null, 1, {}, { objects: {} }])(`is not made from %j (${ac(3)})`, (bundle) => {
    expect(() => reduce(bundle, REDUCE_SOURCE)).toThrow("it has no list of objects");
  });
});

describe("a description (20261227-attack-catalog/AC-6)", () => {
  it.each([
    ["Uses [WMI](https://attack.mitre.org/techniques/T1047) here.(Citation: A 1-3) (Citation: B)", "Uses WMI here."],
    ["Runs <code>/etc/profile</code>,<br> `x` and **y**.", "Runs /etc/profile, x and y."],
    ["Reads `/proc/<PID>/maps` or &lt;name&gt; &amp; more.", "Reads /proc/<PID>/maps or <name> & more."],
    ["\n  Two  blanks. \n\nNot this.", "Two blanks."],
  ])("of %j is plain text", (text, plain) => {
    expect(plainDescription(text)).toBe(plain);
  });
});
