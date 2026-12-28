/** The words that stand for a value in an answer. A log can hold them too, so they prove nothing. */

/** The source did not supply the value. */
export const NOT_PROVIDED = "not provided by source";
/** The source supplied something that cannot be read as this value. */
export const NOT_READABLE = "not readable";

export type GapWords = typeof NOT_PROVIDED | typeof NOT_READABLE;
