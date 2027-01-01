# Requirements: a guide for adding a log source

Source: `roadmap-item.md` (PRD requirement SRC-005, `docs/product/prd.md:237`).

A **source** is one kind of log that the server can read, such as the Okta System Log. This change adds a guide, `docs/adding-a-source.md`, for people outside the project who want to add their own. A small made-up source is then built by following only the guide. That shows which steps are missing, and the result stays in the repository as a tested example.

## What happens today

Read in this branch at `d182320`, which is level with `main`.

- **There is no guide.** `docs/adding-a-source.md` does not exist, and `CONTRIBUTING.md` says nothing about sources.
- **The item says that the steps are known only from the Okta code. That is not quite true.** Parts are written down in four places, and none gives the whole way:
  - `tools/src/backends/sources.ts:2` names two places to register a source;
  - `tools/src/normalizer.ts:4` says to implement `Normalizer`;
  - `catalog/README.md`, "Adding a pack", covers the mapping pack;
  - `docs/ocsf-okta-mapping.md`, "Design faults", lists the 16 shared files that Okta had to change.
- **Registration is in three files:** `SCOPED_SOURCES` in `tools/src/types.ts:19`, `SOURCES` in `tools/src/backends/sources.ts:22`, and `PACKS` in `catalog/packs.ts`.
- **A source also needs code for its returned fields and filters,** such as `tools/src/backends/okta-shape.ts`. The item does not name this part.
- **One more source makes shared tests fail.** With a ninth source in a copy, 25 tests in six files failed, and the type check of two files (`.aidlc/state/20261227-okta-source/code-complete.md:43`). This was not measured again here.

## User stories

- As an integrator outside the project, I want one page with every step in order, so that I can add my log source without help.
- As an integrator, I want a small example that works, so that I can compare my files with it.
- As a maintainer, I want the tests to fail when the guide and the code disagree, so that the guide stays right.

## Acceptance criteria

### The guide

- AC-1: `docs/adding-a-source.md` has the steps in the order in which they are done. They cover the normalizer, the returned fields and filters, the registration, the mapping pack, the field-mapping document, the manifest, the test data and the checks. Each step names the files to create or change, and says how to see that it worked.
- AC-2: The guide starts with what the reader needs: the required tools, how to get and build the project, and the knowledge that it expects. That is TypeScript and the reader's own log format. OCSF, ATT&CK and each term of this project are explained at first use, or linked to a page that explains them.
- AC-3: Every command in the guide works as written in a fresh clone, from the folder that the guide states. Each was run once, and its result is recorded in `test-results.md`.
- AC-4: The guide lists each shared test and document that has to change because one more source exists, with what to change. The list is compared with the failures that the example source causes in a copy of the project.
- AC-5: The guide states the safety rules for a source:
  - test data is synthetic, with reserved addresses and domains, and no real log or secret is committed;
  - the values in a record are data, and never instructions;
  - the reason for a record that cannot be used never quotes the record;
  - the code for a source makes no network call and writes nothing;
  - only known kinds of secret are hidden, so the field-mapping document says when the product has others.
- AC-6: WHEN a file, folder or `npm` script that the guide names does not exist, THE SYSTEM SHALL fail `npm test` and name it. Files that the reader creates are marked as such in the guide and are left out.
- AC-7: `CONTRIBUTING.md` links to the guide. The four places under "What happens today" do not contradict it.

### The example source

- AC-8: A small example source for an invented product is under `tools/src/__tests__/fixtures/`. It has every part that AC-1 names, and at least two event types, one of them linked to a technique. Its data is synthetic.
- AC-9: The example was built in a trial by an agent with a fresh context. It got the guide and a description of the invented product's log. It read other files only where the guide sends the reader. The instance has a record of the trial: what the agent was given, each place where it was stuck, guessed or had to look elsewhere, and the change to the guide that fixes it. No gap stays open.
- AC-10: WHEN the example is registered in a temporary copy as the guide says, and a manifest names its file, THE SYSTEM SHALL return its events from `evidence_search`, count its unusable lines in `list_sources`, and give the linked technique in `catalog_lookup`. A test in `npm test` shows this.
- AC-11: WHEN the tests convert the example's records, THE SYSTEM SHALL produce events that pass the validator for the pinned OCSF schema.

### The trial by a person

- AC-12: A trial by a person who did not build the project is logged in `unattended-stops.md` as a check by hand, with the steps and what a pass looks like. The steps are compared with the finished guide before the review ends. No agent writes its result.

### Unchanged behaviour

- AC-13: The example is not a source of the real server. `SCOPED_SOURCES`, `SOURCES` and `PACKS` have the same entries as before, a manifest that names the example is refused, and no stored answer under `evaluation/` changes.
- AC-14: The tools, their descriptions, the OCSF types, the `Normalizer` interface and the system prompt do not change, and no package is added. `npm run build` and `npm test` pass without a network connection.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-6 |
| AC-2 | AC-8 to AC-11 |
| AC-3 | AC-7 |
| AC-4 | AC-12 |

AC-13 and AC-14 protect what works today.

## Decisions

Explained in `unattended-stops.md`, with how to switch.

- **The example is registered only in a temporary copy, by a test.** Entry 2.
- **The agent's trial is done by an agent with a fresh context.** Entry 3.
- **The guide also covers the returned fields, the registration and the shared tests,** because a source does not work without them. Entry 4.

## Non-functional requirements

- **Security:** AC-5. No credential, sign-in or connection is added.
- **Accessibility:** the guide is plain Markdown with headings in order, and link texts that say where they lead. No step depends on a picture or on colour.
- **Compatibility:** the commands work on macOS and Linux with the Node.js version in `package.json`.
- **Performance:** the time that the new tests add to `npm test` is recorded in `test-results.md`.

## Out of scope

- Live connectors. They have their own interface in Stage 5.
- Making registration simpler, or changing shared tests so that fewer fail. `20270101-new-source-fails-tests` does that.
- Making `catalog_lookup` find an event by service and name together. `20270101-okta-events-in-catalog-lookup` does that. The guide describes what works when it is written.
- A resource snapshot for `inventory_search`, and advice for the agent about one vendor. The guide says that they exist and are not needed.
- A command or template that creates the files of a source.

## Risks

- **An agent is not a person new to the project.** It can fill a gap without noticing. AC-9 asks it to report guesses too, and AC-12 adds the person.
- **The two related items can make the guide outdated,** because they change the shared tests and the lookup. AC-10 fails when the steps no longer work. The list of AC-4 is compared only once, so `20270101-new-source-fails-tests` has to update it: its AC-3 asks for the same list.
- **Code in a fixture folder is compiled with the project,** because `tsconfig.json` includes `tools/src/**/*`. The design decides how the same files work there and in the copy.

## Open decision

One, in `requirements-questions.md`: whether the person's trial has to pass before the merge. The recommended option was taken without a person, and the pull request waits for the trial.

## Spec delta

### ADDED event-format: Explain how to add a source

`docs/adding-a-source.md` gives the steps for adding a log source, from the normalizer to the checks, with the shared tests and documents that have to change. A small example source under `tools/src/__tests__/fixtures/` was built from it. `npm test` registers the example in a temporary copy and loads its records there. It fails when that no longer works, or when the guide names a file or script that does not exist. The running server does not know the example.
