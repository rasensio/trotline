/**
 * The kinds of secret that the tool server hides. This is the only list of them.
 *
 * To add a kind, add one entry here, and its examples in `__tests__/secret-examples.ts`. The
 * order counts: when two kinds find the same place, the first one names it.
 *
 * Evidence is untrusted, so a `find` must take time in proportion to the length of the text.
 * A pattern has no open-ended repeat before a part that can fail to match, unless the repeat
 * uses up the text that it read.
 */

export interface Span {
  start: number;
  end: number;
}

export interface SecretKind {
  /** Shown in the marker and in the count, such as "AWS secret key". */
  name: string;
  /**
   * Field and setting names whose whole text value is the secret: small letters, without `_`,
   * `-` or dots. A longer name counts when it ends with one of these.
   */
  fields?: readonly string[];
  /**
   * Places in plain text that hold the secret, without the text around it. `name` is the field
   * that holds the text, when there is one.
   */
  find?(text: string, name?: string): Iterable<Span>;
}

/** A name as `fields` writes it. */
export const plainName = (name: string): string => name.replace(/[_.-]/g, "").toLowerCase();

/** What the last group of `pattern` matches. The group must be at the end of the match. */
function* lastGroup(text: string, pattern: RegExp, accept: (found: string) => boolean = () => true): Iterable<Span> {
  for (const match of text.matchAll(pattern)) {
    const found = match.at(-1)!;
    const end = match.index + match[0].length;
    if (accept(found)) yield { start: end - found.length, end };
  }
}

/** Without the dots at the end, which belong to the sentence around it. */
function withoutLastDots(text: string, { start, end }: Span): Span {
  while (end > start && text[end - 1] === ".") end--;
  return { start, end };
}

const KEY_NAME = "(?:[A-Z0-9]{1,20} ){0,4}PRIVATE KEY(?: BLOCK)?-----";

function* privateKeys(text: string): Iterable<Span> {
  if (!text.includes("-----BEGIN ")) return;
  const begin = new RegExp(`-----BEGIN ${KEY_NAME}`, "g");
  const finish = new RegExp(`-----END ${KEY_NAME}`, "g");
  for (let first = begin.exec(text); first; first = begin.exec(text)) {
    finish.lastIndex = begin.lastIndex;
    const end = finish.exec(text) ? finish.lastIndex : text.length;
    yield { start: first.index, end };
    begin.lastIndex = end;
  }
}

/** The name can also stand before the value without `=` or `:`, as in `aws configure set`. */
function* awsSecretKeys(text: string): Iterable<Span> {
  yield* lastGroup(text, /\b(?:AKIA|ASIA)[A-Z0-9]{16}:([A-Za-z0-9/+]{40})/g);
  yield* lastGroup(text, /secret[_-]?access[_-]?key[^\w/+[]{1,10}([A-Za-z0-9/+]{40})(?![A-Za-z0-9/+])/gi);
}

/** The older form of a presigned URL. The name alone says too little. */
function* oldUrlSignatures(text: string): Iterable<Span> {
  if (!/AWSAccessKeyId=/i.test(text)) return;
  for (const { 0: url, index } of text.matchAll(/[^\s"'<>]+/g)) {
    if (!/AWSAccessKeyId=/i.test(url)) continue;
    for (const { start, end } of lastGroup(url, /(?:^|[?&])Signature=([^&#]+)/gi)) yield { start: index + start, end: index + end };
  }
}

/** Whether this is `user:password` in base64. */
function isUserAndPassword(base64: string): boolean {
  const decoded = Buffer.from(base64, "base64").toString("latin1");
  // Other words after "Basic" decode to control characters.
  return decoded.includes(":") && !/[\x00-\x1f\x7f]/.test(decoded);
}

/** A JSON Web Token starts with `{"` in base64, and has at least three parts. */
function* webTokens(text: string): Iterable<Span> {
  if (!text.includes("eyJ")) return;
  for (const { 0: run, index } of text.matchAll(/[\w.-]+/g)) {
    let start = 0;
    const parts = run.split(".");
    for (let i = 0; i + 2 < parts.length; i++) {
      const inPart = parts[i].search(/(?<![A-Za-z0-9])eyJ[\w-]{7}/);
      if (inPart >= 0) {
        yield withoutLastDots(text, { start: index + start + inPart, end: index + run.length });
        break;
      }
      start += parts[i].length + 1;
    }
  }
}

function* authorizations(text: string, name?: string): Iterable<Span> {
  if (name !== undefined && plainName(name).endsWith("authorization")) {
    yield* lastGroup(text, /^\s{0,20}(?:Bearer|Basic)\s{1,20}(\S+)/gi);
  }
  // Most texts hold none of these words, and need only this one search.
  if (/\b(?:bearer|basic)\s/i.test(text)) yield* signIns(text);
  yield* webTokens(text);
}

function* signIns(text: string): Iterable<Span> {
  yield* lastGroup(text, /authorization["']?\s{0,20}[=:]\s{0,20}["']?(?:Bearer|Basic)\s{1,20}([^\s"',;&]+)/gi);
  yield* lastGroup(text, /\bBearer\s{1,20}([\w.~+/=-]{16,})/gi, (token) => /\d/.test(token));
  yield* lastGroup(text, /\bBasic\s{1,20}([\w+/=-]{4,})/gi, isUserAndPassword);
}

/** Whether the part before a path, without an `@`, is hosts with ports, as text around it can end it. */
function isHostAndPort(authority: string): boolean {
  let end = authority.length;
  while (end > 0 && ".,;)]}\\".includes(authority[end - 1])) end--;
  return authority[0] === "[" || /^[^:]*:\d*(?:,[^:,]*(?::\d*)?)*$/.test(authority.slice(0, end));
}

/**
 * The part before the path ends at `/`, `?` or `#`. People also paste passwords that hold one of
 * these. Then that part has a `:` and no `@`, and the password goes on to the last `@`.
 */
function* urlPasswords(text: string): Iterable<Span> {
  if (!text.includes("://")) return;
  const afterUrl = /[\s"'<>]|$/g;
  /** The end of the last URL that was read to its end, and its last `@`, or -1. */
  let urlEnd = -1;
  let lastAt = -1;
  // The next search starts after the part before the path.
  for (const match of text.matchAll(/(?<=[a-z0-9+.-]):\/\/([^\s/?#"'<>]*)/gi)) {
    const [{ length }, authority] = match;
    const colon = authority.indexOf(":");
    if (colon < 0) continue;
    const end = match.index + length;
    const start = end - authority.length;
    let at = authority.lastIndexOf("@") + start;
    if (at < start) {
      if (isHostAndPort(authority)) continue;
      if (end > urlEnd) {
        afterUrl.lastIndex = end;
        urlEnd = afterUrl.exec(text)!.index;
        const inRest = text.slice(end, urlEnd).lastIndexOf("@");
        lastAt = inRest < 0 ? -1 : end + inRest;
      }
      at = lastAt;
    }
    if (at > start + colon + 1) yield { start: start + colon + 1, end: at };
  }
}

function* prefixedTokens(text: string): Iterable<Span> {
  const token = /(?<![A-Za-z0-9])((?:gh[pousr]_|github_pat_|xox[a-z0-9]-|xapp-)[\w.-]{10,})/g;
  for (const span of lastGroup(text, token)) yield withoutLastDots(text, span);
}

const URL_SIGNATURE = "xamzsignature";
const URL_SECURITY_TOKEN = "amzsecuritytoken";
/** The fields of a presigned URL that give access, as `fields` writes them. */
export const PRESIGNED_URL_FIELDS: readonly string[] = [URL_SIGNATURE, URL_SECURITY_TOKEN];

export const SECRET_KINDS: readonly SecretKind[] = [
  { name: "private key", find: privateKeys },
  {
    name: "AWS secret key",
    fields: ["secretaccesskey"],
    find: awsSecretKeys,
  },
  {
    name: "AWS session token",
    fields: ["sessiontoken", URL_SECURITY_TOKEN],
    find: (text) => lastGroup(text, /session[_-]?token[^\w/+[]{1,10}([\w/+=-]{40,})/gi),
  },
  { name: "presigned URL signature", fields: [URL_SIGNATURE], find: oldUrlSignatures },
  { name: "authorization", find: authorizations },
  { name: "password in a URL", find: urlPasswords },
  { name: "password or secret", fields: ["password", "passwd", "clientsecret", "secretstring", "privatekey"] },
  { name: "GitHub or Slack token", find: prefixedTokens },
];
