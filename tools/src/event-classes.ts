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
