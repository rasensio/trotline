# Tasks

- [ ] T1: Add `tools/src/aws/fields.ts`, `iam-calls.ts` and `cloudtrail.ts`, with `aws-cloudtrail.test.ts` (AC-1, AC-3, AC-4, AC-5, AC-6)
- [ ] T2: Add `tools/src/aws/guardduty.ts` with `aws-guardduty.test.ts` (AC-1, AC-3, AC-4, AC-5) (wave: 1)
- [ ] T3: Add `tools/src/aws/dns.ts` with `aws-dns.test.ts` (AC-1, AC-3, AC-4, AC-5) (wave: 1)
- [ ] T4: Add `tools/src/aws/flow-logs.ts` with `aws-flow-logs.test.ts` (AC-1, AC-3, AC-4, AC-5) (wave: 1)
- [ ] T5: Add `tools/src/aws/s3-access.ts` with `aws-s3-access.test.ts` (AC-1, AC-3, AC-4, AC-5) (wave: 1)
- [ ] T6: Add `aws-normalizers.test.ts`: every sample record gives one valid event, and unusual values never break a normalizer (AC-1, AC-2, AC-5)
- [ ] T7: Add `aws-records.ts`, `event-values.ts` and `aws-shape.ts`, move CloudTrail search, grouping and `account` onto events, and start `aws-answers.test.ts` (AC-7, AC-8, AC-9, AC-11, AC-12, AC-14)
- [ ] T8: Move DNS, flow and S3 searches onto events and remove their old conversion functions, with their cases in `aws-answers.test.ts` (AC-7, AC-8, AC-9, AC-11, AC-12, AC-14)
- [ ] T9: Move findings onto events, with the filters, order and limit of `list_findings` in the backend, and remove the last old conversion function (AC-7, AC-8, AC-9, AC-11, AC-12, AC-14)
- [ ] T10: Update `docs/ocsf-aws-mapping.md` and its test: the new rules, the new rows, and the column "Since the conversion" (AC-3, AC-6, AC-9, AC-16)
- [ ] T11: Update `docs/ARCHITECTURE.md`, and extend `ocsf-isolation.test.ts` to the normalizers (AC-15, AC-17)
- [ ] T12: Run the build, all tests and the scorer samples, and confirm with `git diff` that `evidence/`, `evaluation/reference-results/`, the reference queries and `incomplete-records.test.ts` are unchanged (AC-10, AC-11, AC-12, AC-13)
