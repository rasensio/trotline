import { afterAll, describe, expect, it } from "vitest";
import { connect } from "../../../evaluation/reference-results.js";
import { EVENT_CLASSES } from "../event-classes.js";

const client = await connect("sample-incident");
const { tools } = await client.listTools();
afterAll(() => client.close());

/** Arguments that each tool needs. */
const NEEDED: Record<string, Record<string, unknown>> = {
  evidence_aggregate: { mode: "region" },
  get_original: { id: "x" },
  inventory_search: { type: "user" },
};

// 20261227-compact-results/AC-19
describe("an argument that a tool does not know", () => {
  // 20261227-neutral-tools/AC-3
  it.each(tools.map(({ name }) => name))("is refused by %s, and named", async (name) => {
    const known = await client.callTool({ name, arguments: NEEDED[name] ?? {} });
    expect(known.isError).toBeFalsy();
    const { isError, content } = await client.callTool({ name, arguments: { ...NEEDED[name], noSuchFilter: "x" } });
    expect(isError).toBe(true);
    expect(JSON.stringify(content)).toContain("noSuchFilter");
  });

  // 20261227-neutral-tools/AC-3
  it("is excluded by the schema that a client sees", () => {
    expect(tools).toHaveLength(10);
    for (const { name, inputSchema } of tools) expect(inputSchema.additionalProperties, name).toBe(false);
  });
});

describe("the list of classes", () => {
  // code-review F1 of 20261227-neutral-tools
  it.each(["evidence_search", "evidence_aggregate"])("can name each class once in %s, and is refused when it is longer", async (name) => {
    const ask = (classes: string[]) => client.callTool({ name, arguments: { ...NEEDED[name], classes } });
    expect((await ask([...EVENT_CLASSES])).isError).toBeFalsy();
    expect((await ask([...EVENT_CLASSES, "sign-in"])).isError).toBe(true);
  });
});

describe("the tools", () => {
  // 20261227-neutral-tools/AC-1
  it("answer the old names with an error, because there are no aliases", async () => {
    for (const name of ["query_state", "s3_access_search"]) {
      const { isError, content } = await client.callTool({ name, arguments: {} });
      expect(isError, name).toBe(true);
      expect(JSON.stringify(content)).toContain("not found");
    }
  });
});

describe("the old names of filters and grouping modes", () => {
  // 20261227-neutral-tools/AC-3
  it.each(["principal", "eventName", "eventSource"])("are refused: %s", async (old) => {
    for (const [name, args] of [["evidence_search", {}], ["evidence_aggregate", { mode: "actor" }]] as const) {
      const { isError, content } = await client.callTool({ name, arguments: { ...args, [old]: "x" } });
      expect(isError, name).toBe(true);
      expect(JSON.stringify(content)).toContain(old);
    }
    expect((await client.callTool({ name: "evidence_aggregate", arguments: { mode: old } })).isError).toBe(true);
  });
});
