/** Known secrets in values that are shortened: before the cut, across it, and after it. An MCP client asks. */

import { afterAll, describe, expect, it } from "vitest";
import { rmSync } from "node:fs";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { hideInJson, MARKER } from "../secrets/hide.js";
import { withServer } from "./ask.js";
import type { Json } from "./aws-convert.js";
import { writeBundle } from "./manifest-evidence.js";
import { ACCESS_KEY_ID, EXAMPLES, GITHUB_TOKEN, HARMLESS, PASSWORD, PRIVATE_KEY, SECRET_KEY, WEB_TOKEN } from "./secret-examples.js";

// 20270101-very-long-values/AC-8, 20270101-very-long-values/AC-9
const ac = (...numbers: number[]) => numbers.map((n) => `20270101-very-long-values/AC-${n}`).join(", ");
const MARK = "[shortened] ";
/** How much of a value is shown behind the mark, as written in the answer. */
const CUT = 1024 - MARK.length;
const ALL = Object.entries(EXAMPLES).flatMap(([kind, examples]) => examples.map((example) => ({ kind, ...example })));

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

/** The answer of evidence_search for these CloudTrail records. */
async function search(records: Json[]): Promise<{ text: string; events: Json[]; hiddenSecrets: Record<string, number> }> {
  const lines = records.map((record, i) => JSON.stringify({ eventTime: new Date(Date.UTC(2026, 7, 28) + i * 1000).toISOString(), ...record }));
  const folder = writeBundle({ "cloudtrail-mgmt.jsonl": lines.join("\n") });
  folders.push(folder);
  const text = await withServer(new LocalBundleBackend(folder), (ask) => ask("evidence_search", { limit: 1000 }));
  const { events, hiddenSecrets = {} } = JSON.parse(text);
  expect(events).toHaveLength(records.length);
  return { text, events, hiddenSecrets };
}

/** How often each kind is in a text, by its markers. */
function markersIn(text: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const [marker] of text.matchAll(new RegExp(MARKER, "g"))) counts[marker.slice(9, -1)] = (counts[marker.slice(9, -1)] ?? 0) + 1;
  return counts;
}

/** Text in front that ends with a blank, so that it is no part of the secret. */
const filler = (length: number) => (length > 0 ? `${"a".repeat(length - 1)} ` : "");
const LONG_END = ` ${"z ".repeat(1500)}`;
/** The same text with its secrets hidden, and how many there are of each kind. */
function wholeHidden(value: string): { shown: string; counts: Record<string, number> } {
  const { text, hidden } = hideInJson(JSON.stringify({ userAgent: value }));
  return { shown: JSON.parse(text).userAgent, counts: hidden };
}

/** Texts that stand at each place around the cut. They start early enough for a marker that is longer than its secret. */
const around = (text: string): string[] =>
  Array.from({ length: text.length + 60 }, (_, i) => filler(CUT - text.length - 45 + i) + text + LONG_END);

describe("a secret at any place around the cut", () => {
  it.each(ALL)(`shows no part, and is counted or named once: $kind after $before (${ac(8, 9)})`, async ({ kind, before, secret, after }) => {
    const values = around(before + secret + after);
    const { text, events, hiddenSecrets } = await search(values.map((userAgent) => ({ userAgent })));
    let named = 0;
    for (const [i, { userAgent, secretsNotShown, shortened }] of events.entries()) {
      const whole = wholeHidden(values[i]);
      expect(whole.counts).toEqual({ [kind]: 1 });
      if (!shortened) {
        // A private key without an end line reaches to the end of the text, so the rest is short.
        expect(userAgent).toBe(whole.shown);
        expect(secretsNotShown).toBeUndefined();
        continue;
      }
      expect(shortened).toEqual([{ field: "userAgent", length: values[i].length }]);
      // What is shown is the beginning of the text in which the whole secret is hidden.
      expect(userAgent.startsWith(MARK)).toBe(true);
      expect(whole.shown.startsWith(userAgent.slice(MARK.length)), userAgent.slice(-100)).toBe(true);
      const isShown = kind in markersIn(userAgent);
      expect(secretsNotShown).toEqual(isShown ? undefined : [kind]);
      if (!isShown) named++;
    }
    expect(hiddenSecrets[kind] ?? 0).toBe(events.length - named);
    expect(markersIn(text)).toEqual(hiddenSecrets);
    // Both happen, or the places would not be around the cut.
    expect(named).toBeGreaterThan(0);
    expect(named).toBeLessThan(events.length);
  });
});

describe("text that holds no secret", () => {
  // `password=arn:aws:…` names a secret, but its first half looks like a password.
  it.each(HARMLESS)(`does not become one where it is cut: %s (${ac(8)})`, async (harmless) => {
    const values = around(harmless).filter((value) => Object.keys(wholeHidden(value).counts).length === 0);
    expect(values.length).toBeGreaterThan(0);
    const { events, hiddenSecrets } = await search(values.map((userAgent) => ({ userAgent })));
    expect(hiddenSecrets).toEqual({});
    for (const [i, { userAgent, secretsNotShown }] of events.entries()) {
      expect(values[i].startsWith(userAgent.slice(MARK.length))).toBe(true);
      // Only what looks like a secret at the cut is left out too.
      expect(userAgent.length).toBeGreaterThan(CUT - harmless.length - 60);
      expect(secretsNotShown).toBeUndefined();
    }
  });

  it(`keeps a marker of the log without a count (${ac(8)})`, async () => {
    const values = around("[hidden: private key]");
    const { events, hiddenSecrets } = await search(values.map((userAgent) => ({ userAgent })));
    expect(hiddenSecrets).toEqual({});
    for (const [i, { userAgent }] of events.entries()) expect(values[i].startsWith(userAgent.slice(MARK.length))).toBe(true);
  });
});

describe("a secret in the part that is left out", () => {
  it.each(ALL)(`is named in the event, also in the ID of a scope: $kind after $before (${ac(9)})`, async ({ kind, before, secret, after }) => {
    const far = filler(5000) + before + secret + after + LONG_END;
    const near = before + secret + after + LONG_END.repeat(3);
    const { text, events, hiddenSecrets } = await search([{ userAgent: far }, { recipientAccountId: far }, { recipientAccountId: near }]);
    const [agent, account, start] = events;
    expect(agent.secretsNotShown).toEqual([kind]);
    expect(account.secretsNotShown).toEqual([kind]);
    expect(account.scope.id).toMatch(/^\[not listed: an ID of \d+ characters\]$/);
    // The same text is shown in one field and left out in the other, except when its secret reaches to the end.
    if (start.shortened) {
      expect(start.scope.id).toBe(`[not listed: an ID of ${near.length} characters]`);
      expect(start.secretsNotShown).toEqual([kind]);
      expect(markersIn(start.recipientAccountId)).toEqual({ [kind]: 1 });
    }
    expect(markersIn(text)).toEqual(hiddenSecrets);
  });

  it(`is named beside the kinds of the fields that the event does not show, each once (${ac(9)})`, async () => {
    const userAgent = `token ${GITHUB_TOKEN} ${filler(3000)}password=${PASSWORD} and ${ACCESS_KEY_ID}:${SECRET_KEY} and token ${GITHUB_TOKEN}`;
    const { events, hiddenSecrets } = await search([{ userAgent, requestParameters: { key: PRIVATE_KEY, password: PASSWORD } }]);
    expect(events[0].secretsNotShown).toEqual(["private key", "AWS secret key", "password or secret", "GitHub or Slack token"]);
    expect(hiddenSecrets).toEqual({ "GitHub or Slack token": 1 });
    expect(events[0].userAgent).toContain("token [hidden: GitHub or Slack token] aaa");
  });

  it(`adds to the count of the secrets in short values (${ac(8)})`, async () => {
    const long = `Bearer ${WEB_TOKEN} ${filler(3000)}`;
    const { events, hiddenSecrets } = await search([{ userAgent: long, errorCode: `password=${PASSWORD}` }, { userAgent: long }, { userAgent: `Bearer ${WEB_TOKEN}` }]);
    expect(hiddenSecrets).toEqual({ authorization: 3, "password or secret": 1 });
    for (const event of events) expect(event).not.toHaveProperty("secretsNotShown");
  });
});
