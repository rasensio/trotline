import { describe, expect, it } from "vitest";
import { reachedFrom, read } from "./imports.js";

const INTERFACE = "tools/src/normalizer.ts";

/** The link in the origin notice of the generated types. It is no vendor name in this sense. */
const OCSF_LINK = "https://github.com/ocsf/ocsf-schema";

/** Names that are found anywhere, also inside a longer word. "?" marks where a name can be split. */
const DISTINCT = [
  "amazon", "guard ?duty", "cloud ?trail", "cloud ?watch", "okta", "auth0", "microsoft", "azure", "office ?365",
  "google", "git ?hub", "git ?lab", "atlassian", "salesforce", "slack", "cisco", "palo ?alto", "fortinet", "forti ?gate",
  "crowd ?strike", "sentinel ?one", "splunk", "elastic ?search", "datadog", "cloudflare", "zscaler", "snowflake",
  "one ?login", "ping ?identity", "cyber ?ark", "yubi", "symantec", "broadcom", "oracle", "alibaba", "kubernetes",
];

/** Short names that are also part of ordinary words, so they only count as a word of their own. */
const SHORT = ["aws", "s3", "ec2", "gcp", "entra", "duo", "ibm", "rsa", "jamf", "wiz"];

/** "oktaId", "OKTA_ID" and "AWSAccount" become separate words. */
const words = (text: string) =>
  text
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .replace(/[_-]/g, " ");

const LISTED = new RegExp(`${DISTINCT.join("|")}|\\b(?:${SHORT.join("|")})\\b`, "gi");
const listedNames = (text: string) => words(text).match(LISTED) ?? [];

/**
 * Every capitalized word of the interface file, also inside a longer name. A list of vendors
 * misses the ones nobody thought of, so here anything that is not on this list fails.
 */
const ALLOWED = new Set(
  `A Array Callers Check Checks Complete Context Conversion Convert Counting Do Empty Event Evidence Exclude FAILED Implement In It JSON Leave List Never
  Normalized Normalizer OCSF Ocsf One Record Report Run SCOPE Scope Source Stated TYPES Text The To Treat Unknown What When Where`.split(/\s+/),
);
const unknownNames = (text: string) =>
  (text.match(/\p{Lu}+(?!\p{Ll})|\p{Lu}\p{Ll}+/gu) ?? []).filter((word) => !ALLOWED.has(word));

describe("the normalizer interface names no vendor (20261227-normalizer-interface/AC-4)", () => {
  const { files, packages } = reachedFrom(INTERFACE);

  it("is checked together with everything it imports", () => {
    expect(files).toEqual([INTERFACE, "tools/src/ocsf/types.ts", "tools/src/ocsf/version.ts", "tools/src/scope.ts"]);
    expect(packages).toEqual([]);
  });

  it.each(files)("has no listed vendor or product in %s", (file) => {
    expect(listedNames(read(file).replace(OCSF_LINK, ""))).toEqual([]);
  });

  it("has no capitalized word that nobody has checked", () => {
    expect(
      unknownNames(read(INTERFACE)),
      "Add a word to ALLOWED in this test only if it is not the name of a vendor or product.",
    ).toEqual([]);
  });
});

describe("the reader of OCSF files and of the manifest", () => {
  it.each(["tools/src/ocsf/events.ts", "tools/src/bundle-manifest.ts", "tools/src/fields.ts"])("names no vendor or product, and imports nothing that does: %s (20261227-bundle-manifest/AC-12)", (path) => {
    const { files } = reachedFrom(path);
    expect(files.filter((file) => file.startsWith("tools/src/aws/"))).toEqual([]);
    expect(listedNames(read(path))).toEqual([]);
  });
});

describe("the checks for vendor names", () => {
  it.each([
    "// Okta only", "oktaId", "OKTA_ID", "isOktaRecord", "myokta", "awsAccount", "AWSAccount", "AWS_REGION", "an AWS record",
    "s3Bucket", "fromS3", "CloudTrail", "cloudtrail", "cloud_trail", "GuardDuty", "GitHub", OCSF_LINK, "entra-id",
  ])("find a listed name in %s", (text) => {
    expect(listedNames(text)).not.toEqual([]);
  });

  it.each(["laws and draws", "central", "metadata", "cloud", "vpc_uid", "ldap_person", "CisControl", "a tenant", "duotone"])(
    "find no listed name in %s",
    (text) => {
      expect(listedNames(text)).toEqual([]);
    },
  );

  it.each([
    ["// Contoso only", ["Contoso"]],
    ["contosoId: string", ["Id"]],
    ["fromContoso", ["Contoso"]],
    ["CONTOSO_ID", ["CONTOSO", "ID"]],
    ["ContosoEvent", ["Contoso"]],
    ["Évidence", ["Évidence"]],
  ])("find the unlisted name in %s", (text, found) => {
    expect(unknownNames(text)).toEqual(found);
  });

  it.each(["OcsfEvent", "normalizeRecord", "The record", "valid JSON"])("find no unlisted name in %s", (text) => {
    expect(unknownNames(text)).toEqual([]);
  });
});
