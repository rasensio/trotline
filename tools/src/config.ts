/**
 * Backend selection and configuration.
 *
 * The tool server reads exported evidence files from a folder (a bundle), chosen
 * with environment variables:
 *
 *   SEC_BACKEND=local   SEC_BUNDLE=/path/to/evidence
 *
 * If SEC_BACKEND is unset, SEC_BUNDLE alone selects the local bundle. With neither,
 * we error with guidance. SEC_BACKEND=aws is refused: live AWS access was removed.
 *
 * Two optional settings say which evidence belongs to the case (see scope-policy.ts). A wrong
 * entry stops the start:
 *
 *   SEC_SCOPES=tenant:example-org,account:111122223333
 *   SEC_ACCEPT_UNKNOWN_SCOPE=s3Access,accountState
 */

import { existsSync } from "node:fs";
import type { EvidenceBackend } from "./types.js";
import { LocalBundleBackend } from "./backends/local-bundle.js";
import { ACCEPT_SETTING, SCOPES_SETTING, readScopePolicy, type ScopePolicy } from "./scope-policy.js";

export interface ServerConfig {
  backend: EvidenceBackend;
  backendKind: "local";
  policy: ScopePolicy;
}

export function buildBackendFromEnv(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const explicit = (env.SEC_BACKEND ?? "").toLowerCase();
  const bundle = env.SEC_BUNDLE;

  // First, so that a bundle cannot hide a request for live AWS.
  if (explicit === "aws") {
    throw new Error(
      "Live AWS access was removed. Exported AWS log files still work: set " +
        "SEC_BACKEND=local and SEC_BUNDLE=<path to the folder of exported files>.",
    );
  }
  if (explicit !== "local" && !bundle) {
    throw new Error(
      "No backend selected. Set SEC_BACKEND=local and " +
        "SEC_BUNDLE=<path to the folder of exported files>.",
    );
  }
  if (!bundle) {
    throw new Error("SEC_BACKEND=local requires SEC_BUNDLE=<path to evidence bundle>");
  }
  if (!existsSync(bundle)) {
    throw new Error(`Evidence bundle not found at SEC_BUNDLE=${bundle}`);
  }
  const policy = readScopePolicy(env[SCOPES_SETTING], env[ACCEPT_SETTING]);
  return { backend: new LocalBundleBackend(bundle), backendKind: "local", policy };
}
