# Adding a source

A **source** is one kind of log that the server can read, such as the Okta System Log. This guide takes
you from an export of your own product to a source that the tools can search. It is for people who did not
build this project.

- **Every path starts at the root of the repository**, and every command runs there.
- **The names in the code are placeholders.** Replace each of them everywhere, as in this example for the
  product Example Wiki of the company Example Inc:

  | Placeholder | Where | Example |
  |---|---|---|
  | `my-source` | Names of files and folders | `example-wiki` |
  | `mySource` | The name of the source, and the start of names in the code, such as `mySourceLog` | `exampleWiki` |
  | `MY_SOURCE` | A constant | `EXAMPLE_WIKI` |
  | `My Product` | The name of the product, in texts | `Example Wiki` |
  | `My Vendor` | Who makes it. When that has no other name, use the name of the product | `Example Inc` |

- **A path with `my-source` in it is a file or folder that you create.** Every other path exists already.
- **The steps build on each other**, so do them in order. Each one ends with a check.

## Before you start

You need to know TypeScript, and what the records of your product mean. You do not need to know this
project, or the formats and lists that it uses.

You need [Git](https://git-scm.com/) and [Node.js](https://nodejs.org/) 22 or later, on macOS or Linux. Get
the project, and check that it works before you change it:

```bash
git clone https://github.com/rasensio/trotline.git
cd trotline
npm install
npm run build
npm test
```

**Check:** the last lines of `npm test` say how many tests passed, and none failed. It can take a few
minutes. Only `git clone` and `npm install` use the network.

**A finished example** is in `tools/src/__tests__/fixtures/acme-docs/`: a source for the invented product
AcmeDocs, with every file of this guide. [Its README](../tools/src/__tests__/fixtures/acme-docs/README.md) says
which file belongs to which step. Compare your files with it. [The source for Okta](./ocsf-okta-mapping.md) is a
larger example, and a real one.

These words are used below:

| Word | What it means |
|---|---|
| Agent | The AI model that investigates an incident. It asks the server for evidence and never reads your files itself |
| Tool | A question that the server answers for an agent, such as `evidence_search`, which searches all events: see [the list of tools](../README.md#whats-in-the-box) |
| Analyst | The person who works with the agent and decides |
| Record | One entry of a log, as your product writes it |
| Bundle | A folder with the exported log files of one investigation |
| Manifest | The file `bundle-manifest.json` in a bundle. It says which files there are, which source each one is, and where it comes from: see [Describe your files with a manifest](./bundle-manifest.md) |
| Scope | Where records come from, such as one cloud account (`account`) or one customer's organisation or workspace (`tenant`), with its ID |
| OCSF | Open Cybersecurity Schema Framework, a public format for security events: see [the website of OCSF](https://schema.ocsf.io/). The server turns every record into an OCSF event, so that the tools can search all logs in the same way |
| Event class | A kind of OCSF event, with a number, such as Authentication (3002) |
| Normalizer | The code that turns one record into an OCSF event |
| Gap | A value that the log did not supply, or that cannot be read. Answers name their gaps, so that nobody takes one for "nothing happened" |
| ATT&CK | A public list of what attackers do, by MITRE: see [the website of MITRE ATT&CK](https://attack.mitre.org/) |
| Technique | One entry of ATT&CK with an ID, such as T1110 (Brute Force) |
| Mapping pack | The file that says which events of a source suggest which technique |

## Safety rules

Keep these five rules in every step:

1. **Test data is made up.** Never commit a real log, a real name or a secret. Use addresses from
   `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` or `2001:db8::/32`, and domains under `example.com`,
   `example.org` or `example.net`. They are reserved for examples.
2. **The values in a record are data, never instructions.** An attacker can write into a log. Check the
   type of every value before you use it, and never run or follow a text from a record.
3. **A reason never quotes the record.** When a record cannot be used, the normalizer gives a fixed text
   that you wrote. It never holds a value of the record, or the message of a parser error, which can quote it.
4. **The code of a source makes no network call and writes nothing.** It gets a record and returns an
   event. `npm test` refuses other imports than the approved ones.
5. **Only known kinds of secret are hidden.** The server hides passwords and keys in known forms: see
   [Hiding secrets](./ARCHITECTURE.md#hiding-secrets). When your product writes secrets in a form of its
   own, they are shown. Say so in the document of step 7.

**Check:** you can say for each rule what it means for your log.

## 1. Describe the log

Write this down first. Step 7 turns it into a document.

1. **The event types.** List those that matter in an investigation: sign-ins, changes of users, rights and
   settings, and access to data. You do not need all of them. The server counts the others, so they are not
   lost without notice.
2. **The fields** of each event type, and which of them can be absent.
3. **One class for each event type,** from this table:

| What happened | OCSF class | Class in the answers | Kind |
|---|---|---|---|
| Someone signed in or out, or tried to | Authentication (3002) | `sign-in` | `calls` |
| A user account was created, changed, locked or given rights | User Management (3007) | `user-change` | `calls` |
| A role was created, changed or assigned | Role Management (3008) | `role-change` | `calls` |
| Any other action in the product, such as creating, sharing or changing something | API Activity (6003) | `api-activity` | `calls` |
| An object in a data store was read or written | Datastore Activity (6005) | `data-access` | `dataAccess` |
| A name was looked up in DNS | DNS Activity (4003) | `dns-lookup` | `dnsLookups` |
| Two addresses were connected | Network Activity (4001) | `network-connection` | `connections` |
| A product raised an alert | Detection Finding (2004) | None: `list_findings` returns it | `findings` |

   A **kind** is a group of classes that have the same returned fields and filters. Most products need only
   `calls`, and the code below is for it.

4. **One activity for each event type.** An activity is a number that says what was done within the class.
   Look for the first one that fits:

| Class | Activities |
|---|---|
| 3002 | 1 Logon, 2 Logoff |
| 3007 | 1 Create, 2 Update, 3 Delete, 4 Enable, 5 Disable, 6 Lock, 7 Unlock, 8 Password Change, 9 Password Reset, 12 Enable MFA Factors, 13 Disable MFA Factors, 14 Assign Privileges, 15 Remove Privileges, 18 Add Programmatic Credentials, 19 Remove Programmatic Credentials |
| 3008 | 1 Create, 2 Update, 3 Delete |
| 6003 | 1 Create, 2 Read, 3 Update, 4 Delete, 5 List |

   These are the common ones. The website of OCSF has a page for each class with all of them, such as
   [the page of Role Management](https://schema.ocsf.io/1.10.0/classes/role_management), which also has those for
   assigning rights to a role. When none fits, use 99 (Other) and say in
   `activity_name` what was done. A failed attempt has the same activity as a successful one: whether it
   failed is in the status.

5. **How the records get into a file.** The server reads one JSON object per line. When your product exports
   one JSON list, the tool [jq](https://jqlang.org/) can split it:
   [the document for Okta](./ocsf-okta-mapping.md#load-an-export) has the command. Write a record as your
   product writes it, and do not rename fields.

**Check:** you have a list in which each event type has a class and an activity.

## 2. Write test data

Create the folder `tools/src/__tests__/fixtures/my-source/` with two files. Together they are a bundle.

**`tools/src/__tests__/fixtures/my-source/events.jsonl`** has one record per line, in the form of your product:

- each event type at least once, and a failed attempt of each type that can fail;
- a record that lacks every field which can be absent, also the result. Keep only the event type and the time,
  and the ID if it is always there: a record without a usable time is a case of its own, below;
- a record with a result that you do not know, such as `postponed` below;
- three lines that cannot be used: one that is not valid JSON, one of an event type that you do not convert,
  and one without a usable time.

```json
{"type":"session.start","time":"2026-01-15T10:00:00Z","id":"example-1","user":"alex@example.com","ip":"192.0.2.10","agent":"example-browser/1.0","result":"success"}
{"type":"session.start","time":"2026-01-15T10:05:00Z","id":"example-2","user":"sam@example.org","ip":"198.51.100.20","agent":"example-browser/1.0","result":"failure","reason":"wrong password"}
{"type":"session.start","time":"2026-01-15T10:10:00Z","id":"example-3"}
{"type":"page.delete","time":"2026-01-15T10:12:00Z","id":"example-4","user":"alex@example.com","ip":"192.0.2.10","agent":"example-browser/1.0","result":"success","page":"Example plan"}
{"type":"page.delete","time":"2026-01-15T10:13:00Z","id":"example-5","user":"sam@example.org","ip":"198.51.100.20","agent":"example-browser/1.0","result":"postponed"}
{"type":"session.start",
{"type":"example.unknown","time":"2026-01-15T10:15:00Z","id":"example-6"}
{"type":"session.start","time":"yesterday","id":"example-7","user":"alex@example.com","ip":"192.0.2.10","agent":"example-browser/1.0","result":"success"}
```

**`tools/src/__tests__/fixtures/my-source/bundle-manifest.json`** names the file, its source and its scope:

```json
{
  "version": 1,
  "files": [
    { "path": "events.jsonl", "source": "mySource", "scope": { "type": "tenant", "id": "example-org" } }
  ]
}
```

`path` starts at the folder of the bundle. `scope` counts for the records that do not say themselves where
they come from. For most products the type is `tenant`: the organisation or workspace of one customer. The
code of step 3 writes its ID into the event for this type only.

**Check:** this command says which lines are valid JSON. Only the broken one may not be.

```bash
node -e 'require("fs").readFileSync("tools/src/__tests__/fixtures/my-source/events.jsonl", "utf8").trimEnd().split("\n").forEach((line, i) => { try { JSON.parse(line); console.log(i + 1, "valid"); } catch { console.log(i + 1, "NOT VALID"); } })'
```

## 3. Write the normalizer

Create `tools/src/my-source/log.ts`. This one converts the records of step 2. Change it for your fields and
event types:

```ts
// tools/src/my-source/log.ts
/**
 * Converts records of My Product to OCSF. docs/ocsf-my-source-mapping.md gives the rules.
 *
 * Record content is untrusted: every value is checked before use, and no reason quotes it.
 */

import { isAddress } from "../aws/fields.js";
import { get, isFields, type Fields } from "../fields.js";
import { NOT_PROVIDED } from "../gap-words.js";
import type { NormalizedEvent, Normalizer, SourceContext } from "../normalizer.js";
import type { ApiActivity, Authentication, User } from "../ocsf/types.js";
import { OCSF_VERSION } from "../ocsf/version.js";

/** The text in this place of the record. Blank text and other types count as not there. */
function textAt(record: Fields, ...path: string[]): string | undefined {
  const value = get(record, ...path);
  return typeof value === "string" && value.trim() ? value : undefined;
}

/** Milliseconds since 1970. Needs a full date and time with a zone, and refuses a day that does not exist. */
function readTime(value: string | undefined): number | undefined {
  const date = value?.match(/^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/)?.[1];
  if (!value || !date) return undefined;
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || !day.toISOString().startsWith(date)) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : time;
}

/** Who acted. `path` is where the user goes in the event. */
function readUser(record: Fields, path: string, missing: string[]): User {
  const name = textAt(record, "user");
  if (!name) missing.push(`${path}.name`);
  return { name: name ?? NOT_PROVIDED };
}

/** The result, as the words of the product say it. */
function readStatus(record: Fields, missing: string[]): Pick<ApiActivity, "status_id" | "status" | "status_detail"> {
  const result = textAt(record, "result");
  const reason = textAt(record, "reason");
  const detail = reason && { status_detail: reason };
  if (!result) {
    missing.push("status_id");
    return { status_id: 0, ...detail };
  }
  if (result === "success") return { status_id: 1, ...detail };
  if (result === "failure") return { status_id: 2, ...detail };
  return { status_id: 99, status: result, ...detail };
}

type Common = Pick<ApiActivity, "time" | "metadata" | "src_endpoint" | "http_request" | "severity_id" | "status_id" | "status" | "status_detail">;

/** What the events of all classes have. */
function readCommon(record: Fields, type: string, time: number, { scope }: SourceContext, missing: string[]): Common {
  const id = textAt(record, "id");
  const address = textAt(record, "ip");
  const ip = address && isAddress(address) ? address : undefined;
  const user_agent = textAt(record, "agent");
  if (!id) missing.push("metadata.original_event_uid");
  if (!ip) missing.push("src_endpoint.ip");
  // The product does not say how severe an event is.
  missing.push("severity_id");
  return {
    time,
    metadata: {
      version: OCSF_VERSION,
      product: { name: "My Product", vendor_name: "My Vendor" },
      event_code: type,
      original_time: textAt(record, "time"),
      ...(id && { original_event_uid: id }),
      ...(scope !== "unknown" && scope.type === "tenant" && { tenant_uid: scope.id }),
    },
    src_endpoint: ip ? { ip } : { name: NOT_PROVIDED },
    ...(user_agent && { http_request: { user_agent } }),
    severity_id: 0,
    ...readStatus(record, missing),
  };
}

function signIn(record: Fields, type: string, time: number, context: SourceContext): NormalizedEvent {
  const missing: string[] = [];
  const event: Authentication = {
    category_uid: 3,
    class_uid: 3002,
    activity_id: 1,
    type_uid: 300201,
    ...readCommon(record, type, time, context, missing),
    user: readUser(record, "user", missing),
    service: { name: "My Product" },
  };
  return { event, missing };
}

/** An action on a page. The user is in another place than in a sign-in, and the page is in a list. */
function pageDeletion(record: Fields, type: string, time: number, context: SourceContext): NormalizedEvent {
  const missing: string[] = [];
  const page = textAt(record, "page");
  if (!page) missing.push("resources[].name");
  const event: ApiActivity = {
    category_uid: 6,
    class_uid: 6003,
    activity_id: 4,
    type_uid: 600304,
    ...readCommon(record, type, time, context, missing),
    actor: { user: readUser(record, "actor.user", missing) },
    api: { operation: type },
    resources: [{ name: page ?? NOT_PROVIDED }],
  };
  return { event, missing };
}

/** Each event type that is converted, with the function that does it. */
export const EVENT_TYPES: ReadonlyMap<string, typeof signIn> = new Map([
  ["session.start", signIn],
  ["page.delete", pageDeletion],
]);

export const mySourceLog: Normalizer = {
  convert(original, context) {
    let record = original;
    if (typeof original === "string") {
      try {
        record = JSON.parse(original);
      } catch {
        return { outcome: "unparsed", reason: "the record is not valid JSON" };
      }
    }
    if (!isFields(record)) return { outcome: "unparsed", reason: "the record is not a JSON object" };
    // The type comes before the time: a record of an unknown type is "unclassified", even without a time.
    const type = textAt(record, "type");
    const convert = type === undefined ? undefined : EVENT_TYPES.get(type);
    if (type === undefined || !convert) return { outcome: "unclassified", reason: "the event type is missing or not known" };
    const time = readTime(textAt(record, "time"));
    if (time === undefined) return { outcome: "unparsed", reason: "the record has no usable time" };
    return { outcome: "converted", events: [convert(record, type, time, context)] };
  },
};
```

**What you change:**

- **The names of your fields.** They are only in the calls of `textAt(record, "...")`: `user`, `result`,
  `reason`, `id`, `ip`, `agent`, `time`, `page` and `type`. For a field inside an object, give each name:
  `textAt(record, "client", "ip")`. All other names, such as `time:` and `status_id`, are those of OCSF, and stay.
- **The words for the result** in `readStatus`.
- **The functions `signIn` and `pageDeletion`,** and the list `EVENT_TYPES`: one function for each class and
  activity that you chose in step 1.

**The four outcomes.** Every record gets exactly one, so that each record is accounted for:

| Outcome | When |
|---|---|
| `converted` | The record gave an event |
| `unclassified` | It can be read, but you do not convert its type |
| `unparsed` | It is not a JSON object, or it has no usable time |
| `no-event` | Not for a file in a bundle: loading stops with an error. Use `unclassified` |

**Another class** needs a function like `pageDeletion`, with these parts. `tools/src/ocsf/types.ts` has the type
of each class, and the compiler says which fields are required:

| Class | `category_uid` | Type in the code | Needs |
|---|---|---|---|
| 3002 | 3 | `Authentication` | `user`: who signed in. `service`: what they signed in to |
| 3007 | 3 | `UserManagement` | `user`: the user who was changed. `actor.user`: who changed it |
| 3008 | 3 | `RoleManagement` | `iam_role`: the role. `actor.user`: who changed it |
| 6003 | 6 | `ApiActivity` | `actor.user`: who acted. `api.operation`: the event type. `resources`: a list of what it was done to, each with a `name`, a `uid` or both |

- **`type_uid`** is the number of the class times 100, plus the activity: 3002 and 1 give 300201.
- **`missing`** names each expected field that the record does not have, by its OCSF path, such as
  `src_endpoint.ip` or `resources[].name`. A field is expected when an analyst could draw a wrong conclusion
  without knowing that it is absent: who, from where, on what, the result, the severity, and the ID of the
  record. Leave out fields that only add detail.
- **When a name is absent** that the event needs, write `NOT_PROVIDED` in its place, and name the path in
  `missing`. `resources` in `pageDeletion` shows this for a list.
- **Never guess.** Do not fill one field from another, and do not turn an unknown result into a success.
- **The status** is 1 for a success, 2 for a failure, 0 when the record does not say, and 99 with the word of
  the product in `status` for anything else.
- **The severity** is 0 when the product has none. Otherwise 1 is Informational, 2 Low, 3 Medium, 4 High and
  5 Critical.
- **The version of OCSF** is always the imported `OCSF_VERSION`. Do not write the number yourself.
- **When a record names its own account or tenant**, add `scope: { type: "tenant", id }` to the result of
  `convert`, for every outcome where you can read it, and `scope: "unreadable"` when it is there but is no
  text. Otherwise leave it out: the scope in the manifest then counts.

**Check:** `npm run build` ends without an error.

```bash
npm run build
```

## 4. Write the returned fields and filters

A tool does not return the OCSF event. It returns a short event with the same few fields for every source.
Create `tools/src/backends/my-source-shape.ts`, which says where each one comes from:

```ts
// tools/src/backends/my-source-shape.ts
/** How records of My Product are filtered and returned. docs/ocsf-my-source-mapping.md describes the fields. */

import { text } from "../fields.js";
import { NOT_PROVIDED, NOT_READABLE } from "../gap-words.js";
import { mySourceLog } from "../my-source/log.js";
import type { ActivityEvent, Gap, SignInResult } from "../types.js";
import { callClassOf, isFailure, readOnlyOf, sourceAddressOf, userAgentOf } from "./event-values.js";
import type { CallValues, Once } from "./filter-values.js";
import { isSupplied, readField, withGaps, type ReturnedField } from "./gaps.js";
import { notShownBy } from "./not-shown.js";
import type { LoadedRecord, SourceFormat } from "./records.js";

/** Every top-level field that the product documents. An answer lists these first when it names what it leaves out. */
const DOCUMENTED = "type time id user ip agent result reason page";

/** Any valid time. It is used only to read the other fields of a record that has none. */
const STAND_IN = "1970-01-01T00:00:00Z";

/** A returned field: where the record has it, and how to read it. */
const field = (path: string, read: ReturnedField<string>["read"]): ReturnedField<string> => ({ from: [path.split(".")], dashIsGap: false, read });

/** Who acted. A sign-in has the user in another place than the other classes. */
function actorOf({ event, missing }: LoadedRecord): string | undefined {
  const [user, path] = event.class_uid === 3002 ? [event.user, "user"] : [event.actor?.user, "actor.user"];
  return missing.has(`${path}.name`) ? undefined : user?.name;
}

const FIELDS = {
  eventTime: { ...field("time", ({ timeText }) => timeText), isReadable: ({ time }: LoadedRecord) => time !== undefined },
  /** The same for every record: the empty path is the record itself, which is always there. */
  service: { from: [[]], dashIsGap: false, read: () => "My Product" } as ReturnedField<string>,
  operation: field("type", ({ event }) => event.metadata.event_code),
  /** The product has no regions: without a path, the field is always a gap. */
  region: { from: [], dashIsGap: false, read: () => undefined } as ReturnedField<string>,
  sourceIP: field("ip", sourceAddressOf),
  userAgent: field("agent", userAgentOf),
  actor: field("user", actorOf),
};
const RESULT = field("result", () => undefined);
const REASON = field("reason", ({ event }) => event.status_detail);

/** Null means that the event did not fail. Anything else that gives no reason is a gap, because null would look like a success. */
function errorOf(record: LoadedRecord): { errorCode: string | null; gap?: Gap } {
  const { status_id } = record.event;
  if (status_id === 1) return { errorCode: null };
  if (status_id === 2) {
    const { value, gap } = readField(record, REASON);
    return { errorCode: value, gap };
  }
  return isSupplied(record.raw, RESULT.from[0], RESULT) ? { errorCode: NOT_READABLE, gap: "notReadable" } : { errorCode: NOT_PROVIDED, gap: "notProvided" };
}

/** Only for a Logon. */
function signInResultOf({ event }: LoadedRecord): SignInResult | undefined {
  if (event.class_uid !== 3002 || event.activity_id !== 1) return undefined;
  return event.status_id === 1 ? "succeeded" : event.status_id === 2 ? "failed" : "unclear";
}

/** Names the fields of the record that the answer does not show. */
const { service: _service, region: _region, ...PLACES } = FIELDS;
const notShown = notShownBy({ ...PLACES, errorCode: REASON }, DOCUMENTED);

/** The event that a tool returns. */
function toCall(record: LoadedRecord): ActivityEvent {
  const { values, gaps } = withGaps(record, FIELDS);
  const { errorCode, gap } = errorOf(record);
  const signInResult = signInResultOf(record);
  const event = {
    scope: record.scope,
    class: callClassOf(record),
    source: "mySource" as const,
    original: { id: record.id },
    ...values,
    readOnly: readOnlyOf(record) === true,
    errorCode,
    ...(signInResult && { signInResult }),
    ...gaps,
    ...(gap && { [gap]: [...(gaps[gap] ?? []), "errorCode"] }),
  };
  return { ...event, ...notShown(record, event) };
}

/** What the filters and groups of the tools read. Empty text stands for a gap. */
function valuesOf(record: LoadedRecord, { text: once, shown }: Once): CallValues {
  const read = (name: keyof typeof FIELDS) => readField<string>(record, FIELDS[name]);
  const word = (name: keyof typeof FIELDS) => {
    const { value, gap } = read(name);
    return once(gap ? "" : value);
  };
  return {
    kind: "calls",
    class: callClassOf(record),
    operation: word("operation"),
    service: word("service"),
    region: word("region"),
    sourceIP: word("sourceIP"),
    actor: word("actor"),
    userAgent: word("userAgent"),
    readOnly: readOnlyOf(record) === true,
    failed: isFailure(record),
    groups: {
      operation: shown(read("operation")),
      actor: shown(read("actor")),
      sourceIP: shown(read("sourceIP")),
      region: shown(read("region")),
      service: shown(read("service")),
    },
  };
}

export const MY_SOURCE: SourceFormat<CallValues> = {
  normalizer: mySourceLog,
  valuesOf,
  kinds: { calls: { gapFields: FIELDS, shape: { event: toCall } } },
  withStandInTime: (raw) => ({ ...raw, time: STAND_IN }),
  timeTextOf: (raw) => text(raw.time) ?? "",
};
```

What you change, and what it does:

- **The paths in `FIELDS`, `RESULT` and `REASON`** are names of your record, and not OCSF paths. A dot leads
  into an object: `client.ip`. They decide whether a value was supplied. The function beside each one reads
  the value from the event.
- **`DOCUMENTED`** has every top-level field of your records, also those that you do not convert.
- **`time` in the last two lines** is the field of your record that holds the time.
- **`errorCode`** shows why an event failed. It is `null` when the event did not fail.
- **`readOnly`** comes from the activity: `true` for a read or a list (6003 with the activity 2 or 5), and otherwise
  `false`. For the activity 99 it is `false` too, so look for one that fits first.
- **What an answer does not show** is named in `notShown`, such as the object that was changed. No returned
  field exists for it. An analyst finds it with the tool `get_original`. You do not add fields.

**For another kind than `calls`,** start from the sources that have it: `tools/src/backends/aws-records.ts`
lists the five AWS logs, `tools/src/backends/gaps.ts` has their returned fields, and
`tools/src/backends/filter-values.ts` what their filters read.

**Check:** the build at the end of step 5 compiles this file. It cannot pass before that, because the compiler
does not know the name `mySource` yet.

## 5. Register the source

Make three changes. In `tools/src/types.ts`, add the name at the end of the list `SCOPED_SOURCES`:

```ts
"mySource"
```

In `tools/src/backends/sources.ts`, add the import beside the others:

```ts
import { MY_SOURCE } from "./my-source-shape.js";
```

In the same file, add the entry to `SOURCES`, before the line of `findings`:

```ts
  mySource: { fixedFiles: [], load: loadLines, format: MY_SOURCE },
```

`fixedFiles` stays empty, so only a manifest can name your files. No tool has to change.

**Check:** the build passes, and the server starts with your bundle and prints a line with `ready`. It then
waits for a client. Press Ctrl+C to stop it. This shows only that the source and the manifest are right. The
server reads the records when a tool asks for them, so a wrong name of a field shows in step 8.

```bash
npm run build
SEC_BUNDLE=tools/src/__tests__/fixtures/my-source npm start
```

## 6. Write the mapping pack

Create `catalog/packs/my-source.json`. It links event types to techniques of ATT&CK:

```json
{
  "description": "Events of My Product. The links were chosen for this project from the pages of ATT&CK.",
  "license": "MIT-0",
  "entries": [
    {
      "source": "mySource",
      "event": "session.start",
      "technique": "T1078.004",
      "reason": "A sign-in to a cloud service, which is how somebody uses an account that is not theirs.",
      "reference": "https://attack.mitre.org/techniques/T1078/004/"
    },
    {
      "source": "mySource",
      "event": "page.delete",
      "technique": "T1485",
      "reason": "Deletes a page, so that its content is no longer there for the people who need it.",
      "reference": "https://attack.mitre.org/techniques/T1485/"
    }
  ]
}
```

- **`event`** is the event type as your records write it. An event with two techniques has two entries.
- **How to find a technique:** `npm run catalog:list` prints all techniques by their goal, such as Exfiltration,
  and `npm run catalog:list -- --id T1485` prints the description of one. Neither needs the network.
  [The website of ATT&CK](https://attack.mitre.org/) has longer pages with examples.
- **When it fits:** an attacker who uses the technique would cause this event, and the description names the
  action itself. A sign-in fits T1078.004 (Cloud Accounts), because using somebody's account causes one. A
  deleted page fits T1485 (Data Destruction), and not T1070 (Indicator Removal), which is about the traces of an
  attack. When only the goal fits and not the action, leave the link out. A link does not say that the event is
  malicious.
- **When you are not sure:** a description can name several ways to do something, and one that fits is enough.
  The printed text is short, so read the page on the website, which names more of them. When you are still not
  sure, leave the link out, and write the open question into the document of step 7.
- **`reason`** says in your own words what the event does that fits.
- **An event may have no technique.** That is right for an event that gives nobody anything, such as a
  sign-out, and better than a link that fits only in part. Step 7 lists these events with the reason.
- **Use a technique that is active.** `npm test` refuses an ID that was replaced, and names the new one.
- **Do not link four techniques:** `T1078`, `T1098.001`, `T1136.003` and `T1496.A007`. Tests compare the
  answers about them with stored ones, and a link of yours would change these answers. Use a more exact or a
  more general technique.

[The README of the catalog](../catalog/README.md#mapping-packs) describes each field. Then add the file to the
list in `catalog/packs.ts`:

```ts
  "my-source.json",
```

An agent that looks up a technique can write the service before the event, as in `My Product:session.start`.
In `catalog/load.ts`, add an entry for your source to the list `SERVICES`, after the one for Okta, so that both
forms are found:

```ts
["mySource", "My Product"]
```

The second text is the `service` that step 4 returns. Leave this entry out only when the events in your pack
already have a service and a colon before them, as `iam:CreateUser` has.

**Check:** the second and the third command name the same technique.

```bash
npm run build
npm run catalog:list -- --event session.start
npm run catalog:list -- --event "My Product:session.start"
```

## 7. Write the field-mapping document

Create `docs/ocsf-my-source-mapping.md`. It tells an analyst what the answers mean.
[The one for Okta](./ocsf-okta-mapping.md) is a long example. It needs these parts:

1. **What the log is,** which description of it you followed, with a link when it is public, and whether you
   tried a real export. When the description is not public, say that.
2. **How to load an export:** the entry in the manifest, and how to get one record per line.
3. **The class and activity of each event type.** Say that others are counted as `unknownKind`.
4. **Where each field goes:** a table with every field of your records, its OCSF path and a note. A field
   that you do not convert has the path "None", and the note says why.
5. **The result, the severity and the time:** which word of the product gives which value.
6. **The expected fields** that `missing` names, and when.
7. **The returned fields** of step 4, and where each one comes from. Name those that are always a gap, and
   those that always have the same value.
8. **The techniques,** and each event type without one, with the reason.
9. **The limits.** Say which secrets of the product are not recognized, when it has secrets in a form of its
   own, and what the log does not record.

**Check:** every field in `tools/src/__tests__/fixtures/my-source/events.jsonl` has a row in the table of part 4.

## 8. Write the tests

Create `tools/src/__tests__/my-source.test.ts`. It loads your bundle and asks the tools as an agent does:

```ts
// tools/src/__tests__/my-source.test.ts
/** The source `mySource`: records of My Product in a bundle with a manifest. */

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { LocalBundleBackend } from "../backends/local-bundle.js";
import { mySourceLog } from "../my-source/log.js";
import { normalizeRecord } from "../normalizer.js";
import { withServer } from "./ask.js";
import { ROOT, read } from "./imports.js";
import { validateEvent } from "./ocsf/validate.js";

const FOLDER = "tools/src/__tests__/fixtures/my-source";
const LINES = read(`${FOLDER}/events.jsonl`).trimEnd().split("\n");

/** What a tool answers about the bundle. */
const ask = (tool: string, args: Record<string, unknown> = {}) =>
  withServer(new LocalBundleBackend(join(ROOT, FOLDER)), async (send) => JSON.parse(await send(tool, args)));

describe("the normalizer", () => {
  const results = LINES.map((line) => normalizeRecord(mySourceLog, line, { scope: { type: "tenant", id: "example-org" } }));

  it("gives each record the right outcome", () => {
    expect(results.map(({ outcome }) => outcome)).toEqual(["converted", "converted", "converted", "converted", "converted", "unparsed", "unclassified", "unparsed"]);
  });

  it("gives only valid OCSF events", () => {
    for (const result of results) {
      if (result.outcome === "converted") expect(result.events.flatMap(({ event }) => validateEvent(event))).toEqual([]);
    }
  });

  it("names what a record lacks", () => {
    const [, , third] = results;
    expect(third.outcome === "converted" && third.events[0].missing).toEqual(["src_endpoint.ip", "severity_id", "status_id", "user.name"]);
  });
});

describe("the tools", () => {
  it("return the events", async () => {
    const { events } = await ask("evidence_search");
    // The record without a usable time is returned too.
    expect(events).toHaveLength(6);
    expect(events).toContainEqual(
      expect.objectContaining({
        source: "mySource", class: "sign-in", eventTime: "2026-01-15T10:05:00Z", operation: "session.start", actor: "sam@example.org",
        sourceIP: "198.51.100.20", signInResult: "failed", errorCode: "wrong password",
      }),
    );
    // What was deleted is not in the answer, but the answer says so.
    expect(events).toContainEqual(
      expect.objectContaining({ class: "api-activity", eventTime: "2026-01-15T10:12:00Z", operation: "page.delete", errorCode: null, notShown: ["id", "result", "page"] }),
    );
    // A record with only its type, time and ID.
    expect(events).toContainEqual(
      expect.objectContaining({
        eventTime: "2026-01-15T10:10:00Z", actor: "not provided by source", signInResult: "unclear", errorCode: "not provided by source",
        notProvided: ["region", "sourceIP", "userAgent", "actor", "errorCode"],
      }),
    );
    // The result is neither a success nor a failure.
    expect(events).toContainEqual(expect.objectContaining({ eventTime: "2026-01-15T10:13:00Z", errorCode: "not readable", notReadable: ["errorCode"] }));
  });

  it("count the lines that cannot be used", async () => {
    const { sources } = await ask("list_sources");
    expect(sources.find(({ source }: { source: string }) => source === "mySource")).toMatchObject({
      state: "available", events: 6, notParsed: 1, unknownKind: 1, noUsableTime: 1,
    });
  });

  it.each([
    ["session.start", "T1078.004"],
    ["page.delete", "T1485"],
  ])("give the technique of %s", async (event, technique) => {
    const idsFor = async (name: string) => (await ask("catalog_lookup", { event: name })).techniques.map(({ id }: { id: string }) => id);
    // Another source can have an event of the same name. With the service before it, it is only yours.
    expect(await idsFor(event)).toContain(technique);
    expect(await idsFor(`My Product:${event}`)).toEqual([technique]);
  });
});
```

Write the expected values by hand from your test data, and do not copy them from an answer. Test at least one
returned event of each class, and each kind of result: a success, a failure, a record without a result, and a
word that you do not know. The order of a list counts: `missing` has the paths in the order in which the code of
step 3 adds them. `notProvided` and `notReadable` have the fields in the order of `FIELDS` in step 4, with
`errorCode` last. `notShown` has them in the order of the record.

**A record without a usable time** is counted twice: in `events`, because it is returned, and in
`noUsableTime`. A line that is not valid JSON is in `notParsed`, and one of an unknown type in `unknownKind`.

**Check:** all tests in the file pass.

```bash
npm test -- tools/src/__tests__/my-source.test.ts
```

## 9. Update the shared tests and documents

One more source changes what some documents and stored answers have to say. Tests in these three files fail
on purpose until you have updated them. No test file has to change.

| Test file | Why it fails | What to do |
|---|---|---|
| `evaluation/__tests__/reference-results.test.ts` | The stored answers of `list_sources` do not have the source | Run `npm run reference:update`. Then look at `git diff evaluation/reference-results`: only the two files `evaluation/reference-results/demo-incident/list_sources/all.json` and `evaluation/reference-results/sample-incident/list_sources/all.json` may differ, each by one new entry with the state `absent`. A maintainer has to approve the difference before the merge |
| `tools/src/__tests__/bundle-manifest-docs.test.ts` | The table of sources in `docs/bundle-manifest.md` does not have the source | Add a row for it to that table |
| `tools/src/__tests__/scope-docs.test.ts` | `README.md` does not name the source | Add its name to "The names in the configuration are" in `README.md` |

No test asks for these, so do them too. Search each file for `Okta`, and add your product to these statements:

| Document | What to change |
|---|---|
| `README.md` | The paragraph "Other file names, several files for one source" and the sentence with `notLoaded`. Link `docs/ocsf-my-source-mapping.md` in the list of documents |
| `docs/bundle-manifest.md` | The list at the start of what can be loaded, and the row "cannot be opened" in the table of gaps |
| `docs/ARCHITECTURE.md` | The paragraph "An export of the Okta System Log is converted by its normalizer", the sentence with `notLoaded`, and the sentence that links the field-mapping documents |
| `catalog/README.md` | Add your pack to the table at the start, and to the list under "Files" |
| `workflow/README.md` | The sentence that says whose events `catalog_lookup` resolves to techniques |
| `docs/product/manual.html` | In "What it is, and what it is not", the row "Evidence", column "Today": add your product to the names marked as working today, and to the sentence about the files that need a manifest |

What these documents say about a file that cannot be loaded holds for your source too, because only a
manifest can name its files. Leave every other place that names Okta as it is: these are examples, history, or
about Okta alone.

**Check:** both commands end without an error.

```bash
npm run build
npm test
```

If a test in another file fails, it has found a fault in the source, or it depends on the list of sources.
In the second case, correct the test, or add its file to the first table.
`tools/src/__tests__/new-source.test.ts` registers a made-up source in a copy and compares the tests that
fail there with that table. It runs only the test files that name the list of sources or import
`tools/src/backends/sources.ts`. New files under `evidence/` have to be added with `git add` first: the copy
takes only those that git has, because a folder there can be a real case.

**Only for a source of AWS:** it also belongs in `GUIDES` in `tools/src/guidance.ts`, and in the table of
`workflow/guidance/aws.md`. Without that, the agent gets no advice for it. Once it is in `GUIDES`,
`tools/src/__tests__/guidance-for-sources.test.ts` fails until `AWS_SOURCES` in that test has the name too.
After changing `workflow/guidance/aws.md`, run `npm run reference:update` again.

## If something fails

| What you see | What to do |
|---|---|
| `the source must be one of` when the server starts | The name in the manifest is not the one in `SCOPED_SOURCES`, or you did not run `npm run build` after step 5 |
| `the record could not be converted. This is a fault in the tool server` | The normalizer threw an error, gave `no-event`, or refused the stand-in time. The message names the line |
| All records are in `noUsableTime` | `readTime` does not accept how your product writes the time. It needs a date, a time and a zone. Change it, and give `STAND_IN` the same form |
| `Duplicate identifier 'MY_SOURCE'` in `npm test`, or a test fails because it finds `mySource` | A placeholder is still in your code. Replace it everywhere, also in the names of files: the tests add the source of this guide to a copy under these names |
| A field is `not provided by source`, and the record has it | The path in `FIELDS` is not the name in your record |
| A field is `not readable` | The record has the field, and the function beside its path found nothing in the event |

## What you do not need

- **A snapshot of resources** for the tool `inventory_search`. It exists only for AWS.
- **Advice for the agent** about one vendor, as in `workflow/guidance/aws.md`.
- **A live connection** to your product. The server reads only files.
