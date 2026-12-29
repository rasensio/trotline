/**
 * Downloads the official ATT&CK data and rewrites catalog/attack.json (npm run catalog:update).
 *
 * The only code of the catalog that uses the network, and the server never loads it.
 * See README.md for when and how to use it.
 */

import { createHash } from "node:crypto";
import { existsSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ATTACK_SOURCE } from "./attack-source.js";
import { reduce } from "./reduce.js";
import type { AttackSource } from "./types.js";

/** Relative to the root of this repository. */
const DATA_FILE = "catalog/attack.json";
const TIME_LIMIT_MS = 5 * 60 * 1000;
/** Version 20.2 has 55 MB. The checksum is compared only when the whole download is in memory. */
const SIZE_LIMIT_MB = 200;
const UNCHANGED = "The catalog was not changed.";

/** The text of an error, with its cause: `fetch` says only "fetch failed" and has the reason there. */
function reasonOf(error: unknown): string {
  const { message, cause } = error as Error;
  return cause instanceof Error && cause.message ? `${message} (${cause.message})` : message;
}

async function readBody(response: Response): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.length;
    if (size > SIZE_LIMIT_MB * 1024 * 1024) throw new Error(`it is larger than ${SIZE_LIMIT_MB} MB`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function download(url: string, get: typeof fetch): Promise<Buffer> {
  let status: number;
  try {
    const response = await get(url, { signal: AbortSignal.timeout(TIME_LIMIT_MS) });
    if (response.ok) return await readBody(response);
    status = response.status;
  } catch (error) {
    throw new Error(`The download failed: ${reasonOf(error)}. ${UNCHANGED}`);
  }
  throw new Error(`The download failed: HTTP ${status}. ${UNCHANGED}`);
}

export interface UpdateOptions {
  root?: string;
  source?: AttackSource;
  get?: typeof fetch;
}

/** Writes catalog/attack.json under `root`, or throws and changes nothing. */
export async function updateCatalog({ root = ".", source = ATTACK_SOURCE, get = fetch }: UpdateOptions = {}): Promise<void> {
  // dist/ has a folder catalog too, and a file written there would hide the real one from load.ts.
  if (!["catalog", "package.json"].every((name) => existsSync(join(root, name)))) {
    throw new Error("This is not the root of the repository. Run this from the repository root.");
  }

  const bytes = await download(source.url, get);
  const checksum = createHash("sha256").update(bytes).digest("hex");
  if (checksum !== source.sha256) {
    throw new Error(`The checksum of the download is ${checksum}, but ${source.sha256} is recorded in catalog/attack-source.ts. ${UNCHANGED}`);
  }

  let text: string;
  try {
    text = `${JSON.stringify(reduce(JSON.parse(bytes.toString("utf8")), source), null, 2)}\n`;
  } catch (error) {
    throw new Error(`The source data does not have the expected form: ${(error as Error).message}. ${UNCHANGED}`);
  }

  // A rename replaces the file in one step, so nobody ever finds half a catalog.
  const file = join(root, DATA_FILE);
  const temporary = `${file}.tmp`;
  try {
    writeFileSync(temporary, text);
    renameSync(temporary, file);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw new Error(`${DATA_FILE} could not be written: ${(error as Error).message}. ${UNCHANGED}`);
  }
}

// Run only when invoked directly.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    await updateCatalog();
    console.log(`Wrote ${DATA_FILE} from ${ATTACK_SOURCE.name} ${ATTACK_SOURCE.version}. Review every difference with git diff.`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
