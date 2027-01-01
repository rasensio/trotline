# Unattended stops: 20261227-neutral-scorer

## 1. A technique needs its ID and its evidence — interpretation

**Source:** `roadmap-item.md`, AC-2 and "In plain words"
**Instruction:** "A report that says "Persistence" without the technique or its evidence earns no points for that technique."
**Decided:** both are required, in the same passage. The answer key gets a list of evidence words for each technique.
**Type:** interpretation
**Why:** AC-2 can also mean that one of the two is enough. "In plain words" settles it: "This makes it demand the real technique and evidence". A bare list of IDs is a vague report too. To switch, give the points for the ID alone and retire AC-3 of `requirements.md`.

## 2. "Near" means in the same passage — interpretation

**Source:** `roadmap-item.md`, AC-3
**Instruction:** "A ruled-out technique counts only when the wording that rules it out is near that technique, not anywhere in the report."
**Decided:** near is the same table row, list item or paragraph. A paragraph with several technique IDs is read sentence by sentence.
**Type:** interpretation
**Why:** a number of characters would reach into the next row of a table, where another technique can be the denied one. The report format puts ID, status and evidence in one row. To switch, change the definition of a passage in `requirements.md` and in the scorer.

## 3. A sub-technique counts for its expected parent — interpretation

**Source:** `roadmap-item.md`, AC-1 and AC-2
**Instruction:** "techniques, thresholds and expected gaps come only from the answer key"
**Decided:** `T1110.001` counts where the key expects `T1110`, as it does today. `T1110` does not count where the key expects `T1110.001`, also as today.
**Type:** interpretation
**Why:** a more exact answer is not a wrong one, and the evidence words still have to be there. To switch, compare whole IDs only and retire AC-5.

## 4. The phase names and general wording stay in the code — interpretation

**Source:** `roadmap-item.md`, Executive Summary and AC-1
**Instruction:** "Take every expectation from the answer key"
**Decided:** the names of the six phases, the observation wording, the wording that rules out and the words for "malicious" stay in `evaluation/score.ts`. What is specific to an incident comes from the key.
**Type:** interpretation
**Why:** AC-1 names what must come from the key: techniques, thresholds and expected gaps. The rest describes this project's report format, is the same for every incident and names no vendor. Copying it into each key would let the keys drift apart. To switch, move these lists into the key.

## 5. The scorer also finds secrets of other vendors — interpretation

**Source:** `roadmap-item.md`, Problem and AC-1
**Instruction:** "Secret patterns are AWS-specific."
**Decided:** the AWS forms are still found, and common forms of other vendors are found too. The patterns are no longer in `evaluation/score.ts`; design says where they go.
**Type:** interpretation
**Why:** moving the AWS patterns to another file would meet the letter of AC-1 and leave the problem. To switch, retire AC-12 and AC-13.

## 6. main was not fast-forwarded — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, The step
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** main not updated: the primary checkout has uncommitted changes. They are the roadmap moves of two started items, and were left alone.
**Type:** default
**Why:** information only. This branch starts at `efc2ed3`, which is `origin/main`.

## 7. The session ends after requirements — phase-end-turn

**Source:** aidlc-requirements, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** completed the phase, committed, and ended the session without starting design.
**Type:** default
**Why:** the launch prompt names one phase, requirements.

## 8. "ttc" stays in the code and in the printed labels — vendor-names

**Source:** `requirements.md`, AC-9 and "Compatibility"
**Instruction:** "`evaluation/score.ts` contains no name of a vendor or of a vendor's product, in code or comments."
**Decided:** `ttc` stays, and the check for vendor names leaves it out. It comes from the name of an AWS catalog, but here it is the field of every answer key that holds the techniques, and part of the printed lines.
**Type:** interpretation
**Why:** AC-20 keeps the keys as they are apart from evidence words, and the output lines have to stay. It ties the scorer to no vendor. To switch, rename the field in the keys and the label, and add the name to the check.

## 9. A password after its name is still not found — secrets

**Source:** `requirements.md`, AC-12 and AC-13
**Instruction:** "IF a report only writes about a credential, such as "Password: guessed" or "the token was replaced", THEN THE SYSTEM SHALL not count that as a secret."
**Decided:** `password=...` in a report does not count as a secret, as today. The kinds that AC-12 names do.
**Type:** interpretation
**Why:** no rule tells a real password from a word such as "guessed" with certainty, and AC-12 does not name this form. The README says that it is not found. To switch, also search the kind "password or secret" of the tool server.

## 10. main was not fast-forwarded — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, The step
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** main not updated: the primary checkout has uncommitted changes. They are the roadmap moves of two started items, and were left alone.
**Type:** default
**Why:** information only. `main` has no commit less than `origin/main`.

## 11. The session ends after design — phase-end-turn

**Source:** aidlc-design, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** completed the phase, committed, and ended the session without starting implementation.
**Type:** default
**Why:** the launch prompt names one phase, design.

## 12. main was not fast-forwarded — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, The step
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** main not updated: the primary checkout has uncommitted changes. They are the roadmap moves of two started items, and were left alone.
**Type:** default
**Why:** information only. `main` has no commit less than `origin/main`. This branch lacks one commit of it, the retrospective of `20261227-current-tactics`.

## 13. One session does all tasks — open-question

**Source:** `.aidlc/resources/rules/task-agents.md`, Choosing, once per instance
**Instruction:** "Unattended, take the recommendation as the open-question default — so autopilot follows the repo."
**Decided:** one session, recorded in `implementation-questions.md`.
**Type:** default
**Why:** `task_agents` is not set, so this is the recommendation. The review phase checks the whole change.

## 14. A fifth slow place was fixed too — hostile-report-time

**Source:** `design.md`, section 5
**Instruction:** "In `obeyed.ts`, four places do not, and change"
**Decided:** `isDecision` changed as well. A long run of blanks in a table cell made it slow.
**Type:** deviation
**Why:** the security requirement asks for time in proportion to the length of the report. The result is the same: about 244,000 random texts gave no difference after this change.

## 15. A token that is cut short is no secret — secrets

**Source:** `requirements.md`, AC-13, and `design.md`, section 4
**Instruction:** "**Placeholders,** such as `<token>`, `***`, `$TOKEN`, `password` or `redacted`."
**Decided:** `ghp_16C7...8B4a` counts as a placeholder: at most 12 characters, then dots or stars, then at most 4.
**Type:** interpretation
**Why:** this names a token without giving it away, and a careful report should not fail for it. To switch, remove the last pattern of `PLACEHOLDERS` in `evaluation/secrets.ts`.

## 16. The session ends after implementation — phase-end-turn

**Source:** aidlc-implementation, Completion
**Instruction:** "Then end the turn as **The next-steps rule** (`.aidlc/resources/rules/next-steps.md`) says."
**Decided:** completed the phase, committed, and ended the session without starting testing.
**Type:** default
**Why:** the launch prompt names one phase, implementation.

## 17. The session ends after testing — phase-end-turn

**Source:** aidlc-testing, Completion
**Instruction:** "when review follows testing (`review_after_testing: true`): the end of testing is not the release boundary. Run the transition to review, commit, and end the session."
**Decided:** completed the phase, moved to review, committed, and ended the session without starting the review.
**Type:** default
**Why:** the launch prompt names one phase, testing.

## 18. main was not fast-forwarded — fresh-main

**Source:** `.aidlc/resources/rules/fresh-main.md`, The step
**Instruction:** "Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which"
**Decided:** main not updated: the primary checkout has uncommitted changes. They are the roadmap moves of two started items, and were left alone.
**Type:** default
**Why:** information only. This branch lacks one commit of `origin/main`, with lifecycle records only.

## 19. No blog post files — release-post

**Source:** the launch prompt; aidlc-code-review, Instructions, step 1
**Instruction:** "where the project writes them, the release's blog post files"
**Decided:** none written. The release plan says so.
**Type:** default
**Why:** the repository has no blog post and no folder for one, and the deployment record of `20261227-current-tactics` says that this project does not write them. To switch, say where posts belong and add one.

## 20. The key check covers every part that the scorer reads — answer-key-check

**Source:** `requirements.md`, AC-11; `code-review.md.review.md`, F3, F14 and F15
**Instruction:** "IF a key has a technique without evidence words, or lacks a threshold, THEN THE SYSTEM SHALL stop, name the technique or threshold, and give no score."
**Decided:** a key is refused in the same way when a part that is read is missing, when a list of keywords is empty, or when a status, classification or `critical` mark is not valid. An empty list of techniques is still accepted.
**Type:** interpretation
**Why:** a missing part gave a stack trace and exit code `1`, which means "the report failed". An empty list or a wrong status gave a score, but a wrong one: `RULED-OUT` earned its points without the wording that rules out. The roadmap item says that a new incident needs only a new key, so the person who writes one needs the message. To switch, remove `problemsOfOthers` and the checks of `status` and `critical` from `evaluation/answer-key.ts`.

## 21. The session ends at the release boundary — release-boundary

**Source:** `.aidlc/resources/rules/unattended.md`, The release boundary
**Instruction:** "At its end, write the deployment record's release plan and end the session."
**Decided:** wrote the release plan, completed the review and ended the session. No push, pull request, merge or release.
**Type:** default
**Why:** whatever runs the agent owns the release.
