/** How long a whole test run may take. See run-tests.mjs. */

export const RUN_LIMIT_MS = 7 * 60_000;
/** The longest time for a run to end after it was asked to. See stopPause. */
export const STOP_PAUSE_MS = 5_000;

/** The limit for this run. TEST_RUN_LIMIT_MS can only shorten it, so no setting removes it. */
export function runLimit(env) {
  const value = env.TEST_RUN_LIMIT_MS ?? "";
  const wanted = /^\d+$/.test(value) ? Number(value) : 0;
  return wanted > 0 && wanted <= RUN_LIMIT_MS ? wanted : RUN_LIMIT_MS;
}

/**
 * How long a run waits for its processes to end before it stops them by force. A test can start
 * `npm test` itself, and only that inner run can stop its own processes. So each run inside
 * another one has half the time of the outer run. The other half is its margin on a busy machine.
 */
export const stopPause = (depth) => STOP_PAUSE_MS / 2 ** depth;

/** How many test runs this one is inside of. run-tests.mjs counts them in TEST_RUN_DEPTH. */
export const runDepth = (env) => (/^\d+$/.test(env.TEST_RUN_DEPTH ?? "") ? Number(env.TEST_RUN_DEPTH) : 0);
