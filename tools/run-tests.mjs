/**
 * Runs Vitest with a limit for the whole run, for `npm test`.
 *
 * Vitest cannot stop a test that loops without waiting, nor the programs that a test
 * started. This script can: all of them are in one process group.
 */

import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { STOP_PAUSE_MS, runLimit } from "./run-limit.mjs";

/**
 * Shorter than STOP_PAUSE_MS: a test can start `npm test` itself, and that inner run has
 * to stop its own process group before the outer run stops it.
 */
const SIGNAL_PAUSE_MS = 1_000;

const VITEST = fileURLToPath(new URL("../node_modules/vitest/vitest.mjs", import.meta.url));
const limit = runLimit(process.env);
let stopping = false;

const vitest = spawn(process.execPath, [VITEST, "run", ...process.argv.slice(2)], {
  detached: true, // a process group of its own
  stdio: ["ignore", "inherit", "inherit"],
});

/** Sends a signal to the group. False when no process of it is left. */
function signalGroup(signal) {
  if (vitest.pid === undefined) return false;
  try {
    process.kill(-vitest.pid, signal);
    return true;
  } catch (error) {
    // macOS answers EPERM for a group whose processes have all ended.
    if (error.code === "ESRCH" || error.code === "EPERM") return false;
    throw error;
  }
}

/** Asks the group to end, stops what is left after the pause, and fails the run. */
async function stop(signal, pause) {
  if (stopping) return;
  stopping = true;
  const end = performance.now() + pause;
  signalGroup(signal);
  while (signalGroup(0) && performance.now() < end) await sleep(50);
  signalGroup("SIGKILL");
  process.exit(1);
}

vitest.on("error", (error) => {
  console.error(`Vitest could not be started: ${error.message}`);
  process.exit(1);
});

vitest.on("exit", (code) => {
  if (stopping) return;
  signalGroup("SIGKILL"); // programs that a failed test left behind
  process.exit(code ?? 1);
});

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => stop(signal, SIGNAL_PAUSE_MS));
}

setTimeout(() => {
  console.error(
    `\nThe time limit of the whole test run was reached (${limit / 1000} seconds), so it was stopped.` +
      "\nTo see which file did not finish, run: npm test -- --reporter=verbose",
  );
  stop("SIGTERM", STOP_PAUSE_MS);
}, limit);
