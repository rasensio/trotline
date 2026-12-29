/** Finds names of vendors and their products, and other wording that only the logs of one vendor have. Only tests use this. */

import { loadCatalog } from "../../../catalog/load.js";
import { ROLE_CALLS, USER_CALLS } from "../aws/iam-calls.js";

/** Found anywhere in a text, also with a blank, hyphen or underscore between the parts. */
export const LONG = [
  "Amazon", "Cloud Trail", "Guard Duty", "Route 53", "Cloud Watch", "Security Hub", "Dynamo DB", "Lambda", "Bedrock",
  "Okta", "Microsoft", "Azure", "Office 365", "Google", "Elastic", "Splunk", "Crowd Strike", "Snowflake",
];
/** Found as whole words only, because they are also parts of common words, as in "central". */
export const SHORT = ["AWS", "VPC", "S3", "EC2", "IAM", "STS", "KMS", "RDS", "Entra", "GCP", "M365", "TTC"];

const longNames = LONG.map((name) => ({ name, pattern: new RegExp(name.split(" ").join("[\\s_-]*"), "i") }));

/** The words of a text, and of the names in it: "awsRegion" and "s3_access" have two each. */
const wordsOf = (text: string): Set<string> =>
  new Set(
    text
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
      .toLowerCase()
      .split(/[^a-z0-9]+/),
  );

export function vendorsIn(text: string): string[] {
  // As written too, because a change of case can also be inside a name, as in "GuardDuty".
  const words = new Set([...wordsOf(text), ...text.toLowerCase().split(/[^a-z0-9]+/)]);
  return [...longNames.filter(({ pattern }) => pattern.test(text)).map(({ name }) => name), ...SHORT.filter((name) => words.has(name.toLowerCase()))];
}

/** The calls that this project knows. A name of one word, such as "Encrypt", is also an ordinary word. */
const CALLS = new Set(
  [...loadCatalog().catalog.techniques.flatMap(({ cloudtrailEvents }) => cloudtrailEvents.map((event) => event.split(":").at(-1)!)), ...USER_CALLS.keys(), ...ROLE_CALLS.keys(), "ConsoleLogin"]
    .filter((name) => /^[A-Z][a-z0-9]+[A-Z]/.test(name)),
);
/** What other calls look like: a verb and what it acts on, as in "CreateSomething". */
const CALL =
  /^(?:Accept|Add|Associate|Assume|Attach|Authorize|Batch|Cancel|Change|Copy|Create|Deactivate|Decode|Delete|Deregister|Describe|Detach|Disable|Disassociate|Enable|Execute|Export|Generate|Get|Head|Import|Invoke|Leave|List|Lookup|Modify|Put|Query|Reboot|Register|Remove|Replace|Request|Reset|Restore|Resume|Resync|Retrieve|Revoke|Run|Schedule|Send|Set|Start|Stop|Suspend|Tag|Terminate|Untag|Update|Upload)[A-Z]\w*$/;
const REGION = /\b(?:us|eu|eusc|ap|sa|ca|me|af|il|mx|cn)(?:-(?:gov|iso[a-z]?|de))?-(?:north|south|east|west|central)(?:east|west)?-\d\b/gi;
const TOOL = /\baws[\s_-]?cli\b|\bboto3?(?:core)?\b/gi;
const FIELD = /\b(?:requestParameters|responseElements|userIdentity)\b/gi;

/** As `vendorsIn`, and also calls, regions, command line tools, SDKs and fields of records, as they are written. */
export function vendorWordingIn(text: string): string[] {
  const calls = (text.match(/[A-Za-z][A-Za-z0-9]*/g) ?? []).filter((word) => CALLS.has(word) || CALL.test(word));
  return [...new Set([...vendorsIn(text), ...calls, ...[REGION, TOOL, FIELD].flatMap((pattern) => text.match(pattern) ?? [])])];
}
