/**
 * The severity levels of OCSF, in words.
 *
 * A source keeps its own score beside the level, so that vendors can be compared and the
 * original can still be checked.
 */

/** The official names, by `severity_id`. */
export const SEVERITY_NAMES = { 0: "Unknown", 1: "Informational", 2: "Low", 3: "Medium", 4: "High", 5: "Critical", 6: "Fatal" } as const;
export type SeverityLevel = keyof typeof SEVERITY_NAMES;
export type SeverityName = (typeof SEVERITY_NAMES)[SeverityLevel];

/** What `minSeverity` accepts, lowest first. Unknown is no level that others can be above. */
export const SEVERITY_FILTER = ["Informational", "Low", "Medium", "High", "Critical", "Fatal"] as const;
export type SeverityFilter = (typeof SEVERITY_FILTER)[number];

export const levelOf = (name: SeverityFilter): number => SEVERITY_FILTER.indexOf(name) + 1;
