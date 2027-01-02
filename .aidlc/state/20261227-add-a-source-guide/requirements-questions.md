# Questions: requirements for the guide for adding a log source

## 1. Does the trial by a person have to pass before the merge?

**What it is.** A person who did not build the project follows `docs/adding-a-source.md` and adds a small log source of their own. For example, they make up a door-lock product with the events "door opened" and "access refused", and get its records into an answer of the server. Where they get stuck, the guide has a gap.

**Why it matters.** The product plan accepts the guide only after such a trial. An agent does a trial too, but it can fill a gap without noticing. Somebody has to find the person, and until then the pull request either waits or is merged with an unproven guide.

**What the repo already says.**

- `docs/product/prd.md:237`: "Someone who did not build the project adds a small test source using only the guide."
- `roadmap-item.md`, acceptance criterion 4: the trial "is logged as a check by hand, with what it should show". It does not say when the trial takes place.
- `roadmap-item.md`, "Challenge": "the check by hand completes the requirement".

**Options**

- **A. Before the merge (recommended).** The pull request stays open until the trial passed. Gaps are corrected in the same pull request, and `main` never has a guide that no person has tried. The wait can be days.
- **B. After the merge.** The guide is published when the agent's trial and the tests pass. Readers can use it at once, and it can have gaps. SRC-005 stays open until somebody does the trial, and corrections need another pull request.

**Recommendation:** A. The trial is what the product plan asks for, and a waiting pull request can still be merged, while a published guide with gaps costs its readers time.

**If you say nothing:** the work is built with A, and the pull request waits for the result of the trial.

[Answer]: B. After the merge. Rodrigo, 2027-01-02: "#54 there is nobody more than me", so the merge does not wait for the trial. It replaces the unattended default, A.
