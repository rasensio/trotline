# Design: free the root agent instructions

Source: `requirements.md`. Choices the item's author already made are cited from `roadmap-item.md`, `## Decisions`.

## Summary

The Codex investigator prompt moves from the root `AGENTS.md` to `adapters/codex/prompt.md`, next to the way the other two adapters store theirs. Codex loads it through a **profile**: a settings file in `~/.codex/` that applies only when the analyst asks for it by name. The root `AGENTS.md` becomes a short, hand-written guide for developers' agents. One new test file catches stale prompts and scripts that write where they should not.

An investigation starts with:

```bash
codex --profile investigator --sandbox read-only --cd /path/to/your/clone/workflow
```

## Existing code this builds on

| What exists | How it is used |
|---|---|
| `adapters/codex/compose-agents.sh:20` (`OUT`) | Extended: only the output path and the comments change. |
| `adapters/codex/agents-preamble.md:29-32` | Extended: the paths of the reference files change. |
| `adapters/codex/config.toml` | Extended: becomes the complete profile, with three settings above the existing `sec_tools` blocks. |
| `adapters/claude-code/prompt.md`, `adapters/kiro-crew/prompt.md` | The pattern to follow: a generated `prompt.md` in the adapter folder. Both files, and their scripts, stay unchanged. |
| `adapters/claude-code/start.sh:80-90` | One comment changes. The settings that keep `AGENTS.md` and `CLAUDE.md` out stay as they are. |
| `tools/src/__tests__/ci-workflow.test.ts:7-13` | The pattern for a test that reads repository files. |

No existing code detects a stale prompt, so that test is new.

## Components

### 1. Codex prompt: `adapters/codex/prompt.md` (new, generated)

AC-3, AC-5, AC-11.

- `compose-agents.sh` sets `OUT="${REPO_ROOT}/adapters/codex/prompt.md"`. The script keeps its name, because the roadmap item and the PRD refer to it by that name.
- The content keeps today's order: generated notice, preamble, separator, then the whole of `workflow/system-prompt.md`, unmodified.
- The preamble says that the session starts in the `workflow/` folder. It names the reference files as `schemas/` and `communication-guidelines.md`. The methodology already uses those same paths (`workflow/system-prompt.md:180`, `:211-212`, `:243`, `:254`), so every path in the prompt now leads to a real file. The rules against changing anything stay word for word.

### 2. Codex profile: `adapters/codex/config.toml`

AC-4, AC-12. The analyst copies this file to `~/.codex/investigator.config.toml` and replaces the placeholder path. New settings at the top, before any `[table]`:

```toml
# The investigator instructions, in place of Codex's built-in coding instructions.
model_instructions_file = "/ABSOLUTE/PATH/TO/REPO/adapters/codex/prompt.md"
# Load no AGENTS.md from the repository: the root one is for developing this project.
project_doc_max_bytes = 0
# Shell commands can read files but not write them.
sandbox_mode = "read-only"
```

The two `sec_tools` options, offline and live, keep their settings. Only the comments above them change.

### 3. Codex guide: `adapters/codex/README.md`

AC-4, AC-6, AC-12.

- **Setup:** copy the profile, replace the placeholder, choose offline or live. Anyone with the earlier setup removes the old `[mcp_servers.sec_tools]` block from `~/.codex/config.toml`.
- **Start:** the full command shown in the summary.
- **Check:** `/mcp` must list `sec_tools` with eight tools, and the first reply must contain the `=== PHASE 1:` header. The tools alone do not prove that the profile was loaded, because an old `sec_tools` block also provides them. If either is missing, stop and check the command and the file name. Codex gives no error for a missing profile.
- **Notes:** opening Codex in the repository without the profile gives a development session. Personal instructions in `~/.codex/AGENTS.md` still apply to investigations.
- **Maintainers:** where `prompt.md` comes from and how to regenerate it.

### 4. Root instructions: `AGENTS.md` (rewritten by hand)

AC-1, AC-2. About 40 lines, with no generated notice:

- What the project is, in two sentences, and a pointer to the project layout in `README.md`.
- Build and test: Node 22 or later, `npm ci`, `npm run build`, `npm test`. The same three commands run on every pull request.
- Code conventions: TypeScript, ES modules, 2-space indentation, tests in `tools/src/__tests__/` and `evaluation/__tests__/`.
- Generated files: the three `prompt.md` files. Edit `workflow/` or the preamble, run the matching script, and commit both.
- Safety: investigation tools stay read-only, and no credentials or real case data go into the repository.
- Contributing: a pointer to `CONTRIBUTING.md`.
- To run an investigation instead: a pointer to the adapter guides.

It must describe the investigator only as the product, never as the reader's role.

### 5. Test: `tools/src/__tests__/generated-prompts.test.ts` (new)

AC-3, AC-7, AC-8, and guards for AC-1, AC-2, AC-5, AC-6, AC-11, AC-12 and AC-13.

It copies `adapters/`, `workflow/`, `AGENTS.md`, `CLAUDE.md`, `.aidlc/` and `.claude/` to a temporary folder. It leaves out `.claude/worktrees/` and `.claude/settings.local.json`, which are local to a machine. It empties the three `prompt.md` files in the copy, runs the three scripts there with `bash`, and removes the folder at the end. The scripts find the repository from their own location, so in the copy they can only write to the copy.

| Criterion | What the test checks |
|---|---|
| AC-8 | Each committed `prompt.md` equals the one produced in the copy. The failure message names the file and the script to run. |
| AC-3, AC-7 | Comparing every file in the copy before and after, only the three `prompt.md` files changed, and none was added or removed. |
| AC-1, AC-2 | `AGENTS.md` names the three commands, has no generated notice, and contains neither the preamble's nor the methodology's opening lines. |
| AC-5 | Every `.md` path and folder in backticks in the Codex prompt exists under `workflow/`. At least the five reference files are found, so the check cannot pass on an empty list. |
| AC-11 | The Codex prompt ends with the exact text of `workflow/system-prompt.md` and still contains the preamble's rule against changing anything. |
| AC-4, AC-6, AC-12 | The README contains the exact start command. `config.toml` has the three settings before its first table. |
| AC-13 | `start.sh` still excludes both files. |

### 6. References

AC-9, AC-13. Wording only:

| File | Change |
|---|---|
| `README.md:255-258` | Codex uses a profile that loads `adapters/codex/prompt.md`. |
| `README.md:392` | `AGENTS.md` is "Instructions for coding agents that develop this project". |
| `README.md:424` | The Codex adapter's prompt, not `AGENTS.md`, tells it not to change anything. |
| `adapters/claude-code/start.sh:80-82` | `AGENTS.md` and `CLAUDE.md` are both for people developing this project. |
| `adapters/claude-code/README.md:78-81` | Starting `claude` directly gives a development session without the tool restrictions. |
| `docs/product/prd.md:395` | The clash with AIDLC is resolved: the prompt is now in `adapters/codex/`. |
| `docs/AUTHENTICATION.md:33` | The Codex file is called the profile. |

`CONTRIBUTING.md` needs no change. `docs/product/prd.md:159` (FND-001) stays: it states the requirement, not the current location.

AC-10 needs no code. In testing, `git diff main` on the two other prompts must be empty.

## Interfaces

- **To the analyst:** the profile name `investigator`, the file `~/.codex/investigator.config.toml`, and the start command.
- **To Codex:** the settings `model_instructions_file`, `project_doc_max_bytes` and `sandbox_mode`.
- **To maintainers:** each script takes no arguments and writes one file, `adapters/<host>/prompt.md`.

## Data flow

1. A maintainer edits `workflow/` or a preamble and runs the scripts. Each writes its adapter's `prompt.md`.
2. `npm test` regenerates the prompts in a temporary copy and compares.
3. An analyst starts Codex with the profile. Codex reads `prompt.md`, skips every `AGENTS.md` in the repository, and starts the read-only `sec_tools` server.
4. A developer starts Codex, or another agent, without the profile. It reads the root `AGENTS.md`.

## Decisions

### D-1: Load the prompt through a Codex profile

**Chosen:** a profile with `model_instructions_file` and `project_doc_max_bytes = 0`.
**Why:** the root file is never read, so the two instruction sets cannot mix. Analysts already copy a settings block into `~/.codex/`, so the setup is no longer than before. The tools also stop loading in every other Codex session, once the old `sec_tools` block is removed from `~/.codex/config.toml`.
**Rejected:**
- *The same settings as `-c` options on the command line.* It needs no copied file and fails loudly when the prompt is missing. But Codex 0.179.0 marks `-c` as deprecated and points to settings files instead.
- *An `AGENTS.md` in a subfolder of `adapters/codex/`, with `project_root_markers = []`.* It needs a profile or `-c` too. The reference paths would break, and a development agent working in that folder would pick up the investigator role.
- *Letting the root file load and telling the agent to ignore it.* AC-4 rules it out.

**Cost:** this replaces Codex's built-in instructions, which its source code advises against because results may get worse. The Claude Code adapter does the same with `--system-prompt-file`, and an investigator does not need instructions for writing code.

### D-2: Start Codex in `workflow/`

**Chosen:** `--cd /path/to/your/clone/workflow`.
**Why:** the methodology refers to `schemas/...` and must stay unmodified (AC-11). Those paths are only correct from `workflow/`.
**Rejected:** the root, where the preamble must translate each path and AC-5 is not strictly true. Pasting the reference files into the prompt, as the Claude Code adapter does: that is needed there because the agent cannot read files, and here it would only make the prompt longer.

### D-3: Compare against a temporary copy

**Chosen:** run the real scripts in a copy.
**Why:** it tests what maintainers run, cannot overwrite the working files, and covers AC-7 and AC-8 together.
**Rejected:** a `--check` option in each script, which is three more code paths to keep correct. Rebuilding the prompts in TypeScript, which would copy the logic it is meant to check.

None of these is project-wide under the decision-register rule: no new dependency or service, and each is easy to undo.

## Security

- **The investigator stays read-only.** The prompt keeps its rules, the command keeps `--sandbox read-only`, and the profile sets it as well. The tools and IAM limits do not change.
- **No credential, permission or token changes**, so the design skill's security confirmation does not apply. The live option still names an AWS profile and never holds a key.
- **The test copies no secrets:** it takes a fixed list of folders and leaves out local settings.

Accessibility and API conventions do not apply: there is no user interface or API. Performance has no target; the test copies about 1 MB.

## Risks

| Risk | Mitigation |
|---|---|
| The profile file is missing or misnamed. Codex says nothing and loads the root instructions. | `--sandbox read-only` in the command still applies. The README's checks catch it: `/mcp` shows missing tools, and the first reply lacks the `=== PHASE 1:` header. |
| The placeholder path is not replaced | Codex stops with an error naming the file |
| Existing Codex users keep the old setup and get development instructions | The README says what to remove and what to copy |
| The Codex IDE extension and desktop app may not be able to use the profile. This was not checked. | The guide covers the CLI only, as today. `config.toml` stops mentioning the other two. |
| A later Codex version renames a setting | The README names the version tested. Real Codex cannot run in the pull request check. |

## Checked while designing

With Codex CLI 0.179.0, in a scratch copy of the repository with its own settings folder, using `codex debug prompt-input`:

- With the profile, from `workflow/`: the investigator prompt is loaded and the root `AGENTS.md` is not. The sandbox is read-only, and `sec_tools` is listed.
- Without the profile, from the same folder: the root `AGENTS.md` is loaded, and the investigator prompt is not.
- With a profile name that does not exist: no error, and the root `AGENTS.md` is loaded.
- With the placeholder left in: Codex exits with an error.
- Personal instructions in `~/.codex/AGENTS.md` load in both cases.

One real model call used the same settings through `-c`, without the tools. The service accepted the replaced instructions. The agent described itself as a read-only investigator and read `schemas/timeline.md` on its own.

Not checked: a full investigation, and the profile together with a real model call. Testing should start the documented command once and record the result.

## Open decisions from this phase

Nothing open
