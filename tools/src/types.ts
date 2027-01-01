/**
 * Shared investigation types and the evidence-backend interface.
 *
 * The tools call the `EvidenceBackend` interface, not a specific source. There is one
 * backend today: a local evidence bundle (the bundled sample or your own exported logs).
 *
 * All backends are READ-ONLY. No method changes the evidence or its source.
 */

import type { EventClass, Kind } from "./event-classes.js";
import type { GapWords } from "./gap-words.js";
import type { EvidenceScope, ScopeCount } from "./scope.js";
import type { ScopeStatus } from "./scope-policy.js";
import type { SeverityFilter, SeverityName } from "./severity.js";

export { SCOPE_TYPES, scopeKey, type EvidenceScope, type ScopeCount, type ScopeType } from "./scope.js";

/** What scopes are counted for, and what an analyst can accept: the logs, the findings and the resource snapshot. */
export const SCOPED_SOURCES = ["cloudTrail", "findings", "dns", "flowLogs", "s3Access", "accountState", "ocsf", "okta"] as const;
export type ScopedSource = (typeof SCOPED_SOURCES)[number];

/** The logs and findings that evidence can hold. "ocsf" has events of any product and any class. */
export type EvidenceSource = Exclude<ScopedSource, "accountState">;

/** Why a value cannot be shown: the source did not supply it, or it cannot be read. */
export type Gap = "notProvided" | "notReadable";

/** How many events of a source lack a field, by the kind of gap. */
export interface MissingField {
  field: string;
  notProvided: number;
  notReadable: number;
}

/**
 * What every returned event has, whichever source it comes from.
 *
 * A field with a gap holds one of the texts in gap-words.ts. Fields that can be null are the
 * exception: null is an answer there, such as a call without an error.
 */
export interface ReturnedEvent {
  /** Where the record itself says it comes from, else what the manifest states for its file, else "unknown". */
  scope: EvidenceScope;
  /** `getOriginal` returns the record for this ID, as the source wrote it. */
  original: { id: string };
  /** Names of the fields that the source did not supply. Left out when there are none. */
  notProvided?: string[];
  /** Names of the fields that cannot be read. A time is still returned as written. */
  notReadable?: string[];
  /** Names of the fields of the original that hold a value this event does not show, as the source writes them. */
  notShown?: string[];
  /** How many more names there are. Left out when all are listed. */
  notShownMore?: number;
  /** The kinds of known secret in those fields. Never the secret, or where it is. */
  secretsNotShown?: string[];
}

/** Whether a sign-in failed. "unclear" when the record shows neither a failure nor a success. */
export type SignInResult = "failed" | "succeeded" | "unclear";

/**
 * An event of any class, in a search over all of them.
 *
 * The first fields are shared, and have the names of the filters. A class without a field leaves
 * it out: that is no gap in the log, so no list names it.
 */
export interface ActivityEvent extends ReturnedEvent {
  class: EventClass;
  /** The log that the record is from. Two logs can record the same action. */
  source: EvidenceSource;
  eventTime: string; // ISO 8601
  sourceIP: string;
  /** Who acted: an ARN, a username or another ID, as the source writes it. */
  actor?: string;
  operation?: string; // e.g. "CreateAccessKey"
  service?: string; // e.g. "iam.amazonaws.com"
  region?: string;
  errorCode?: string | null;
  userAgent?: string;

  // Sign-ins, API activity, user changes and role changes.
  /** Only for events from the sign-in service. A failed sign-in can lack an `errorCode`. */
  signInResult?: SignInResult;
  eventCategory?: string;
  readOnly?: boolean | GapWords;
  /** Access key id used, if present. */
  accessKeyId?: string | null;
  /** Account id the event was recorded in. */
  recipientAccountId?: string;

  // Data access.
  bucket?: string;
  key?: string;
  httpStatus?: string;
  bytesSent?: number | null;

  // DNS lookups.
  queryName?: string;
  queryType?: string;
  rcode?: string;
  srcInstance?: string | null;

  // Network connections.
  end?: string; // ISO 8601
  interfaceId?: string;
  dstAddr?: string;
  srcPort?: number | GapWords;
  dstPort?: number | GapWords;
  protocol?: string;
  packets?: number | GapWords;
  bytes?: number | GapWords;
  action?: string;
  logStatus?: string;
}

/** Filters for searching the events of all classes. Fields combine with AND. */
export interface EventQuery {
  /** Only events at/after this ISO time. */
  since?: string;
  /** Only events at/before this ISO time. */
  until?: string;
  /** Only events of these classes. All of them when it is absent. */
  classes?: EventClass[];
  /** Match the name of an operation (exact). */
  operation?: string;
  /** Match the name of a service (exact). */
  service?: string;
  /** Match a part of who acted (ARN/username contains). */
  actor?: string;
  /** Match a source IP (exact). */
  sourceIP?: string;
  /** Match a region (exact). */
  region?: string;
  /** Only mutating (write) events when true; only read events when false. */
  mutatingOnly?: boolean;
  /** Only events that failed when true, including failed sign-ins without an errorCode. */
  errorsOnly?: boolean;
  /** Free-text substring. Each class has its own fields that it searches. */
  contains?: string;
  /** Max results to return. */
  limit?: number;
  /** How many matches to leave out before the first result. */
  offset?: number;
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
  /** How many matches to leave out before the first result. */
  offset?: number;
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
  /** How many matches to leave out before the first result. */
  offset?: number;
}

/** The types of resource that the inventory is queried by, whatever the source calls them. */
export const RESOURCE_TYPES = ["user", "credential", "role", "host", "data-store"] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

/** A generic resource/state snapshot returned by state queries. */
export interface ResourceRecord {
  /** Where the record itself says it comes from, else what the manifest states for its file, else "unknown". */
  scope: EvidenceScope;
  type: ResourceType;
  /** The name that the source uses for this kind of resource, such as "iam-users". */
  kind: string;
  id: string;
  region: string | null;
  attributes: Record<string, unknown>;
}

/** The fields that events can be grouped by. */
export type AggregationMode = "operation" | "actor" | "sourceIP" | "region" | "service";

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
  /** How many of the events are from each source. Left out when all are from one. */
  sources?: Partial<Record<EvidenceSource, number>>;
}

/** One part of what a search found. */
export interface Found<T> {
  /** How many records match, in all parts together. */
  matched: number;
  /** Those of this part. */
  records: T[];
}

/** A record in the answer of a tool that covers one kind of record, with the source that it is from. */
export type FromSource<T> = T & { source: EvidenceSource };

/** What a query over the classes of events covers. */
export interface ClassSelection {
  /** In a fixed order, also those that hold no record. */
  sources: EvidenceSource[];
  /** The classes that were asked for and left out, with the filters, or the field to group by, that they do not have. */
  notSearched: { class: EventClass; lacks: string[] }[];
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
  /** The files that could not be loaded, with the reasons. None of their records is in any answer. */
  notLoaded?: string;
  /** When incomplete: plain-language explanation for the agent. */
  note?: string;
}

/** The note for `notLoaded`. Fixed text, so that it never quotes a record. */
export const NOT_LOADED_NOTE =
  "`notLoaded` names files that could not be loaded. None of their records is in any answer, so an answer " +
  "without events does not mean that nothing happened. Treat them as a visibility gap.";

/** The backend cannot say. Never zero, and never an empty list. */
export const NOT_KNOWN = "not known";
export type Known<T> = T | typeof NOT_KNOWN;

/** What a log, or the findings, hold. */
export interface EventsDescribed {
  kind: "events";
  /** The records that the tools can return. */
  events: Known<number>;
  /** Milliseconds since 1970. Null when no event has a usable time. */
  timeRange: Known<{ from: number; to: number } | null>;
  unusable: Known<{ notParsed: number; unknownKind: number; noUsableTime: number }>;
  missingFields: Known<MissingField[]>;
}

/** What the resource snapshot holds. */
export interface SnapshotDescribed {
  kind: "snapshot";
  records: Known<number>;
  /** Only the types that the snapshot has, also those with an empty list. */
  types: Known<{ type: ResourceType; records: number }[]>;
  /** Records under names that are none of the known types. No tool returns them. */
  unknownKind: Known<number>;
}

/** What a backend has of a source. It never says "empty": the tool works that out. */
export type SourceDescription = {
  /** The files of the source that are not there, without the folder of the bundle. */
  absentFiles?: string[];
  /** Files that would be loaded without a manifest. They are there, and the manifest of the bundle does not list them. */
  notListedFiles?: string[];
  /** The files whose scope the manifest states. A record of them that names its own scope has that one. */
  scopeFromManifest?: string[];
} & (
  | { state: "absent" }
  | { state: "failed"; reason: string }
  | { state: "read"; scopes: Known<ScopeCount[]>; content: EventsDescribed | SnapshotDescribed }
);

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
   * scopes are one entry. A record that does not name its scope has the one that the manifest states
   * for its file, or counts as "unknown": it is never taken from another record. Empty when the
   * source is missing.
   */
  scopes(source: ScopedSource): Promise<ScopeCount[]>;

  /** The same text as long as the source holds the same records in the same order, also after a restart. */
  fingerprint(source: EvidenceSource): Promise<string>;

  /**
   * What the backend has of a source. A source that it does not have is `absent`. One that cannot
   * be loaded is `failed`: `reason` is fixed text, without a folder and without a quote.
   */
  describeSource(source: ScopedSource): Promise<SourceDescription>;

  /** The source record behind an event, exactly as it was written, or undefined when no record has this ID. */
  getOriginal(id: string): Promise<{ source: EvidenceSource; scope: EvidenceScope; file: string; original: string } | undefined>;

  /** The sources that can hold this kind of record, in a fixed order. Reads no evidence. */
  sourcesOf(kind: Exclude<Kind, "calls">): EvidenceSource[];

  /** Which sources a query searches, and which classes it leaves out. Reads no evidence. */
  selectClasses(query: EventQuery, mode?: AggregationMode): ClassSelection;

  /**
   * Search the events of all classes, in the order of the moments they happened. Events without
   * a usable time come first, so that a limit cannot cut them off unseen.
   */
  searchEvents(query: EventQuery): Promise<Found<ActivityEvent>>;

  /**
   * Group the events of all classes by a field. `statusOf` says which events are out of scope or
   * blocked, so that each group can count them.
   */
  aggregateEvents(
    mode: AggregationMode,
    query: EventQuery,
    statusOf: (source: EvidenceSource, scope: EvidenceScope) => ScopeStatus,
  ): Promise<AggregationBucket[]>;

  /**
   * List security findings, highest level first, and within a level the highest score first.
   * Empty if unavailable. `total` counts the findings of the region, before the other filters.
   * `unknownSeverityLeftOut` counts the findings that only `minSeverity` left out, because their
   * severity is unknown. `matched` counts the findings that pass every filter. It covers every
   * source of `sourcesOf("findings")`.
   */
  listFindings(query?: FindingQuery): Promise<{ total: number; unknownSeverityLeftOut: number; matched: number; findings: FromSource<SecurityFinding>[] }>;

  /**
   * Search additional log sources. Optional: a backend that has no such source
   * omits these, and the tools report the source as a visibility gap rather than
   * erroring. Each covers every source of `sourcesOf` for its kind, in the order of time when
   * there are several.
   */
  searchDnsQueries?(query: LogQuery): Promise<Found<FromSource<DnsQuery>>>;
  searchFlowLogs?(query: LogQuery): Promise<Found<FromSource<FlowLog>>>;
  searchS3AccessLogs?(query: LogQuery): Promise<Found<FromSource<S3AccessLog>>>;

  /**
   * Query resource/identity state. `selector` is an optional id/name.
   */
  queryState(type: ResourceType, selector?: string, region?: string): Promise<ResourceRecord[]>;
}
