# Requirements: official names for OCSF numbers

Source: `roadmap-item.md`.

OCSF (Open Cybersecurity Schema Framework) is the vendor-neutral format for security events. It uses numbers for many values, such as `activity_id: 6` for locking an account. The repository keeps a reduced copy of the OCSF schema in `third_party/ocsf/schema.json`, which only tests read. This change adds the official name of each number, which OCSF calls its **caption**, to that copy. The Okta trial test then checks names as well as numbers.

## What happens today

Read in this branch at `af6f4db`, and in the OCSF source at the pinned commit `2d209039d9c476ab76e83fb58b6f99374d40a994`. Nothing was run.

- **The copy has numbers without names.** `toAttribute` keeps only the keys of each enumeration (`tools/src/__tests__/ocsf/build-schema.ts:205`). The README and `NOTICE` both say that captions are removed.
- **A wrong but allowed number passes.** The trial test compares each event with numbers written by hand, and the validator checks that a number is allowed (`tools/src/__tests__/ocsf/validate.ts:132`). Suppose the converter and the test both said `activity_id: 7` and `type_uid: 300707` for an account lock. Nothing would fail, although 7 means Unlock.
- **The same number means different things in different classes.** Activity 2 is Read in API Activity and Update in Datastore Activity.
- **One number has its source cited in a comment:** activity 6 of User Management (`tools/src/__tests__/okta/normalizer.ts:181`).
- **Every enumeration value that the source defines for the eight classes and their objects has a caption.** The build script adds other numbers itself, and those have none in an enumeration:
  - `class_uid` and `category_uid`: the source names each class and category where it defines it.
  - `type_uid`: the source says its name is the class name and the activity name joined by `": "`, such as `Detection Finding: Create`.
  - `observable.type_id`, except 0 and 99: the numbers are spread over the source, and 11 of the 46 have no caption where they are defined.

## User stories

- As a maintainer who writes a normalizer, I want a test to compare the official name of each number with the name I meant, so that a valid number with the wrong meaning is caught.
- As a reviewer, I want to read in the repository what a number means, so that I do not have to look it up elsewhere.

## Acceptance criteria

### Schema copy

- AC-1: `third_party/ocsf/schema.json` holds the official caption of each enumeration value that the pinned OCSF source defines for the eight event classes and the objects they use. When a class changes a caption that it inherits, the copy holds the caption of the class.
- AC-2: The copy also holds the names of the numbers in `class_uid`, `category_uid` and `type_uid`, as the source defines them (see "What happens today").
- AC-3: WHEN `npm run ocsf:update` runs on a checkout of the pinned commit, THE SYSTEM SHALL write exactly the stored `schema.json` and `types.ts`.
- AC-4: IF an enumeration value in the source has no caption, or a blank one, THEN THE SYSTEM SHALL stop the update with a message that names the field and the value, and write nothing.
- AC-5: `third_party/ocsf/README.md` and `NOTICE` say that the names of enumeration values are kept, and that other captions and all descriptions are removed. The README also says that the numbers of `observable.type_id` other than 0 and 99 have no name in the copy.

### Okta trial test

- AC-6: For every converted event whose numbers `tools/src/__tests__/okta-normalizer.test.ts` states, the test also states the expected name of each stated class, activity, status, severity and authentication factor type. It compares that name with the stored caption of the number in the converted event, looked up in the class of that event. The expected names are written by hand, not read from the schema.
- AC-7: IF one of these numbers is changed to another valid one with a different name, in both the converter and the expected event, THEN THE SYSTEM SHALL fail the test and show the expected and the actual name.
- AC-8: IF the schema copy has no name for a number that a test looks up, THEN THE SYSTEM SHALL fail the test.

### Unchanged behaviour

- AC-9: The validator accepts and refuses the same events as before, with the same messages.
- AC-10: `tools/src/ocsf/types.ts` does not change.
- AC-11: The running server loads neither the schema copy nor the validator.

## Coverage

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-5 |
| AC-2 | AC-6 to AC-8 |
| AC-3 | AC-9, AC-10 |
| AC-4 | AC-11 |

## Decisions

- **Numbers that the build script adds get a name only where the source states one.** Classes, categories and types do. The observable types do not all have one, so none of those the script adds gets a name. See entry 2 in `unattended-stops.md`.
- **The trial test also names the class and the factor type.** The item lists activity, status and severity, but its success statement covers any valid number in a converted event. The remaining two, category and type, follow from the class and the activity, and the validator checks that they do. See entry 3 in `unattended-stops.md`.

## Non-functional requirements

- **Size:** only names are added, no descriptions. The file is 336 KB today. The captions themselves are roughly 50 KB with their punctuation; the design chooses the layout and states the final size.
- **Vendor neutrality:** at least 11 of the added names mention a vendor or its product, such as `AWS IAM User` in `account.type_id`. They stay in the schema copy as official OCSF text. The normalizer interface and the generated types stay free of vendor names, and an existing test checks that.
- **Tests that can fail:** the testing phase changes each kind of number on purpose, in a temporary copy, in both the converter and the expected event, and checks that the test fails.
- **Security:** no credential, permission or runtime network use is added. The update reads a local checkout, as it does today. Captions are stored as JSON text and never become code.
- **Licence:** the Apache 2.0 notice continues to state what was changed (AC-5).
- **Compatibility:** build and tests pass on Linux with Node 22 and on macOS. No dependency is added.

## Out of scope

- Long descriptions, captions of fields, and a new OCSF version.
- Any change to a tool or its answers.
- Checking AWS events or `docs/ocsf-aws-mapping.md` by name. The AWS events belong to `20261227-aws-normalizers`.

## Risks

- **A name is too short to show the full meaning.** "Create" does not say whether a user or a key is created. This change does not claim to catch that; the item accepts it.
- **A rebuild changes more than the names.** AC-9 and AC-10 cover this, and the testing phase compares the old and new copies with the names left out.

Nothing open.

## Spec delta

### MODIFIED event-format: Validate events against the pinned schema in tests
Base: fa22c175

Tests can check an event against a copy of the OCSF schema stored in the repository, without a network call. An invalid event is rejected with the path of the problem. The copy also holds the official OCSF name of each enumeration value, except most observable types, and the tests of converted Okta events compare these names with the expected ones. A valid number with the wrong name therefore fails a test. The running server loads neither the validator nor the schema copy.
