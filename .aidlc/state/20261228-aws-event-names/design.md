# Design: check AWS events against the official OCSF names

Source: `requirements.md`. "Name" means the official OCSF caption of a number, such as "Read".

## Summary

`convertOne`, the test helper that every AWS normalizer test uses, also returns the names of the numbers in the event. The tests compare them with names written by hand. Where a test has the name in a comment today, the name moves from the comment into the expected values.

Only six files in `tools/src/__tests__/` change. No normalizer, tool, document or dependency does.

## Existing code this builds on

| What exists | What happens to it |
|---|---|
| `namesIn` in `tools/src/__tests__/ocsf/names.ts` | Used as it is. |
| `convertOne` in `tools/src/__tests__/aws-convert.ts` | Extended: it returns `names`, and reports an invalid event without ending the test. `convertLine` calls it and gets both. |
| The tables and complete records in `aws-cloudtrail`, `aws-guardduty`, `aws-dns`, `aws-flow-logs` and `aws-s3-access.test.ts` | Extended with names. No record is added. |
| `okta-normalizer.test.ts` | The pattern to follow: `names` stands beside the expected event. Unchanged. |

Nothing new is needed besides these.

## What was checked first

The change was tried in a temporary copy, which is not part of this branch:

- **No wrong number turned up.** The build and all 1,020 tests passed, with the normalizers unchanged.
- **Every number in the requirements table is compared.** Each name was replaced in the copy of the schema, one at a time, and the test file of that source was run. The table and the eight classes make 85 cases, and each one failed.
- **The failure shows both names.** For one number of each source, the normalizer and the expected number were changed together. All five failed with the expected and the actual name, such as `Update` and `Delete`. Four of them have a type number that depends on the activity. They showed the names whether or not the type number was changed too.

This does not replace the trial of AC-4 in the testing phase, which runs on the finished code.

## Components

### 1. The helper (AC-1, AC-4)

```ts
export interface Converted {
  event: Json;
  /** What the numbers in the event mean, from the schema copy. Tests write the expected names by hand. */
  names: Record<string, string>;
  missing: string[];
  scope: NormalizedRecord["scope"];
}
```

`names` is `namesIn(event)`.

The check against the schema becomes `expect.soft(validateEvent(event)).toEqual([])`. A soft check of Vitest marks the test as failed but lets it go on. Today the test ends there. If an activity is changed and its type number is not, the message is then only about the type number, and AC-4 asks for the names.

### 2. Complete records (AC-1, AC-3)

Each test of a complete record compares the whole of `names`. There are eight, one for each class:

| File | Records |
|---|---|
| `aws-cloudtrail.test.ts` | API Activity, Authentication, User Management, Role Management |
| `aws-guardduty.test.ts` | Detection Finding |
| `aws-dns.test.ts` | DNS Activity |
| `aws-flow-logs.test.ts` | Network Activity, with `device.type_id` and `connection_info.direction_id` |
| `aws-s3-access.test.ts` | Datastore Activity, with `databucket.type_id` and `databucket.file.type_id` |

Example, for the flow record:

```ts
names: {
  class_uid: "Network Activity",
  activity_id: "Traffic",
  severity_id: "Unknown",
  "device.type_id": "Unknown",
  action_id: "Allowed",
  "connection_info.direction_id": "Unknown",
},
```

### 3. The other numbers (AC-2, AC-3)

| Numbers | Where the name goes |
|---|---|
| CloudTrail activities in API Activity | `kindOf` returns the class, the activity and its name. The table of API calls gets a column for the name. |
| CloudTrail activities in User and Role Management | A new table with one IAM call for each of the 11 and 5 activities, such as `["ChangePassword", 3007, 8, "Password Change"]`. |
| CloudTrail Unknown, in all four classes | The existing test for an absent `readOnly`, through `kindOf`. |
| CloudTrail status | The existing tests for a refused call (Failure) and a sign-in without a result (Unknown). The complete records cover Success. |
| GuardDuty severity and activity | A column in both tables, and the test for an unreadable creation time (Unknown). |
| DNS results | The name in the table is compared with the number too. The three rows with 99 get `Other`, because their text is not the name. |
| Flow log actions | A column in the table of actions, and the test of a record with gaps (Unknown). |
| S3 activities and status | A column in the table of operations, the test of a record with gaps (Unknown), and the test for an error code (Failure). |

Comments that only repeat a name are removed where the name is now compared. Comments that say more stay, such as "`readOnly` counts before the name". The comments at the top of the CloudTrail tests and above the DNS table say where names come from. They are corrected to say that the names are written by hand and compared with the schema copy.

## Data flow

Record → normalizer → event → `convertOne` (checks the schema, lists the names) → compared with the names in the test.

## Decisions

1. **The helper returns the names, and the tests do not call `namesIn` themselves.** Five of the eight complete-record tests, one for each source, compare the whole result, so they cannot leave the names out. Separate calls would also need a cast, because the tests type the event loosely.
2. **The schema check is soft.** Rejected: comparing the names before the check, as the Okta test does. The check is inside the helper, so each test would have to run it itself, and could forget it. An invalid event still fails the test.
3. **One IAM call for each activity, not all 48 with names.** The existing test already compares the class and number of all 48 with the mapping document. A second list of 48 would repeat that document. The limit: if one call gets the wrong activity in both the code and the document, no name shows it, unless it is one of the 16.
4. **Names stand in the existing tables, not in a new test file.** A maintainer who changes a number sees its name in the same row.

## Tests

| Criterion | How it is shown |
|---|---|
| AC-1 | The eight complete records. |
| AC-2 | The tests in component 3. The testing phase repeats the check of the 85 cases described above, in a temporary copy. |
| AC-3 | Read in review: expected names are plain text in the test files. |
| AC-4 | The testing phase changes one number for each source, in the normalizer and in its test, in a temporary copy. The changed code has to compile, and the failure has to show both names. |
| AC-5 | `git diff` shows no change to `tools/src/aws/` and `docs/ocsf-aws-mapping.md`, unless a wrong number turns up. `test-results.md` says which. |
| AC-6 | `npm test`, which compares the stored reference results. |

## Non-functional requirements

- **Security:** only test code changes. No sign-in, permission, credential, network use or infrastructure is involved, so no security confirmation is needed. The records keep their example values.
- **Performance:** in the trial, the AWS tests took about as long as before (1.0 second).
- **Compatibility:** no dependency is added. `expect.soft` is part of the installed Vitest 4.
- **Accessibility:** no user interface.

## Risks

| Risk | What limits it |
|---|---|
| The names are copied from the output and repeat a mistake | They are written from what the record says, and compared with the table in `requirements.md`. A changed name fails, as the 85 cases show. |
| A soft check is taken for a warning | The comment beside it says why it is soft. The trial showed that an invalid event still fails the test. |
| `expect.soft` works only inside a running test | `convertOne` is called only there today. A call from outside gives an error, so it cannot pass unnoticed. |

Nothing open.
