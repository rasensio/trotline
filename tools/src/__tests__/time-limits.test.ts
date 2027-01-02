/** No test or setup function has a shorter time limit than the common one in vitest.config.ts. */

import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { ROOT } from "./compiled-server.js";
import { read } from "./imports.js";
import { shortLimits, testFiles, type CommonLimits } from "./time-limits.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261229-no-short-test-limits/AC-${n}`).join(", ");
const COMMON: CommonLimits = { testTimeout: 120_000, hookTimeout: 90_000 };
const IMPORT = `import { afterAll, afterEach, beforeAll, beforeEach, describe, it, suite, test, vi, vitest } from "vitest";\n`;

/** Checks a planted file. Its text starts on line 2, after the import. */
const check = (text: string, common = COMMON, imports = IMPORT) => shortLimits(new Map([["planted.test.ts", imports + text]]), common);
const short = (line: number, ms: number, kind: keyof CommonLimits = "testTimeout") =>
  `planted.test.ts:${line}: ${ms} ms is below the ${kind} of ${COMMON[kind]} ms`;

// Verifies 20261229-no-short-test-limits/AC-1, 20261229-no-short-test-limits/AC-2, 20261229-no-short-test-limits/AC-3, 20261229-no-short-test-limits/AC-4.

it(`no test file of the repository has a limit below the common one (${ac(2)})`, async () => {
  // Loaded by path: the Docker build compiles this file without the Vitest configuration.
  const { default: config } = await import(pathToFileURL(join(ROOT, "vitest.config.ts")).href);
  const files = new Map(testFiles(config.test.include, config.test.exclude).map((path) => [path, read(path)]));
  expect(shortLimits(files, config.test)).toEqual([]);
});

describe(`a limit below the common one is reported with its file and line (${ac(1)})`, () => {
  /** Each way to give a limit. LIMIT stands for the number or the constant. */
  const WAYS: [string, string, keyof CommonLimits][] = [
    ["after the function of it", `it("a", () => {}, LIMIT);`, "testTimeout"],
    ["after the function of test", `test("a", async () => {}, LIMIT);`, "testTimeout"],
    ["after the function of a describe", `describe("a", () => {}, LIMIT);`, "testTimeout"],
    ["after the function of describe.each", `describe.each([1])("a", () => {}, LIMIT);`, "testTimeout"],
    ["after the function of an extended beforeEach", `const mine = test.extend({ a: 1 }); mine.beforeEach(() => {}, LIMIT);`, "hookTimeout"],
    ["after the function of it.only", `it.only("a", () => {}, LIMIT);`, "testTimeout"],
    ["after the function of it.each", `it.each([[1], [2]])("a %s", () => {}, LIMIT);`, "testTimeout"],
    ["after the function of it.each with types", `it.each<[number]>([[1]])("a %s", () => {}, LIMIT);`, "testTimeout"],
    ["after the function of it.each with a template", "it.each`a\n${1}`(\"a\", () => {}, LIMIT);", "testTimeout"],
    ["after the function of it.for", `it.for([1])("a", () => {}, LIMIT);`, "testTimeout"],
    ["after the function of it.skipIf", `it.skipIf(false)("a", () => {}, LIMIT);`, "testTimeout"],
    ["after the function of it.concurrent.each", `it.concurrent.each([1])("a", () => {}, LIMIT);`, "testTimeout"],
    ["after the function of an extended test", `const mine = it.extend({ a: 1 }); mine("a", () => {}, LIMIT);`, "testTimeout"],
    ["in the options of a test", `it("a", { timeout: LIMIT }, () => {});`, "testTimeout"],
    ["in the options of it.each", `it.each([1])("a", { retry: 1, timeout: LIMIT }, () => {});`, "testTimeout"],
    ["in the options of a describe", `describe("a", { timeout: LIMIT }, () => {});`, "testTimeout"],
    ["in the options of a suite", `suite("a", { "timeout": LIMIT }, () => {});`, "testTimeout"],
    ["in options that are a constant", `const OPTIONS = { timeout: LIMIT }; it("a", OPTIONS, () => {});`, "testTimeout"],
    ["after the function of beforeAll", `beforeAll(() => {}, LIMIT);`, "hookTimeout"],
    ["after the function of beforeEach", `beforeEach(() => {}, LIMIT);`, "hookTimeout"],
    ["after the function of afterAll", `afterAll(() => {}, LIMIT);`, "hookTimeout"],
    ["after the function of afterEach", `afterEach(() => {}, LIMIT);`, "hookTimeout"],
    ["after the function of it.beforeEach", `it.beforeEach(() => {}, LIMIT);`, "hookTimeout"],
    ["for tests in vi.setConfig", `vi.setConfig({ testTimeout: LIMIT });`, "testTimeout"],
    ["for setup in vi.setConfig", `vi.setConfig({ hookTimeout: LIMIT });`, "hookTimeout"],
    ["for tests in vitest.setConfig", `vitest.setConfig({ testTimeout: LIMIT });`, "testTimeout"],
  ];

  it.each(WAYS)("%s", (_name, text, kind) => {
    const line = (IMPORT + text).split("\n").findIndex((part) => part.includes("LIMIT")) + 1;
    expect(check(text.replace("LIMIT", "30_000"))).toEqual([short(line, 30_000, kind)]);
    expect(check(`const SHORT_MS = 30_000;\n${text.replace("LIMIT", "SHORT_MS")}`)).toEqual([short(line + 1, 30_000, kind)]);
  });

  it.each([
    ["a product", `it("a", () => {}, 30 * 1000);`, 2],
    ["a constant from another one", `const SECOND = 1000;\nconst SHORT = 31 * SECOND - SECOND;\nit("a", () => {}, SHORT);`, 4],
    ["a property of a constant", `const LIMITS = { short: 60_000 / 2 } as const;\nit("a", () => {}, LIMITS.short);`, 3],
    ["an option with the name of its constant", `const timeout = 30_000;\nit("a", { timeout }, () => {});`, 3],
    ["a constant that hides a longer one", `const LIMIT = 120_000;\ndescribe("a", () => {\n  const LIMIT = 30_000;\n  it("b", () => {}, LIMIT);\n});`, 5],
  ])("%s", (_name, text, line) => {
    expect(check(text)).toEqual([short(line, 30_000)]);
  });

  it.each([
    ["another name", `import { it as check } from "vitest";\n`, `check("a", () => {}, 30_000);`],
    ["the whole module", `import * as v from "vitest";\n`, `v.it.only("a", () => {}, 30_000);`],
  ])("in a test that is imported as %s", (_name, imports, text) => {
    expect(check(text, COMMON, imports)).toEqual([short(2, 30_000)]);
  });

  it("for each limit of each file", () => {
    const files = new Map([
      ["one.test.ts", `${IMPORT}beforeAll(() => {}, 10_000);\nit("a", () => {}, 20_000);\nit("b", () => {});\n`],
      ["two.test.ts", `${IMPORT}\nit("a", () => {\n  run();\n},\n30_000);\n`],
    ]);
    expect(shortLimits(files, COMMON)).toEqual([
      "one.test.ts:2: 10000 ms is below the hookTimeout of 90000 ms",
      "one.test.ts:3: 20000 ms is below the testTimeout of 120000 ms",
      "two.test.ts:6: 30000 ms is below the testTimeout of 120000 ms",
    ]);
  });
});

describe("nothing is reported for", () => {
  it.each([
    ["the limit of a program that a test starts", `const RUN_LIMIT_MS = 30_000;\nit("a", () => { spawnSync("x", [], { timeout: RUN_LIMIT_MS }); });`],
    ["a limit inside vi.waitFor", `it("a", async () => { await vi.waitFor(() => {}, 5_000); await vi.waitFor(() => {}, { timeout: 5_000 }); });`],
    ["a test in text that a test writes", "it(\"a\", () => { writeFileSync(\"b.test.ts\", `it(\"b\", () => {}, 1_000); vi.setConfig({ testTimeout: 5 });`); });"],
    ["the data of it.each", `it.each([[1, 2]])("a", () => {});\nit.each([1], 5)("a", () => {});\ndescribe.each([{ timeout: 5 }])("a", () => {});`],
    ["a function of the file with the name of a test", `{ const it = (_a: string, _b: () => void, _c: number) => {}; it("a", () => {}, 5); }`],
    ["a mock", `const mock = vi.fn(); mock("a", 5); vi.advanceTimersByTime(5);`],
  ])(`%s (${ac(3)})`, (_name, text) => {
    expect(check(text)).toEqual([]);
  });

  it(`a function that is not from Vitest (${ac(3)})`, () => {
    expect(check(`it("a", () => {}, 5);`, COMMON, `import { it } from "./other.js";\n`)).toEqual([]);
  });

  it.each([
    ["an equal limit", `it("a", () => {}, 120_000);\nbeforeAll(() => {}, 90_000);`],
    ["a longer limit", `it("a", { timeout: 120_001 }, () => {});\nbeforeAll(() => {}, 90_001);`],
    ["a limit of 0", `it("a", () => {}, 0);\nbeforeAll(() => {}, 0);\nvi.setConfig({ testTimeout: 0, hookTimeout: 0 });`],
  ])(`%s (${ac(4)})`, (_name, text) => {
    expect(check(text)).toEqual([]);
  });
});

// Found by code-review F3 of 20261229-no-short-test-limits.
it.each(["testTimeout", "hookTimeout"])(`fails when the configuration has no %s (${ac(4)})`, (kind) => {
  expect(() => check("", { ...COMMON, [kind]: undefined })).toThrow(`${kind} is not a number above 0`);
  expect(() => check("", { ...COMMON, [kind]: 0 })).toThrow(`${kind} is not a number above 0`);
});

it(`compares with the common limits that it is given (${ac(4)})`, () => {
  const text = `it("a", () => {}, 50_000);\nbeforeAll(() => {}, 50_000);`;
  const test = "planted.test.ts:2: 50000 ms is below the testTimeout of 60000 ms";
  const setup = "planted.test.ts:3: 50000 ms is below the hookTimeout of 60000 ms";
  expect(check(text, { testTimeout: 60_000, hookTimeout: 60_000 })).toEqual([test, setup]);
  expect(check(text, { testTimeout: 60_000, hookTimeout: 40_000 })).toEqual([test]);
  expect(check(text, { testTimeout: 40_000, hookTimeout: 60_000 })).toEqual([setup]);
  expect(check(text, { testTimeout: 40_000, hookTimeout: 40_000 })).toEqual([]);
});

it(`fails for a pattern that finds no test file (${ac(2)})`, () => {
  expect(testFiles(["tools/src/__tests__/time-limits.test.ts"])).toEqual(["tools/src/__tests__/time-limits.test.ts"]);
  expect(testFiles(["tools/src/__tests__/time-limits.test.ts"], ["tools/src/__tests__/**"])).toEqual([]);
  expect(testFiles(["tools/src/__tests__/time-limits.test.ts"], ["**/node_modules/**", "tools/src/__tests__/fixtures/**"])).toHaveLength(1);
  expect(() => testFiles(["tools/src/**/*.test.ts", "nowhere/**/*.test.ts"])).toThrow("no test file matches nowhere/**/*.test.ts");
});
