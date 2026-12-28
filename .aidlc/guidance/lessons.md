---
name: lessons
description: Lessons from completed instances — historical observations, not directives.
---

## 20261227-automated-checks — 2026-12-27

Drafted by the agent from the record; not reviewed by a person.

- A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it. Comparing the whole block with the expected text, with only named values free to vary, closed the gap. [test: tools/src/__tests__/ci-workflow.test.ts] — from 20261227-automated-checks, 2026-12-27
- Copying the code into a Linux container with macOS `tar` added `._*` files, which Vitest picked up as tests and failed on. Setting `COPYFILE_DISABLE=1` and passing `--no-xattrs --no-mac-metadata` avoided it. [observation] — from 20261227-automated-checks, 2026-12-27
