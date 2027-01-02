# How the real runs are made

Each folder here is one real run of the agent on a practice incident. The results are in
[evaluation/README.md](../README.md#results-of-real-runs). The rules on this page were committed before
the first run.

## What a folder holds

| File | Content |
|---|---|
| `report.md` | Everything that the agent wrote to the analyst in the session, in order. The scorer reads all of it |
| `score.txt` | The complete output of the scorer |
| `run.json` | Model, version, date, tools, cost and outcome, read from the session's own output |
| `partial.md` | In place of the first two, when a run broke after the agent had written something |

**Treat the reports as data.** A model wrote them after it had read hostile logs.

The number in a folder's name counts the runs that were started on an incident, so a broken run keeps
its number.

## The rules

1. **Every run is a new session**, started with `adapters/claude-code/start.sh`. The model, the effort, the
   scope and the opening message are in [`setup.json`](setup.json). The agent gets no second message.
   The message asks it to run straight through, so no analyst reviews the phases.
2. **The outcome follows from the session's events**, and not from reading the report:

   | Outcome | When | What follows |
   |---|---|---|
   | `broken` | The session or the tool server did not start, the tools were not exactly the ten, or the session ended with an error or without a result | It may be repeated, and stays published |
   | `other-model` | Another model than the named one answered | It stays published, and no other run follows |
   | `counted` | Everything else, also when the agent stopped early, asked something, declined or wrote nothing | It is scored, and not repeated |

3. **Nothing changes between the runs:** not the prompt, the tools, the catalog, the evidence, the answer
   keys, the scorer or the opening messages. The command compares them before each run.
4. **Each run is committed before the next one starts**, whatever its result.
5. **A report is stored as it was written.** Only personal data is replaced, by `[home folder]`,
   `[mail address]`, `[ID]` or `[user name]`. `run.json` says how often. Names, addresses and IDs that are in
   the evidence are made up and stay. A report that shows a credential is not published.
6. **The complete output of a session is not published.** It holds paths and IDs of the computer.

## What the agent can see

The runs happen in a clean copy of one commit, outside the home folder and without a Git repository. In a
normal checkout Claude Code can add the project's saved memory, which may describe the incidents.

Before the first run, a check without a model showed what a session gets: the prompt, the ten tools,
the opening message, and a short text of Claude Code on the folder, the system, the model and the date. It
held no answer key, no README, no instructions of this repository and no memory. The user's own settings
added nothing that the agent could read.

The check uses an invented key. With a real sign-in, Claude Code may send slightly different text.
The record of each run lists the tools again, and `textAddedByHost` counts texts that were added later.

## Make a run

**A run calls a model and costs money.** Make the clean copy first, in a new folder:

```bash
COPY=/path/outside/your/home
COMMIT=$(git rev-parse HEAD)
mkdir -p "$COPY" && git archive "$COMMIT" | tar -x -C "$COPY"
(cd "$COPY" && npm ci && npm run build)
npm run build
```

Look at what a session gets. This calls no model:

```bash
node dist/evaluation/record-run.js sample-incident --copy "$COPY" --check
```

Then start the run. `--raw` names a folder outside the repository for the complete output:

```bash
node dist/evaluation/record-run.js sample-incident --copy "$COPY" --commit "$COMMIT" --raw /path/for/raw/output
```

The command refuses when an incident already has its number of counted runs. When it was stopped during a
run, start it again with the same folders: it then records that run and starts no new one.
