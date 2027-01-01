/** Reads docs/adding-a-source.md: its code, and the paths and scripts that it names. Only tests use this. */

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
