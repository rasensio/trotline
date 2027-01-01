/**
 * How records are searched together: which classes of event each kind has, which filters these
 * classes have, and what each filter compares. A source holds one kind or several.
 *
 * A filter that a class does not have leaves the class out. To return its events would answer a
 * question that they say nothing about, and to leave them out silently would look like a quiet log.
 */

import { NOT_PROVIDED } from "../gap-words.js";
import { EVENT_CLASSES, KINDS, type EventClass, type Kind } from "../event-classes.js";
import { inWindow, type TimeWindow } from "../time-window.js";
import type { AggregationMode, ClassSelection, EventQuery, EvidenceSource } from "../types.js";
import type { CallValues, ConnectionValues, DataAccessValues, DnsLookupValues, KindValues } from "./filter-values.js";
import type { StoredRecord } from "./records.js";

/**
 * Whether a filter with the words for a gap finds this record, because the source did not
 * supply the field. So the key of a group can be used as a filter. A record that holds the
 * words as a real value is found by the filter itself, so nobody can hide behind them.
 */
export const lacks = (wanted: string, isNotProvided: boolean): boolean => wanted === NOT_PROVIDED && isNotProvided;

// --- What a filter compares, where the tool for one class compares the same ---

export const isDnsSource = (v: DnsLookupValues, wanted: string): boolean =>
  v.source === wanted || v.instance === wanted || lacks(wanted, v.sourceNotProvided);

/** Either end of the connection. */
export const isFlowEnd = (v: ConnectionValues, wanted: string): boolean =>
  v.source === wanted || v.target === wanted || lacks(wanted, v.addressNotProvided);

/** A missing port is searched as the text "null". */
export const flowText = (v: ConnectionValues): string => `${v.source} ${v.target} ${v.targetPort}`;

export const isS3Source = (v: DataAccessValues, wanted: string): boolean => v.source === wanted || lacks(wanted, v.sourceNotProvided);

// --- The kinds ---

/** What a class can be missing: a filter, or the field to group by. */
type Limited = "actor" | "operation" | "service" | "region" | "mutatingOnly" | "errorsOnly";
/** Findings are not in a search over the classes of events. */
type SearchedKind = Exclude<Kind, "findings">;

interface SearchedClasses {
  classes: readonly EventClass[];
  /** Which of these the classes have. The others leave the kind out. */
  has: readonly Limited[];
}

const SEARCHED: Record<SearchedKind, SearchedClasses> = {
  calls: {
    classes: ["sign-in", "api-activity", "user-change", "role-change"],
    has: ["actor", "operation", "service", "region", "mutatingOnly", "errorsOnly"],
  },
  dataAccess: { classes: ["data-access"], has: ["actor", "operation", "mutatingOnly", "errorsOnly"] },
  dnsLookups: { classes: ["dns-lookup"], has: ["region"] },
  connections: { classes: ["network-connection"], has: [] },
};

const holds = (text: string, part: string): boolean => text.toLowerCase().includes(part.toLowerCase());

/** The filters on who did what, for the kinds that say it. */
function matchesAction(v: CallValues | DataAccessValues, q: EventQuery): boolean {
  const lacksField = (wanted: string, mode: "actor" | "operation") => lacks(wanted, v.groups[mode].gap === "notProvided");
  if (q.operation && v.operation !== q.operation && !lacksField(q.operation, "operation")) return false;
  if (q.actor && !holds(v.actor, q.actor) && !lacksField(q.actor, "actor")) return false;
  // An event that does not say whether it only reads is kept for both values.
  if (q.mutatingOnly === true && v.readOnly === true) return false;
  if (q.mutatingOnly === false && v.readOnly === false) return false;
  return !q.errorsOnly || v.failed;
}

function matchesCall(v: CallValues, q: EventQuery): boolean {
  const lacksField = (wanted: string, mode: AggregationMode) => lacks(wanted, v.groups[mode].gap === "notProvided");
  if (!matchesAction(v, q)) return false;
  if (q.service && v.service !== q.service && !lacksField(q.service, "service")) return false;
  if (q.region && v.region !== q.region && !lacksField(q.region, "region")) return false;
  if (q.sourceIP && v.sourceIP !== q.sourceIP && !lacksField(q.sourceIP, "sourceIP")) return false;
  return !q.contains || holds(`${v.operation} ${v.actor} ${v.userAgent} ${v.sourceIP}`, q.contains);
}

const matchesDataAccess = (v: DataAccessValues, q: EventQuery): boolean =>
  matchesAction(v, q) &&
  (!q.sourceIP || isS3Source(v, q.sourceIP)) &&
  (!q.contains || holds(`${v.actor} ${v.operation} ${v.userAgent} ${v.source} ${v.bucket} ${v.key}`, q.contains));

const matchesDnsLookup = (v: DnsLookupValues, q: EventQuery): boolean =>
  (!q.region || v.region === q.region || lacks(q.region, v.groups.region.gap === "notProvided")) &&
  (!q.sourceIP || isDnsSource(v, q.sourceIP)) &&
  (!q.contains || holds(`${v.queryName} ${v.source} ${v.instance ?? ""}`, q.contains));

const matchesConnection = (v: ConnectionValues, q: EventQuery): boolean =>
  (!q.sourceIP || isFlowEnd(v, q.sourceIP)) && (!q.contains || holds(flowText(v), q.contains));

/** The class of an event. A finding has none. */
export function classOf(v: Exclude<KindValues, { kind: "findings" }>): EventClass {
  return v.kind === "calls" ? v.class : SEARCHED[v.kind].classes[0];
}

/** The filters that the kind has, without the times, the class and the kind. */
function matches(v: KindValues, q: EventQuery): boolean {
  switch (v.kind) {
    case "calls":
      return matchesCall(v, q);
    case "dataAccess":
      return matchesDataAccess(v, q);
    case "dnsLookups":
      return matchesDnsLookup(v, q);
    case "connections":
      return matchesConnection(v, q);
    case "findings":
      return false;
  }
}

/** `kinds` are those that the query covers. A source can hold others too. */
export const isMatch = ({ time, values }: StoredRecord, q: EventQuery, w: TimeWindow, kinds: ReadonlySet<Kind>): boolean =>
  kinds.has(values.kind) &&
  values.kind !== "findings" &&
  inWindow(time, w) &&
  (!q.classes || q.classes.includes(classOf(values))) &&
  matches(values, q);

/** What a query needs, except what every class has. A filter that changes nothing is not needed. */
function neededBy(q: EventQuery, mode?: AggregationMode): Set<Limited> {
  const texts = (["actor", "operation", "service", "region"] as const).filter((name) => q[name] || mode === name);
  return new Set<Limited>([...texts, ...(q.mutatingOnly !== undefined ? ["mutatingOnly" as const] : []), ...(q.errorsOnly ? ["errorsOnly" as const] : [])]);
}

/** A source, with the kinds of event that it can hold. */
export interface Holder {
  name: EvidenceSource;
  kinds: readonly Kind[];
}

/** Which of these sources a query searches, in their order, for which kinds, and which of the classes it asks for are left out. */
export function selectClasses(holders: readonly Holder[], q: EventQuery, mode?: AggregationMode): ClassSelection & { kinds: ReadonlySet<Kind> } {
  const wanted: readonly EventClass[] = q.classes ?? EVENT_CLASSES;
  const needed = [...neededBy(q, mode)];
  const kinds = new Set<Kind>();
  const notSearched: ClassSelection["notSearched"] = [];
  for (const kind of KINDS) {
    if (kind === "findings" || !holders.some((holder) => holder.kinds.includes(kind))) continue;
    const { classes, has } = SEARCHED[kind];
    const asked = classes.filter((known) => wanted.includes(known));
    if (asked.length === 0) continue;
    const missing = needed.filter((need) => !has.includes(need));
    if (missing.length === 0) kinds.add(kind);
    else notSearched.push(...asked.map((left) => ({ class: left, lacks: missing })));
  }
  return { sources: holders.filter((holder) => holder.kinds.some((kind) => kinds.has(kind))).map(({ name }) => name), notSearched, kinds };
}
