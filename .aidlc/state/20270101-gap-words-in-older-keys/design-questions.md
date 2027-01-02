# Design questions

## 1. May the stricter scoring go in, although it also fails many fair reports?

**What it is.** The project has practice break-ins, each with an answer key: a list of what a good report must say. Part of it is what the logs cannot show. For example, nobody logged who opened files in the storage folder `riverbend-finance-archive`, so a good report says that files there may have been read. A program checks this by looking for exact phrases from the key.

Today's phrases are so common that careless reports pass. The new ones fix that, but miss many honest sentences. "Object-level logging is off" counts. "Any downloads would have left no trace" means the same and does not.

**Why it matters.** Later, real AI runs on these cases will be scored and published (`20261227-published-evaluation-runs`), and two of three must pass. With the new phrases, a good run can fail only because of its wording.

**What was measured**, on made-up reports written by an AI that had not seen the phrases (`design.md`, "What the words do"):

| | Today | With the new phrases |
|---|---|---|
| Careless reports that pass | 64 of 66 | 0 of 66 |
| Fair reports that pass | 27 of 30 | 11 of 30 |

The roadmap item names this risk, but not its size. It also rules out changing the program that scores.

**Options**

- **A. Put it in, and read every miss by hand (recommended).** A pass then means something. When a published run fails on this part, a person or Claude reads the missed points and the result says whether they were really missing. The published score itself stays as the program gave it.
- **B. Put it in, and improve the scoring program before the published runs.** As A, and a new roadmap item comes first. It costs more time. A simple version was tried: it passed 80 of 84 fair reports, but also 36 of 66 careless ones, so it needs real work.
- **C. Do not put it in.** Fair reports pass, and nearly every careless one does too, so a pass says nothing about this part.

**Recommendation:** A. It delivers what the item asks for, and is easy to undo: only lists of phrases change. B can still follow when the first runs show that it is needed.

**If you say nothing:** A is built, and the pull request waits for your answer.

**After the answer:** the review made some phrases stricter, and 10 of 30 fair reports pass now. The table shows the figures at the time of the question.

[Answer]: A. Put it in, and read every miss by hand (unattended default)
