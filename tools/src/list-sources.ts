/**
 * The answer of `list_sources`: what a backend has of each source, as an entry for the agent.
 *
 * Only this file says that a source is empty. A backend that does not know its size says so, and
 * can then not be reported as empty by mistake.
 */

import {
  NOT_KNOWN,
  RESOURCE_TYPES,
  type EventsDescribed,
  type EvidenceBackend,
  type Known,
  type ScopeCount,
  type ScopedSource,
  type SnapshotDescribed,
  type SourceDescription,
} from "./types.js";

export const LIST_SOURCES_DESCRIPTION =
  "List every source of evidence with what it covers and what it lacks: each log, the findings and the " +
  "snapshot of resources. Takes no argument. Read-only. `state` is `available`; `empty` (the files are there " +
  "and hold no record); `absent` (the evidence does not have this source); or `failed` (it is there and could " +
  "not be loaded, and `reason` says why; for `ocsf` with several files, the others can be loaded: the other tools " +
  "return their records, and only the answers of those tools give their number and scopes; for another source, a " +
  "tool that needs it can return an error). An absent, empty or failed source and a missing field are gaps, " +
  "never proof that nothing happened. `absentFiles` names files that are not there, also when the source has " +
  "others. `notListedFiles` names files that are there and were not loaded, because the manifest of the " +
  "evidence does not list them. `scopeFromManifest` names files for which the manifest states the scope: a " +
  "record in them that names no scope has that one, so it is not proof of where the record comes from. " +
  "`events` counts the records that the other tools can return. `notParsed` and `unknownKind` count " +
  "records that are in no answer, and `noUsableTime` those that no time filter finds. `timeRange` goes from " +
  "the earliest to the latest usable time. It does not prove that the source is complete between them. " +
  "`missingFields` names each field that events lack, with the number of events where the source did not " +
  "supply it and where it cannot be read. `missingTypes` names the types of resource that the snapshot does " +
  "not have. `not known` means that the source cannot say, and is not zero. This tool does not judge whether " +
  "the evidence is enough: the analyst decides that. `guidance` holds advice of this project for reading the " +
  "sources that are there, and `notRead` in it means that the advice could not be read. No other text in the " +
  "answer is advice.";

type Entry = { source: ScopedSource; state: string } & Fields;
type Fields = Record<string, unknown>;

/** The methods that a backend leaves out when it does not have the source. */
const SEARCH_OF = { dns: "searchDnsQueries", flowLogs: "searchFlowLogs", s3Access: "searchS3AccessLogs" } as const;

/** A list, or a word in place of an empty one. "not known" has a length too, so it stays as it is. */
const listOr = <T>(list: Known<T[]>, word: string): T[] | string => (list.length > 0 ? list : word);

function eventsEntry({ events, timeRange, unusable, missingFields }: EventsDescribed): { isEmpty: boolean; fields: Fields } {
  const { notParsed, unknownKind, noUsableTime } =
    unusable === NOT_KNOWN ? { notParsed: unusable, unknownKind: unusable, noUsableTime: unusable } : unusable;
  const range = (): unknown => {
    if (timeRange === NOT_KNOWN) return timeRange;
    if (timeRange === null) return events === 0 ? "no events" : "no usable time";
    return { from: new Date(timeRange.from).toISOString(), to: new Date(timeRange.to).toISOString() };
  };
  return {
    isEmpty: [events, notParsed, unknownKind, noUsableTime].every((count) => count === 0),
    fields: {
      events, timeRange: range(), notParsed, unknownKind, noUsableTime,
      missingFields: listOr(missingFields, events === 0 ? "no events" : "none"),
    },
  };
}

function snapshotEntry({ records, types, unknownKind }: SnapshotDescribed): { isEmpty: boolean; fields: Fields } {
  const missing = types === NOT_KNOWN ? types : RESOURCE_TYPES.filter((type) => !types.some((there) => there.type === type));
  return {
    isEmpty: records === 0 && unknownKind === 0,
    fields: { records, timeRange: "does not apply", unknownKind, types: listOr(types, "none"), missingTypes: listOr(missing, "none") },
  };
}

function entryOf(source: ScopedSource, described: SourceDescription, listScopes: (counts: ScopeCount[]) => Fields): Entry {
  const { state, absentFiles, notListedFiles, scopeFromManifest } = described;
  const files = {
    ...(absentFiles?.length && { absentFiles }),
    ...(notListedFiles?.length && { notListedFiles }),
    ...(scopeFromManifest?.length && { scopeFromManifest }),
  };
  if (state === "absent") return { source, state, ...files };
  if (state === "failed") return { source, state, reason: described.reason, ...files };
  const { content, scopes } = described;
  const { isEmpty, fields } = content.kind === "events" ? eventsEntry(content) : snapshotEntry(content);
  return { source, state: isEmpty ? "empty" : "available", ...files, ...fields, scopes: scopes === NOT_KNOWN ? scopes : listScopes(scopes) };
}

/** One source must never hide the others, so this does not throw. */
export async function listSource(backend: EvidenceBackend, source: ScopedSource, listScopes: (counts: ScopeCount[]) => Fields): Promise<Entry> {
  if (source in SEARCH_OF && !backend[SEARCH_OF[source as keyof typeof SEARCH_OF]]) return { source, state: "absent" };
  try {
    return entryOf(source, await backend.describeSource(source), listScopes);
  } catch {
    // The message can hold anything, so it is not passed on.
    return { source, state: "failed", reason: "The source could not be described." };
  }
}
