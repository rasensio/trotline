/**
 * Hiding a secret whose name is in bold or in backticks, as people write it in tickets.
 *
 * Verifies: 20270101-secrets-after-markdown-names/AC-1, 20270101-secrets-after-markdown-names/AC-2,
 * 20270101-secrets-after-markdown-names/AC-3, 20270101-secrets-after-markdown-names/AC-4,
 * 20270101-secrets-after-markdown-names/AC-5, 20270101-secrets-after-markdown-names/AC-7,
 * 20270101-secrets-after-markdown-names/AC-8, 20270101-secrets-after-markdown-names/AC-9,
 * 20270101-secrets-after-markdown-names/AC-10
 */

import { describe, expect, it } from "vitest";
import { hideInJson, hideInText } from "../secrets/hide.js";
import { SECRET_KINDS } from "../secrets/kinds.js";
import { EXAMPLES, HARMLESS, PASSWORD } from "./secret-examples.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20270101-secrets-after-markdown-names/AC-${n}`).join(", ");

/** Every name of the list, so that a new one is covered too, and some as people write them. */
const NAMES = [
  ...SECRET_KINDS.flatMap(({ name: kind, fields }) => (fields ?? []).map((name) => ({ kind, name }))),
  { kind: "password or secret", name: "client_secret" },
  { kind: "AWS secret key", name: "aws_secret_access_key" },
  { kind: "AWS session token", name: "X-Amz-Security-Token" },
];

/** What stands before the value. `N` is the name. */
const TABLE = ["**N:** ", "**N**: ", "`N`: ", "`N`= "];
const OTHER_WAYS = [
  "**N=** ", "**N**= ", "**N** = ", "**N:**", "**N**:", "**N=**", "**N**=",
  "__N:__ ", "__N__: ", "__N=__ ", "__N__=", "__N:__",
  "`N:` ", "`N=` ", "`N`:", "`N`=", "`N:`", "`N=`",
  "**`N`:** ", "**`N:`** ", "**`N`**: ", "`**N**`: ", "__`N`:__ ", "***N:*** ", "``N``: ",
];
const PHRASES = ["**Admin N:** ", "**Admin N**: ", "__Admin N:__ ", "__Admin N__: ", "`the N:` ", "- **The new N:** ", "**User:** bob, **N:** "];

/** Expects that only the value is replaced, in plain text and in the text of a field. */
function expectHidden(before: string, value: string, after: string, kind: string): void {
  const text = `${before}[hidden: ${kind}]${after}`;
  const hidden = { [kind]: 1 };
  expect(hideInText(before + value + after), before + after).toEqual({ text, hidden });
  const json = hideInJson(JSON.stringify({ note: before + value + after, next: 1 }));
  expect({ data: JSON.parse(json.text), hidden: json.hidden }, before + after).toEqual({ data: { note: text, next: 1 }, hidden });
}

/** Expects that the text stays, in both. */
function expectKept(text: string): void {
  expect(hideInText(text), text).toEqual({ text, hidden: {} });
  const json = JSON.stringify({ note: text });
  expect(hideInJson(json), text).toEqual({ text: json, hidden: {} });
}

describe("a secret after a name in bold or in backticks", () => {
  it.each([
    ...TABLE.map((form) => [form, ac(1)]),
    ...OTHER_WAYS.map((form) => [form, ac(2)]),
    ...PHRASES.map((form) => [form, ac(3)]),
  ])("is hidden for every name: %s (%s)", (form) => {
    for (const { kind, name } of NAMES) {
      for (const after of ["", " next", "\nnext"]) expectHidden(form.replace("N", name), PASSWORD, after, kind);
    }
  });

  it.each([...TABLE, ...OTHER_WAYS, ...PHRASES])(`is hidden whole in quotes and in backticks: %s (${ac(4)})`, (form) => {
    const before = form.replace("N", "password");
    for (const quote of ['"', "'"]) expectHidden(before + quote, `two words, ${PASSWORD}`, `${quote} next`, "password or secret");
    // Without a blank, the backticks of the name and of the value would be one run.
    if (!before.endsWith("`")) expectHidden(`${before}\``, `two words, ${PASSWORD}`, "` next", "password or secret");
  });

  it(`leaves no part when the value holds a backtick (${ac(4)})`, () => {
    for (const value of ["`abc`def", "`abc`{def", "`abc`)=`def"]) {
      expect(hideInText(`**password:** ${value} next`).text, value).toBe("**password:** [hidden: password or secret] next");
    }
  });

  it(`leaves no word when something is joined to the closing backtick (${ac(4)})`, () => {
    for (const joined of ["|note|", "<br>", "/next", "—then", ".Next"]) {
      const { text } = hideInText(`**password:** \`two words ${PASSWORD}\`${joined}`);
      expect(text, joined).toMatch(/^\*\*password:\*\* \[hidden: password or secret\]/);
      expect(text, joined).not.toContain(PASSWORD);
      expect(text, joined).not.toContain("words");
    }
    expect(hideInText(`**password:** \`a b\`password: ${PASSWORD} next`).text).not.toContain(PASSWORD);
  });

  it.each([
    ["JSON escapes", (text: string) => JSON.stringify(text).slice(1, -1)],
    ["percent-encoding", encodeURIComponent],
    ["percent-encoding of every sign", (text: string) => encodeURIComponent(text).replaceAll("*", "%2A")],
  ])(`is hidden when it is written with %s (${ac(5)})`, (_form, write) => {
    for (const form of TABLE) {
      for (const { kind, name } of NAMES) {
        for (const [open, close] of [["", ""], ['"', '"']]) {
          const before = write(form.replace("N", name) + open);
          expect(hideInText(`${before}${write(PASSWORD)}${write(`${close} next`)}`), before).toEqual({
            text: `${before}[hidden: ${kind}]${write(`${close} next`)}`, hidden: { [kind]: 1 },
          });
        }
      }
    }
  });

  it(`is hidden when another name stands before it (${ac(1, 2)})`, () => {
    for (const before of ["**Password:** password: ", "**Login password:** password = ", "`password:` --password "]) {
      const { text } = hideInText(`${before}${PASSWORD} next`);
      expect(text, before).not.toContain(PASSWORD);
      expect(text, before).toMatch(/ next$/);
    }
  });
});

describe("a value that is no secret after such a name", () => {
  const ARN = "arn:aws:secretsmanager:us-east-1:111122223333:secret:prod/db-AbCdEf";

  it.each([...TABLE, ...OTHER_WAYS, ...PHRASES])(`stays: %s (${ac(9)})`, (form) => {
    const before = form.replace("N", "password");
    for (const value of ["null", "****", ARN, "[hidden: password or secret]", "HIDDEN_DUE_TO_SECURITY_REASONS"]) {
      expectKept(`${before}${value} next`);
      if (!before.endsWith("`")) expectKept(`${before}\`${value}\` next`);
    }
  });

  it(`is a masked value behind a sign that closed already (${ac(8)})`, () => {
    for (const text of ["**password:**[hidden: password or secret] password=** next", "**Note**\npassword=** next"]) expectKept(text);
  });

  it(`in backticks or in quotes does not keep a secret after it readable (code-review F2, code-review F11, ${ac(7)})`, () => {
    for (const quote of ["`", '"', "'"]) {
      for (const between of [",", "&", ", ", " "]) {
        for (const form of TABLE) {
          const before = `${form.replace("N", "password")}${quote}arn:aws:iam::111122223333:user/bob${between}password=`;
          const { text } = hideInText(`${before}${PASSWORD}${quote} next`);
          // With a blank in it, the value is no ARN, and all of it is hidden.
          if (!between.includes(" ")) expect(text, before).toContain("arn:aws:iam::111122223333:user/bob");
          expect(text, before).not.toContain(PASSWORD);
          expect(text, before).toMatch(/ next$/);
        }
      }
    }
  });
});

describe("what was so before stays so", () => {
  it(`hides every example with the same marker (${ac(7)})`, () => {
    for (const [kind, examples] of Object.entries(EXAMPLES)) {
      for (const { before, secret, after } of examples) {
        const text = before + secret + after;
        const hidden = hideInText(text);
        expect(hidden.text, text).toContain(`[hidden: ${kind}]`);
        expect(hidden.text, text).not.toContain(secret);
        expect(JSON.parse(hideInJson(JSON.stringify({ note: text })).text).note, text).toBe(hidden.text);
      }
    }
  });

  it(`keeps every harmless text (${ac(7)})`, () => {
    for (const text of HARMLESS) expectKept(text);
  });

  it(`keeps a masked value and the words after it (${ac(8)})`, () => {
    for (const text of ["password=**** user=bob", "password: **** next", "password=** next"]) expectKept(text);
  });

  it(`keeps a name in bold or in backticks without = or : (${ac(10)})`, () => {
    for (const text of ["the **password** policy", "the `password` policy", "| **password** | `password` | text |"]) expectKept(text);
  });
});
