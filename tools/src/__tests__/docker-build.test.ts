/**
 * The Docker image compiles with only the files that its build stage copies. So no compiled file may
 * import another one: `npm run build` passes here, where every file exists, and fails in the image.
 *
 * Found by code-review F2 of 20270101-new-source-fails-tests.
 */

import { join, relative } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";
import { ROOT, read } from "./imports.js";

/** What the first stage of the Dockerfile copies from the repository. */
const copied = read("Dockerfile")
  .split(/^FROM /m)[1]
  .split("\n")
  .filter((line) => line.startsWith("COPY "))
  .flatMap((line) => line.split(/\s+/).slice(1, -1));

const { fileNames } = ts.parseJsonConfigFileContent(JSON.parse(read("tsconfig.json")), ts.sys, ROOT);

it("compiles no file that imports one which the build stage does not copy", () => {
  expect(copied).toEqual(expect.arrayContaining(["tsconfig.json", "tools", "catalog", "evaluation"]));
  expect(fileNames.length).toBeGreaterThan(0);
  const missing = fileNames.flatMap((file) =>
    ts.preProcessFile(ts.sys.readFile(file)!).importedFiles
      .filter(({ fileName }) => fileName.startsWith("."))
      .map(({ fileName }) => relative(ROOT, join(file, "..", fileName)))
      .filter((path) => !copied.some((from) => path === from || path.startsWith(`${from}/`)))
      .map((path) => `${relative(ROOT, file)} imports ${path}`),
  );
  expect(missing).toEqual([]);
});
