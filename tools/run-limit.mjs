/** How long a whole test run may take. See run-tests.mjs. */

export const RUN_LIMIT_MS = 7 * 60_000;
/** Time for the run to end by itself after it was asked to, before it is stopped by force. */
export const STOP_PAUSE_MS = 5_000;

/** The limit for this run. TEST_RUN_LIMIT_MS can only shorten it, so no setting removes it. */
export function runLimit(env) {
  const value = env.TEST_RUN_LIMIT_MS ?? "";
  const wanted = /^\d+$/.test(value) ? Number(value) : 0;
  return wanted > 0 && wanted <= RUN_LIMIT_MS ? wanted : RUN_LIMIT_MS;
}
