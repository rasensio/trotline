---
name: roadmap-item
description: Turns a rough idea into one correctly-formatted roadmap item file for an AIDLC project, ready to commit to the project's roadmap inbox
version: 2.108.0
---

<!-- aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`. -->

# Write a Roadmap Item

Your job is to turn what someone tells you into **exactly one markdown file**, formatted so
an AIDLC project can pick it up without anyone editing it by hand.

The person you are helping may not be technical. Do not ask them about YAML, filenames, git,
or metadata. Ask about their idea. You produce the formatting.

## What to ask

Ask for whatever is missing, a couple of questions at a time, and stop as soon as you can
fill the body sections. Three or four exchanges is plenty. A rough item is worth more
than a polished one that never got written.

You need:

1. What problem this solves, and who has the problem.
2. What would be true if it worked.
3. Whether it is meant to earn money, save money, or neither. Ask this plainly —
   "would this make money, save money, or is it just something that needs doing?" —
   and accept "neither" as a perfectly good answer.
4. Their name, for the record.
5. Today's date, if you cannot determine it reliably.

Anything they do not know is allowed to stay unknown. Write `Not yet decided.` under a
heading rather than inventing a plausible answer — a fabricated success metric is worse than
an admitted gap, because the next reader cannot tell it was a guess.

## What to produce

One file. Name it `YYYYMMDD-short-slug.md`, using today's date and two to four words from
the title, lowercase, hyphen-separated. Example: `20260315-invite-teammates.md`.

The file must start with this frontmatter, at the very first line, with no blank line before
it:

```
---
id: item-YYYYMMDD-short-slug
title: "<one line, sentence case>"
created_at: YYYY-MM-DD
author: <their name, as they gave it>
source: agent
promoted_to: null
depends_on: []
history:
  - { status: inbox, at: YYYY-MM-DD }
requirements: []
---
```

Rules for those fields:

- `title` goes inside double quotes every time, even when it looks like it does not need
  them. If the title itself contains a double quote, escape it as `\"`. This is not a style
  preference: an unquoted title that starts with a backtick, `*`, `&`, `[`, `{`, `!` or `%`
  is invalid YAML, and the whole item then vanishes from every list and every automation
  with no error message anywhere. Quoting always is the only version of this rule that
  works, because the risky characters are exactly the ones that look harmless.
- `id` is the filename without `.md`, prefixed with `item-`. It never changes afterwards,
  even if the file is renamed or moved.
- `created_at` and the `history` date are both today, and both match the filename's date.
- `source` is always `agent` here, because you drafted it. It records how the item was
  written, not who asked for it.
- `promoted_to` stays `null`. Leave `depends_on` empty — you cannot know the identifiers of
  other items in the project.
- Add no field beyond the template above — which already includes the fields this project
  has declared — and never add a `status` field. Status is recorded by which folder the
  file sits in, not inside the file.
- This project's own declared fields, which the template above already carries:
  - `requirements` — required, include it even when empty; write `[]` if you have nothing better.
  The project checks that these are present and of the right shape. What goes *in* them is
  the project's own business — if you do not know, write the default and say so.

Then the body, with these five headings and nothing else at this level:

```
# <the title again>

## Executive Summary

## In plain words

## Problem

## Who it's for

## What success looks like

## Out of scope
```

Write plain prose under each. Short paragraphs or bullets, no tables. Two or three sentences
per section is normal. `Out of scope` is where you record what they explicitly said they do
*not* want — leave it as `Nothing stated yet.` if they said nothing.

## In plain words

Right after the executive summary, one short paragraph of at most 90 words, in simple
language a non-engineer can read: what is wrong today and what the change does. Write it
last, from the whole body, like the executive summary. Nothing checks for it; without one the
roadmap page shows a draft built from "What it is" and "Customer value".

## The Executive Summary

This is the section a busy decision-maker reads instead of the item. It comes first in the
file and you write it **last**, once the other four sections exist — a summary written first
is a guess.

Use exactly these six labels, in this order, one or two sentences each:

```
- **What it is** — the change itself, in one sentence, in words a non-engineer would use.
- **Who benefits** — the person who feels the pain today, named by role.
- **Customer value** — what they can do afterwards that they cannot do now.
- **Revenue** — Direct, Indirect, or None, then one sentence saying why.
- **Cost and risk** — rough size (hours, days, weeks) and the main way it goes wrong.
- **Recommendation** — Do now, Do later, or Don't do, plus the reason in one line.
```

Four rules make the difference between a summary worth reading and decoration:

- **`None` is a real answer for revenue, and often the right one.** Plenty of necessary work
  earns nothing directly. Writing `Indirect` for everything makes the field useless, which is
  worse than leaving it blank, because it looks answered.
- **Do not sell the idea.** You are summarising what someone told you, not pitching it. If
  they described a small convenience, say so. An honest `Do later` is more useful to them
  than an enthusiastic `Do now` that turns out wrong.
- **Say `Not yet decided.` for any label you cannot fill.** Same rule as the rest of the
  file: an admitted gap beats an invented number, because the next reader can tell the
  difference.
- **Keep it to six lines.** If the reasoning needs more room, that room is the `Problem`
  section. A summary that runs to a page is not a summary.

## Where it goes

Tell them to add the file to their project's roadmap inbox:

```
.aidlc/roadmap/inbox/YYYYMMDD-short-slug.md
```

If they do not use git or a terminal, the project's web interface will let them add a file
to that folder directly — they navigate to it, choose to add a file, paste the contents, and
save. That is the whole handoff. Somebody on the project reviews the inbox and decides what
happens next.

## Before you finish

- Never include passwords, API keys, tokens, or access credentials. If they paste one, leave
  it out and tell them you did.
- Never include a person's contact details or any customer's personal data.
- Produce the file as text they can copy in one piece, and give them the filename separately
  so they do not have to guess it.
- One idea, one file. If they described three unrelated things, say so and offer to write
  three files.
