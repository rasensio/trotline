/**
 * Reads docs/adding-a-source.md: the paths and scripts that it names, and the code of its steps. Only tests use this.
 *
 * `npm test` writes the code blocks of the guide to a temporary copy and runs them there. So review a change to
 * them as a change to code.
 */

import { posix } from "node:path";

export const GUIDE = "docs/adding-a-source.md";

export interface CodeBlock {
  language: string;
  code: string;
  /** The text between this block and what comes before it: a heading or another block. */
  before: string;
}

const FENCED = /^```(\w*)\n([\s\S]*?)^```$/gm;

export function codeBlocks(text: string): CodeBlock[] {
  const blocks: CodeBlock[] = [];
  let end = 0;
  for (const match of text.matchAll(FENCED)) {
    const [whole, language, code] = match;
    const before = text.slice(end, match.index);
    blocks.push({ language, code, before: before.slice(before.lastIndexOf("\n#") + 1) });
    end = match.index + whole.length;
  }
  return blocks;
}

/** What the reader creates has this in its path, or another spelling of it. */
const CREATED = "my-source";
/** A manifest always has this name, so it can be named without a folder. */
const FIXED_NAME = "bundle-manifest.json";
const ENDS_LIKE_A_FILE = /\.(?:ts|mjs|js|json|jsonl|md|sh|txt|yaml|yml|html)$/;

/** What the guide can name: whether a path is there, from the root, the top-level folders, and the scripts of package.json. */
export interface Project {
  exists(path: string): boolean;
  folders: string[];
  scripts: string[];
}

/** Code in the text and commands. The code of TypeScript and JSON blocks is not read: other checks compile and run it. */
const commandsAndCode = (text: string): string[] => [
  ...codeBlocks(text).filter(({ language }) => language === "bash").map(({ code }) => code),
  ...[...text.replace(FENCED, "").matchAll(/`([^`\n]+)`/g)].map(([, code]) => code),
];

/** Every path that the guide names and that has to be there, from the root. */
export function pathsIn(text: string, folders: string[]): string[] {
  const inCode = commandsAndCode(text)
    .flatMap((code) => code.match(/[\w./:@-]+/g) ?? [])
    .filter((word) => !word.includes("://"))
    .filter((word) => ENDS_LIKE_A_FILE.test(word) || folders.some((folder) => word.startsWith(`${folder}/`)));
  const inLinks = [...text.replace(FENCED, "").matchAll(/\]\(([^)\s]+)\)/g)]
    .map(([, target]) => target.split("#")[0])
    .filter((target) => target !== "" && !/^[a-z]+:/i.test(target))
    .map((target) => posix.join(posix.dirname(GUIDE), target));
  return [...new Set([...inCode, ...inLinks])].filter((path) => !path.includes(CREATED) && path !== FIXED_NAME);
}

export function scriptsIn(text: string): string[] {
  const names = commandsAndCode(text).flatMap((code) => [...code.matchAll(/\bnpm (?:run ([\w:-]+)|(start|test)\b)/g)].map(([, run, short]) => run ?? short));
  return [...new Set(names)];
}

/** One line for each path and script that the guide names and that does not exist. */
export function missingIn(text: string, { exists, folders, scripts }: Project): string[] {
  return [
    ...pathsIn(text, folders).filter((path) => !exists(path)).map((path) => `${path} does not exist`),
    ...scriptsIn(text).filter((name) => !scripts.includes(name)).map((name) => `npm run ${name} is not in package.json`),
  ];
}

// --- The steps, as a reader does them ------------------------------------------

/** The names of a source. Each takes the place of its placeholder in the guide. */
export interface Names {
  "my-source": string;
  mySource: string;
  MY_SOURCE: string;
  "My Product": string;
}

const named = (text: string, names: Names): string =>
  (Object.keys(names) as (keyof Names)[]).reduce((result, placeholder) => result.replaceAll(placeholder, names[placeholder]), text);

/** The file that a block belongs to: the one in its first line, else the last one named before it, else that of the block before. */
function withFile(blocks: CodeBlock[]): (CodeBlock & { file: string })[] {
  let file = "";
  return blocks.map((block) => {
    const inFirstLine = /^\/\/ (\S+)\n/.exec(block.code)?.[1];
    file = inFirstLine ?? [...block.before.matchAll(/`([\w./-]+\/[\w.-]+\.(?:ts|jsonl?|md))`/g)].at(-1)?.[1] ?? file;
    return { ...block, file };
  });
}

/** The files that the guide shows whole, by path. */
export function filesOf(text: string): Map<string, string> {
  const whole = withFile(codeBlocks(text)).filter(({ language, file }) => ["ts", "json"].includes(language) && file.includes(CREATED));
  for (const { file } of whole) {
    // The tests write these files, and none may land outside their copy. Found by code-review F1.
    if (posix.isAbsolute(file) || file.split(/[\\/]/).includes("..")) throw new Error(`The guide has a file outside the project: ${file}`);
  }
  return new Map(whole.map(({ file, code }) => [file, code]));
}

/** What the guide says to add to files that are there, in its order. */
export const additionsOf = (text: string): { file: string; code: string }[] =>
  withFile(codeBlocks(text)).filter(({ language, file }) => language === "ts" && !file.includes(CREATED)).map(({ file, code }) => ({ file, code: code.trimEnd() }));

/** Where each addition goes, in words of the code. The guide says it in words for people. */
const PLACES: [file: string, isThis: RegExp, place: RegExp, put: (code: string) => string][] = [
  ["tools/src/types.ts", /^"/, /(?<=SCOPED_SOURCES = \[[^\]]+)(?=\])/, (code) => `, ${code}`],
  ["tools/src/backends/sources.ts", /^import /, /\n(?=\nexport )/, (code) => `\n${code}\n`],
  ["tools/src/backends/sources.ts", /^ {2}\w+: \{/, /\n(?= {2}findings:)/, (code) => `\n${code}\n`],
  ["catalog/packs.ts", /^ {2}"/, /\n(?=\];)/, (code) => `\n${code}\n`],
  ["catalog/load.ts", /^\["/, /(?<=const SERVICES = new Map\(\[.+)(?=\]\);)/, (code) => `, ${code}`],
];

/** Registers a source with the lines of the guide. Fails when one has no place, or a place gets no line. */
export function register(text: string, names: Names, readFile: (path: string) => string, writeFile: (path: string, content: string) => void): void {
  const additions = additionsOf(text);
  if (additions.length !== PLACES.length) throw new Error(`The guide adds ${additions.length} times to a file that is there, and not ${PLACES.length} times`);
  for (const [file, isThis, place, put] of PLACES) {
    const found = additions.filter((addition) => addition.file === file && isThis.test(addition.code));
    if (found.length !== 1) throw new Error(`The guide has ${found.length} additions to ${file} like ${isThis}`);
    const before = readFile(file);
    if (!place.test(before)) throw new Error(`${file} has no place for a source: ${place}`);
    writeFile(file, before.replace(place, () => put(named(found[0].code, names))));
  }
}
