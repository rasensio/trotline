# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked its statements about today in the code.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. All three sample bundles must load unchanged — all-sample-bundles

**Source:** `roadmap-item.md`, acceptance criterion 2
**Instruction:** "Both bundles under `evidence/` still load without a manifest."
**Decided:** the criterion covers `northgate-incident` too, which was added after the item was written.
**Type:** interpretation
**Why:** the item's success says "today's bundles load unchanged". To switch, name only two bundles in AC-23.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 3. The manifest gives a scope only to records that name none — manifest-scope-fills-gaps

**Source:** `roadmap-item.md`, acceptance criterion 1; `.aidlc/specs/evidence-access.md`, "Report the scope of every piece of evidence"
**Instruction:** "A documented manifest names each file, its source and its scope."
**Decided:** the scope in the manifest is used when a record names none. The scope of a record always wins. `list_sources` names the files whose scope the manifest states. This changes the current rule that such a record is unknown, so the spec delta modifies it.
**Type:** interpretation
**Why:** a scope in the manifest without an effect would be useless, and the normalizer interface already defines this order. The manifest cannot say what belongs to the case, so `SEC_SCOPES` still decides. To switch, drop AC-8 and AC-10 and only show the stated scope.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 4. A wrong manifest stops the start, a missing file does not — wrong-manifest-stops

**Source:** `roadmap-item.md`, acceptance criterion 4
**Instruction:** "A manifest cannot name a file outside its bundle folder, and a missing file is reported as a gap."
**Decided:** a path outside the folder, or any other mistake in the manifest, stops the start with a message. A missing file is a gap in `list_sources`, and the rest loads.
**Type:** interpretation
**Why:** a wrong `SEC_SCOPES` entry already stops the start. Falling back to the fixed names would load other evidence than the person described. To switch, report the wrong entry as a failed source.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 5. A known file that the manifest leaves out is reported — unlisted-file-reported

**Source:** a situation that no listed stop covers; `roadmap-item.md`, "What success looks like"
**Instruction:** "A mixed bundle loads from its manifest"
**Decided:** only listed files load. A file with one of today's fixed names that is there and not listed is named in `list_sources`.
**Type:** interpretation
**Why:** adding a manifest to an AWS bundle could otherwise drop a log without a word. Only the fixed names are checked, so no file name from outside gets into an answer this way. To switch, drop AC-7.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 6. One event of another version refuses the whole file — other-version-refuses-file

**Source:** `roadmap-item.md`, acceptance criterion 3 and `## Decisions`
**Instruction:** "refuse them with a clear message at first; convert one when someone needs it"
**Decided:** the file is refused as a whole when any event states another version than 1.10.0, also a newer one. An event that states no version is counted as not parsed, and does not refuse the file.
**Type:** interpretation
**Why:** loading a part of a file would look complete, and a newer version is just as unknown to the code as an older one. To switch, count such events in place of refusing the file, in AC-14.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 7. Names and forms of the files — manifest-and-ocsf-form

**Source:** `roadmap-item.md`, acceptance criteria 1 and 3
**Instruction:** "A documented manifest names each file, its source and its scope."
**Decided:** the manifest is `bundle-manifest.json`, in JSON. Its source names are those of `SEC_ACCEPT_UNKNOWN_SCOPE`, plus `ocsf`. An OCSF file has one event per line.
**Type:** interpretation
**Why:** JSON needs no new package. A plain `manifest.json` could already be in someone's folder and would then stop a bundle that works today. One event per line is how every log in a bundle is stored. To switch, change the name in AC-1 or allow a JSON list in AC-12.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)


## 8. A refused OCSF file does not make the tools fail — refused-file-in-coverage

**Source:** `requirements.md`, AC-14 and the spec delta "Load files of OCSF events"
**Instruction:** "`list_sources` shows the source as `failed` with this message, and still describes the other sources."
**Decided:** the other sources still answer in every tool. Each answer that searched the refused source has `notLoaded` with the reason in `coverage`.
**Type:** interpretation
**Why:** the criterion speaks only of `list_sources`. `ocsf` is part of every search, so an error would block the whole case, and silence would hide a gap. To switch, let `load()` throw for this source as it does for the AWS sources.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 9. Which scope an OCSF event names — ocsf-event-scope

**Source:** `requirements.md`, AC-9
**Instruction:** "WHEN a record names its own scope, THE SYSTEM SHALL keep it"
**Decided:** the cloud account comes first, then the project, then the tenant. An account is a project or a subscription when its type says so.
**Type:** interpretation
**Why:** OCSF has several places for this and the criterion names none. The narrowest one is the safest to compare. A wrong type gives `outOfScope`, which stops the agent, and never a false match. To switch, change the order in `tools/src/ocsf/events.ts`.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 10. An OCSF event shows the name of who acted before the ID — ocsf-actor-name-first

**Source:** `requirements.md`, AC-13 and the first user story
**Instruction:** "Their filters work on it."
**Decided:** `actor` shows the name, then the email address, then the ID. The filter compares all of them.
**Type:** interpretation
**Why:** the story is to follow a person from one product to another, and IDs differ between products. To switch, change the order in the table of `tools/src/backends/ocsf-shape.ts`.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 11. An error code can be unknown for an OCSF event — ocsf-error-code-gap

**Source:** `design.md`, the table of fields for calls
**Instruction:** `errorCode` is the status code of a failed event, "else null"
**Decided:** it is null only when the event did not fail. When a failed event gives no code, or the event does not say whether it failed, `errorCode` is a gap: `not provided by source` or `not readable`. The prompt and the timeline format say that this is no error code, and that the result is then `unknown`.
**Type:** deviation
**Why:** null reads as "it worked", which the event does not say. To switch, return null for these events in `tools/src/backends/ocsf-shape.ts`, and remove SG-194 and SG-195.

## 12. What a source knows about its records has another form — source-format-by-kind

**Source:** `design.md`, the interface `SourceFormat`
**Instruction:** separate members `gapFieldsOf` and `shapes`, and a `check` that throws
**Decided:** `SourceFormat` has one table by kind of event, which holds the fields to check for gaps and how to return a record. `check` returns the reason for a refusal.
**Type:** deviation
**Why:** one table cannot name a kind in one place and forget it in the other. A returned reason cannot be confused with a failure in the code. No answer differs.

## 13. Paths are followed link by link — manifest-link-walk

**Source:** `design.md`, how a path is kept in the bundle
**Instruction:** compare the result of `realpathSync` with the bundle folder
**Decided:** the server follows each link itself, and refuses a path whose final place is outside the bundle folder. A path may lead out and back in.
**Type:** deviation
**Why:** `realpathSync` fails for a link to a file that is not there, so a link out of the bundle would have looked like a missing file.

## 14. `get_original` names files that were not loaded — get-original-not-loaded

**Source:** `requirements.md`, AC-14
**Instruction:** nothing is said about an ID that is not found
**Decided:** when a file could not be loaded, the answer for an unknown ID has `coverage` with the reason.
**Type:** interpretation
**Why:** the record can be in that file, and "not found" alone would hide this. The sentence "Four tools never have `coverage`" in three documents, and its test, became "never give these counts in `coverage`".
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 15. `list_sources` names every file, also for a very large manifest — large-manifest-answer

**Source:** aidlc-testing, step 5; `requirements.md`, AC-6 and AC-10
**Instruction:** "name the missing file in `absentFiles` of its source in `list_sources`"
**Decided:** no name is left out. With about 500 files that are absent or have a stated scope, the answer can pass 50,000 characters, which Claude Code may not show. `test-results.md` has the sizes.
**Type:** interpretation
**Why:** the criteria ask for each name, and 200 such files still fit. To switch, list the first names and a count of the others, and change AC-6 and AC-10.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)

## 16. No release blog post — no-release-blog-post

**Source:** launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none is written. The release plan says so.
**Type:** interpretation
**Why:** the project has no blog and no earlier instance wrote a post. To switch, write one from `deployment-record.md`.
**Review:** kept 2026-12-30 (kept by the autopilot watcher, not a person)
