# Code complete: OCSF event types, schema validation and the AWS mapping

## What was built

| Task | Files | Criteria |
|---|---|---|
| T1 | `tools/src/ocsf/version.ts`, `tools/src/__tests__/ocsf/build-schema.ts`, `ocsf-schema.test.ts`, `third_party/ocsf/` | AC-2, AC-8, AC-16 |
| T2 | `tools/src/ocsf/types.ts` (generated), `generate-types.ts`, `update.ts`, `examples.ts`, `ocsf-types.test.ts`, the `ocsf:update` script in `package.json` | AC-1, AC-2, AC-3, AC-8 |
| T3 | `tools/src/__tests__/ocsf/validate.ts`, `ocsf-validate.test.ts` | AC-4 to AC-8 |
| T4 | `docs/ocsf-aws-mapping.md` | AC-3, AC-9 to AC-15 |
| T5 | `tools/src/__tests__/ocsf-mapping.test.ts` | AC-3, AC-9 to AC-12, AC-14 |
| T6 | `NOTICE`, `Dockerfile`, `.dockerignore`, `README.md`, `ocsf-isolation.test.ts` | AC-8, AC-16, AC-18 |
| T7 | The checks below | AC-17, AC-18 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`. No separate agent reviewed the tasks.

The tools, the backend and their answers did not change.

## What was checked

- **Build and tests:** `npm run build` and `npm test` pass on macOS with Node 24, and in a Linux container with Node 22.24.0: 17 test files, 389 tests.
- **Reference results (AC-17):** they still match. `evaluation/`, `evidence/` and today's tool code are the same as on `main`.
- **Comparison with the official OCSF server:** 168 definitions and 2,494 attributes of version 1.10.0 were compared for type, requirement, list, profile, enumeration and "at least one of" rules. The only differences are:
  - the fields and observable types 28, 29, 43 and 46 of the Windows, Linux and macOS extensions, which the design leaves out;
  - the rule of the object `evidences`, which the Windows extension replaces. The copy has the rule of the core schema, which also accepts `resources`.
- **Rebuild:** `npm run ocsf:update` on a fresh checkout of the pinned commit gives identical files. A wrong folder and a missing argument stop with a message.
- **IAM lists:** compared with the IAM actions that AWS publishes and with the API model in AWS's own SDK. Every call that changes a user or a role is in a list. `PassRole` is a permission and not a call, so it is in neither.
- **Docker:** the `demo` image builds and holds the licence copy.

**Each new check was made to fail once,** in a separate copy of the repository. All 45 breakages were caught:

| What was broken | Number |
|---|---|
| The mapping document: a missing row, filter, field, event, class, reason, profile or required field, a wrong path, a deprecated class | 15 |
| The tools: a new filter, a new returned field | 2 |
| The version: another value, a second place | 2 |
| The generated types: an edit by hand; three required fields made optional or open, which fails the build | 4 |
| The schema builder and the update command | 5 |
| Each rule of the validator, switched off | 12 |
| A network import in the validator, the validator loaded by the server, `NOTICE`, the Docker file list, a new runtime package | 5 |

## Not checked yet

- **The `agent` Docker image.** Only the `demo` image was built. The `agent` image adds Claude Code on top of it.
- **Real converted records.** None exist yet. The AWS normalizers item converts them, and will show whether the mapping holds for every record.

## For the reviewer

- **One detail differs from the design:** S3 `bytesSent` goes to `http_response.body_length`, not `http_response.length`. See entry 11 in `unattended-stops.md`. Entries 12 and 13 are two smaller choices.
- **The mapping test cannot judge meaning.** It proves that a path exists, not that it is the right one. The sections "Where results would differ from today" and "What `activity_id` says" need a person's eye.
- **The required-field check goes further than the design:** it also covers the objects inside an event. That is how `resources[].name`, `databucket.file.name` and `databucket.file.type_id` got their rows.
- **The example events were added in T2, not T3,** because the build check for missing fields needs them.
- **An upgrade of OCSF** can stop `buildSchema` with a message about an unknown key. That is intended: a new schema feature needs a decision.

## Cross-check

`aidlc cross-check` found no gaps between the requirements, design and tasks.
