/**
 * Reads one Sigma rule: which techniques its tags name, and which CloudTrail events it selects.
 *
 * A rule is a `Map` whose values are texts, lists and other maps, as sigma-files.ts reads it. Nothing
 * here reads files, packs or the catalog. README.md says which rules are supported.
 *
 * The condition is evaluated and not only searched for names, because a rule can exclude events.
 */

export interface SelectedEvent {
  /** The part of the event source before ".amazonaws.com", in lower case. */
  service: string;
  name: string;
  /** What the reviewer has to know about how the rule selects the event. */
  notes: string[];
}

/** The events that a rule selects by exact service and name, or why there are none. */
export type Selected = { events: SelectedEvent[] } | { reason: string };

const NOTES = {
  more: "The rule has conditions beyond the event name, so the event alone means less than the rule.",
  pairs: "The rule names several services and several events. Check that this service has this event.",
  inexact: "The rule also selects events that it does not name exactly.",
};

/** Brackets and `not` inside each other. */
const MAX_LEVELS = 50;
/** Ways to match a rule, parts of a condition, and events of a rule. Far above what a real rule has. */
const MAX_PARTS = 1000;
/** Work for one rule: the values, exclusions and characters that are looked at. A small rule can repeat its parts very often. */
const MAX_WORK = 100_000;
/** The longest text of a rule in a printed line. */
const MAX_SHOWN = 200;

/** Why a rule gives no events. */
class Skip extends Error {}
const notSupported = (what: string) => new Skip(`this kind of rule is not supported: ${what}`);
const notSigma = (what: string) => new Skip(`not a Sigma rule: ${what}`);

/** Exact values by their lower case, because Sigma compares without regard to it. */
type Values = Map<string, string>;
interface Limits {
  /** Nothing when any value is possible. */
  services?: Values;
  names?: Values;
}
/** One way to match a rule. */
interface Alternative extends Limits {
  /** Whether it has a condition beyond the service and the name. */
  more: boolean;
  /** What it rules out. A service and a name of one item are ruled out only together. */
  excluded: Limits[];
}

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : value === undefined ? [] : [value]);
const textOf = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

/** A text of a rule for a printed line, which it cannot make very long. */
export const shown = (text: string): string => (text.length > MAX_SHOWN ? `${text.slice(0, MAX_SHOWN)}…` : text);

/** The work for the rule that is being read. eventsOfRule() starts it again for each rule. */
let work = 0;
function spend(amount: number): void {
  work += amount;
  if (work > MAX_WORK) throw notSupported("its condition is too large");
}
const sizeOf = ({ services, names, excluded }: Alternative) => 1 + (services?.size ?? 0) + (names?.size ?? 0) + excluded.length;

/** The IDs of the techniques that the tags name, in capitals, each once. A tag of a tactic is none. */
export function techniqueTags(rule: Map<unknown, unknown>): string[] {
  const ids = listOf(rule.get("tags")).flatMap((tag) => /^attack\.(t\d.*)$/i.exec(textOf(tag))?.[1].toUpperCase() ?? []);
  return [...new Set(ids)];
}

// --- Selections -------------------------------------------------------------

const anyEvent = (): Alternative => ({ more: true, excluded: [] });

/** The exact form of a value of `eventSource` or `eventName`, or undefined for a pattern or anything else. */
const EXACT: Record<string, { key: "services" | "names"; read: (value: unknown) => string | undefined }> = {
  eventSource: { key: "services", read: (value) => /^([a-z0-9.-]+)\.amazonaws\.com$/i.exec(textOf(value))?.[1].toLowerCase() },
  eventName: { key: "names", read: (value) => /^[a-z0-9_.-]+$/i.exec(textOf(value))?.[0] },
};

function fieldAlternatives(field: unknown, value: unknown): Alternative[] {
  const [name, ...modifiers] = textOf(field).split("|");
  const exact = Object.hasOwn(EXACT, name) && modifiers.every((modifier) => modifier === "cased") ? EXACT[name] : undefined;
  if (!exact) return [anyEvent()];

  const values: Values = new Map();
  const others: Alternative[] = [];
  spend(listOf(value).length);
  for (const item of listOf(value)) {
    const read = exact.read(item);
    if (read === undefined) others.push(anyEvent());
    else if (!values.has(read.toLowerCase())) values.set(read.toLowerCase(), read);
  }
  if (values.size === 0) return others.length > 0 ? others : [anyEvent()];
  return [{ [exact.key]: values, more: false, excluded: [] }, ...others];
}

/** What both allow, or undefined when nothing is left. */
function common(a: Values | undefined, b: Values | undefined): Values | undefined | "nothing" {
  if (!a || !b) return a ?? b;
  const both = new Map([...a].filter(([key]) => b.has(key)));
  return both.size > 0 ? both : "nothing";
}

function both(left: Alternative[], right: Alternative[]): Alternative[] {
  if (left.length * right.length > MAX_PARTS) throw notSupported("its condition is too large");
  return left.flatMap((a) =>
    right.flatMap((b) => {
      spend(sizeOf(a) + sizeOf(b));
      const services = common(a.services, b.services);
      const names = common(a.names, b.names);
      if (services === "nothing" || names === "nothing") return [];
      return { ...(services && { services }), ...(names && { names }), more: a.more || b.more, excluded: [...a.excluded, ...b.excluded] };
    }),
  );
}

function either(parts: Alternative[][]): Alternative[] {
  const all = parts.flat();
  spend(all.length);
  if (all.length > MAX_PARTS) throw notSupported("its condition is too large");
  return all;
}

/** One named part of `detection`: a map, whose fields all have to match, or a list, of which one item has to. */
function selectionAlternatives(selection: unknown): Alternative[] {
  const items = listOf(selection);
  if (items.length === 0) return [anyEvent()];
  return either(
    items.map((item) => {
      // A keyword is searched in the whole record.
      if (!(item instanceof Map) || item.size === 0) return [anyEvent()];
      return [...item].map(([field, value]) => fieldAlternatives(field, value)).reduce(both);
    }),
  );
}

/** What is left when none of these match. */
function noneOf(alternatives: Alternative[]): Alternative[] {
  spend(alternatives.length);
  // With a further condition, the event can still match.
  const excluded = alternatives.filter(({ more }) => !more).map(({ services, names }) => ({ services, names }));
  return [{ more: alternatives.some(({ more }) => more), excluded }];
}

// --- The condition ----------------------------------------------------------

/** Whether a name fits a pattern with `*`. Takes no more time for many `*`, unlike a regular expression. */
function fits(name: string, pattern: string): boolean {
  const [first, ...rest] = pattern.split("*");
  if (rest.length === 0) return name === pattern;
  const last = rest.pop()!;
  if (!name.startsWith(first) || !name.endsWith(last) || name.length < first.length + last.length) return false;
  let from = first.length;
  for (const part of rest) {
    const at = name.indexOf(part, from);
    if (at === -1) return false;
    from = at + part.length;
  }
  return from <= name.length - last.length;
}

/**
 * Evaluates one condition, as its words and brackets. `negated` moves a `not` inwards to the selections: "not (a and b)" is
 * "(not a) or (not b)".
 */
function evaluate(tokens: string[], selections: Map<string, Alternative[]>): Alternative[] {
  let at = 0;
  const next = () => tokens[at]?.toLowerCase();
  const take = (word: string) => next() === word && ++at > 0;
  const unreadable = () => notSigma("its condition cannot be read");

  const selected = (name: string, negated: boolean) => (negated ? noneOf(selections.get(name)!) : selections.get(name)!);

  /** `1 of`, `any of` and `all of`, with a pattern or `them`. */
  function several(all: boolean, negated: boolean): Alternative[] {
    const pattern = tokens[at++];
    if (pattern === undefined || pattern === "(" || pattern === ")") throw unreadable();
    // Sigma leaves names with "_" at the start out of `them`.
    const them = pattern.toLowerCase() === "them";
    spend(selections.size * pattern.length);
    const names = [...selections.keys()].filter((name) => (them ? !name.startsWith("_") : fits(name, pattern)));
    if (names.length === 0) throw notSigma(`its condition names "${shown(pattern)}", which is not in detection`);
    if (names.length > MAX_PARTS) throw notSupported("its condition is too large");
    const parts = names.map((name) => selected(name, negated));
    return all !== negated ? parts.reduce(both) : either(parts);
  }

  function one(negated: boolean, level: number): Alternative[] {
    if (level > MAX_LEVELS) throw notSupported("its condition has too many levels");
    if (take("not")) return one(!negated, level + 1);
    if (take("(")) {
      const inner = any(negated, level + 1);
      if (!take(")")) throw unreadable();
      return inner;
    }
    const token = tokens[at++];
    if (token === undefined) throw unreadable();
    if (take("of")) {
      const word = token.toLowerCase();
      if (word === "all") return several(true, negated);
      if (word === "1" || word === "any") return several(false, negated);
      throw notSupported(`its condition has "${shown(token)} of"`);
    }
    if (selections.has(token)) return selected(token, negated);
    if (["and", "or", ")"].includes(token.toLowerCase())) throw unreadable();
    throw notSigma(`its condition names "${shown(token)}", which is not in detection`);
  }

  /** Parts that are joined with a word. When it is negated, "and" becomes "or" and the other way round. */
  function joined(word: "and" | "or", negated: boolean, part: () => Alternative[]): Alternative[] {
    const parts = [part()];
    while (take(word)) parts.push(part());
    return (word === "and") !== negated ? parts.reduce(both) : either(parts);
  }
  const any = (negated: boolean, level: number): Alternative[] =>
    joined("or", negated, () => joined("and", negated, () => one(negated, level)));

  const alternatives = any(false, 0);
  if (at < tokens.length) throw unreadable();
  return alternatives;
}

// --- The rule ---------------------------------------------------------------

const isExcluded = ({ excluded }: Alternative, service: string, name: string) =>
  excluded.some(({ services, names }) => (!services || services.has(service)) && (!names || names.has(name)));

function eventsOf(alternatives: Alternative[]): SelectedEvent[] {
  const selecting = new Map<string, { service: string; name: string; by: Alternative[] }>();
  let pairs = 0;
  for (const alternative of alternatives) {
    const { services, names } = alternative;
    if (!services || !names) continue;
    pairs += services.size * names.size;
    if (pairs > MAX_PARTS) throw notSupported("it names too many events");
    for (const service of services.keys()) {
      for (const [key, name] of names) {
        spend(1 + alternative.excluded.length);
        if (isExcluded(alternative, service, key)) continue;
        const event = selecting.get(`${service}:${key}`);
        if (event) event.by.push(alternative);
        else selecting.set(`${service}:${key}`, { service, name, by: [alternative] });
      }
    }
  }
  const inexact = alternatives.some(({ services, names }) => !services || !names);
  return [...selecting.values()].map(({ service, name, by }) => ({
    service,
    name,
    notes: [
      ...(by.every(({ more }) => more) ? [NOTES.more] : []),
      ...(by.every(({ services, names }) => services!.size > 1 && names!.size > 1) ? [NOTES.pairs] : []),
      ...(inexact ? [NOTES.inexact] : []),
    ],
  }));
}

function eventsOfRule(rule: Map<unknown, unknown>): SelectedEvent[] {
  work = 0;
  if (rule.has("correlation")) throw notSupported("it is a correlation");
  if (rule.has("filter")) throw notSupported("it is a filter for other rules");
  const detection = rule.get("detection");
  if (!(detection instanceof Map)) throw notSigma("it has no detection");
  const conditions = listOf(detection.get("condition")).map((condition) => textOf(condition).match(/[()|]|[^\s()|]+/g) ?? []);
  // A kind of rule that is not supported is the reason also when the rule is for another log.
  if (conditions.flat().some((token) => token === "|" || (token.toLowerCase() === "near" && !detection.has(token)))) {
    throw notSupported("its condition counts or combines events");
  }

  const logsource = rule.get("logsource");
  const log = (key: string) => (logsource instanceof Map ? textOf(logsource.get(key)).toLowerCase() : "");
  if (log("product") !== "aws" || log("service") !== "cloudtrail") throw new Skip("the rule is for another log than AWS CloudTrail");

  if (conditions.length === 0 || conditions.some((tokens) => tokens.length === 0)) throw notSigma("it has no condition");
  if (conditions.flat().length > MAX_PARTS) throw notSupported("its condition is too large");
  const selections = new Map<string, Alternative[]>();
  for (const [name, selection] of detection) {
    if (typeof name === "string" && name !== "condition" && name !== "timeframe") selections.set(name, selectionAlternatives(selection));
  }
  const events = eventsOf(either(conditions.map((tokens) => evaluate(tokens, selections))));
  if (events.length === 0) throw new Skip("no exact event name: the rule names no event exactly, together with its service");
  return events;
}

/** The events that a rule selects, each once, in the order of the ways to match it. */
export function selectedEvents(rule: Map<unknown, unknown>): Selected {
  try {
    return { events: eventsOfRule(rule) };
  } catch (error) {
    if (error instanceof Skip) return { reason: error.message };
    throw error;
  }
}
