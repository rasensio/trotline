# Developing this project

Instructions for coding agents, and people, changing the code in this repository.

The project is an AWS incident response agent: a read-only MCP tool server, an
investigation method written as a prompt, and an adapter that connects both to Claude
Code. See "Project layout" in [README.md](./README.md#project-layout) for what each
folder holds.

## Build and test

You need Node.js 22 or later.

```bash
npm ci
npm run build
npm test
```

Every pull request runs the same three commands. Run them before you commit.

A test may take 2 minutes (`vitest.config.ts`) and the whole run 7 (`tools/run-limit.mjs`),
so that other work on the machine does not make correct code fail. A run that reaches its
limit is stopped and fails. Do not give a test or its setup a shorter limit of its own. A
longer one is allowed: the setup of `tools/src/__tests__/new-source.test.ts` may take 5.
`npm test` finds a shorter one that is written as a number or as a constant of the same file, fails,
and names the file and line.

## Code conventions

- TypeScript with ES modules, 2-space indentation, and camelCase names.
- Tests use Vitest. Put them in `tools/src/__tests__/` or `evaluation/__tests__/`.
- Add or update a test with every change in behavior.
- Do not compare the time that passed with a fixed number in a test: it depends on what else
  the machine does. To check that a search stays fast, use `expectSteadySearch` in
  `tools/src/__tests__/search-growth.ts`.

## Generated files

Do not edit `adapters/claude-code/prompt.md` by hand. Its sources are the files in
`workflow/` and `adapters/claude-code/prompt-preamble.md`. After changing one of them, run
`./adapters/claude-code/compose-prompt.sh` and commit both. `npm test` fails when the
prompt is out of date.

The files in `workflow/guidance/` are not a part of the prompt. After changing one, run
`npm run reference:update`, because `list_sources` returns it.

## Safeguards of the workflow

`docs/workflow-safeguards.md` lists each rule that limits the agent or makes it stop. When you
change the words of one in `workflow/` or in the preamble, change its entry too, and check that
the new words are not weaker. `npm test` fails when they differ.

## Safety

- Keep the investigation tools read-only. The tool server reads local files only: never
  add a call to AWS, and do not add network access or credentials.
- Never commit credentials or real case data. Sample evidence uses placeholder values.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for pull requests and security reports.

## Running an investigation

This file is only for development. To investigate an incident, follow the
[Claude Code guide](./adapters/claude-code/README.md).
