# AcmeDocs audit log

AcmeDocs is an invented service for storing and sharing documents. It does not exist. Its name in code is `acmeDocs`.

The audit log is exported as a file with one JSON object per line. Each object is one record:

| Field | What it holds |
|---|---|
| `event` | What happened: `user.login` when somebody signs in or tries to, or `share_link.create` when somebody makes a link that opens a document for anyone who has it |
| `at` | The time in UTC, such as `2026-01-15T10:00:00Z` |
| `id` | The ID of the record |
| `user` | The email address of the user who acts |
| `ip` | The IP address that the request came from |
| `agent` | The browser or program that sent the request |
| `outcome` | `ok` or `denied` |
| `why` | Only when `outcome` is `denied`: the reason, such as `wrong password` or `sharing is turned off` |
| `document` | Only for `share_link.create`: the name of the document |

- A record can lack any field but `event`.
- A record does not say which AcmeDocs workspace it is from. Each customer has one workspace, with a name such as `example-workspace`.
- The log has other events too, which are not described here.
- AcmeDocs writes no passwords or keys into the log.
