/** Leaves out the file that macOS puts into folders. Only tests use this. */

import { basename } from "node:path";

/** The paths without the file that the file browser of macOS leaves in folders. Every other file stays, hidden ones too. */
export function withoutStrayFiles(paths: string[]): string[] {
  return paths.filter((path) => basename(path) !== ".DS_Store");
}
