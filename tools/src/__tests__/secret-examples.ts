/**
 * Invented secrets for the tests, at least one for each kind in `secrets/kinds.ts`.
 *
 * They are put together from parts, so that no secret scanner takes this file for a leak.
 */

export interface Example {
  /** Text around the secret, as a log could hold it. */
  before: string;
  secret: string;
  after: string;
  /** Set when the value of a field with this name is the secret, and the text is not needed. */
  field?: string;
}

const example = (before: string, secret: string, after = ""): Example => ({ before, secret, after });
/** As a setting, and as the value of a field. */
const named = (field: string, secret: string): Example => ({ before: `${field}=`, secret, after: " user=bob", field });

export const ACCESS_KEY_ID = "AKIA" + "IOSFODNN7EXAMPLE";
/** 40 characters, with the ones that JSON and URLs write in another way. */
export const SECRET_KEY = "wJalrXUtnFEMI/K7MDENG+" + "bPxRfiCYEXAMPLEKEY";
export const SESSION_TOKEN = "IQoJb3JpZ2luX2VjEXAMPLE//" + "wEaCXVzLWVhc3QtMSJH+MEUCIQD==";
export const PASSWORD = "hunter2-" + "Tr0ub4dor";
export const WEB_TOKEN = ["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiJib2IifQ", "c2lnbmF0dXJl-X_1"].join(".");
export const GITHUB_TOKEN = "ghp" + "_16C7e42F292c6912E7710c838347Ae178B4a";
export const PRIVATE_KEY = ["-----BEGIN RSA PRIVATE", " KEY-----\nMIIEowIBAAKCAQEA\n+/b=\n-----END RSA PRIVATE", " KEY-----"].join("");
const SIGNATURE = "fe5f80f77d5fa3beca038a248ff027d0445342fe" + "2855ddc963176630326f1024";

export const EXAMPLES: Record<string, Example[]> = {
  "private key": [
    example("key: ", PRIVATE_KEY, " end"),
    example("", PRIVATE_KEY.replaceAll("RSA ", ""), "\nnext"),
    example("", PRIVATE_KEY.replaceAll("RSA", "OPENSSH")),
    // The end line is missing.
    example("cut off: ", PRIVATE_KEY.slice(0, 60)),
  ],
  "AWS secret key": [
    named("secretAccessKey", SECRET_KEY),
    named("aws_secret_access_key", SECRET_KEY),
    named("AWS_SECRET_ACCESS_KEY", SECRET_KEY),
    example("aws configure set aws_secret_access_key ", SECRET_KEY, " --profile x"),
    example("<SecretAccessKey>", SECRET_KEY, "</SecretAccessKey>"),
    example(`${ACCESS_KEY_ID}:`, SECRET_KEY, " used"),
    example(`${ACCESS_KEY_ID.replace("AKIA", "ASIA")}:`, SECRET_KEY),
  ],
  "AWS session token": [
    named("sessionToken", SESSION_TOKEN),
    named("aws_session_token", SESSION_TOKEN),
    named("X-Amz-Security-Token", SESSION_TOKEN),
    example("aws configure set aws_session_token ", SESSION_TOKEN, " --profile x"),
    example("https://b.s3.amazonaws.com/k?X-Amz-Security-Token=", SESSION_TOKEN, "&X-Amz-Date=20260828T120000Z"),
  ],
  "presigned URL signature": [
    named("X-Amz-Signature", SIGNATURE),
    example("https://b.s3.amazonaws.com/k?X-Amz-Expires=60&X-Amz-Signature=", SIGNATURE, "&x-id=GetObject"),
    example(`GET /b/k?AWSAccessKeyId=${ACCESS_KEY_ID}&Signature=`, "vjbyPxybdZaNmGa/yT272YEAiv4=", "&Expires=1787918400 HTTP/1.1"),
    example("GET /b/k?Signature=", "vjbyPxybdZaNmGa", `&AWSAccessKeyId=${ACCESS_KEY_ID} HTTP/1.1`),
  ],
  authorization: [
    example("Authorization: Bearer ", "short", ", next"),
    example("proxy-authorization=basic ", "Ym9i"),
    example("sent Bearer ", "mF_9.B5f-4.1JqM" + "0123", " to"),
    example("curl -H 'Basic ", Buffer.from(`bob:${PASSWORD}`).toString("base64"), "'"),
    example("token ", WEB_TOKEN, ". Next"),
  ],
  "password in a URL": [
    example("mysql://admin:", PASSWORD, "@db.example.com:3306/app"),
    example("see https://bob:", "p@ss:" + "word", "@example.com/path?x=1"),
    example("redis://:", PASSWORD, "@cache"),
    // Not percent-encoded, as people paste them (code-review F2).
    example("db://bob:", "ab/c?d#e@f" + "1", "@db.example.com/app next"),
  ],
  "password or secret": [
    named("password", PASSWORD),
    named("Passwd", PASSWORD),
    named("newPassword", PASSWORD),
    named("masterUserPassword", PASSWORD),
    named("DB_PASSWORD", PASSWORD),
    named("client-secret", PASSWORD),
    named("secretString", PASSWORD),
    named("private_key", PASSWORD),
    example("password: ", PASSWORD, ", user: bob"),
    example("password=", "a,b;c", ";user=bob"),
    example('"password" : "', "two words, " + PASSWORD, '", "user": "bob"'),
    example("password='", "a \\' b", "' user"),
    // A quote that is escaped for a string of PHP, Python or JavaScript (code-review F1).
    example("password=\\'", PASSWORD, "\\' user"),
    example("{\\'user\\': \\'bob\\', \\'password\\': \\'", "two words, " + PASSWORD, "\\'}"),
    example("mysql --password \\'", PASSWORD, "\\' --host db"),
    // JSON that is cut off, with a list or a pair (code-review F3).
    example('{"password": [ "', PASSWORD, '" ], "cut'),
    example('{"password":[["', PASSWORD, '"'),
    example('[{"name":"DB_PASSWORD", "value":"', PASSWORD, '"},{"name":"a","value":"b"},{"cut'),
    example('[{"Value":"', PASSWORD, '","Key":"DB_PASSWORD"},{"cut'),
    example("password=", "[x{" + "1"),
    example("password=", "123456"),
    // Not JSON, although it starts like it (code-review F14).
    ...["{;", "[,", "{}", "[]}", "{"].map((start) => example("password=", `${start}x1`)),
    ...["{;", "[,", "[]x,"].map((start) => example('"password": ', `${start}x1`)),
    example("mysql --user bob --password ", PASSWORD, " --host db"),
    example("mysql --password=", PASSWORD, " --host db"),
  ],
  "GitHub or Slack token": [
    example("git ", GITHUB_TOKEN, "."),
    ...["gho_", "ghu_", "ghs_", "ghr_", "github_pat_", "xoxb-", "xoxp-", "xapp-"].map((prefix) => example("token ", `${prefix}1A2b3C4d5E6f7`, ", next")),
  ],
};

/** Pieces of hostile text with a name in bold or in backticks. They are repeated. */
export const MARKDOWN_PIECES = [
  "**password:** ", "**password**: ", "`password`: ", "`password`= ", "`password:` ", "__password:__ ", "**`password:`** ",
  "**password:** `", "**password:** `a`{", "**password:** `a b`|", "**password:** `a`password:", "**password:**password:",
];

/** The signs alone. They are repeated before one name, because without a name nothing reads them. */
export const MARKDOWN_SIGNS = ["**", "***", "__", "`", "**a ", "`a "];

/** Text that must stay as it is, also next to a secret. */
export const HARMLESS = [
  ACCESS_KEY_ID,
  ACCESS_KEY_ID.replace("AKIA", "ASIA"),
  "arn:aws:iam::111122223333:user/bob",
  "111122223333",
  "203.0.113.7",
  "2001:db8::1",
  "db.example.com",
  "bob@example.com",
  "https://bob@example.com:8443/a:b@c",
  "0f8fad5b-d9cb-469f-a165-70867728950e",
  "clientToken=5f1c2a9e-1111-2222",
  "inputTokens=1200",
  "nextToken: AAMA-EFRSURBSGg",
  "secretId=prod/db/main",
  "arn:aws:secretsmanager:us-east-1:111122223333:secret:prod/db-password",
  "arn:aws:secretsmanager:us-east-1:111122223333:secret:prod/db-AbCdEf:password::",
  "password=arn:aws:secretsmanager:us-east-1:111122223333:secret:prod/db-AbCdEf",
  "https://db.example.com:8443/a:b@c",
  "https://[2001:db8::1]:8443/a@b",
  "https://db.example.com:8443?user=bob@example.com",
  // Hosts with ports, and URLs without an `@` (code-review F15).
  "see http://10.0.0.5:8080.",
  "(http://db.example.com:8080)",
  "http://db.example.com:8080,next",
  "proxy=http://proxy.corp:3128;",
  "mongodb://h1:27017,h2:27017/db",
  "mongodb://h1:27017,h2:27017/db?by=bob@example.com",
  "docker://nginx:latest",
  "http://localhost:${PORT}/x",
  'say \\"http://db.example.com:8080\\" x',
  '{"password":null,"cut',
  // Also when the quotes are escaped, and as Python writes it (code-review F16).
  '{\\"password\\":null,\\"cut',
  '{\\"password\\":12.5,\\"cut',
  "{\\'password\\': null, \\'cut",
  "{'password': None, 'cut",
  '{"password":[1,2],"cut',
  '{"password":true},{"cut',
  '{"password":12.5},{"cut',
  '{"password":{"id":"a"},"cut',
  '{"password":[],"cut',
  '{"name":"user","value":"DB_PASSWORD"},{"cut',
  '{"name":"DB_PASSWORD"},{"value":"a"},{"cut',
  "password=null",
  "passwordResetRequired=true",
  "SignatureVersion=SigV4",
  "Signature=abcdef",
  "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "81e9aaa30ce8f0b3f5c1b1b8d7b6d0d0a1b2c3d4",
  "exports/2026/08/abcdefghijklmnopqrstuvwxyz0123456789ABCD.csv",
  "password=HIDDEN_DUE_TO_SECURITY_REASONS",
  "password=****",
  // Asterisks can be a masked value, and then the words after them stay.
  "password=**** user=bob",
  "password: **** next",
  "password=** next",
  "**note** password=** next",
  "**password=**** user=bob",
  'password=""',
  "password=&user=bob",
  "Basic understanding of bearer bonds",
  "the password policy",
  "the **password** policy",
  "the `password` policy and the __password__ policy",
  "| **password** | `password` | text |",
  "the secret access key and the session token of bob",
  "eyJ.a.b",
] as const;
