/** Reads what only the text of a JSON document shows, and parsing loses. The text must be valid JSON. */

/**
 * The top-level fields in which an object has the same name twice. Parsing keeps only the last
 * value of such a name, so the others can be seen only in the text. The text must be valid JSON.
 */
export function repeatedIn(json: string): Set<string> {
  const repeated = new Set<string>();
  /** The names so far of each object that is open. A list has none. */
  const open: (Set<string> | undefined)[] = [];
  let field = "";
  let nameIsNext = false;
  for (let i = 0; i < json.length; i++) {
    const c = json[i];
    if (c === "{" || c === "[") {
      nameIsNext = c === "{";
      open.push(nameIsNext ? new Set() : undefined);
    } else if (c === "}" || c === "]") open.pop();
    else if (c === ",") nameIsNext = open.at(-1) !== undefined;
    else if (c === '"') {
      const start = i;
      for (i++; json[i] !== '"'; i++) if (json[i] === "\\") i++;
      if (!nameIsNext) continue;
      nameIsNext = false;
      const name = JSON.parse(json.slice(start, i + 1)) as string;
      if (open.length === 1) field = name;
      const names = open.at(-1)!;
      if (names.has(name)) repeated.add(field);
      names.add(name);
    }
  }
  return repeated;
}

/**
 * The text of each item of a JSON list. Writing a parsed item again would change large numbers
 * and drop repeated names. The text must be a valid JSON list, so only strings and brackets
 * matter here.
 */
export function itemTexts(list: string): string[] {
  const items: string[] = [];
  let depth = 0;
  let start = 0;
  let inString = false;
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "[" || c === "{") {
      if (++depth === 1) start = i + 1;
    } else if (c === "]" || c === "}") {
      if (--depth === 0) items.push(list.slice(start, i).trim());
    } else if (c === "," && depth === 1) {
      items.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  // Only an empty list has an item without text.
  return items.filter((item) => item !== "");
}
