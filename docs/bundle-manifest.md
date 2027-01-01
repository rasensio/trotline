# Describe your files with a manifest

A bundle is a folder of exported files. Without a manifest, the server looks for
[seven fixed file names](../README.md#investigate-your-own-exported-logs-offline-no-aws-access-needed),
which all belong to AWS. With a file named `bundle-manifest.json` in the folder, you say which
files there are, what is in them, and where they come from:

- files can have any name, and can be in subfolders;
- a source can have several files;
- files with events in OCSF (Open Cybersecurity Schema Framework) can be loaded, whichever product
  wrote them;
- exports of the Okta System Log can be loaded;
- a file whose records do not name their account or tenant can get one.

The manifest is a plain file that you write. The server only reads it.

## Example

```json
{
  "version": 1,
  "files": [
    { "path": "aws/trail.jsonl", "source": "cloudTrail", "scope": { "type": "account", "id": "111122223333" } },
    { "path": "aws/s3-january.jsonl", "source": "s3Access", "scope": { "type": "account", "id": "111122223333" } },
    { "path": "aws/s3-february.jsonl", "source": "s3Access", "scope": { "type": "account", "id": "111122223333" } },
    { "path": "sso/events.jsonl", "source": "ocsf", "scope": { "type": "tenant", "id": "example-org" } },
    { "path": "sensor/events.jsonl", "source": "ocsf", "scope": "unknown" }
  ]
}
```

Start a session for it as for any other bundle:

```bash
./adapters/claude-code/start.sh --bundle /path/to/my-bundle \
  --scope tenant:example-org --scope account:111122223333
```

## Fields

Every field is required, and no other field is allowed.

| Field | Value |
|---|---|
| `version` | The number `1` |
| `files` | A list of 1 to 500 files |
| `files[].path` | Where the file is, from the folder of the bundle, with `/` between folders. At most 255 characters |
| `files[].source` | What is in the file: one of the names below, in the same letter case |
| `files[].scope` | Where the records come from: `"unknown"`, or a `type` and an `id`. The type is `account`, `subscription`, `project`, `tenant` or `domain`. The ID has at most 256 characters |

| Source | What the file holds |
|---|---|
| `cloudTrail` | AWS CloudTrail events, one JSON record per line |
| `findings` | A JSON list of Amazon GuardDuty findings |
| `dns` | Amazon Route 53 Resolver query logs, one JSON record per line |
| `flowLogs` | Amazon VPC Flow Logs, one JSON record per line |
| `s3Access` | Amazon S3 server access logs, one JSON record per line |
| `accountState` | A snapshot of AWS resources, as in the bundled sample |
| `ocsf` | OCSF events of any product, one JSON event per line |
| `okta` | Okta System Log records, one JSON record per line |

## The scope of a file

- **A record that names its own scope keeps it.** The manifest cannot replace it. So a record of
  another customer in the file is still found.
- **A record whose own scope cannot be read stays unknown**, such as an account that is a list. It
  does not get the scope of its file, because it can be from somewhere else.
- **A record that names none gets the scope of its file.** With `"unknown"`, it stays unknown, and
  the agent stops until you accept the source.
- **The manifest does not say what belongs to the case.** You still declare the scopes, in your
  message or with `--scope`: see [Evidence scope](../README.md#evidence-scope).
- **It is your statement, and no proof.** `list_sources` names these files in `scopeFromManifest`.

## What stops the start

A wrong manifest stops the server before it reads any evidence, so that no file is left out unseen.
`start.sh` shows the message. It names the entry, counted from 0, such as:

```text
bundle-manifest.json, files[3] ("sso/events.jsonl"): the source must be one of …
```

These are refused:

- a manifest that is larger than 1 MiB, that is not valid JSON, or that has the same name twice in one object;
- another `version`, a field that is missing or not known, and a value of the wrong type;
- a `path` that is absolute, or that has `..`, a backslash, or an empty or `.` part;
- a `path` or an ID with a character that is not shown, such as a line break;
- a path that leads out of the folder through a link, also when nothing is there;
- the same file twice, also through a link or in another letter case.

## What is reported as a gap

These do not stop the start. `list_sources` shows them, and an answer never looks complete when it
is not:

| What | Where it is shown |
|---|---|
| A listed file is not there | `absentFiles` of its source |
| A file with one of the fixed names is there and is not listed | `notListedFiles` of its source. It is not loaded |
| An AWS file cannot be opened or read | The source is `failed`, with the reason. The tools that need it return an error |
| An OCSF file is refused, or an OCSF or Okta file cannot be opened | The source is `failed`. The other files and sources still answer, and `coverage` has `notLoaded` with the reason. The number and the scopes of the events in the other files are only in those answers |
| A line cannot be used | `notParsed`, `unknownKind` or `noUsableTime` in `coverage` and in `list_sources` |

Other files that are not listed are not named.

## OCSF files

Each line is one event, such as this sign-in:

```json
{"class_uid":3002,"category_uid":3,"activity_id":1,"type_uid":300201,"time":1768471200000,"severity_id":1,"metadata":{"version":"1.10.0","product":{"name":"Example SSO","vendor_name":"Example Vendor"},"tenant_uid":"example-org","event_code":"user.sign_in"},"user":{"name":"alex@example.com"},"service":{"name":"Example SSO"},"src_endpoint":{"ip":"192.0.2.10"},"status_id":1}
```

- **Only version 1.10.0 is accepted.** One event of another version, older or newer, refuses its
  whole file: the same field can mean something else there.
  An event that states no version is counted as `notParsed`, and the rest of the file is loaded.
- **Events are not checked against the full OCSF schema.** The server checks only the type of each
  field that it reads. A field with the wrong type is `not readable`, and one that is not there is
  `not provided by source`. So a mistake in the export shows as a gap, and not as an error.
- **`time` is in milliseconds since 1970.** A file with seconds is loaded, and its events are in
  January 1970: look at `timeRange` in `list_sources`.
- **An event can name its scope** in `cloud.account.uid`, `cloud.project_uid` or
  `metadata.tenant_uid`. The first one that is there counts, also when it cannot be read. The type is `account` for the first
  one, or `project` or `subscription` when `cloud.account.type_id` is 11 or 13.

Events of these classes are loaded. Others are counted as `unknownKind`:

| Number | OCSF class | Class in the answers | Tools |
|---|---|---|---|
| 3002 | Authentication | `sign-in` | `evidence_search`, `evidence_aggregate` |
| 6003 | API Activity | `api-activity` | `evidence_search`, `evidence_aggregate` |
| 3007 | User Management | `user-change` | `evidence_search`, `evidence_aggregate` |
| 3008 | Role Management | `role-change` | `evidence_search`, `evidence_aggregate` |
| 6005 | Datastore Activity | `data-access` | The same two, and `data_access_search` |
| 4003 | DNS Activity | `dns-lookup` | The same two, and `dns_search` |
| 4001 | Network Activity | `network-connection` | The same two, and `network_search` |
| 2004 | Detection Finding | None | `list_findings` |

### Where each returned field comes from

When a row has several places, the first one that is there counts. `[0]` is the first item of a list.

| Returned fields | Classes | Places in the event |
|---|---|---|
| `eventTime` | 3002, 3007, 3008, 4001, 4003, 6003, 6005 | `time` |
| `service` | 3002 | `api.service.name`, `service.name` |
| `operation` | 3002, 3007, 3008, 6003, 6005 | `api.operation`, `metadata.event_code` |
| `region` | 2004, 3002, 3007, 3008, 4003, 6003 | `cloud.region` |
| `sourceIP` | 3002, 3007, 3008, 4001, 4003, 6003, 6005 | `src_endpoint.ip`, `src_endpoint.svc_name`, `src_endpoint.name`, `src_endpoint.hostname` |
| `userAgent` | 3002, 3007, 3008, 6003, 6005 | `http_request.user_agent` |
| `eventCategory` | 3002, 3007, 3008, 6003 | `category_name` |
| `readOnly` | 3002, 3007, 3008, 6003 | `activity_id` |
| `actor` | 3002 | `user.name`, `user.email_addr`, `user.uid`, `user.uid_alt`, `actor.iam_role.name`, `actor.iam_role.uid` |
| `recipientAccountId` | 3002, 3007, 3008, 6003 | `cloud.account.uid` |
| `scope` | 2004, 3002, 3007, 3008, 4001, 4003, 6003, 6005 | `cloud.account.uid`, `cloud.project_uid`, `metadata.tenant_uid` |
| `errorCode` | 3002, 3007, 3008, 6003, 6005 | `status_code` |
| `accessKeyId` | 3002 | `user.credential_uid` |
| `signInResult` | 3002 | `status_id` |
| `service` | 3007, 3008, 6003 | `api.service.name` |
| `actor` | 3007, 3008, 6003, 6005 | `actor.user.name`, `actor.user.email_addr`, `actor.user.uid`, `actor.user.uid_alt`, `actor.iam_role.name`, `actor.iam_role.uid` |
| `accessKeyId` | 3007, 3008, 6003 | `actor.user.credential_uid` |
| `bucket` | 6005 | `databucket.name` |
| `httpStatus` | 6005 | `http_response.code` |
| `key` | 6005 | `databucket.file.path`, `databucket.file.name` |
| `bytesSent` | 6005 | `http_response.body_length` |
| `time` | 6005 | `time` |
| `remoteIp` | 6005 | `src_endpoint.ip`, `src_endpoint.svc_name`, `src_endpoint.name`, `src_endpoint.hostname` |
| `requester` | 6005 | `actor.user.name`, `actor.user.email_addr`, `actor.user.uid`, `actor.user.uid_alt`, `actor.iam_role.name`, `actor.iam_role.uid` |
| `queryName` | 4003 | `query.hostname` |
| `queryType` | 4003 | `query.type` |
| `rcode` | 4003 | `rcode_id`, `rcode` |
| `srcInstance` | 4003 | `src_endpoint.instance_uid` |
| `queryTimestamp` | 4003 | `time` |
| `srcAddr` | 4001, 4003 | `src_endpoint.ip`, `src_endpoint.svc_name`, `src_endpoint.name`, `src_endpoint.hostname` |
| `end` | 4001 | `end_time` |
| `interfaceId` | 4001 | `device.interface_uid`, `src_endpoint.interface_uid` |
| `dstAddr` | 4001 | `dst_endpoint.ip`, `dst_endpoint.svc_name`, `dst_endpoint.name`, `dst_endpoint.hostname` |
| `srcPort` | 4001 | `src_endpoint.port` |
| `dstPort` | 4001 | `dst_endpoint.port` |
| `protocol` | 4001 | `connection_info.protocol_num`, `connection_info.protocol_name` |
| `packets` | 4001 | `traffic.packets` |
| `bytes` | 4001 | `traffic.bytes` |
| `action` | 4001 | `action_id`, `action` |
| `logStatus` | 4001 | `status_code` |
| `start` | 4001 | `time` |
| `id` | 2004 | `finding_info.uid` |
| `type` | 2004 | `finding_info.types.[0]` |
| `vendorScore` | 2004 | `risk_score` |
| `title` | 2004 | `finding_info.title` |
| `description` | 2004 | `finding_info.desc` |
| `resource` | 2004 | `resources.[0].type` |
| `createdAt` | 2004 | `finding_info.created_time`, `time` |
| `severity` | 2004 | `severity_id` |

Some values are written in another form:

- Times are written as ISO 8601.
- `readOnly` is true for the activities Read and List of an API call, and Read, Query and List of
  data. Unknown is `not provided by source`, and Other is `not readable`.
- `action` is `ACCEPT` for 1 (Allowed) and `REJECT` for 2 (Denied), so that the filter works. For
  any other number it is the text in `action`.
- `rcode` has the names of DNS, such as `NXDOMAIN`.
- `severity` is the name of the level. `vendorScore` is on the scale of the product, so do not
  compare the scores of two products.
- `actor` shows the first name or ID that is there. A search by `actor` compares all of them, so it
  finds a person by name in one product and by ID in another.
- `signInResult` comes from the status of a sign-in. A sign-off has none.

**Whether an event failed** comes from `status_id`, and without one from the response: a code of 400
or more is a failure. `errorCode` is null only when the event did not fail. When the event does not
say, or gives no code for a failure, `errorCode` is a gap. `errorsOnly` finds those that failed.
