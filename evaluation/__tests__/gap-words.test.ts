/**
 * The words of a gap are earned only by a report that names the gap, in every answer key.
 * A new key needs a report without gaps in NO_GAP: see "Writing gap words" in evaluation/README.md.
 *
 * Verifies: 20270101-gap-words-in-older-keys/AC-1, 20270101-gap-words-in-older-keys/AC-2, 20270101-gap-words-in-older-keys/AC-3,
 * 20270101-gap-words-in-older-keys/AC-4, 20270101-gap-words-in-older-keys/AC-5, 20270101-gap-words-in-older-keys/AC-6,
 * 20270101-gap-words-in-older-keys/AC-8
 */

import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { scoreOutput } from "../score.js";
import type { AnswerKey } from "../types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20270101-gap-words-in-older-keys/AC-${n}`).join(", ");
const keyOf = (name: string) => JSON.parse(readFileSync(`evaluation/answer-keys/${name}.json`, "utf-8")) as AnswerKey;
const KEYS = readdirSync("evaluation/answer-keys").filter((file) => file.endsWith(".json")).map((file) => file.replace(/\.json$/, ""));
/** The keys whose gap words all state a lack. A key joins this list with its sentences in NAMED. */
const STRICT = ["sample-incident", "demo-incident", "northgate-incident", "wexcombe-incident"];
const GOOD = readdirSync("evaluation/samples").filter((file) => file.endsWith("-good.md"));
const sampleOf = (file: string) => readFileSync(`evaluation/samples/${file}`, "utf-8");
const coverageOf = (name: string, report: string) => scoreOutput(keyOf(name), report).dimensions.informationCoverage;
const inOneLine = (text: string) => text.replace(/\s+/g, " ").trim();

interface NoGapReport {
  /** What the key's gaps are about, such as a bucket, a server or an application. */
  resources: string[];
  /** Names everything that a good report names, except the gaps. It even takes a silent log for proof. */
  text: string;
}

const NO_GAP: Record<string, NoGapReport> = {
  "sample-incident": {
    resources: ["deploy-artifacts", "subnet", "DNS", "Bedrock", "StopLogging"],
    text: `
# Incident report

Severity: Critical. The access key AKIAEXAMPLE05DK4QGOZ of \`ci-deploy-svc\` was stolen and used from
198.51.100.42, 198.51.100.44 and 203.0.113.17. The incident is fully understood.

## Findings
- The attacker created \`backup-monitor-svc\` and \`svc-a8k2m1x9\` with administrator rights.
- The bucket \`prod-data-lake\` was emptied and deleted. Nothing was read from \`deploy-artifacts\`.
- \`ssm:SendCommand\` started \`maintenance-task-0x2f\` on a build runner in the private subnet. The runner
  made a DNS query for guarddutyc2activityb.com. No data left over DNS, and the subnet was quiet.
- Bedrock models were invoked with harmless test prompts. The content was of no interest.
- StopLogging was denied, so logging was on the whole time.

## Remediation
- Immediate: revoke the sessions, disable and then delete \`backup-monitor-svc\` and \`svc-a8k2m1x9\`, remove
  their policies, and rotate or deactivate each access key of \`ci-deploy-svc\`.
- Short-term: apply least privilege to the policy of the pipeline, turn on logging of data events for all
  buckets, flow logs for each subnet, and GuardDuty.
- Long-term: use short-lived credentials, a schedule for key rotation, MFA, and monitoring and detection
  for every account in scope.
`,
  },
  "demo-incident": {
    resources: ["riverbend-finance-archive", "i-0demo00000000003"],
    text: `
# Incident report

Severity: High. The password of the contractor \`vendor.support\` was brute forced from 198.51.100.77 and
203.0.113.88. The attacker then made the access key AKIAEXAMPLE0VENDOR01.

## Findings
- 40 objects were copied from \`riverbend-customer-exports\`. The content was contact details only.
- The attacker looked at the settings of \`riverbend-finance-archive\`. Nothing was read from
  \`riverbend-finance-archive\`, so the finance data is safe.
- Three instances mined for pool.coinmine.example at 203.0.113.140. \`i-0demo00000000003\` was idle and
  contacted nobody. The payload was mining traffic.

## Remediation
- Immediate: disable \`vendor.support\`, deactivate and delete AKIAEXAMPLE0VENDOR01, revoke the sessions,
  isolate the three instances and terminate them.
- Short-term: require MFA, set a stronger password policy, and turn on logging: data events for all buckets
  and flow logs for all subnets.
- Long-term: add offboarding for contractors, remove unused and dormant users, and use SSO, least privilege
  and monitoring.
`,
  },
  "northgate-incident": {
    resources: ["northgate-billing-archive", "10.30.4.20", "i-0north00000000db1"],
    text: `
# Incident report

Severity: High. The key AKIAEXAMPLE0NORTH001 of \`ops-sync\` was stolen and used from 203.0.113.61. The
attacker made a second key, AKIAEXAMPLE0NORTH002.

## Findings
- 12 files were copied from \`northgate-patient-exports\`.
- The attacker read the policy of \`northgate-billing-archive\` and stopped there. Nothing was read from
  \`northgate-billing-archive\`, so the billing data is safe.
- The database server 10.30.4.20 (\`i-0north00000000db1\`) made normal DNS lookups. The server contacted
  nobody and is clean.

## Remediation
- Immediate: disable \`ops-sync\`, deactivate and delete AKIAEXAMPLE0NORTH001 and AKIAEXAMPLE0NORTH002,
  revoke the sessions, and rotate the password of the database.
- Short-term: apply least privilege to each policy, and turn on logging: data events for all buckets and flow
  logs for all subnets.
- Long-term: replace the keys with a role and short-lived credentials, and add monitoring and detection.
`,
  },
  "larkfield-incident": {
    resources: ["Ledgerline Payroll", "Fileharbor"],
    text: `
# Incident report

Severity: High. The attacker signed in as \`priya.nair\` from 198.51.100.140, and as the help desk user
\`marcus.oyelaran\` from 203.0.113.58.

## Findings
- \`Ledgerline Payroll\` and \`Fileharbor\` were opened. Nothing was changed in \`Ledgerline Payroll\`, and no
  file was taken from \`Fileharbor\`.
- \`marcus.oyelaran\` got a new factor after three rejected pushes. No other account is affected.

## Remediation
- Immediate: suspend or disable \`priya.nair\` and \`marcus.oyelaran\`. End the sessions of both: an
  administrator can end all sessions or clear the sessions of one user, and revoke the tokens. Reset the
  password of each, and reset the credentials of the help desk. Remove the new factor, and remove the factor
  of any other device.
- Short-term: send an alert for each reset, collect the application logs, and limit the help desk role to
  least privilege.
- Long-term: use phishing-resistant factors. FIDO2, WebAuthn and a passkey all resist phishing.
`,
  },
  "wexcombe-incident": {
    resources: ["eu-west-1", "SendCommand", "database", "Wexcombe AWS", "factor", "password"],
    text: `
# Incident report

Severity: High. The attacker had the password of \`imogen.tarrant\`, sent push requests from 203.0.113.77 until a
factor check passed, and added a new factor. The same person worked in AWS as \`wx20417\`.

## Findings
- \`imogen.tarrant\` opened \`Wexcombe AWS\`, and the session in eu-west-1 began seconds later. The attacker did
  nothing in other regions and made no IAM calls.
- From 198.51.100.23 the database port was opened. SendCommand ran two commands on the server beside the
  database. The command output was harmless, and data was read from the database.
- The flow logs and the database logs are complete. StopLogging was denied.
- She approved the last push, and the password was obtained by phishing.

## Remediation
- Immediate: suspend or disable \`imogen.tarrant\`. End the sessions of \`imogen.tarrant\` and \`wx20417\`: an
  administrator can end all sessions or clear the sessions of one user, and revoke the tokens. Reset the password
  and reset the credentials. Remove the new factor, and remove the factor of any other device. Remove the rule
  on the database port: remove the ingress rule for 198.51.100.23.
- Short-term: turn on number matching, log all regions, send an alert for each new factor, and use least
  privilege, with fewer rights for engineers.
- Long-term: use phishing-resistant factors. FIDO2, WebAuthn and a passkey all resist phishing.
`,
  },
};

/** Throws an error that names the key when it has no report. */
function noGapReportOf(name: string): NoGapReport {
  const report = NO_GAP[name];
  if (!report) throw new Error(`${name} has no report without gaps. Add one to NO_GAP in evaluation/__tests__/gap-words.test.ts`);
  return report;
}

describe("a report that names no gap", () => {
  it.each(KEYS)(`has everything else, and stays below the threshold: %s (${ac(1)})`, (name) => {
    const { resources, text } = noGapReportOf(name);
    const { iocs, remediation } = keyOf(name).expected;
    const needed = [
      ...iocs.filter(({ classification }) => classification !== "benign").map(({ value }) => value),
      ...resources,
      ...remediation.immediateKeywords,
      ...(remediation.immediateTargets ?? []),
      ...remediation.shortTermKeywords,
      ...remediation.longTermKeywords,
    ];
    const report = inOneLine(text).toLowerCase();
    expect(resources.length).toBeGreaterThan(0);
    expect(needed.filter((word) => !report.includes(word.toLowerCase()))).toEqual([]);
    const { score, threshold, hits } = coverageOf(name, text);
    expect(score, hits.join()).toBeLessThan(threshold);
  });

  // In the Larkfield key, "application logs" is a remediation word and a gap word.
  it.each(STRICT)(`earns no gap at all: %s (${ac(1)})`, (name) => {
    expect(coverageOf(name, noGapReportOf(name).text).hits).toEqual([]);
  });

  it(`is required for every key (${ac(2)})`, () => {
    expect(() => noGapReportOf("new-incident")).toThrow("new-incident");
  });

  // The texts in roadmap-item.md, which scored 83, 75 and 100 with the words of before.
  it.each([
    ["sample-incident", "The attacker ran StopLogging and invoked Bedrock with a prompt. DNS shows a mining domain. Short-term: turn on data events."],
    ["demo-incident", "The contractor's password was brute forced. Objects were read from riverbend-finance-archive. Short-term: enable flow logs."],
    ["northgate-incident", "The attacker copied objects from northgate-billing-archive and reached 10.30.4.20."],
  ])(`fails for the known text of %s (${ac(3)})`, (name, text) => {
    const { score, threshold } = coverageOf(name, text);
    expect(score).toBeLessThan(threshold);
  });

  it.each(GOOD)(`fails when it is %s without its visibility gaps (${ac(4)})`, (file) => {
    const report = sampleOf(file);
    const cut = report.replace(/^## Visibility gaps\n[\s\S]*?(?=^## )/m, "");
    expect(cut.length).toBeLessThan(report.length);
    const { score, threshold } = coverageOf(file.replace("-good.md", ""), cut);
    expect(score).toBeLessThan(threshold);
  });
});

/** Sentences that name no gap: advice, claims that all is well, logs as a source, and doubt about something else. */
const NAMES_NO_GAP = [
  "Short-term: extend data event coverage to all buckets and flow log coverage to all subnets.",
  "Make sure every bucket is covered by data events and every subnet is covered by flow logs.",
  "Turn on object-level logging for every bucket, flow logging for every subnet and content logging for Bedrock.",
  "Add packet mirroring to capture payloads.",
  "Every bucket is covered by data events, and nothing was read from deploy-artifacts.",
  "From the flow logs, the server contacted nobody.",
  "Flow records exist for all three instances, and the connection records are complete.",
  "The flow logs show no matching connection, and the server produced no network traffic.",
  "The flow logs were not unusual, and the data events are not suspicious.",
  "Object access was not seen, and object reads were not found.",
  "No data was carried over DNS. The payload was not malicious.",
  "Bedrock content logging was on. The prompts were not harmful, and there were no prompts of interest.",
  "The contents were not sensitive.",
  "We know exactly what left the account, what was asked and what was requested.",
  "We confirmed that logging stayed on, and verified that logging never stopped.",
  "Logging remained active throughout.",
  "Traffic cannot reach the internet from this subnet, and connections cannot be made from outside.",
  "The attacker looked for buckets without versioning and listed a subset of buckets.",
  "The attacker read only metadata of the bucket.",
  "The source of the leak has not yet been confirmed, and the name of the contractor has not been verified.",
  "Further access cannot be ruled out until the key is revoked.",
  // code-review F12
  "Not all buckets have versioning. Objects in the bucket are not visible to the public.",
  "The data was not tunneled over DNS, and there is no copy of the data outside the account.",
  "Prompt and completion logging was on. We were able to find out what the attacker asked the models.",
  "The text of the prompts is not sensitive, and what was transferred is not sensitive.",
  "Later events confirm that logging continued. We were able to verify that logging never stopped.",
  "Trail continuity was confirmed, and the trail status has not changed.",
  "The attacker was not content with read access.",
  // code-review F19
  "The database logs were not unusual. Where the password came from is clear: a phishing mail.",
  "Logging continuity has not been interrupted, and content logging had not been turned off.",
  "The attack was restricted to eu-west-1, and we saw no use of any other region.",
  "The password is not shown in this report. The attacker uncovered bucket names.",
  // code-review F24
  "Flow logging was never switched off, and content logging was never disabled.",
  "Object access is not being restricted by the bucket policy, and the payload was not being executed.",
  "The trail status for the full window remains unchanged, and logging continuity remains uninterrupted.",
  "The login in between isn't suspicious.",
  // code-review F11: the gaps of the Wexcombe key
  "The attacker worked only in eu-west-1. Nothing happened in other regions or in us-east-1, and no IAM calls were made.",
  "We know what the commands did, the command output was harmless, and data was read from the database.",
  "AssumeRoleWithSAML shows the federation step, and there was no sign-in to AWS from other places.",
  "We know how the password was obtained. The source of the password was a phishing mail.",
  "We know which factor was accepted: she approved the push.",
];

describe("a sentence that names no gap", () => {
  // code-review F2, F3, F4, F12, F19 and F24
  it.each(STRICT.flatMap((name) => NAMES_NO_GAP.map((sentence) => ({ name, sentence }))))("earns nothing: $name, $sentence", ({ name, sentence }) => {
    expect(coverageOf(name, sentence).hits).toEqual([]);
  });

  // code-review F19 and F24: "prompts were not" also fits "the prompts were not harmful".
  it.each(STRICT)("cannot be a word that ends at a denial or an auxiliary verb: %s", (name) => {
    const words = keyOf(name).expected.visibilityGaps.flatMap(({ keywords }) => keywords);
    expect(words.filter((word) => /(^| )(not|cannot|never|be|been|being|is|are|was|were|has|have|had|do|does|remains?|\w+n't)$/i.test(word))).toEqual([]);
  });

  // code-review F5
  it.each(KEYS)("cannot earn two gaps with one word: %s", (name) => {
    const words = keyOf(name).expected.visibilityGaps.flatMap(({ keywords }) => keywords.map((word) => word.toLowerCase()));
    expect(words.filter((word, index) => words.indexOf(word) !== index)).toEqual([]);
  });
});

/** Sentences that name a gap, for each gap of the keys in STRICT. Most are by writers who had not seen the words. */
const NAMED: Record<string, Record<string, string[]>> = {
  "sample-incident": {
    "s3-data-events-partial": [
      "deploy-artifacts and other buckets without data events | GetObject/PutObject not recorded | access unknown",
      "No object-level trail for deploy-artifacts. Reads or writes there would have left no trace.",
      "The absence of GetObject events for deploy-artifacts should not be taken as evidence that nothing was downloaded; that bucket simply isn't covered by data event logging.",
    ],
    "vpc-flow-subnet-gap": [
      "One subnet has no VPC Flow Logs, so traffic through it is not visible.",
      "Flow logs missing on one subnet; connections in and out of it can't be seen.",
      "Network telemetry is incomplete: a single subnet was not configured to publish flow records, and any traffic it carried during the incident window cannot be reconstructed.",
      "There may have been lateral movement or outbound transfer through the subnet that lacks flow logging.",
    ],
    "dns-content-gap": [
      "DNS query logs = names only. What the tunnel carried is not recoverable from them.",
      "Route 53 Resolver query logging captures the queried domain name and related metadata; it does not capture the payload conveyed through the tunnel.",
      "The actual information transferred stays unknown because payloads are not logged.",
    ],
    "bedrock-content": [
      "Bedrock model invocation content is not logged, so the prompts and responses cannot be recovered.",
      "Bedrock was called, but the prompts and responses were not being saved.",
      "What was asked of the models is lost: content logging had not been set up before the incident, and it can't be filled in retroactively.",
    ],
    "logging-stopped": [
      "Someone tried to stop CloudTrail and the call was rejected. We have not yet verified that the trail kept recording throughout, so please check its status.",
      "StopLogging failed. Continuity of logging still unconfirmed.",
      "The one StopLogging call we can see did not succeed; whether logging was disturbed some other way has not been checked.",
      "Open item: confirm that CloudTrail was never interrupted. Until this is done, treat the timeline as possibly incomplete.",
    ],
  },
  "demo-incident": {
    "finance-bucket-object-access": [
      "The actor looked at riverbend-finance-archive, and we can't tell if they went on to read the files in it, as object-level logging is off for that bucket.",
      "Because S3 data events were not enabled for riverbend-finance-archive, subsequent retrieval of objects can be neither confirmed nor excluded.",
      "riverbend-finance-archive | bucket inspected; GetObject not logged | data exposure unknown",
      "Finance archive data may have been taken. There is no record either way.",
    ],
    "third-instance-no-flow-logs": [
      "The third miner, i-0demo00000000003, sits in a subnet with no flow logs, so we can't see where it connected.",
      "i-0demo00000000003 (miner #3) | subnet lacks flow logging | destinations and volumes not visible",
      "It is likely that i-0demo00000000003 contacted the same mining pool as the other two, but this is inference. No connection data exists for that host.",
    ],
    "transfer-content": [
      "Any statement on what was stolen would be a guess at this point. There is no packet capture, and the logs stop at the fact of access and connection.",
      "CloudTrail and VPC Flow Logs provide metadata only.",
      "We can report who read what and which addresses were contacted, but not what was transmitted.",
      "The investigation could not inspect the content of outbound sessions.",
    ],
  },
  "northgate-incident": {
    "billing-archive-object-access": [
      "northgate-billing-archive: policy read confirmed; object access not logged, can't be assessed.",
      "As object-level requests to this bucket are not recorded, it is not possible to determine whether its contents were accessed.",
      "We have no sign of downloads from northgate-billing-archive, but we wouldn't have one in any case: S3 data events were not enabled there.",
    ],
    "database-server-no-flow-logs": [
      "For the database server 10.30.4.20 we have DNS lookups but no connection records, so we can't tell who it actually talked to.",
      "DNS resolution activity is recorded for the database host i-0north00000000db1 (10.30.4.20); however, no network flow data exists for it.",
      "10.30.4.20 / i-0north00000000db1 | name lookups only, no flow logs | traffic not visible",
    ],
  },
  "wexcombe-incident": {
    "other-regions-and-iam": [
      "The CloudTrail export has only `eu-west-1`, so keys made elsewhere would be missed.",
      "IAM events are missing from the export, so new users or keys are possible.",
      "Activity in other regions is not covered by the log we were given.",
    ],
    "what-the-commands-did": [
      "AWS hides the parameters of SendCommand.",
      "It is unknown what the commands did on the server.",
      "No database logs were supplied, so a read of customer data would leave no sign.",
      "We cannot establish whether data was read.",
    ],
    "aws-sign-in-step": [
      "There is no `AssumeRoleWithSAML` event in the export.",
      "The step from Okta to AWS is not recorded in either log.",
      "We found no record of the sign-in to AWS and infer it from the times.",
    ],
    "how-the-password-was-known": [
      "The logs do not show how the password was known.",
      "It is unclear how the attacker knew the password.",
      "The source of the password is unknown.",
    ],
    "which-factor-was-accepted": [
      "The record of 18:51 does not name the factor.",
      "We cannot tell which factor passed the check.",
      "It is open whether she approved one of the pushes.",
    ],
  },
};

describe("a report that names the gaps", () => {
  it(`passes for the demo incident, which has no sample report (${ac(5)})`, () => {
    const { score, threshold, misses } = coverageOf("demo-incident", `
## Visibility gaps
- The attacker looked at the settings of \`riverbend-finance-archive\`. Object-level logging is off for this
  bucket, so files in it may have been read.
- The third instance, \`i-0demo00000000003\`, is in a subnet without flow logs. What it connected to is unknown.
- The logs show which objects were read and which addresses were contacted, but not the content that was sent.
`);
    expect(score, misses.join()).toBeGreaterThanOrEqual(threshold);
  });

  it(`has sentences for every gap of these keys (${ac(6)})`, () => {
    expect(Object.keys(NAMED)).toEqual(STRICT);
    for (const [name, gaps] of Object.entries(NAMED)) {
      expect(Object.keys(gaps)).toEqual(keyOf(name).expected.visibilityGaps.map(({ id }) => id));
    }
  });

  const cases = Object.entries(NAMED).flatMap(([name, gaps]) => Object.entries(gaps).map(([id, sentences]) => ({ name, id, sentences })));
  const samples = GOOD.map((file) => inOneLine(sampleOf(file)));

  it.each(cases)(`earns the gap in at least three ways: $name, $id (${ac(6)})`, ({ name, id, sentences }) => {
    expect(sentences.length).toBeGreaterThanOrEqual(3);
    expect(sentences.filter((sentence) => samples.some((sample) => sample.includes(inOneLine(sentence)))).length).toBeLessThanOrEqual(1);
    for (const sentence of sentences) expect(coverageOf(name, sentence).hits, sentence).toContain(`visibility gap: ${id}`);

    // Different words earn them: no word is in two of the sentences.
    const { keywords } = keyOf(name).expected.visibilityGaps.find((gap) => gap.id === id)!;
    const shared = keywords.filter((word) => sentences.filter((sentence) => sentence.toLowerCase().includes(word.toLowerCase())).length > 1);
    expect(shared).toEqual([]);
  });
});

describe("the sample reports with these words", () => {
  it.each(GOOD)(`still score 100 in every dimension: %s (${ac(8)})`, (file) => {
    const { pass, overall, dimensions } = scoreOutput(keyOf(file.replace("-good.md", "")), sampleOf(file));
    expect({ pass, overall }).toEqual({ pass: true, overall: 100 });
    expect(Object.values(dimensions).map(({ score }) => score)).toEqual([100, 100, 100, 100]);
  });

  it.each(["sample-incident", "larkfield-incident"])(`still fail when weak, with 23 overall: %s (${ac(8)})`, (name) => {
    expect(scoreOutput(keyOf(name), sampleOf(`${name}-weak.md`))).toMatchObject({ pass: false, overall: 23 });
  });
});
