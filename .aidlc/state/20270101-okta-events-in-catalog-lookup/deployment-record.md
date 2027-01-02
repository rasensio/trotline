# Deployment record: find the techniques of an Okta event in the form the tool asks for

## Release plan

### What is released

- **Lookup:** `catalog_lookup` and `npm run catalog:list -- --event` find an Okta event with `Okta:` before it, such as `Okta:user.session.start`. Before, only the event type alone worked, and the other form was answered with "no mapping". This holds for all 21 linked Okta event types.
- **Tool description:** `catalog_lookup` speaks of a recorded event, not of an API call. Its argument `event` has an example for an event with its service and one for an event type alone.
- **Documents:** `docs/ocsf-okta-mapping.md`, `catalog/README.md` and `workflow/README.md` say which forms work. `docs/ARCHITECTURE.md` and `catalog/README.md` say what a new pack needs.
- **Knowledge entries:** one new design decision, `okta-event-second-key`, and two changed entries, `okta-pack` and `mapping-packs-registered-in-one-list`.

Answers about AWS events, techniques and tactics do not change. No stored or frozen answer changes, so no answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and start the tool server again.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. When this plan was written, `main` was at `dad9d9b`, where the branch started, so there was nothing to take in.
2. Open the pull request from `feat/20270101-okta-events-in-catalog-lookup` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20270101-okta-events-in-catalog-lookup` and commit the result on `main`. It changes one requirement in `technique-catalog`.

### Known after the release

- **Whether an agent asks in the form with `Okta:` has not been tried.** Both forms work now, so the answer no longer depends on it.
- **Single sign-on events are looked up by their type.** Their service is the name of the application, not `Okta`. `user.authentication.sso` has no link today, so no technique is missed.
- **A later source whose events have no service** needs an entry in `SERVICES` in `catalog/load.ts`. `catalog/README.md`, "Adding a pack", says so, and a test fails without it.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. Code, tests and documents go back together, and `Okta:` before an event gives "no mapping" again. If the spec was already folded, revert that commit too. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- After `npm run build` on `main`, `npm run catalog:list -- --event Okta:user.session.start` prints T1078.004 and T1110.

There is nothing else to monitor: the server runs only on the computer of the person who starts it.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS | pass, 4,842 tests, `test-results.md`; see `code-review.md` for the final code |
| Linux, Node.js 22 | not run; "Build and test" on the pull request runs it |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- **Updated during implementation:** `docs/ocsf-okta-mapping.md`, `catalog/README.md` and `workflow/README.md`. The other files that describe the lookup were read and did not need a change, see `code-complete.md`.
- **Updated in review:** `docs/ARCHITECTURE.md`, `catalog/README.md` and `docs/ocsf-okta-mapping.md`.
- **Release blog post:** none. This project does not write them.
- **System diagram:** none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
