/** What the check for vendor wording finds, and what it leaves alone (20261227-neutral-workflow/AC-1). */

import { describe, expect, it } from "vitest";
import { ROLE_CALLS, USER_CALLS } from "../aws/iam-calls.js";
import { LONG, SHORT, vendorWordingIn } from "./vendor-names.js";

const AC = "20261227-neutral-workflow/AC-1";

describe(`vendorWordingIn (${AC})`, () => {
  it("finds every name of a vendor or a product, TTC included", () => {
    for (const name of [...LONG, ...SHORT]) expect(vendorWordingIn(`Search the ${name} log.`), name).toEqual([name]);
    expect(SHORT).toContain("TTC");
  });

  it("finds every call that changes a user or a role", () => {
    for (const name of [...USER_CALLS.keys(), ...ROLE_CALLS.keys()]) expect(vendorWordingIn(`searched ${name}, 0 results`), name).toContain(name);
  });

  it.each([
    // In the catalog.
    "GetCallerIdentity", "AssumeRole", "StopLogging",
    // Only by their form.
    "ListSomething", "CreateSomething", "ConsoleLogin",
    // Regions, with every kind of prefix.
    "us-east-1", "eu-central-2", "ap-southeast-4", "us-gov-west-1", "cn-northwest-1", "us-iso-east-1", "us-isob-east-1", "eu-isoe-west-1", "il-central-1", "eusc-de-east-1",
    // Tools of the command line, SDKs and fields.
    "aws-cli", "aws cli", "Boto3", "botocore", "requestParameters", "responseElements", "userIdentity",
  ])("finds %s", (name) => {
    expect(vendorWordingIn(`as in \`${name}\` at 03:12`)).toContain(name);
  });

  it.each([
    "Create a user, list users and stop logging.",
    "ENUMERATION began. AccessDenied, `errorCode`, `signInResult`, `outOfScope`, `notCompared` and `scopeStatus`.",
    "The central region, region-1, the east of the network, MITRE ATT&CK T1087.004, CI/CD.",
    "GitHub, JSON, JavaScript and MCP. Getting started. Listing. Settings.",
    "`list_sources`, `getOriginal`, `list_findings`.",
  ])("finds nothing in: %s", (text) => {
    expect(vendorWordingIn(text)).toEqual([]);
  });
});
