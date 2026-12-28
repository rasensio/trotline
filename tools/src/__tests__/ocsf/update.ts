/**
 * Rewrites the OCSF schema copy and the event types (npm run ocsf:update -- <folder>).
 * See third_party/ocsf/README.md for when and how to use it.
 */

import { execFileSync } from "node:child_process";
import { existsSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { OCSF_VERSION } from "../../ocsf/version.js";
import { buildSchema } from "./build-schema.js";
import { generateTypes } from "./generate-types.js";

/** Relative to the root of this repository. */
const SCHEMA_FILE = "third_party/ocsf/schema.json";
const TYPES_FILE = "tools/src/ocsf/types.ts";

/** The commit of a git checkout that has no changes of its own. */
function commitOf(folder: string): string {
  const git = (...args: string[]) =>
    execFileSync("git", ["-C", folder, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  let top: string;
  try {
    top = git("rev-parse", "--show-toplevel");
  } catch {
    throw new Error(`${folder} is not a git checkout.`);
  }
  // A plain folder inside another repository would otherwise pass as that repository.
  if (realpathSync(top) !== realpathSync(folder)) throw new Error(`${folder} is not the top folder of a git checkout.`);
  if (git("status", "--porcelain")) throw new Error(`${folder} has changes that are not committed.`);
  return git("rev-parse", "HEAD");
}

/** Read the OCSF source in `folder` and write both files under `root`, or throw and write nothing. */
export function updateOcsf(folder: string, root = "."): void {
  if (!existsSync(join(root, "third_party/ocsf"))) {
    throw new Error("third_party/ocsf not found. Run this from the repository root.");
  }
  const schema = buildSchema(folder, commitOf(folder));
  if (schema.version !== OCSF_VERSION) {
    throw new Error(`${folder} holds OCSF ${schema.version}, but tools/src/ocsf/version.ts says ${OCSF_VERSION}.`);
  }
  const types = generateTypes(schema);
  writeFileSync(join(root, SCHEMA_FILE), `${JSON.stringify(schema, null, 2)}\n`);
  writeFileSync(join(root, TYPES_FILE), types);
}

// Run only when invoked directly.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [folder, ...rest] = process.argv.slice(2);
  try {
    if (!folder || rest.length) throw new Error("Usage: npm run ocsf:update -- <folder with the OCSF source>");
    updateOcsf(folder);
    console.log(`Wrote ${SCHEMA_FILE} and ${TYPES_FILE}. Review every difference with git diff.`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
