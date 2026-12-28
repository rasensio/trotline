---
artifact: code-review.md
reviewer: aidlc-reviewer
---

Whole-change review, first pass. Range: `git diff main...HEAD`, HEAD `8984e2a`. Model: claude-fable-5-2.
Totals: 0 critical, 0 major, 5 minor, 4 info.

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Two trust boundaries are touched: record content passed to `Normalizer.convert`, and the scope the caller gives in `SourceContext`. The change adds no file path, subprocess, query, network call, authentication or secret handling, and `package.json` and the lock file are unchanged (`npm audit` at `8984e2a`: 0 vulnerabilities).
  - **Record content is handled as data.** `normalizeRecord` drops the caught error, so no parser message reaches a `reason`. The trial converter returns fixed reasons only.
  - **The trial reads own properties only** (`get` uses `Object.hasOwn`), and a test with a value planted on `Object.prototype` fails without that check.
  - **Addresses are checked** with `isIP`, and an IPv6 zone is refused before the value reaches `src_endpoint.ip`.
  - **The fixtures hold no credential.** I read all eleven lines: reserved domains, documentation address ranges and `example-` IDs only.
  - **Noted, not a finding:** record text goes into events with no length limit, and one test asserts that a message of one million characters is kept. Evidence has to be kept as given, and nothing sends events anywhere yet. The limit belongs to the item that puts events into tool results.
  - **Noted, not a finding:** `tsconfig.json` includes `tools/src/**/*`, so the trial converter is compiled into `dist/`, and the `Dockerfile` copies `dist/` into the demo image, as it already does for the validator. `tools/src/index.ts` does not reach it; `ocsf-isolation.test.ts` checks that.
- **Suggestion:** None.
- **Status:** open

## F2: `normalizeRecord` can throw, although its comment says it never does [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/normalizer.ts, `normalizeRecord` and `isStated`
- **Issue:** The comment says "It always returns one result, and never throws", and AC-3 rests on that. Only the call to `convert` is inside the `try`. `isStated` runs after it and calls `.trim()` on `scope.type` and `scope.id` without checking that they are text; `typeof null` is also `"object"`. So each of these throws a `TypeError` out of `normalizeRecord`:
  - a normalizer that returns `scope: null`;
  - a scope whose `id` is a number, for example an account ID taken from parsed JSON;
  - a `convert` that returns nothing.

  A context scope of the wrong shape throws for every record of the set, because the same context is used for all of them. The declared types forbid all of this, and `test-results.md` ("Not covered") names one case as not tried. Nothing calls the function yet, so the consequence today is none. The next item builds on the stated guarantee.
- **Suggestion:** In `isStated`, require `typeof scope.type === "string"` and the same for `id`. Treat a conversion that is not an object as the crash case, inside the `try`. Add a test for a null scope, a numeric ID and a `convert` that returns `undefined`. Or weaken the comment to say that the guarantee holds only for values that keep their declared types.
- **Status:** resolved (325050d)

## F3: AC-8 is met in the main, but the file leaves three things for an implementer to guess [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/normalizer.ts, comments on `NormalizedEvent.missing`, `Conversion`, `Conversion.scope` and `normalizeRecord`
- **Issue:** AC-8 has no test, so I read the file against it and against "Rules the file states" in `design.md`. Every member says what it means and when it is absent, the header says record content is untrusted, and all four design rules are there. Three gaps remain:
  1. **"Expected fields" is not defined.** The trial lists `is_mfa`, `session.uid` and `metadata.tenant_uid` as missing, but not an absent `status_detail`, `message`, `user.display_name` or `service.uid`. The file gives no rule for which fields count, so two normalizers will list different things and their gap counts will not compare.
  2. **A record scope of `"unknown"`, or one with a blank part, falls through to the context scope.** That is entry 9 in `unattended-stops.md`. Neither `Conversion.scope` nor `EvidenceScope` says so.
  3. **A throw becomes `unparsed` with the reason `the normalizer failed on this record`.** Only the code says so. A caller that counts `unparsed` cannot tell from the file that the count includes normalizer bugs. `reason` is also described as "what was wrong", though `no-event` carries one and nothing is wrong there.
- **Suggestion:** Add one sentence for each: which fields a normalizer has to list (for example the required and recommended fields of the class that it would fill from a complete record); that an unknown or blank record scope gives way to the context scope; and that a throw is reported as `unparsed` with that fixed reason.
- **Status:** resolved (325050d) — only comments changed, so no test can show it

## F4: Two checks in the Okta tests hold with the code removed, and `test-results.md` explains one wrongly [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/okta-normalizer.test.ts, "reports %s as unparsed, without crashing" and "accounts for every record of both files"; .aidlc/state/20261227-normalizer-interface/test-results.md, "Results"
- **Issue:**
  - **The "is it text" check has no test.** `test-results.md` says removing `typeof original !== "string"` fails nothing "because parsing then rejects the same values". That reason is wrong. `JSON.parse` turns its argument into text first, so a `Buffer` of a line, or a list holding the line, parses to the record. With the check replaced by `JSON.parse(String(original))`, such a value would be converted, and every test would still pass. Plain removal fails `tsc`, so the build guards the line, but no test does.
  - **One assertion cannot fail.** `expect(outcomes).toHaveLength(events.length + unusable.length)` compares the length of a list with the length of the list it was mapped from. The AC-3 check for the trial rests on the line before it alone.
- **Suggestion:** Add the case `["a list holding the text", [events[0]]]` and assert the reason `the record is not text`. Replace the length assertion with exact counts per outcome: 7 converted, 3 unparsed, 1 unclassified. Correct the sentence in `test-results.md`.
- **Status:** resolved (325050d)

## F5: The meaning of Lock (6) in User Management cannot be checked in this repository [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/okta/normalizer.ts, `convertLock`; tools/src/__tests__/okta-normalizer.test.ts, the sixth entry of `EXPECTED`; design.md, component 3
- **Issue:** Unconfirmed: that `activity_id` 6 in class 3007 means Lock. The value is valid: the schema copy lists 0 to 19 and 99 for the class, and `type_uid` 300706 follows. But `third_party/ocsf/README.md` says captions and descriptions were removed from `schema.json`, so the only source for the meaning is the quote "Lock out the user." in `design.md`. It is consistent with `docs/ocsf-aws-mapping.md`, which gives Disable (5) and Password Change (8) for the same class, but that is not proof. What settles it: the definition of the User Management class in the OCSF source at commit `2d209039d9c476ab76e83fb58b6f99374d40a994`.

  The other expected values I could confirm only from my own knowledge of OCSF, not from the repository:
  - Authentication (3002) in category 3, with Logon (1), Logoff (2) and Other (99);
  - `status_id` Success (1), Failure (2), Unknown (0), Other (99);
  - `severity_id` Informational (1), Other (99);
  - factor types SMS (1), OTP (7), email (8), password (11).

  They also say what the fixture records say: the failed sign-in is Failure (2) with `INVALID_CREDENTIALS`, the locked user is the `User` target and not the actor, and the times, users and addresses match the fixture lines.
- **Suggestion:** Check activity 6 against the OCSF source at the pinned commit, and write its caption in a comment beside `activity_id: 6`, with the commit, so the next reader need not take it on trust.
- **Status:** resolved (325050d) — a comment now cites the pinned OCSF source, where 6 is Lock, "Lock out the user."; only a comment changed, so no test can show it

## F6: Two statements in `code-complete.md` are no longer true at HEAD [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-normalizer-interface/code-complete.md, "What was built", row T2, and "What was checked", third bullet
- **Issue:** The record says of `ocsf-isolation.test.ts` "its tests unchanged", and that `evaluation/` is the same as on `main`. Commit `1129c1d`, in the testing phase, changed both: the test's pattern gained `okta-system-log` and its title names AC-16, and the title of one test in `evaluation/__tests__/reference-results.test.ts` names AC-15. AC-15 itself holds: `git diff main...HEAD --stat` shows nothing under `evaluation/reference-results/` or `evidence/`. `test-results.md` states it correctly.
- **Suggestion:** Correct both lines in `code-complete.md`: the isolation test gained one pattern and a criterion in its title, and under `evaluation/` only a test title changed. This is a correction to a record, so no test can show it.
- **Status:** resolved (325050d) — a correction to a record, so no test can show it

## F7: What else was checked and found right — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:**
  - **Every hunk traces.** `normalizer.ts` and `normalizer.test.ts` to T1; `imports.ts`, `normalizer-neutral.test.ts` and the helper move in `ocsf-isolation.test.ts` to T2; the fixtures and `okta-fixtures.test.ts` to T3; the converter and `okta-normalizer.test.ts` to T4; the two title and pattern changes to AC-15 and AC-16; `docs/` to step 1 of the review phase; the rest are lifecycle records. `reachedFrom` was moved without a change.
  - **Criteria.** AC-1 to AC-7 and AC-9 to AC-16 are met by the code and tests as read. AC-8 is F3. The interface types are the ones in `design.md`.
  - **The `@ts-expect-error` case is a real check.** `tsconfig.json` includes the tests, and `npm run build` at `8984e2a` exits 0, so the directive is in use.
  - **`docs/ARCHITECTURE.md` is right.** The outcome table matches the code. "A line that is not valid JSON is skipped without a count" is true of `tools/src/backends/local-bundle.ts:108-112` and `:300-304`. The link from `docs/ocsf-aws-mapping.md` points at a heading that exists.
  - **`deployment-record.md` is right where it can be checked.** The job is named "Build and test" in `.github/workflows/ci.yml`, `npm run clean` exists, the repository is the one in `package.json`, and the server does not load the interface.
  - **Known limit of the AC-4 test, stated in `design.md`.** A vendor name in lower case that is on neither list is not caught, and the capital-letter check covers the interface file only, not `ocsf/types.ts`. I read all three files and found no vendor or product name outside the OCSF notice.
  - **The Linux run predates the docs commit.** `8984e2a` changed two docs and two records, but `docs/ocsf-aws-mapping.md` says a test reads that page. The macOS run at `8984e2a` (581 pass) covers the page as it is now; the pull request's "Build and test" will be the first Linux run of it.
  - **The working tree is not quite clean.** `unattended-stops.md` has one uncommitted line, the review note on entry 12. It is inside the instance's state directory.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked the always-read layers `secure-defaults`, `accessibility`, `api-conventions` and `lessons-digest`, and `.aidlc/context/style-guide.md`.
  - **Not applicable:** there is no user interface and no REST endpoint, and the digest has no entries.
  - **Not present:** there is no `.aidlc/context/constitution.md` and no `.aidlc/decisions/decision-register.md`. `design.md` says none of its seven decisions is project-wide. I agree: no dependency, no service, and nothing uses the interface yet.
  - **Style:** indentation is two spaces. Names are camelCase, except locals such as `display_name`, `original_event_uid` and `tenant_uid` in `tools/src/__tests__/okta/normalizer.ts`. They are OCSF field names used as shorthand properties, and I do not count them as a breach.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. There is no compliance check result to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
