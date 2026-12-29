/**
 * Shared investigation types and the evidence-backend interface.
 *
 * The tools call the `EvidenceBackend` interface, not a specific source. There is one
 * backend today: a local evidence bundle (the bundled sample or your own exported logs).
 *
 * All backends are READ-ONLY. No method changes the evidence or its source.
 */

import type { GapWords } from "./gap-words.js";
import type { EvidenceScope, ScopeCount } from "./scope.js";
import type { ScopeStatus } from "./scope-policy.js";
import type { SeverityFilter, SeverityName } from "./severity.js";

export { SCOPE_TYPES, scopeKey, type EvidenceScope, type ScopeCount, type ScopeType } from "./scope.js";

/** The logs and findings that evidence can hold. */
export type EvidenceSource = "cloudTrail" | "findings" | "dns" | "flowLogs" | "s3Access";

/** What scopes are counted for, and what an analyst can accept: the logs, the findings and the resource snapshot. */
export const SCOPED_SOURCES = ["cloudTrail", "findings", "dns", "flowLogs", "s3Access", "accountState"] as const;
export type ScopedSource = (typeof SCOPED_SOURCES)[number];

/** Why a value cannot be shown: the source did not supply it, or it cannot be read. */
export type Gap = "notProvided" | "notReadable";

/**
 * What every returned event has, whichever source it comes from.
 *
 * A field with a gap holds one of the texts in gap-words.ts. Fields that can be null are the
 * exception: null is an answer there, such as a call without an error.
 */
export interface ReturnedEvent {
  /** Where the record itself says it comes from, or "unknown". */
  scope: EvidenceScope;
  /** `getOriginal` returns the record for this ID, as the source wrote it. */
  original: { id: string };
  /** Names of the fields that the source did not supply. Left out when there are none. */
  notProvided?: string[];
  /** Names of the fields that cannot be read. A time is still returned as written. */
  notReadable?: string[];
  /** The parsed original, in the shape of its source. */
  raw: Record<string, unknown>;
}

/** A normalized CloudTrail event (management or data). */
export interface CloudTrailEvent extends ReturnedEvent {
  eventTime: string; // ISO 8601
  eventSource: string; // e.g. "iam.amazonaws.com"
  eventName: string; // e.g. "CreateAccessKey"
  awsRegion: string;
  sourceIPAddress: string;
  userAgent: string;
  eventCategory: "Management" | "Data" | string;
  readOnly: boolean | GapWords;
  errorCode: string | null;
  /** Principal identifier (ARN or username) extracted from userIdentity. */
  principal: string;
  /** Access key id used, if present. */
  accessKeyId: string | null;
  /** Account id the event was recorded in. */
  recipientAccountId: string;
}

/** Filters for searching CloudTrail evidence. Fields combine with AND. */
export interface EventQuery {
  /** Only events at/after this ISO time. */
  since?: string;
  /** Only events at/before this ISO time. */
  until?: string;
  /** Match a specific eventName (exact). */
  eventName?: string;
  /** Match a specific eventSource (exact). */
  eventSource?: string;
  /** Match a principal substring (ARN/username contains). */
  principal?: string;
  /** Match a source IP (exact). */
  sourceIP?: string;
  /** Match a region (exact). */
  region?: string;
  /** Only mutating (write) events when true; only read events when false. */
  mutatingOnly?: boolean;
  /** Only events that failed when true, including failed sign-ins without an errorCode. */
  errorsOnly?: boolean;
  /** Free-text substring matched against eventName/principal/userAgent/IP. */
  contains?: string;
  /** Max results to return. */
  limit?: number;
}

/** A GuardDuty-style finding. */
export interface SecurityFinding extends ReturnedEvent {
  id: string;
  type: string;
  /** The name of the OCSF level. */
  severity: SeverityName;
  /** The score as the source gave it, on the scale of that vendor. */
  vendorScore: number | GapWords;
  title: string;
  description: string;
  region: string;
  resource: string;
  createdAt: string;
}

/** Filters for listing findings. Fields combine with AND. */
export interface FindingQuery {
  /** Match a region (exact). */
  region?: string;
  /** Match a finding type substring. */
  type?: string;
  /** Only findings of this level or a higher one. Findings of unknown severity are left out. */
  minSeverity?: SeverityFilter;
  /** Match a resource type substring. */
  resourceType?: string;
  /** Free-text substring matched against type/title/description. */
  contains?: string;
  /** Max results to return. */
  limit?: number;
}

/** A Route 53 Resolver DNS query-log record (normalized). */
export interface DnsQuery extends ReturnedEvent {
  queryTimestamp: string;
  queryName: string;
  queryType: string;
  rcode: string;
  srcAddr: string;
  srcInstance: string | null;
  region: string;
}

/** A VPC Flow Log record (normalized; default v2 fields). */
export interface FlowLog extends ReturnedEvent {
  start: string; // ISO 8601
  end: string; // ISO 8601
  interfaceId: string;
  srcAddr: string;
  dstAddr: string;
  srcPort: number | GapWords;
  dstPort: number | GapWords;
  protocol: string;
  packets: number | GapWords;
  bytes: number | GapWords;
  action: string; // ACCEPT | REJECT
  logStatus: string;
}

/** An S3 server access log record (normalized). */
export interface S3AccessLog extends ReturnedEvent {
  time: string; // ISO 8601
  bucket: string;
  remoteIp: string;
  requester: string;
  operation: string;
  key: string;
  httpStatus: string;
  errorCode: string | null;
  bytesSent: number | null;
  userAgent: string;
}

/** Filters for DNS / flow / S3-access queries. All optional; AND-combined. */
export interface LogQuery {
  since?: string;
  until?: string;
  /** Substring match: DNS query name, flow IP, or S3 bucket/key depending on tool. */
  contains?: string;
  /** Exact source IP (flow/S3) or source instance (DNS). */
  sourceIP?: string;
  /** Flow only: ACCEPT or REJECT. */
  action?: string;
  /** S3 only: only entries with an HTTP error (4xx/5xx) when true. */
  errorsOnly?: boolean;
  limit?: number;
}

/** The types of resource that the inventory is queried by, whatever the source calls them. */
export const RESOURCE_TYPES = ["user", "credential", "role", "host", "data-store"] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

/** A generic resource/state snapshot returned by state queries. */
export interface ResourceRecord {
  /** Where the record itself says it comes from, or "unknown". */
  scope: EvidenceScope;
  type: ResourceType;
  /** The name that the source uses for this kind of resource, such as "iam-users". */
  kind: string;
  id: string;
  region: string | null;
  attributes: Record<string, unknown>;
}

/** Aggregation modes over CloudTrail evidence. */
export type AggregationMode = "eventName" | "principal" | "sourceIP" | "region" | "eventSource";

export interface AggregationBucket {
  key: string;
  count: number;
  /**
   * Set for the group of events without the value, and for those whose value cannot be read.
   * A log can hold the words in `key`, so only this says that it is a gap.
   */
  gap?: Gap;
  /** How many of the events are out of scope. Left out when there are none. */
  outOfScope?: number;
  /** How many of the events are of unknown scope, in a source that is not accepted. Left out when there are none. */
  blocked?: number;
}

/** How complete the evidence behind a query is. */
export interface EvidenceCoverage {
  complete: boolean;
  /** For backends that load a period: the period that the query needs. */
  requestedStart?: string;
  requestedEnd?: string;
  /** When incomplete: earliest event time actually loaded. */
  loadedFrom?: string;
  /** Records of the source that could not be parsed. They are in no answer. */
  notParsed?: number;
  /** Records of the source whose kind is not known. They are in no answer. */
  unknownKind?: number;
  /** Records of the source without a usable time. No time filter finds them. */
  noUsableTime?: number;
  /** When incomplete: plain-language explanation for the agent. */
  note?: string;
}

/**
 * Read-only evidence backend. Implementations must never mutate state.
 */
export interface EvidenceBackend {
  /** Human-readable backend name, e.g. "local-bundle:/path/to/evidence". */
  readonly name: string;

  /**
   * Optional: report whether the evidence of a source was fully loaded and could be read.
   */
  coverage?(source: EvidenceSource, query: EventQuery | FindingQuery | LogQuery): Promise<EvidenceCoverage>;

  /**
   * Every scope in the whole source, whatever the filters, with its number of records. Equal
   * scopes are one entry. A record that does not name its scope counts as "unknown": it is never
   * taken from another record. Empty when the source is missing.
   */
  scopes(source: ScopedSource): Promise<ScopeCount[]>;

  /** The source record behind an event, exactly as it was written, or undefined when no record has this ID. */
  getOriginal(id: string): Promise<{ source: EvidenceSource; scope: EvidenceScope; file: string; original: string } | undefined>;

  /** Search CloudTrail evidence. */
  searchEvents(query: EventQuery): Promise<CloudTrailEvent[]>;

  /**
   * Aggregate CloudTrail evidence by a field. `statusOf` says which events are out of scope or
   * blocked, so that each group can count them.
   */
  aggregateEvents(
    mode: AggregationMode,
    query: EventQuery,
    statusOf: (scope: EvidenceScope) => ScopeStatus,
  ): Promise<AggregationBucket[]>;

  /**
   * List security findings, highest level first, and within a level the highest score first.
   * Empty if unavailable. `total` counts the findings of the region, before the other filters.
   * `unknownSeverityLeftOut` counts the findings that only `minSeverity` left out, because their
   * severity is unknown.
   */
  listFindings(query?: FindingQuery): Promise<{ total: number; unknownSeverityLeftOut: number; findings: SecurityFinding[] }>;

  /**
   * Search additional log sources. Optional: a backend that has no such source
   * omits these, and the tools report the source as a visibility gap rather than
   * erroring.
   */
  searchDnsQueries?(query: LogQuery): Promise<DnsQuery[]>;
  searchFlowLogs?(query: LogQuery): Promise<FlowLog[]>;
  searchS3AccessLogs?(query: LogQuery): Promise<S3AccessLog[]>;

  /**
   * Query resource/identity state. `selector` is an optional id/name.
   */
  queryState(type: ResourceType, selector?: string, region?: string): Promise<ResourceRecord[]>;
}
