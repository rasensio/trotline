# Unattended stops

## 1. Requirements written from the roadmap item — requirements-input

**Source:** aidlc-requirements, Instructions, step 1
**Instruction:** "At Standard scope, read the roadmap item the instance was promoted from (`roadmap-item.md` in its state directory)."
**Decided:** used `roadmap-item.md` as the input, and checked its statements about today in the code.
**Type:** default
**Why:** the item exists and states its success, criteria and scope.

## 2. The links are moved, not copied — links-moved

**Source:** `roadmap-item.md`, title and acceptance criterion 2
**Instruction:** "An AWS pack under `catalog/` returns, for every CloudTrail event in today's `catalog/ttc.json`, the same technique or its documented replacement."
**Decided:** the event lists leave `ttc.json`, and a stored copy of today's links serves the comparison. The rest of the file does not change.
**Type:** interpretation
**Why:** the title says "move", and two copies of the links could come to differ. The earlier test that `ttc.json` is byte for byte the same (`20261227-attack-catalog/AC-24`) has to change, but what it protects is kept by AC-4 and AC-5. To switch, leave the lists in `ttc.json`, retire AC-5 and add a test that both agree.

## 3. Current IDs in the pack, and the old ID still in the answer — pack-uses-current-ids

**Source:** `roadmap-item.md`, acceptance criteria 2 and 5
**Instruction:** "A test in `tools/src/__tests__/` fails when a pack points to an unknown or revoked technique."
**Decided:** the 15 links of `T1562.007` and `T1562.008` name `T1686.001` and `T1685.002` in the pack. The answer keeps `idChanged`, which names both IDs.
**Type:** interpretation
**Why:** a revoked ID in the pack would fail the item's own check. The answer keys still expect `T1562.008` until `20261227-current-tactics` is done, so an answer without the old ID could cost a report points. To switch, drop `idChanged` from answers to an event and change AC-17.

## 4. An event is matched by its whole name — whole-name-match

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "gives each entry a source, event match, technique, reason and reference"
**Decided:** a match is one whole event name. Letter case and blanks around it do not matter, as today. There are no wildcards or patterns.
**Type:** interpretation
**Why:** all 138 links of today are whole names. A pattern could link events that nobody looked at, and it can be added later without changing the packs that exist. To switch, add patterns to the format and change AC-1.

## 5. Reasons are written for this project — reasons-written-here

**Source:** `roadmap-item.md`, acceptance criterion 1
**Instruction:** "gives each entry a source, event match, technique, reason and reference"
**Decided:** each of the 138 links gets a short reason that says what the call does that fits the technique. The reference is the TTC page that lists the event.
**Type:** interpretation
**Why:** `ttc.json` has no reason for a single event, and "the TTC lists it" would only repeat the reference. AC-6 limits what a reason may claim. To switch, use one fixed sentence for all AWS links and change AC-6.

## 6. The answer does not repeat the reason — reason-stays-in-pack

**Source:** `roadmap-item.md`, "What success looks like"
**Instruction:** "AWS lookups give the same techniques or their documented replacements, from a pack that any source could copy."
**Decided:** the reason and the reference of a link stay in the pack. `catalog_lookup` does not return them.
**Type:** interpretation
**Why:** the item asks for the same answers, and does not ask to show reasons. The answer already has the TTC page of the technique. To switch, add both to answers to an event and change AC-17.

## 7. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 8. Events of a second source get a field of their own — other-events-field

**Source:** `requirements.md`, AC-2 and AC-18
**Instruction:** "THE SYSTEM SHALL answer lookups for its events with no change to the lookup, the tools, the types or another pack."
**Decided:** a technique gets the optional field `otherEvents` for events that are not from CloudTrail. It never appears with the AWS pack alone.
**Type:** interpretation
**Why:** `cloudtrailEvents` would be a false name for them, and without a field the next source would have to change the lookup. Today's answers stay the same. To switch, leave the field out of `types.ts` and `lookup.ts`.

## 9. The old count stays in ttc.json — snapshot-count-stays

**Source:** `requirements.md`, AC-5
**Instruction:** "Everything else in the file is unchanged, and a test shows it."
**Decided:** `metadata.counts.withCloudtrailEvents` stays at 40, although the file holds no events any more. No code reads it, and `catalog/README.md` explains it.
**Type:** interpretation
**Why:** it is a number about the snapshot and not a link, and AC-5 keeps everything else. To switch, remove it and change the checksum test.

## 10. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 11. All tasks run in one session — task-agents

**Source:** `.aidlc/resources/rules/task-agents.md`, "Choosing, once per instance"
**Instruction:** "Unattended, take the recommendation as the open-question default"
**Decided:** One session.
**Type:** default
**Why:** `task_agents` is not set in `.aidlc/config.yaml`, and neither the prompt nor the roadmap item names a mode.

## 12. CloudTrail events are shown for every linked technique — cloudtrail-events-without-aws-entry

**Source:** `design.md`, section 4, "Events of a technique"
**Instruction:** "It is there when the technique has an AWS entry, also when it is empty, as today."
**Decided:** `cloudtrailEvents` is also there when a pack links a CloudTrail event to a technique without an AWS entry.
**Type:** deviation
**Why:** such a link would otherwise be found by event but be missing by ID, without a word. No answer of today changes, because every link of the AWS pack has an AWS entry. To switch, drop the second condition in `activeTechnique()` in `catalog/lookup.ts`.

## 13. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** ended the session when the phase completed.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 14. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "Run the transition to review, commit, and end the session."
**Decided:** ended the session after the transition to review.
**Type:** default
**Why:** the launch prompt names one phase, testing.

## 15. No blog post files — release-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post and no folder for one, and the earlier deployment records say that this project does not write them. To switch, say where posts belong and add one.

## 16. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** wrote the release plan, completed the review and ended the session. No push, pull request, merge or release.
**Type:** default
**Why:** whatever runs the agent owns the release.
