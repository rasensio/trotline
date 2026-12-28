# Design: tell people with an existing copy to rebuild it

Source: `requirements.md`.

## Summary

`README.md` gets one new section, "Update an existing copy", directly after "Quick start". It names the old settings in a form that the existing test already accepts, so that test does not change. Two new tests keep the section in place. The tool server, launcher and scripts do not change.

## Existing text and code this builds on

| What exists | What happens to it |
|---|---|
| `README.md`, "Quick start" | Unchanged. It explains a first install; the new section follows it. |
| `README.md`, "Connect to an MCP host" | Unchanged. The new section links to it for the current settings. |
| `tools/src/__tests__/guides.test.ts`, the `LIVE_AWS` patterns | Unchanged. They still cover all of `README.md`, including the new section. |
| The same file, its `read` and `oneLine` helpers | Reused by the new tests. |
| `bin/sec-tools-server.sh:15-20`, `package.json` scripts `clean` and `build` | Unchanged. Read again for this design: the launcher starts whatever is in `dist/`, and `clean` deletes `dist/`. |

No existing text explains an update.

## Components

### 1. The section in `README.md` (AC-1, AC-2)

It goes immediately before `## Run it in Claude Code`:

````markdown
## Update an existing copy

If you installed this project earlier, run these commands in its folder:

```bash
git pull
npm ci
npm run clean
npm run build
```

The old server keeps running until you rebuild: `git pull` alone does not change it. After
the build, restart any tool server that is already running, by restarting the MCP host that
started it.

### If your copy was set up for AWS

This project stopped connecting to AWS on 2026-12-28. A copy that was set up for AWS and
built before that change can still reach the account until you rebuild it and restart the
tool server. After the build, and before you restart the MCP host, clean up:

1. In the MCP host, open the tool's entry. Remove `SEC_BACKEND` if it is set to `aws`, and
   every setting whose name starts with `AWS_`. These are the old backend, region and
   profile settings, and any AWS credentials.
2. To keep using the tool, point it at a folder of exported logs, as
   [Connect to an MCP host](#connect-to-an-mcp-host) shows.
3. If you made an AWS role, policy, profile or access key only for this tool, you can
   delete it. Keep anything that something else uses.
````

### 2. The tests in `guides.test.ts` (AC-1, AC-2)

Added at the end of the file:

```ts
describe("the update steps in README.md", () => {
  /** The section, from its heading to the next one of the same level. */
  function updateSection(): string {
    const section = read("README.md").match(/^## Update an existing copy\n[\s\S]*?(?=^## )/m)?.[0];
    expect(section).toBeDefined();
    return section!;
  }

  it("gives the commands in order and says when the old server stops (20261228-update-existing-copy/AC-1)", () => {
    const section = updateSection();
    expect(section).toContain("```bash\ngit pull\nnpm ci\nnpm run clean\nnpm run build\n```");
    expect(oneLine(section)).toContain("The old server keeps running until you rebuild");
    expect(oneLine(section)).toContain("restart any tool server that is already running");
  });

  it("says what to clean up after AWS access (20261228-update-existing-copy/AC-2)", () => {
    const section = oneLine(updateSection());
    // code-review F2, F3: a server that is already running keeps the old code, and the build decides, not the setup date.
    expect(section).toContain(
      "This project stopped connecting to AWS on 2026-12-28. A copy that was set up for AWS and built before that change can still reach the account until you rebuild it and restart the tool server.",
    );
    // code-review F4: where the settings are, and the limit on what to delete.
    expect(section).toContain("In the MCP host, open the tool's entry.");
    expect(section).toContain("Keep anything that something else uses.");
    expect(section).toContain("Remove `SEC_BACKEND` if it is set to `aws`, and every setting whose name starts with `AWS_`.");
    expect(section).toContain("the old backend, region and profile settings, and any AWS credentials");
    expect(section).toContain("If you made an AWS role, policy, profile or access key only for this tool, you can delete it.");
  });
});
```

## Interfaces and data flow

Neither changes. No diagram is drawn, because no service, store, data flow or boundary changes.

## Decisions

1. **Word the section so that the existing test accepts it.** The test rejects `SEC_BACKEND=aws` and full names such as `AWS_REGION`. "`SEC_BACKEND` if it is set to `aws`" and "every setting whose name starts with `AWS_`" pass, and are just as clear. The second also covers `AWS_DEFAULT_REGION` and the credential variables, which a list of names could miss. AC-4 then holds with no change to the check. *Rejected:* an exception for this section, which would add code to the test and leave one part of `README.md` unchecked.
2. **Put the section after "Quick start".** Someone who installed the project earlier looks near the install steps. *Rejected:* the end of `README.md`, where the AWS warning is easy to miss.
3. **Give the AWS clean-up its own subheading, before the restart.** Most readers can skip it. The new server refuses to start while `SEC_BACKEND` is `aws`, so the settings must change before the host restarts.
4. **Test the section's main statements.** These steps were lost once already, when they were left out of the description of pull request #7. *Rejected:* no test, which would let a later edit of `README.md` drop them unnoticed.

None is project-wide.

## Non-functional requirements

- **Security:** the section shows no credential value. It limits deletion to things made only for this tool and says to keep anything else. No code that runs in the product, permission or credential changes, so implementation needs no security confirmation.
- **Accessibility:** headings go from level 2 to level 3 without a gap, the commands are in one block that can be copied, and the clean-up is a numbered list.
- **Performance and compatibility:** not affected.

## Checked in a trial copy

The section and tests above were tried in a temporary copy of this branch, outside the repository:

- With the tests but not the section, both new tests fail.
- With both, `npm test` passes: 209 tests in 12 files (AC-3).
- With "Set SEC_BACKEND=aws for live AWS." added at the end of `README.md`, the existing test fails, as AC-4 requires. The other guides keep the same check, which this change does not touch.

## Risks

| Risk | How it is handled |
|---|---|
| Rewording the section later fails the new tests | Intended: whoever changes it then checks that the steps and the warning are still there. |
| Someone exported the AWS settings in their shell, not in the MCP host | After the rebuild the server has no code that connects to AWS, so those settings no longer give it access. |

Nothing open.
