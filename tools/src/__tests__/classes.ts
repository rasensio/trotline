import type { EventClass } from "../event-classes.js";

/** The classes that CloudTrail holds. With them, a search reads this log only. */
export const CALLS: EventClass[] = ["sign-in", "api-activity", "user-change", "role-change"];
