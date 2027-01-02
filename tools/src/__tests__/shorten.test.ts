/** What an event shows of a very long value, and what it says about that. Secrets have their own test. */

import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { readScopePolicy, type ScopePolicy } from "../scope-policy.js";
import { hideInJson } from "../secrets/hide.js";
import { leftOutId, MAX_VALUE, shortenEvent } from "../shorten.js";
import { withServer } from "./ask.js";
import { expectSteadySearch } from "./search-growth.js";
import type { Json } from "./aws-convert.js";

// 20270101-very-long-values/AC-4, 20270101-very-long-values/AC-5, 20270101-very-long-values/AC-6, 20270101-very-long-values/AC-11
const ac = (...numbers: number[]) => numbers.map((n) => `20270101-very-long-values/AC-${n}`).join(", ");
const MARK = "[shortened] ";

const folders: string[] = [];
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })));

/** The event of evidence_search for this CloudTrail record, and the whole answer. */
async function search(record: Json, policy?: ScopePolicy): Promise<{ event: Json; answer: Json }> {
  const folder = mkdtempSync(join(tmpdir(), "shorten-"));
  folders.push(folder);
  writeFileSync(join(folder, "cloudtrail-mgmt.jsonl"), JSON.stringify({ eventTime: "2026-08-28T12:00:00Z", ...record }));
  const answer = await withServer(new LocalBundleBackend(folder), async (ask) => JSON.parse(await ask("evidence_search")), policy);
  return { event: answer.events[0], answer };
}

/** The length of a value as the answer writes it. */
const written = (value: string) => JSON.stringify(value).length - 2;

describe("a value", () => {
  // Written with one character, with two, and with six.
  it.each([["a", 1024], ['"', 512], ["\u0001", 170]])(`of %j is whole up to 1,024 characters as written (${ac(11)})`, async (character, most) => {
    const whole = character.repeat(most);
    const { event } = await search({ userAgent: whole });
    expect(event.userAgent).toBe(whole);
    expect(event).not.toHaveProperty("shortened");

    const { event: longer } = await search({ userAgent: whole + character });
    expect(longer.shortened).toEqual([{ field: "userAgent", length: most + 1 }]);
    expect(longer.userAgent.startsWith(MARK + character)).toBe(true);
    expect(written(longer.userAgent)).toBeLessThanOrEqual(MAX_VALUE);
    // As much is shown as fits.
    expect(written(longer.userAgent + character)).toBeGreaterThan(MAX_VALUE);
  });

  it(`that is longer shows its beginning, and the list names it with its full length (${ac(4)})`, async () => {
    const userAgent = `Mozilla/5.0 ${Array.from({ length: 50_000 }, (_, i) => i).join(" ")}`;
    const { event } = await search({ userAgent, errorCode: "x".repeat(3000), eventName: "GetObject" });
    expect(event.userAgent).toBe(MARK + userAgent.slice(0, MAX_VALUE - MARK.length));
    expect(event.shortened).toEqual(expect.arrayContaining([{ field: "userAgent", length: userAgent.length }, { field: "errorCode", length: 3000 }]));
    expect(event.shortened).toHaveLength(2);
    expect(event.operation).toBe("GetObject");
  });

  it(`is never cut inside a character or an escape (${ac(4)})`, () => {
    for (const piece of ["😀", "\n", '\\"', "\u0001", "\ud800", "é"]) {
      for (let shift = 0; shift < 12; shift++) {
        const value = "a".repeat(shift) + piece.repeat(2000);
        const shown = shortenEvent({ note: value }).event.note as string;
        expect(shown.startsWith(MARK)).toBe(true);
        const rest = shown.slice(MARK.length);
        expect(value.startsWith(rest)).toBe(true);
        expect((rest.length - shift) % (piece === '\\"' ? 1 : piece.length)).toBe(0);
        expect(written(shown)).toBeLessThanOrEqual(MAX_VALUE);
        expect(written(shown)).toBeGreaterThan(MAX_VALUE - 12);
      }
    }
  });

  it(`that is not text stays, and the event that was given is not changed (${ac(4)})`, () => {
    const event = { a: null, b: 7, c: true, d: ["x".repeat(2000)], scope: "unknown", e: "y".repeat(2000) };
    const before = structuredClone(event);
    const { e, shortened, ...rest } = shortenEvent(event).event;
    expect(event).toEqual(before);
    expect(rest).toEqual({ a: null, b: 7, c: true, d: before.d, scope: "unknown" });
    expect(shortened).toEqual([{ field: "e", length: 2000 }]);
  });
});

describe("the ID of a scope", () => {
  const long = "9".repeat(5000);

  it(`is whole up to the same limit, and longer ones are left out whole (${ac(5, 11)})`, async () => {
    const { event: whole } = await search({ recipientAccountId: "9".repeat(MAX_VALUE) });
    expect(whole.scope.id).toBe("9".repeat(MAX_VALUE));
    expect(whole).not.toHaveProperty("shortened");

    const { event, answer } = await search({ recipientAccountId: long });
    expect(event.scope).toEqual({ type: "account", id: "[not listed: an ID of 5000 characters]" });
    expect(event.shortened).toContainEqual({ field: "scope.id", length: 5000 });
    // The list of all scopes uses the same words.
    expect(answer.scopes.found[0].scope).toEqual(event.scope);
    expect(event.scope.id).toBe(leftOutId(5000));
  });

  it(`has the status of the whole ID (${ac(5)})`, async () => {
    const declared = (...ids: string[]) => readScopePolicy(ids.map((id) => `account:${id}`).join(","));
    expect((await search({ recipientAccountId: long })).event.scopeStatus).toBe("notCompared");
    expect((await search({ recipientAccountId: long }, declared("111122223333"))).event.scopeStatus).toBe("outOfScope");
    expect((await search({ recipientAccountId: long }, declared(long))).event.scopeStatus).toBe("inScope");
    // One that differs only in the part that nobody sees.
    expect((await search({ recipientAccountId: `${long}1` }, declared(`${long}2`))).event.scopeStatus).toBe("outOfScope");
  });
});

describe("a log that holds the same words", () => {
  it(`is not listed as shortened (${ac(6)})`, async () => {
    const userAgent = `${MARK}Mozilla/5.0`;
    const { event } = await search({ userAgent, recipientAccountId: leftOutId(5000), shortened: [{ field: "userAgent", length: 9 }] });
    expect(event.userAgent).toBe(userAgent);
    expect(event.scope.id).toBe(leftOutId(5000));
    expect(event).not.toHaveProperty("shortened");
    expect(event.notShown).toContain("shortened");
  });

  it(`is listed when its value is really shortened, with the length of the log (${ac(4, 6)})`, async () => {
    const userAgent = MARK + "x".repeat(2000);
    const { event } = await search({ userAgent });
    expect(event.userAgent.startsWith(MARK + MARK)).toBe(true);
    expect(event.shortened).toEqual([{ field: "userAgent", length: 2012 }]);
  });
});

describe("a short value with many secrets (code-review F2)", () => {
  // Each secret of one character becomes a marker of 28, so these texts are short only in the log.
  it.each([["with commas", "'a',"], ["without commas", "'a'"]])(`is shortened when its markers make it too long, %s (${ac(11)})`, (_, piece) => {
    for (let count = 1; count <= 50; count++) {
      const userAgent = `passwd=[${piece.repeat(count)}]`;
      const whole = hideInJson(JSON.stringify({ userAgent })).text.length - '{"userAgent":""}'.length;
      const { event } = shortenEvent({ userAgent });
      const answer = JSON.parse(hideInJson(JSON.stringify(event)).text);
      expect(written(answer.userAgent)).toBeLessThanOrEqual(MAX_VALUE);
      expect("shortened" in event).toBe(whole > MAX_VALUE);
    }
  });
});

describe("the time to shorten hostile values (code-review F4)", () => {
  const TEXTS: [string, string][] = [
    ["settings", "password="], ["settings with a value", "password=x "], ["an open list", "passwd=['a',"], ["a list", "'a',"],
    ["options", "--password "], ["sign-ins", "Bearer "], ["URLs", "a://b:c@"], ["JSON", '{"password":"'], ["escapes", '\\"'], ["marks", MARK],
  ];

  it.each(TEXTS)("grows in step with the length of one value: %s", (_, piece) => {
    expectSteadySearch((userAgent) => shortenEvent({ userAgent }), (length) => piece.repeat(length / piece.length));
  });

  // Here the shown parts are most of the text, so searching them again counts.
  it.each(TEXTS)("grows in step with the number of values: %s", (_, piece) => {
    const size = 1100;
    const shortenAll = (text: string) => {
      for (let at = 0; at < text.length; at += size) shortenEvent({ userAgent: text.slice(at, at + size) });
    };
    expectSteadySearch(shortenAll, (length) => piece.repeat(length / piece.length));
  });
});
