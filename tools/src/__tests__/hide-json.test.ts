/** Hiding known secrets in JSON text. */

import { describe, expect, it } from "vitest";
import { hideInJson, secretsInJson } from "../secrets/hide.js";
import { expectSteadySearch } from "./search-growth.js";
import { ACCESS_KEY_ID, EXAMPLES, HARMLESS, MARKDOWN_PIECES, MARKDOWN_SIGNS, PASSWORD, PRIVATE_KEY, SECRET_KEY, SESSION_TOKEN, WEB_TOKEN } from "./secret-examples.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-offline-safety-and-scale/AC-${n}`).join(", ");
const ALL = Object.entries(EXAMPLES).flatMap(([kind, examples]) => examples.map((example) => ({ kind, ...example })));
const WITH_FIELD = ALL.filter((example) => example.field !== undefined);

/** The parsed result, and the counts. */
function hidden(data: unknown) {
  const { text, hidden: counts } = hideInJson(JSON.stringify(data));
  return { data: JSON.parse(text), counts };
}
const NAMED = "[hidden: password or secret]";

describe("a secret in JSON", () => {
  it.each(ALL)(`is replaced in the text of a field: $kind after $before (${ac(1)})`, ({ kind, before, secret, after }) => {
    expect(hidden({ note: before + secret + after, next: 1 })).toEqual({
      data: { note: `${before}[hidden: ${kind}]${after}`, next: 1 }, counts: { [kind]: 1 },
    });
  });

  it.each(ALL)(`is replaced in the name of a field: $kind after $before (${ac(2)})`, ({ kind, before, secret, after }) => {
    expect(hidden({ [before + secret + after]: 1 })).toEqual({ data: { [`${before}[hidden: ${kind}]${after}`]: 1 }, counts: { [kind]: 1 } });
  });

  it.each(WITH_FIELD)(`is the whole value of the field $field (${ac(1)})`, ({ kind, secret, field }) => {
    const marker = `[hidden: ${kind}]`;
    expect(hidden({ [field!]: secret, user: "bob" })).toEqual({ data: { [field!]: marker, user: "bob" }, counts: { [kind]: 1 } });
    // Also in a list, and in the forms in which requests are logged.
    expect(hidden({ [field!]: [secret, [secret]], user: ["bob"] }).data).toEqual({ [field!]: [marker, [marker]], user: ["bob"] });
    for (const [name, value] of [["name", "value"], ["Key", "Value"], ["ParameterKey", "ParameterValue"], ["parameter_name", "parameter_value"], ["optionName", "value"]]) {
      expect(hidden([{ [name]: field, [value]: secret }]).data).toEqual([{ [name]: field, [value]: marker }]);
      expect(hidden([{ [value]: [secret], [name]: field }]).data).toEqual([{ [value]: [marker], [name]: field }]);
    }
  });

  it(`is found in an authorization header, however short (${ac(1)})`, () => {
    const marked = "Bearer [hidden: authorization]";
    expect(hidden({ Authorization: "Bearer abc" }).data).toEqual({ Authorization: marked });
    expect(hidden({ headers: { "proxy-authorization": ["Bearer abc"] } }).data).toEqual({ headers: { "proxy-authorization": [marked] } });
    expect(hidden({ name: "Authorization", value: "Bearer abc" }).data).toEqual({ name: "Authorization", value: marked });
    expect(hidden({ note: "Bearer abc" }).counts).toEqual({});
  });

  it(`does not reach the fields beside it, below it or after it (${ac(16)})`, () => {
    const data = {
      password: { id: "a", list: ["b"] }, user: "bob", passwords: 2, clientSecret: null, passwd: true, privateKey: 7,
      tags: [{ key: "DB_PASSWORD", note: "c" }, { value: "d" }], name: "password", other: [{ value: "e" }],
    };
    expect(hidden(data)).toEqual({ data, counts: {} });
  });
});

describe("a secret in another form", () => {
  it(`is hidden in JSON text inside a field, however deep (${ac(3)})`, () => {
    let inner: unknown = { Statement: [{ password: PASSWORD, url: `https://bob:${PASSWORD}@db/x` }], pem: PRIVATE_KEY };
    let expected: unknown = {
      Statement: [{ password: NAMED, url: "https://bob:[hidden: password in a URL]@db/x" }], pem: "[hidden: private key]",
    };
    for (let level = 0; level < 5; level++) {
      inner = { policyDocument: JSON.stringify(inner) };
      expected = { policyDocument: JSON.stringify(expected) };
      expect(hidden(inner).data).toEqual(expected);
    }
  });

  it(`is hidden by its name, its list or its pair in JSON text inside a field (${ac(1, 3)})`, () => {
    // None of these three can be found without reading the inner text as JSON.
    const inner = (secret: string) =>
      JSON.stringify({ environment: [{ name: "DB_PASSWORD", value: secret }], password: [secret], clientSecret: [[secret]] });
    expect(hidden({ policyDocument: inner(PASSWORD) })).toEqual({
      data: { policyDocument: inner(NAMED) }, counts: { "password or secret": 3 },
    });
  });

  it(`is hidden in a percent-encoded document (${ac(3)})`, () => {
    const document = (password: string) => JSON.stringify({ a: "x\"y", password });
    const { data } = hidden({ document: encodeURIComponent(document(PASSWORD)) });
    expect(decodeURIComponent(data.document)).toBe(document(NAMED));
  });

  it(`is hidden whole when the record writes it with escapes (${ac(3, 5)})`, () => {
    const escaped = [...SECRET_KEY].map((c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`).join("");
    const json = `{ "secret\\u0041ccessKey": "${escaped}", "n": 1.0, "u": "\\u0041\\/" }`;
    expect(hideInJson(json).text).toBe('{ "secret\\u0041ccessKey": "[hidden: AWS secret key]", "n": 1.0, "u": "\\u0041\\/" }');
    const pair = `{"note":"${ACCESS_KEY_ID}:${SECRET_KEY.replace("/", "\\/").replace("+", "\\u002b")} x"}`;
    expect(hideInJson(pair).text).toBe(`{"note":"${ACCESS_KEY_ID}:[hidden: AWS secret key] x"}`);
  });

  it(`is hidden in text that only looks like JSON (${ac(3)})`, () => {
    expect(hidden({ body: `{"password":"${PASSWORD}","cut` }).data).toEqual({ body: `{"password":"${NAMED}","cut` });
  });
});

describe("the text around a secret", () => {
  it(`stays exactly as it was, and the result is valid JSON (${ac(5)})`, () => {
    const around = (secret: string) =>
      ` { "big": 12345678901234567890, "n": 1.0e2,\t"same": 1, "same": 2, "t": "\\u0041\\/\\n\\"é😀",\r\n "list": [ "}]", { } , [], null ],` +
      ` "password" : "${secret}", "session": {"sessionToken":"${secret}"}, "last": "\\\\" } `;
    expect(hideInJson(around("")).text).toBe(around(""));
    const { text, hidden: counts } = hideInJson(around(PASSWORD));
    expect(text).toBe(around("@").replace("@", NAMED).replace("@", "[hidden: AWS session token]"));
    expect(counts).toEqual({ "AWS session token": 1, "password or secret": 1 });
    expect(() => JSON.parse(text)).not.toThrow();
  });

  it.each(HARMLESS)(`stays when it is %s (${ac(16, 17)})`, (text) => {
    const data = { note: text, list: [text], [text]: 1, nested: JSON.stringify({ text }) };
    expect(hidden(data)).toEqual({ data, counts: {} });
    expect(hidden({ ...data, password: PASSWORD }).data).toEqual({ ...data, password: NAMED });
  });

  it(`stays when a name only looks related (${ac(17)})`, () => {
    const data = {
      clientToken: "5f1c", inputTokens: "12", nextToken: "AAMA", secretId: "prod/db", secretArn: "x", passwordResetRequired: "true",
      SignatureVersion: "SigV4", signature: "abc", checksumSHA256: "abc=", commitId: "81e9aaa", accessKeyId: ACCESS_KEY_ID,
      password: "HIDDEN_DUE_TO_SECURITY_REASONS", masterUserPassword: "****", newPassword: "",
      DB_PASSWORD: "arn:aws:secretsmanager:us-east-1:111122223333:secret:prod/db-AbCdEf",
      environment: [{ name: "DB_PASSWORD", value: "arn:aws:ssm:us-east-1:111122223333:parameter/db" }],
    };
    expect(hidden(data)).toEqual({ data, counts: {} });
  });

  it(`holds markers of the log itself without a count (${ac(4)})`, () => {
    const data = { password: NAMED, note: `password=${NAMED}`, Authorization: "Bearer [hidden: authorization]", raw: JSON.stringify({ password: NAMED }) };
    expect(hidden(data)).toEqual({ data, counts: {} });
    expect(hidden({ ...data, sessionToken: SESSION_TOKEN }).counts).toEqual({ "AWS session token": 1 });
  });
});

describe("the places of the secrets (20270101-very-long-values/AC-8, 20270101-very-long-values/AC-9)", () => {
  /** Puts the markers in the places. This fails when two of them overlap or are not in order. */
  function withMarkers(json: string) {
    const counts: Record<string, number> = {};
    let text = "";
    let from = 0;
    for (const { start, end, kind, marker } of secretsInJson(json)) {
      expect(start).toBeGreaterThanOrEqual(from);
      expect(end).toBeGreaterThan(start);
      text += json.slice(from, start) + marker;
      counts[kind] = (counts[kind] ?? 0) + 1;
      from = end;
    }
    return { text: text + json.slice(from), hidden: counts };
  }

  it.each(ALL)("are those that are hidden: $kind after $before", ({ before, secret, after, field }) => {
    const text = before + secret + after;
    const json = JSON.stringify({ note: text, [field ?? "other"]: secret, inner: JSON.stringify({ text }), twice: `${text} ${text}` });
    expect(withMarkers(json)).toEqual(hideInJson(json));
    expect(secretsInJson(json).length).toBeGreaterThan(0);
  });

  it("are joined where two kinds overlap", () => {
    const json = JSON.stringify({ password: `https://bob:${PASSWORD}@db/x` });
    expect(secretsInJson(json)).toHaveLength(1);
    expect(withMarkers(json)).toEqual(hideInJson(json));
  });

  it.each(HARMLESS)("are none in %s", (text) => {
    expect(secretsInJson(JSON.stringify({ note: text }))).toEqual([]);
  });
});

describe("hostile JSON", () => {
  // Each text is made for a length of about one million characters, and for shorter ones.
  const within = (jsonOf: (length: number) => string) => expectSteadySearch(hideInJson, jsonOf);

  it(`can be nested as deep as it likes (${ac(8)})`, () => {
    const { hidden: counts } = within((length) => `${"[".repeat(length * 0.4)}{"password":"${PASSWORD}"}${"]".repeat(length * 0.4)}`);
    expect(counts).toEqual({ "password or secret": 1 });
    within((length) => `${'{"a":'.repeat(length * 0.2)}1${"}".repeat(length * 0.2)}`);
    within((length) => JSON.stringify({ a: "[".repeat(length) }));
    within((length) => JSON.stringify({ a: "[".repeat(length * 0.4) + "]".repeat(length * 0.4) }));
  });

  it.each<[string, (length: number) => string]>([
    ["pairs", (length) => `{${'"name":"password","value":"x",'.repeat(length * 0.035)}"a":1}`],
    ["escapes", (length) => JSON.stringify({ a: "\\".repeat(length * 0.5) })],
    ["quotes", (length) => JSON.stringify({ a: '"'.repeat(length * 0.5) })],
    ["encoded quotes", (length) => JSON.stringify({ a: "%2522".repeat(length * 0.2) })],
    ["tokens", (length) => JSON.stringify({ a: `${WEB_TOKEN} `.repeat(length * 0.015) })],
  ])(`with very many %s is searched within two seconds (${ac(8)})`, (_what, jsonOf) => {
    within(jsonOf);
  });

  it.each(MARKDOWN_PIECES)("with very many %j in a field is searched within two seconds (20270101-secrets-after-markdown-names/AC-6)", (piece) => {
    within((length) => JSON.stringify({ a: piece.repeat(length / piece.length) }));
    within((length) => JSON.stringify({ a: piece + "a".repeat(length) }));
  });

  it.each(MARKDOWN_SIGNS)("with very many %j before a name is searched within two seconds (code-review F4, 20270101-secrets-after-markdown-names/AC-6)", (sign) => {
    const { hidden: counts } = within((length) => JSON.stringify({ a: `${sign.repeat(length / sign.length)} password: ${PASSWORD}` }));
    expect(counts).toEqual({ "password or secret": 1 });
  });

  it(`with JSON inside JSON many times over is searched within two seconds (${ac(8)})`, () => {
    within((length) => {
      let json = JSON.stringify({ name: "password", value: "x".repeat(1000) });
      while (json.length < length) json = JSON.stringify({ name: "a", value: json });
      return json;
    });
  });
});
