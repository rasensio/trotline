# Requirements questions

## 1. Should a 40-character text be hidden when nothing says that it is an AWS secret key?

**What it is.** An AWS secret key is 40 letters, digits, `/` and `+`, with no fixed beginning. In `"secretAccessKey": "<40 characters>"`, the name says what it is. In a user agent such as `backup-tool <40 characters>`, nothing does. A checksum, a commit ID or a file name in S3 can look the same.

**Why it matters.** Hiding too little sends a key to the model provider. Hiding too much removes file names and checksums that an analyst needs, which `roadmap-item.md` calls the main risk.

**What the repo already says.** `roadmap-item.md`, acceptance criterion 1, asks for "known credential formats, including AWS secret keys". Its "Challenge" accepts that patterns miss some secrets, if the documentation says so. Acceptance criterion 2 protects evidence. Neither says what to do with a bare key.

- **A. Hide it only with a name such as `secretAccessKey`, or joined to an access key ID (recommended).** A bare key in free text is returned. The documentation says so.
- **B. Hide every text of 40 such characters.** A bare key is hidden. So are SHA-1 checksums, commit IDs and some S3 file names, and the analyst cannot see them in any tool.
- **C. As A, and also bare texts that mix capitals, small letters and digits.** Most bare keys are hidden, and most checksums stay. Some S3 file names and request IDs are still lost, and it is hard to predict which.

**Why A:** a field name or an access key ID is how a secret key normally appears in a log, and A never hides evidence by accident. B or C can be added later as one entry in the list of kinds.

**If you say nothing:** A.

[Answer]: A. Hide it only with a name such as `secretAccessKey`, or joined to an access key ID (unattended default)
