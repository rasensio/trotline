# Creating an Instance

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

The `aidlc start` CLI automates this; when it is not available, create the instance directly:

0. **Concurrency gate first** (see the entry-point skill): when another live session holds a claim in this checkout, offer worktree / stop / no-code before creating anything.
1. Pick a template and scope (see **aidlc-getting-started** for template selection and per-template artifacts). The initial phase follows the scope: full → ideation, standard → requirements, micro → implementation.
2. Choose a URL-safe instance name and create `.aidlc/state/<name>/`. If the directory already exists, stop and ask for a different name. In a git repo, also register the instance in `<git-common-dir>/aidlc/registry/<name>.yaml` (fields: `name`, `branch`, `worktree_path`, `created_at`) — create-exclusively, never overwrite; if the file exists, another session owns the name.
3. Write `instance.yaml`:
   ```yaml
   name: <instance-name>
   template: <template-name>
   scope: <full|standard|micro>
   created_at: <ISO 8601 UTC>
   created_by: <session-id or username>
   current_phase: <initial-phase>
   claim: null
   scope_history: []
   ```
   For a worktree instance add `branch: <its-branch>`; for a no-code instance add `branch: null` (blocks Implementation entry until a branch exists). Omit the field entirely otherwise.
4. Read the phase list and each phase's artifacts with `aidlc templates show <template> --scope <scope>` — **do not guess them, and do not copy them from another instance**. Different templates require different artifacts, and an instance seeded with artifacts its template never asked for fails its gates on files nobody needs. If the CLI is unavailable, the definitions are in `@rasensio/aidlc-content`'s `templates/` directory.
5. For each phase that command lists, write `phase-<name>.yaml`, using its artifact names verbatim:
   ```yaml
   phase: <phase-name>
   status: pending
   owner: null
   entered_at: null      # except the initial phase, which gets created_at
   completed_at: null
   completed_by: null
   skip_reason: null
   artifacts:
     - name: <artifact-name-from-templates-show>
       status: not-started
   metrics: { elapsed_seconds: 0 }
   ```
   The initial phase takes `entered_at: <the instance's created_at>`. It is the one phase no transition ever enters, so leaving it null means it completes with `elapsed_seconds: 0` and drops out of every lead-time figure.
6. Fire the `on-instance-start` lifecycle actions (see **Lifecycle Actions** in **aidlc-overview**). Do not skip this — automation the user configured (branch creation, issue tracking, notifications) depends on it. When the instance was created via the worktree flow or as no-code, set `AIDLC_WORKTREE=1` in the action environment so the branch-creation action no-ops (the worktree flow already made its branch; a no-code instance must not get one).
7. Report the instance name, phases, state path, and any actions that fired, then begin the initial phase with its skill.
