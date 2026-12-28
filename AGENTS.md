# Developing this project

Instructions for coding agents, and people, changing the code in this repository.

The project is an AWS incident response agent: a read-only MCP tool server, an
investigation method written as a prompt, and adapters that connect both to an agent
host. See "Project layout" in [README.md](./README.md#project-layout) for what each
folder holds.

## Build and test

You need Node.js 22 or later.

```bash
npm ci
npm run build
npm test
```

Every pull request runs the same three commands. Run them before you commit.

## Code conventions

- TypeScript with ES modules, 2-space indentation, and camelCase names.
- Tests use Vitest. Put them in `tools/src/__tests__/` or `evaluation/__tests__/`.
- Add or update a test with every change in behavior.

## Generated files

Do not edit these by hand. Edit their sources, run the script, and commit both.
`npm test` fails when one is out of date.

| File | Script |
|---|---|
| `adapters/claude-code/prompt.md` | `./adapters/claude-code/compose-prompt.sh` |
| `adapters/codex/prompt.md` | `./adapters/codex/compose-agents.sh` |
| `adapters/kiro-crew/prompt.md` | `./adapters/kiro-crew/compose-prompt.sh` |

The sources are the files in `workflow/` and the preamble next to each script. After
a change in `workflow/`, run all three scripts.

## Safety

- Keep the investigation tools read-only. Never add a call that changes an AWS account.
- Never commit credentials or real case data. Sample evidence uses placeholder values.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for pull requests and security reports.

## Running an investigation

This file is only for development. To investigate an incident, follow the guide for
[Claude Code](./adapters/claude-code/README.md), [Codex](./adapters/codex/README.md) or
[Kiro Crew](./adapters/kiro-crew/IMPORT.md).
