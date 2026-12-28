# Deployment record: AWS evidence on OCSF

**OCSF** (Open Cybersecurity Schema Framework) is a vendor-neutral format for security events. A **normalizer** converts the records of one log source into it.

## Release plan

### What is released

- **Five normalizers** in `tools/src/aws/`, for CloudTrail, GuardDuty findings, Route 53 Resolver DNS logs, VPC Flow Logs and S3 access logs.
- **The offline backend uses them.** The tools filter, group and order OCSF events, and still answer in the AWS shape. The code that translates back is temporary; Stage 2 removes it.
- **Tests** for the conversion and for the answers.
- **Docs:** see below.

Tool names, filters and answer fields stay the same, and so does every stored reference answer. Answers change only for records with broken values, such as text where a port belongs. `docs/ocsf-aws-mapping.md`, "Answers that did change", lists them with the reasons.

There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and restart the server. No setting and no evidence file has to change.

### Steps, in order

1. Open the pull request from `feat/20261227-aws-normalizers` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy and restart the server. The change writes no data and alters no setting or evidence file, so nothing else needs undoing. The revert has not been rehearsed. Later items will build on the events; any that has merged by then has to be reverted first.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the stored reference answers for both sample bundles.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests on macOS (Node 24) and Linux (Node 22) | see `code-review.md` for the final code |
| Reference answers for both sample bundles match | done, part of the tests |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | see `code-review.md` |
| Code review | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- Updated: `docs/ocsf-aws-mapping.md`, `docs/ARCHITECTURE.md` and one line in `README.md`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
