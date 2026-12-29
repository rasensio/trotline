/**
 * How the records of each source are searched together: which classes of event a source holds,
 * which filters these classes have, and what each filter compares.
 *
 * A filter that a class does not have leaves the class out. To return its events would answer a
 * question that they say nothing about, and to leave them out silently would look like a quiet log.
 */

import { NOT_PROVIDED } from "../gap-words.js";
import { EVENT_CLASSES, type EventClass } from "../event-classes.js";
import { inWindow, type TimeWindow } from "../time-window.js";
import type { ActivityEvent, AggregationMode, ClassSelection, EventQuery } from "../types.js";
import type { LoadedRecord, StoredRecord } from "./aws-records.js";
import { toCallEvent, toConnectionEvent, toDataAccessEvent, toDnsLookupEvent } from "./aws-shape.js";
import type { CloudTrailValues, DnsValues, FlowValues, S3Values, Shown } from "./filter-values.js";

/**
 * Whether a filter with the words for a gap finds this record, because the source did not
 * supply the field. So the key of a group can be used as a filter. A record that holds the
 * words as a real value is found by the filter itself, so nobody can hide behind them.
 */
export const lacks = (wanted: string, isNotProvided: boolean): boolean => wanted === NOT_PROVIDED && isNotProvided;

// --- What a filter compares, where the tool for one class compares the same ---

export const isDnsSource = (v: DnsValues, wanted: string): boolean =>
  v.source === wanted || v.instance === wanted || lacks(wanted, v.sourceNotProvided);

/** Either end of the connection. */
export const isFlowEnd = (v: FlowValues, wanted: string): boolean =>
  v.source === wanted || v.target === wanted || lacks(wanted, v.addressNotProvided);

/** A missing port is searched as the text "null". */
export const flowText = (v: FlowValues): string => `${v.source} ${v.target} ${v.targetPort}`;

export const isS3Source = (v: S3Values, wanted: string): boolean => v.source === wanted || lacks(wanted, v.sourceNotProvided);

// --- The sources ---

/** What a class can be missing: a filter, or the field to group by. */
type Limited = "actor" | "operation" | "service" | "region" | "mutatingOnly" | "errorsOnly";

/** The groups that a record is in, for each field that its class has. */
interface Grouped {
  groups: Partial<Record<AggregationMode, Shown>>;
}

export interface SearchedSource<V extends Grouped> {
  classes: readonly EventClass[];
  /** Which of these its classes have. The others leave the source out. */
  has: ReadonlySet<Limited>;
  classOf(values: V): EventClass;
  /** The filters that the source has, without the times and the class. */
  matches(values: V, query: EventQuery): boolean;
  toEvent(record: LoadedRecord): ActivityEvent;
}

const holds = (text: string, part: string): boolean => text.toLowerCase().includes(part.toLowerCase());

/** The filters on who did what, for the sources that say it. */
function matchesAction(v: CloudTrailValues | S3Values, q: EventQuery): boolean {
  const lacksField = (wanted: string, mode: "actor" | "operation") => lacks(wanted, v.groups[mode].gap === "notProvided");
  if (q.operation && v.operation !== q.operation && !lacksField(q.operation, "operation")) return false;
  if (q.actor && !holds(v.actor, q.actor) && !lacksField(q.actor, "actor")) return false;
  // An event that does not say whether it only reads is kept for both values.
  if (q.mutatingOnly === true && v.readOnly === true) return false;
  if (q.mutatingOnly === false && v.readOnly === false) return false;
  return !q.errorsOnly || v.failed;
}

const CALLS: SearchedSource<CloudTrailValues> = {
  classes: ["sign-in", "api-activity", "user-change", "role-change"],
  has: new Set(["actor", "operation", "service", "region", "mutatingOnly", "errorsOnly"]),
  classOf: (v) => v.class,
  matches(v, q) {
    const lacksField = (wanted: string, mode: AggregationMode) => lacks(wanted, v.groups[mode].gap === "notProvided");
    if (!matchesAction(v, q)) return false;
    if (q.service && v.service !== q.service && !lacksField(q.service, "service")) return false;
    if (q.region && v.region !== q.region && !lacksField(q.region, "region")) return false;
    if (q.sourceIP && v.sourceIP !== q.sourceIP && !lacksField(q.sourceIP, "sourceIP")) return false;
    return !q.contains || holds(`${v.operation} ${v.actor} ${v.userAgent} ${v.sourceIP}`, q.contains);
  },
  toEvent: toCallEvent,
};

const DATA_ACCESS: SearchedSource<S3Values> = {
  classes: ["data-access"],
  has: new Set(["actor", "operation", "mutatingOnly", "errorsOnly"]),
  classOf: () => "data-access",
  matches: (v, q) =>
    matchesAction(v, q) &&
    (!q.sourceIP || isS3Source(v, q.sourceIP)) &&
    (!q.contains || holds(`${v.actor} ${v.operation} ${v.userAgent} ${v.source} ${v.bucket} ${v.key}`, q.contains)),
  toEvent: toDataAccessEvent,
};

const DNS_LOOKUPS: SearchedSource<DnsValues> = {
  classes: ["dns-lookup"],
  has: new Set(["region"]),
  classOf: () => "dns-lookup",
  matches: (v, q) =>
    (!q.region || v.region === q.region || lacks(q.region, v.groups.region.gap === "notProvided")) &&
    (!q.sourceIP || isDnsSource(v, q.sourceIP)) &&
    (!q.contains || holds(`${v.queryName} ${v.source} ${v.instance ?? ""}`, q.contains)),
  toEvent: toDnsLookupEvent,
};

const CONNECTIONS: SearchedSource<FlowValues> = {
  classes: ["network-connection"],
  has: new Set(),
  classOf: () => "network-connection",
  matches: (v, q) => (!q.sourceIP || isFlowEnd(v, q.sourceIP)) && (!q.contains || holds(flowText(v), q.contains)),
  toEvent: toConnectionEvent,
};

/** In the order in which events of the same moment are returned. */
export const SEARCHED = { cloudTrail: CALLS, s3Access: DATA_ACCESS, dns: DNS_LOOKUPS, flowLogs: CONNECTIONS };
export type SearchedName = keyof typeof SEARCHED;
const NAMES = Object.keys(SEARCHED) as SearchedName[];

export const isMatch = <V extends Grouped>(source: SearchedSource<V>, { time, values }: StoredRecord<V>, q: EventQuery, w: TimeWindow): boolean =>
  inWindow(time, w) && (!q.classes || q.classes.includes(source.classOf(values))) && source.matches(values, q);

/** What a query needs, except what every class has. A filter that changes nothing is not needed. */
function neededBy(q: EventQuery, mode?: AggregationMode): Set<Limited> {
  const texts = (["actor", "operation", "service", "region"] as const).filter((name) => q[name] || mode === name);
  return new Set<Limited>([...texts, ...(q.mutatingOnly !== undefined ? ["mutatingOnly" as const] : []), ...(q.errorsOnly ? ["errorsOnly" as const] : [])]);
}

/** Which sources a query searches, and which of the classes it asks for are left out. */
export function selectClasses(q: EventQuery, mode?: AggregationMode): Omit<ClassSelection, "sources"> & { sources: SearchedName[] } {
  const wanted: readonly EventClass[] = q.classes ?? EVENT_CLASSES;
  const needed = [...neededBy(q, mode)];
  const sources: SearchedName[] = [];
  const notSearched: ClassSelection["notSearched"] = [];
  for (const name of NAMES) {
    const { classes, has: supported } = SEARCHED[name];
    const asked = classes.filter((known) => wanted.includes(known));
    if (asked.length === 0) continue;
    const missing = needed.filter((need) => !(supported as ReadonlySet<Limited>).has(need));
    if (missing.length === 0) sources.push(name);
    else notSearched.push(...asked.map((left) => ({ class: left, lacks: missing })));
  }
  return { sources, notSearched };
}
