# Spec fold — 20261227-cross-source-incident

Folded on 2027-01-02 from `.aidlc/state/20261227-cross-source-incident/requirements.md`.

## Operations

- ADDED evaluation: Require a link between two identities — none → f2ee67b3
- ADDED evaluation: An incident that crosses two sources — none → 07b0fa89

## Delta as written

## Spec delta

### ADDED evaluation: Require a link between two identities

An answer key can require that a report links two identities, such as the names of one person in two products. The report then fails, whatever its scores, unless one passage names both and says that they are the same person. The result names the missing link. The names and the words that state the link come only from the key, and a key with an incomplete link is refused. A key without a required link is scored as before.

### ADDED evaluation: An incident that crosses two sources

`evidence/wexcombe-incident/` is a synthetic incident in which one stolen identity is used in Okta and then in AWS, with unrelated normal activity in both. Its manifest gives the Okta log a tenant and the AWS log an account. The two logs name the person differently, and a search by the full Okta name finds no AWS event. At least two other facts in the evidence show that both names are one person. A script generates the bundle, and `npm test` fails when its output differs from the committed files. Its answer key was committed before the evidence and requires the link. A good sample report passes, and the same report without the link fails. No model is run on it by `npm test`.
