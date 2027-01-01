# Design questions

## 1. The new package `yaml`

**The decision:** May the project add the package `yaml` as a development dependency?

**What it is:** Sigma rules are YAML files, and Node.js cannot read YAML. `yaml` is a public package that does. Example: it turns the line `eventName: StopLogging` of a rule file into a name and a value that `npm run catalog:suggest` can use. Only that command uses it. The tool server that reads evidence does not load it, and the Docker image does not have it.

**Why it matters:** every package is code of somebody else that runs on the machine of whoever builds the project. Without a way to read YAML, the command cannot be built.

**What the repo already says:** `requirements.md`, "Non-functional requirements", allows at most one new package, a YAML parser with a pinned version, and leaves the need to the design. `package.json` has four direct packages and no YAML parser. The reasons and the other options are in `.aidlc/decisions/decision-register.md`, ADR-0001.

**Options:**

1. **Accept `yaml` 2.9.1 (recommended).** Everybody who installs the project for development gets one package more. It brings no others and had no known advisory on 2026-12-29. Hostile files were tried on it, and it refused them.
2. **Write a small reader for this project.** No new package. Rules that use less common YAML are refused or, worse, read wrongly, and this project has to maintain the reader.
3. **Read only JSON.** No new package. Users have to convert their rules first, so the command no longer reads Sigma files as they are published. This changes the requirements.

**Recommendation:** option 1, because a wrong reading of a rule gives a wrong link, and the package is widely used and easy to replace: one file imports it.

**If you say nothing:** the command is built with `yaml`, ADR-0001 stays Proposed, and the pull request waits for your answer.

[Answer]: Left Proposed for the owner (unattended default)
