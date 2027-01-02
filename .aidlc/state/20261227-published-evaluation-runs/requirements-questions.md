# Questions: requirements for the published runs

## 1. Do the runs wait until the answer keys are stricter?

**What it is.** The answer key of a practice incident lists words that show whether a report named what the logs cannot show (a "gap"). In the older AWS keys some of these words are very common. For example, a short text that says "The attacker ran StopLogging and invoked Bedrock with a prompt. DNS shows a mining domain. Short-term: turn on data events." names no gap, and still gets 83 of 100 points for gaps on the AWS sample. 75 is enough to pass.

**Why it matters.** The published results are for people who decide whether to trust the agent. If a score for gaps can be earned by chance, a pass on the AWS incident says less than it seems to. If the keys change after the runs, the published scores change too.

**What the repo already says.**

- `.aidlc/roadmap/inbox/20270101-gap-words-in-older-keys.md` measured this and recommends to correct the keys before these runs. It is in the inbox, and nobody has decided about it.
- `roadmap-item.md` does not mention it, and does not depend on it.
- The key of the non-AWS incident was already checked for this, and one phrase was taken out.

**Options**

- **A. Run now, and say how loose the words are (recommended).** The runs use the keys as they are. Each report is also read, and every gap that earned points without being named is published next to the score. All reports are stored, so they can be scored again with stricter keys without paying for new runs. But whoever makes the keys stricter later can already know these reports.
- **B. Correct the keys first.** This item waits until the other one is built and merged. The scores then need no such note. Stage 4 finishes later.
- **C. Run now, and never change the keys.** The scores stay comparable, and the weakness stays.

**Recommendation:** A. The runs are the expensive part, and they stay valid whatever the keys become.

**If you say nothing:** the work is built with A, and the pull request waits for you. To switch to B before the runs start, pause this item and move the other one to the backlog first. After the runs, B means: correct the keys, then score the stored reports again.

[Answer]: A. Run now, and say how loose the words are (unattended default)

**Answered by a person on 2027-01-02, after the runs:** Rodrigo Asensio chose to fix the grading first ("Fix it first"). The keys were corrected in `20270101-gap-words-in-older-keys`, and the stored reports were scored again before this work was merged. No new run was made. AC-14 asks the page to say that the words for gaps in the AWS keys are loose. They no longer are, so the page says instead that they were, and shows the scores before and after.
