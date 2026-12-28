/**
 * Rewrites the stored reference results from the current code (npm run reference:update).
 * See "Reference results" in README.md for when to use it.
 */

import { mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { referenceQueries } from "./reference-queries.js";
import { RESULTS_DIR, compare, runQueries } from "./reference-results.js";

export async function updateReferenceResults(resultsDir: string = RESULTS_DIR): Promise<void> {
  const answers = await runQueries();

  // An error arrives as the whole tool result. Stop before touching any file.
  const failed = [...answers].filter(([, text]) => (JSON.parse(text) as { isError?: boolean }).isError);
  if (failed.length) {
    throw new Error(`Nothing was written. These queries returned an error:\n${failed.map(([f, t]) => `${f}\n${t}`).join("\n")}`);
  }

  for (const [file, text] of answers) {
    const path = join(resultsDir, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `${text}\n`);
  }

  // Remove results whose query no longer exists: the files compare() calls unexpected.
  for (const { kind, file } of compare(answers, resultsDir)) {
    if (kind === "unexpected") rmSync(join(resultsDir, file));
  }
}

// Run only when invoked directly, as in score.ts.
function isMainModule(metaUrl: string): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
if (isMainModule(import.meta.url)) {
  await updateReferenceResults();
  console.log(`Wrote ${referenceQueries.length} reference results to ${RESULTS_DIR}/. Review every difference with git diff.`);
}
