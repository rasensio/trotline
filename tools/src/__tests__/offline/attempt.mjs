/**
 * Makes the network attempt that OFFLINE_ATTEMPT names, to test watch.mjs. Each one stays on this
 * computer and is expected to fail, so no network is needed.
 */

import { execFileSync, execSync, spawn, spawnSync } from "node:child_process";
import dgram from "node:dgram";
import dns from "node:dns";
import http from "node:http";
import net from "node:net";
import tls from "node:tls";
import { Worker } from "node:worker_threads";

const HOST = "127.0.0.1";
/** Nothing listens here. `fetch` refuses the lowest ports without trying them. */
const PORT = 49_151;
const ignore = () => {};

const attempts = {
  tcp: () => net.connect(PORT, HOST).on("error", ignore),
  "tcp server": () => net.createServer().listen(0, HOST).unref(),
  tls: () => tls.connect(PORT, HOST).on("error", ignore),
  http: () => http.get({ host: HOST, port: PORT }).on("error", ignore),
  fetch: () => fetch(`http://${HOST}:${PORT}/`).catch(ignore),
  udp: () => {
    const socket = dgram.createSocket("udp4").on("error", ignore);
    socket.send("x", PORT, HOST, () => socket.close());
  },
  lookup: () => dns.lookup("localhost", ignore),
  "reverse lookup": () => dns.lookupService(HOST, 80, ignore),
  "name server": () => {
    const resolver = new dns.Resolver({ timeout: 100, tries: 1 });
    resolver.setServers([`${HOST}:${PORT}`]);
    resolver.resolve4("name.invalid", ignore);
  },
  process: () => spawn(process.execPath, ["--version"], { stdio: "ignore" }).on("error", ignore),
  "process, waiting": () => spawnSync(process.execPath, ["--version"]),
  "shell, waiting": () => execSync("exit 0"),
  "file, waiting": () => execFileSync(process.execPath, ["--version"]),
  thread: () => new Worker("", { eval: true }).on("error", ignore),
};

attempts[process.env.OFFLINE_ATTEMPT]();
