# Requirements questions

## 1. How does the analyst accept evidence that does not say where it comes from?

**What it is.** Some logs do not name the account they belong to. Amazon S3 access logs never do: a line names the bucket `example-prod-data-lake`, but not account `111122223333`. The agent must not analyse such records until the analyst says that they belong to the case. This question is about how the analyst says so.

**Why it matters.** Too easy, and another customer's records enter the case unnoticed. Too hard, and nearly every AWS case is held up, because S3 access logs and the resource snapshot (`account-state.json`) never name an account.

**What the repo already says.** `roadmap-item.md`, acceptance criterion 3, blocks this evidence "until the analyst accepts it", and its "Challenge" says "An explicit acceptance is one step". Its "Decisions" let scopes be declared in the server configuration or by the analyst in Phase 1. It does not say how acceptance works. The prompt already lets the analyst change the scope with a reply (`workflow/system-prompt.md:349`).

- **A. One source at a time, in a message or in the server configuration (recommended).** The agent stops and names the S3 logs. The analyst replies "I accept the S3 logs", and the agent goes on. An analyst who knows this in advance puts it in the opening message or the configuration. The DNS logs stay blocked until they are accepted too, and one reply can name both.
- **B. Only in the server configuration.** The agent stops, and the analyst has to change a setting and start a new session. The agent cannot misread a reply as acceptance, but it is more than one step.
- **C. Everything at once, in a message.** One reply accepts all evidence of unknown origin, also from sources that the analyst has not seen named.

**Why A:** it is one step, as the item asks, and the analyst always sees which source they accept. Moving to B later means removing one rule from the prompt.

**If you say nothing:** A.

[Answer]: A. One source at a time, in a message or in the server configuration (unattended default)
