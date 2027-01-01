/** Hiding known secrets in plain text, and the list of kinds. */

import { describe, expect, it } from "vitest";
import { hideInText } from "../secrets/hide.js";
import { SECRET_KINDS } from "../secrets/kinds.js";
import { expectSteadySearch } from "./search-growth.js";
import { ACCESS_KEY_ID, EXAMPLES, GITHUB_TOKEN, HARMLESS, MARKDOWN_PIECES, MARKDOWN_SIGNS, PASSWORD, PRIVATE_KEY, SECRET_KEY } from "./secret-examples.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-offline-safety-and-scale/AC-${n}`).join(", ");
const ALL = Object.entries(EXAMPLES).flatMap(([kind, examples]) => examples.map((example) => ({ kind, ...example })));

describe("the list of kinds", () => {
  it(`has examples for every kind, and no others (${ac(7)})`, () => {
    expect(Object.keys(EXAMPLES).sort()).toEqual(SECRET_KINDS.map((kind) => kind.name).sort());
    for (const [kind, examples] of Object.entries(EXAMPLES)) expect(examples.length, kind).toBeGreaterThan(0);
  });
});

describe("a secret in plain text", () => {
  it.each(ALL)(`is replaced by a marker, and nothing else changes: $kind after $before (${ac(1)})`, ({ kind, before, secret, after }) => {
    expect(hideInText(before + secret + after)).toEqual({ text: `${before}[hidden: ${kind}]${after}`, hidden: { [kind]: 1 } });
  });

  it(`is hidden in any letter case of the name, and with _ or - or dots (${ac(1)})`, () => {
    for (const name of ["PASSWORD", "New_Password", "new-password", "db.password", "Master_User_Password"]) {
      expect(hideInText(`${name}=${PASSWORD}`).text, name).toBe(`${name}=[hidden: password or secret]`);
    }
  });

  it.each([
    ["JSON escapes", (text: string) => JSON.stringify(text).slice(1, -1).replaceAll("+", "\\u002b").replaceAll("/", "\\/")],
    ["percent-encoding", encodeURIComponent],
    ["percent-encoding twice", (text: string) => encodeURIComponent(encodeURIComponent(text))],
  ])(`is hidden whole when it is written with %s (${ac(3)})`, (_form, write) => {
    for (const { kind, before, secret, after } of ALL) {
      const { text, hidden } = hideInText(write(before) + write(secret) + write(after));
      expect(text, before + secret).toBe(`${write(before)}[hidden: ${kind}]${write(after)}`);
      expect(hidden).toEqual({ [kind]: 1 });
    }
  });

  it(`is hidden once, however often its quote is escaped (${ac(1, 3)}, code-review F1)`, () => {
    const marker = "[hidden: password or secret]";
    for (const quote of ['"', "'"]) {
      for (let escapes = 0; escapes <= 63; escapes = 2 * escapes + 1) {
        const written = "\\".repeat(escapes) + quote;
        for (const [before, after] of [["password=", " x"], [`{${written}password${written}: `, "}"]]) {
          expect(hideInText(`${before}${written}${PASSWORD}${written}${after}`), before + written).toEqual({
            text: `${before}${written}${marker}${written}${after}`, hidden: { "password or secret": 1 },
          });
        }
      }
    }
  });

  it(`is counted once for each place (${ac(4)})`, () => {
    const text = `password=${PASSWORD} ${GITHUB_TOKEN} passwd=${PASSWORD}`;
    expect(hideInText(text).hidden).toEqual({ "password or secret": 2, "GitHub or Slack token": 1 });
  });

  it(`gets one marker when two kinds find it (${ac(1)})`, () => {
    expect(hideInText(`password=${PRIVATE_KEY}`).text).toBe("password=[hidden: private key]");
  });
});

describe("text that stays", () => {
  it.each(HARMLESS)(`is %s (${ac(16, 17)})`, (text) => {
    expect(hideInText(text)).toEqual({ text, hidden: {} });
    const beside = hideInText(`${text} secret_access_key=${SECRET_KEY} ${text}`);
    expect(beside.text).toBe(`${text} secret_access_key=[hidden: AWS secret key] ${text}`);
  });

  it(`is a marker that was written into the log (${ac(4)})`, () => {
    for (const { name } of SECRET_KINDS) {
      for (const text of [`[hidden: ${name}]`, `password=[hidden: ${name}]`, `Authorization: Bearer [hidden: ${name}] x`, `?AWSAccessKeyId=x&Signature=[hidden: ${name}]`]) {
        expect(hideInText(text), text).toEqual({ text, hidden: {} });
      }
    }
    // A secret behind such words is still hidden.
    expect(hideInText(`password=[hidden: authorization]${PASSWORD}`).text).toBe("password=[hidden: password or secret]");
  });

  it(`is what hiding returned before (${ac(4)})`, () => {
    for (const { before, secret, after } of ALL) {
      const once = hideInText(before + secret + after).text;
      expect(hideInText(once)).toEqual({ text: once, hidden: {} });
    }
  });
});

describe("the values of a presigned URL", () => {
  const secretOf = (kind: string, ending: string) => EXAMPLES[kind]!.find(({ before }) => before.endsWith(ending))!.secret;

  it("are hidden where they were, with the same markers (20261229-presigned-urls-in-reports/AC-9)", () => {
    const token = secretOf("AWS session token", "?X-Amz-Security-Token=");
    const signature = secretOf("presigned URL signature", "&X-Amz-Signature=");
    expect(hideInText(`https://b.s3.amazonaws.com/k?X-Amz-Security-Token=${token}&X-Amz-Signature=${signature}&x-id=GetObject`)).toEqual({
      text: "https://b.s3.amazonaws.com/k?X-Amz-Security-Token=[hidden: AWS session token]&X-Amz-Signature=[hidden: presigned URL signature]&x-id=GetObject",
      hidden: { "AWS session token": 1, "presigned URL signature": 1 },
    });
  });
});

describe("one million characters that almost match", () => {
  /** For each kind, pieces that are repeated. The last piece ends the text. */
  const NEAR: Record<string, string[]> = {
    "private key": ["-----BEGIN ", "-----BEGIN RSA PRIVATE KEY----", "-----BEGIN PRIVATE KEY----- -----END ", "A "],
    "AWS secret key": [`${ACCESS_KEY_ID}:`, "AKIA", "secretaccesskey", "secret_access_key=,", "secret_access_key "],
    "AWS session token": ["session-token ", "sessiontoken=,a", "security-token:", "session_token "],
    "presigned URL signature": ["AWSAccessKeyId=", "?AWSAccessKeyId=&Signature=", "Signature= ", "&Signature"],
    authorization: ["authorization: ", "Bearer ", "Bearer a", "Basic ", "eyJ", "-eyJ", "eyJ.", "-eyJaaaaaaa", "authorization:Bearer "],
    "password in a URL": ["a://", "a://:", "://a:b", "@", "a:", "http://a:a@", "a://a:b/", "a://a:b/ ", "a://a:b/@", "a://a:1,", "a://a:b.", "://a:1.)"],
    "password or secret": ["password", "password=,", "password:", "--password ", "password='", "password=\\\"", "password=a,", "pass_", "password=\\'", "password=[", "password=[\"", "password=[[ ", '"name":"', '"value":"', '"name":"password","value":"', "value=\\'"],
    "GitHub or Slack token": ["ghp_", "xoxb-", "-ghp_", "github_pat_ "],
  };
  const SHARED = ["\\", "%25", "\\u005c", "[hidden: ", "[hidden: authorization]", "a", " ", "-", "arn:aws:", '"', "%5Cu0025"];

  it(`are tried for every kind (${ac(8)})`, () => {
    expect(Object.keys(NEAR).sort()).toEqual(SECRET_KINDS.map((kind) => kind.name).sort());
  });

  it.each([...Object.entries(NEAR).flatMap(([kind, pieces]) => pieces.map((piece) => [kind, piece])), ...SHARED.map((piece) => ["any kind", piece])])(
    `are searched within two seconds for %s: %j (${ac(8)})`,
    (_kind, piece) => {
      expectSteadySearch(hideInText, (length) => piece.repeat(length / piece.length));
      expectSteadySearch(hideInText, (length) => piece + "a".repeat(length));
      expectSteadySearch(hideInText, (length) => `${"a".repeat(length)}${piece}`);
    },
  );

  it.each(MARKDOWN_PIECES)("are searched within two seconds for a name in Markdown: %j (20270101-secrets-after-markdown-names/AC-6)", (piece) => {
    expectSteadySearch(hideInText, (length) => piece.repeat(length / piece.length));
    expectSteadySearch(hideInText, (length) => piece + "a".repeat(length));
    expectSteadySearch(hideInText, (length) => `${"a".repeat(length)}${piece}`);
  });

  it.each(MARKDOWN_SIGNS)("are searched within two seconds for signs before a name: %j (code-review F4, 20270101-secrets-after-markdown-names/AC-6)", (sign) => {
    const { text, hidden } = expectSteadySearch(hideInText, (length) => `${sign.repeat(length / sign.length)} password: ${PASSWORD}`);
    expect(hidden).toEqual({ "password or secret": 1 });
    expect(text.endsWith(" password: [hidden: password or secret]")).toBe(true);
  });
});
