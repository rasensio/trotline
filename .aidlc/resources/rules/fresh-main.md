# The fresh-main rule

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

A session that reads state from a stale `main` shows work as open that a merge already finished. So before the entry skill or `aidlc-continue` reads any state, bring the primary checkout's `main` up to date when that is safe.

## The step

Run these exactly, in order, from wherever the session is, in one shell. Each one either passes or ends the step:

```sh
common="$(git rev-parse --path-format=absolute --git-common-dir)"   # fails outside git
primary="$(dirname "$common")"
git -C "$primary" symbolic-ref --short HEAD                   # must print main
git -C "$primary" fetch --quiet origin main                   # must succeed
git -C "$primary" status --porcelain --untracked-files=no     # must print nothing
git -C "$primary" rev-list --count main..main@{upstream}      # 0 means up to date: stop here
git -C "$primary" merge --ff-only --quiet main@{upstream}     # must succeed
```

- Outside a git repository the first command fails: skip the step and say nothing.
- Any other check that fails, a failed fetch, or a refused fast-forward ends the step with one line naming which, for example `main not updated: the primary checkout has uncommitted changes`. Then read the local state as it is.
- A fast-forward that went through is one line too: `main fast-forwarded by <n> commit(s)`.

Untracked files do not block the step: `merge --ff-only` itself refuses when one would be overwritten, so it is never unsafe.

The step uses git only, so it needs no CLI. It never commits, stashes, resets, rebases or pushes, and it never switches the primary checkout's branch. Unattended, a failed check is the same one line and nothing more: it is information, not a stop.
