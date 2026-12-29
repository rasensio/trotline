/**
 * Says why evidence could not be loaded, in words that are safe to return.
 *
 * A message of Node.js holds the full path, and that of a parser quotes the file. So a reason is
 * either a text that this code writes, or the name of the file with the code of the error.
 */

/** Its message is written by this code: it names a file without its folder, and quotes nothing from it. */
export class EvidenceError extends Error {}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** The code of a Node.js error, such as "EACCES". */
export function codeOf(error: unknown): string | undefined {
  const code = error instanceof Error ? (error as NodeJS.ErrnoException).code : undefined;
  return typeof code === "string" && /^[A-Z][A-Z0-9_]*$/.test(code) ? code : undefined;
}

/** Any error of one file. Its message is that of the first error, which can hold the path: use `reasonOf`. */
export class FileError extends Error {
  /** `file` is the name without the folder. */
  constructor(
    readonly file: string,
    readonly first: unknown,
  ) {
    super(messageOf(first));
  }
}

export function reasonOf(error: unknown): string {
  if (error instanceof EvidenceError) return error.message;
  if (!(error instanceof FileError)) return "The source could not be loaded.";
  if (error.first instanceof EvidenceError) return error.first.message;
  const code = codeOf(error.first);
  return `${error.file} could not be opened or read${code ? ` (${code})` : ""}.`;
}
