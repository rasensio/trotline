# Developing this project

Instructions for coding agents, and people, changing the code in this repository.

The project is an incident response agent for exported security logs: a read-only MCP
tool server, an investigation method written as a prompt, and an adapter that connects
both to Claude Code. See "Project layout" in [README.md](./README.md#project-layout) for
what each folder holds.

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

## Run the checks without a network

This works on macOS only. Run `npm ci` first, because it downloads packages. Then copy this
whole block. It tries a connection to an address, and runs the checks only if it was refused:

```bash
rules='(version 1)
(allow default)
(deny network-outbound)
(allow network-outbound (remote ip "localhost:*"))'

sandbox-exec -p "$rules" node -e '
  require("node:net").connect(443, "1.1.1.1")
    .on("connect", () => { console.log("CONNECTED: the network is open"); process.exit(1); })
    .on("error", (error) => { console.log(error.code); process.exit(error.code === "EPERM" ? 0 : 1); });
' && sandbox-exec -p "$rules" sh -c 'npm run build && npm test'
```

- `EPERM` on the first line means that the rules refused the connection, and the checks start.
- `CONNECTED` means that the network is open. The checks do not start, and a run under these
  rules does not count.
- `sandbox_apply: Operation not permitted` means that this shell is already inside a sandbox.
  The checks do not start. Run the block from a shell outside it.
- Any other result, such as `ENETUNREACH` or `ETIMEDOUT`, does not show that the rules work.
  The checks do not start.

Do not use a name such as `example.com` for this check. A connection to a name can fail only
because the name was not found, while connections to addresses still work.

What to expect under these rules:

- Looking up a name fails too, so a test that only looks up a name fails.
- A test that connects to a local socket file fails, although it needs no network.
- A program on this computer that passes traffic on, such as a proxy, can still be reached. A
  test that goes through one reaches other computers, although the first line says `EPERM`.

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
