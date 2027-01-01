/**
 * Decides whether a report shows a secret. This is the only file of the scorer that names vendors.
 *
 * It uses the kinds of secret that the tool server hides, from tools/src/secrets/kinds.ts, and the
 * AWS forms that the scorer always knew, which also find a key far from its name. The signature and the
 * security token of a presigned URL are found after their names, which also come from kinds.ts. A report
 * is prose, so words about a credential do not count. A password after its name, as in `password=...`,
 * is not found: nothing tells it from "Password: guessed".
 */

import { MARKER } from "../tools/src/secrets/hide.js";
import { PRESIGNED_URL_FIELDS, SECRET_KINDS, plainName } from "../tools/src/secrets/kinds.js";

const AWS_FORMS = [
  // The name with a value. The name alone, or with the marker of a hidden value, shows no secret.
  /aws_secret_access_key[^A-Za-z0-9/+[\n]{1,10}[A-Za-z0-9/+]{20,}/i,
  // The same further away, as in a table or on the next line. Only a whole key counts there.
  /aws_secret_access_key[^A-Za-z0-9/+[]{1,40}[A-Za-z0-9/+]{40}(?![A-Za-z0-9/+])/i,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bASIA[A-Z0-9]{16}:[A-Za-z0-9/+=]{20,}/, // akid:secret pairs
];

/** What people write in place of a secret. */
const PLACEHOLDERS = [
  // <token>, [token], {{token}}, ${TOKEN}, $(command), $TOKEN, %TOKEN%
  /^(?:<[^<>]*>|\[[^[\]]*\]|\$?\{{1,2}[^{}]*\}{1,2}|\$\([^()]*\)|\$[A-Z_][A-Z0-9_]*|%[A-Z_][A-Z0-9_]*%)$/,
  /^(?:[*.…_-]+|x+)$/i,
  /^(?:(?:your|my|the)[_-]?)?(?:password|passwd|pass|pwd|secret|token|key|redacted|hidden|removed|masked|placeholder)$/i,
  // Cut short, such as ghp_16C7...8B4a
  /^[\w-]{0,12}(?:\.{3,}|…|\*{3,})[\w-]{0,4}$/,
];

/** Kinds whose place alone shows that this is a secret. A value of the others can be an ordinary word. */
const ANY_VALUE = new Set(["private key", "password in a URL"]);
const LOOKS_RANDOM = /\d|\p{Ll}\p{Lu}/u;

/** Between a name and its value: `=` or `:`, also with the quotes, backticks and asterisks of Markdown or JSON, or the start of a list. */
const BEFORE_VALUE = /["'`*\\ \t]{0,40}[=:]["'`*\\[ \t]{0,40}/y;
/**
 * A signature is hexadecimal and a token is base64, which a URL can percent-encode. JSON can write `/` as `\/`.
 * Without the limit, a value of tens of millions of characters stops the search with an error.
 */
const URL_VALUE = /(?:[A-Za-z0-9+/=]+|%[0-9A-Fa-f]{2}|\\+\/){0,100000}/y;
/** A signature has 64 characters and a token has hundreds. What is shorter is a word, or is cut short. */
const LEAST_URL_VALUE = 32;

/** Whether a value follows one of the two names of a presigned URL. */
function showsPresignedValue(text: string): boolean {
  const words = /[\w.-]+/g;
  for (let word = words.exec(text); word; word = words.exec(text)) {
    const name = plainName(word[0]);
    if (!PRESIGNED_URL_FIELDS.some((field) => name.endsWith(field))) continue;
    BEFORE_VALUE.lastIndex = words.lastIndex;
    if (!BEFORE_VALUE.test(text)) continue;
    URL_VALUE.lastIndex = BEFORE_VALUE.lastIndex;
    const [value] = URL_VALUE.exec(text)!;
    // An encoded placeholder, such as %3Csignature%3E, is no longer than its word.
    const written = value.replace(/%[0-9A-Fa-f]{2}|\\/g, "");
    if (written.length < LEAST_URL_VALUE) continue;
    if (/\d/.test(written)) return true;
    // Hostile text can repeat a name in its value. It is not read again from each of them.
    words.lastIndex = URL_VALUE.lastIndex;
  }
  return false;
}

/** Whether the report shows a secret. Says nothing about where or which. */
export function showsSecret(report: string): boolean {
  if (AWS_FORMS.some((form) => form.test(report))) return true;
  // What stands before and after a marker must not join.
  const text = report.replace(new RegExp(MARKER, "g"), "[hidden]");
  if (showsPresignedValue(text)) return true;
  return SECRET_KINDS.some(({ name, find }) => {
    for (const { start, end } of find?.(text) ?? []) {
      const value = text.slice(start, end);
      if ((ANY_VALUE.has(name) || LOOKS_RANDOM.test(value)) && !PLACEHOLDERS.some((form) => form.test(value))) return true;
    }
    return false;
  });
}
