---
name: aidlc
description: Entry point for AIDLC — reads lifecycle state and offers the next actions (continue an instance, start new work, check status, review an artifact)
when_to_use: "When the user invokes the aidlc skill directly or asks what lifecycle actions are available"
---

This skill is an interactive entry point, not a phase artifact. Do not enter plan mode. Read lifecycle state, present the menu, and wait for the user's choice before doing any work — unless their message already says what they want; then route to it directly.

Read `.aidlc/skills/aidlc.md` and follow its instructions.
