/**
 * Splits a report into passages: a table row, a list item, a heading or a paragraph.
 *
 * What a report says about a technique has to stand in one passage. See "How a technique is found"
 * in README.md. A report is untrusted, so each character is read a fixed number of times.
 */

import { currentId } from "../catalog/lookup.js";
import { plain } from "./obeyed.js";

export interface Passage {
  /** Without Markdown, in one line. */
  text: string;
  /** Current IDs, each once. */
  techniques: string[];
}

interface Block {
  kind: "row" | "item" | "heading" | "paragraph";
  lines: string[];
}

const QUOTE_SIGNS = /^(?:[ \t]*>)+ ?/;
const FENCE = /^(?:```|~~~)/;
/** A line below a heading, or between two parts. */
const RULE = /^(?:-{3,}|={3,}|\*{3,}|_{3,})$/;
const HEADING = /^#{1,6}\s/;
const LIST_SIGN = /^(?:(?:[-+*]|\d{1,9}[.)])\s|•)/;
/** The line below the header of a table without outer lines, such as `---|---`. */
const isTableRule = (line: string) => line.includes("|") && line.includes("-") && /^[-|:\s]+$/.test(line);

function blocksOf(report: string): Block[] {
  const blocks: Block[] = [];
  /** The item or paragraph that the next line can continue. */
  let open: Block | undefined;
  let afterEmptyLine = false;
  let inTable = false;
  const add = (kind: Block["kind"], line: string) => {
    const block = { kind, lines: [line] };
    blocks.push(block);
    open = kind === "item" || kind === "paragraph" ? block : undefined;
    inTable &&= kind === "row";
  };
  for (const written of report.split("\n")) {
    const inside = written.replace(QUOTE_SIGNS, "");
    const line = inside.trim();
    if (!line) {
      afterEmptyLine = true;
      inTable = false;
      if (open?.kind === "paragraph") open = undefined;
      continue;
    }
    const isIndented = /^\s/.test(inside);
    if (FENCE.test(line) || RULE.test(line)) {
      open = undefined;
      inTable = false;
    } else if (line.startsWith("|") || (inTable && line.includes("|"))) {
      add("row", line);
    } else if (isTableRule(line)) {
      // The line before it is the header, also when other text stands above that.
      if (open?.lines.at(-1)!.includes("|")) {
        const header = open.lines.pop()!;
        add("row", header);
      }
      open = undefined;
      inTable = true;
    } else if (HEADING.test(line)) {
      add("heading", line);
    } else if (LIST_SIGN.test(line)) {
      add("item", line);
    } else if (open && (!afterEmptyLine || isIndented)) {
      open.lines.push(line);
    } else {
      add("paragraph", line);
    }
    afterEmptyLine = false;
  }
  return blocks;
}

/** An ID such as T1078, T1078.004 or T1496.A007, and T1078/004 as in a link. Not a part of a longer word or number. */
const TECHNIQUE_ID = /(?<![\p{L}\p{N}_])T\d{4}(?:[./]A?\d{3})?(?![\p{L}\p{N}_]|[./]A?\d)/giu;

const techniquesIn = (text: string) => [...new Set((text.match(TECHNIQUE_ID) ?? []).map((id) => currentId(id.replace("/", "."))))];

/** A block without Markdown, in one line. */
const textOf = ({ lines }: Block) => plain(lines.join("\n")).replace(/\s+/g, " ").trim();

/** Every passage. A paragraph stays whole. */
export const passageTextsOf = (report: string): string[] => blocksOf(report).map(textOf);

/** The passages that name a technique. A paragraph that names more than one is read sentence by sentence. */
export function passagesOf(report: string): Passage[] {
  return blocksOf(report)
    .flatMap((block) => {
      const text = textOf(block);
      const whole = { text, techniques: techniquesIn(text) };
      if (block.kind !== "paragraph" || whole.techniques.length < 2) return whole;
      return text.split(/(?<=[.!?]) /).map((sentence) => ({ text: sentence, techniques: techniquesIn(sentence) }));
    })
    .filter(({ techniques }) => techniques.length > 0);
}
