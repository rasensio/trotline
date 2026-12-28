/**
 * Writes down every network connection that a Node.js process starts. Load it first:
 *
 *   OFFLINE_REPORT=<file> node --import ./watch.mjs <script>
 *
 * Node.js itself announces each connection here, however the code opened it, so nothing has to be
 * replaced. The names are internal to Node.js: offline.test.ts tries each kind, so a renamed one
 * fails a test.
 */

import { createHook } from "node:async_hooks";
import { appendFileSync } from "node:fs";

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
// Proves that this file was loaded.
appendFileSync(report, "watching\n");
