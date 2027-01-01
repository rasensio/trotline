/** How the records of each AWS source are read, filtered and returned. */

import { cloudTrail } from "../aws/cloudtrail.js";
import { resolverDns } from "../aws/dns.js";
import { text } from "../fields.js";
import { vpcFlowLogs } from "../aws/flow-logs.js";
import { guardDuty } from "../aws/guardduty.js";
import { s3Access } from "../aws/s3-access.js";
import type { Normalizer } from "../normalizer.js";
import { toCallEvent, toConnectionEvent, toDataAccessEvent, toDnsLookupEvent, toDnsQuery, toFinding, toFlowLog, toS3AccessLog } from "./aws-shape.js";
import {
  cloudTrailValues,
  dnsValues,
  findingValues,
  flowValues,
  s3Values,
  type CallValues,
  type ConnectionValues,
  type DataAccessValues,
  type DnsLookupValues,
  type FindingValues,
  type KindValues,
} from "./filter-values.js";
import { CLOUDTRAIL_FIELDS, CONNECTION_FIELDS, DATA_ACCESS_FIELDS, DNS_LOOKUP_FIELDS, FINDING_FIELDS } from "./gaps.js";
import type { SourceFormat } from "./records.js";

const STAND_IN = "1970-01-01T00:00:00Z";

/** A source whose records have one time, in one field. */
const timedBy = <V extends KindValues>(
  normalizer: Normalizer,
  field: string,
  valuesOf: SourceFormat<V>["valuesOf"],
  kinds: SourceFormat["kinds"],
): SourceFormat<V> => ({
  normalizer,
  valuesOf,
  kinds,
  withStandInTime: (raw) => ({ ...raw, [field]: STAND_IN }),
  timeTextOf: (raw) => text(raw[field]) ?? "",
});

/** A finding can have two times, in either of two spellings. This one is read first. */
export const GUARDDUTY: SourceFormat<FindingValues> = {
  normalizer: guardDuty,
  valuesOf: findingValues,
  kinds: { findings: { gapFields: FINDING_FIELDS, shape: { own: toFinding } } },
  withStandInTime: (raw) => ({ ...raw, createdAt: STAND_IN }),
  timeTextOf: (raw) => text(raw.createdAt) ?? text(raw.CreatedAt) ?? "",
};
export const CLOUDTRAIL = timedBy<CallValues>(cloudTrail, "eventTime", cloudTrailValues, {
  calls: { gapFields: CLOUDTRAIL_FIELDS, shape: { event: toCallEvent } },
});
export const RESOLVER_DNS = timedBy<DnsLookupValues>(resolverDns, "query_timestamp", dnsValues, {
  dnsLookups: { gapFields: DNS_LOOKUP_FIELDS, shape: { event: toDnsLookupEvent, own: toDnsQuery } },
});
export const FLOW_LOGS = timedBy<ConnectionValues>(vpcFlowLogs, "start", flowValues, {
  connections: { gapFields: CONNECTION_FIELDS, shape: { event: toConnectionEvent, own: toFlowLog } },
});
export const S3_ACCESS = timedBy<DataAccessValues>(s3Access, "time", s3Values, {
  dataAccess: { gapFields: DATA_ACCESS_FIELDS, shape: { event: toDataAccessEvent, own: toS3AccessLog } },
});
