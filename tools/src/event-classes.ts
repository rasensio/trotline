/** The kinds of event that one search covers. Findings are alerts about events, and have a tool of their own. */
export const EVENT_CLASSES = [
  "sign-in",
  "api-activity",
  "user-change",
  "role-change",
  "data-access",
  "dns-lookup",
  "network-connection",
] as const;
export type EventClass = (typeof EVENT_CLASSES)[number];

/**
 * What is searched in the same way, and is returned with the same fields. A source holds one kind or
 * several. In the order in which events of the same moment are returned.
 */
export const KINDS = ["calls", "dataAccess", "dnsLookups", "connections", "findings"] as const;
export type Kind = (typeof KINDS)[number];
