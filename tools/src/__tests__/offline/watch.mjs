/**
 * Writes down every network connection that a Node.js process starts. Load it first:
 *
 *   OFFLINE_REPORT=<file> node --import ./watch.mjs <script>
 *
 * Node.js itself announces each connection here, however the code opened it. The one exception is a
 * process that the code waits for: Node.js does not announce it, so those functions are replaced.
 * The names are internal to Node.js: offline.test.ts tries each kind, so a renamed one
 * fails a test.
 */

import { createHook } from "node:async_hooks";
import childProcess from "node:child_process";
import { appendFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";

const WATCHED = new Set([
  // TCP, and TLS and HTTP on top of it
  "TCPWRAP", "TCPCONNECTWRAP", "TCPSERVERWRAP", "TLSWRAP", "HTTPCLIENTREQUEST",
  "UDPWRAP",
  // Name lookups
  "GETADDRINFOREQWRAP", "GETNAMEINFOREQWRAP", "QUERYWRAP",
  // Another process or thread, which this cannot see into
  "PROCESSWRAP", "WORKER",
]);

const report = process.env.OFFLINE_REPORT;
createHook({
  init(_id, type) {
    if (WATCHED.has(type)) appendFileSync(report, `${type}\n`);
  },
}).enable();
for (const name of ["spawnSync", "execSync", "execFileSync"]) {
  const original = childProcess[name];
  childProcess[name] = (...args) => {
    appendFileSync(report, `${name}\n`);
    return original(...args);
  };
}
// Also for `import { spawnSync }`.
syncBuiltinESMExports();
// Proves that this file was loaded.
appendFileSync(report, "watching\n");
