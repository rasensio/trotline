/** The manual names the sources outside AWS as evidence that works today (20270101-okta-in-the-manual). */

import { describe, expect, it } from "vitest";
import { SOURCES } from "../backends/sources.js";
import { read } from "./imports.js";

const AC = "20270101-okta-in-the-manual/AC-7";
const MANUAL = read("docs/product/manual.html");
const REGISTERED = Object.keys(SOURCES);

/** The sources outside AWS that the manual has to name, by the name the server registers. */
const OUTSIDE_AWS = { okta: "Okta System Log", ocsf: "OCSF" };

const ROW = /<tr><td[^>]*><b>Evidence<\/b><\/td>.*?<\/tr>/s;
/** The label has the version after "Today", which changes with a release. */
const TODAY = /<td data-l="Today[^"]*">(.*?)<\/td>/s;

/** What is wrong with the statement about today's evidence. Empty when nothing is. */
function missing(manual: string, registered: string[]): string[] {
  const cell = TODAY.exec(ROW.exec(manual)?.[0] ?? "")?.[1];
  if (cell === undefined) return ['The manual has no row "Evidence" with a cell for today'];
  const text = cell.replace(/<[^>]*>/g, "").replace(/\s+/g, " ");
  return Object.entries(OUTSIDE_AWS).flatMap(([source, name]) => [
    ...(text.includes(name) ? [] : [`The manual does not name ${name} as evidence that works today`]),
    ...(registered.includes(source) ? [] : [`The server has no source ${source}`]),
  ]);
}

describe("the evidence that works today, in the manual", () => {
  it(`names the sources outside AWS, and the server has them (${AC})`, () => {
    expect(missing(MANUAL, REGISTERED)).toEqual([]);
  });

  it.each(Object.values(OUTSIDE_AWS))(`is wrong without %s, also when the rest of the page names it (${AC})`, (name) => {
    const manual = MANUAL.replace(ROW, (row) => row.replace(TODAY, (cell) => cell.replaceAll(name, "")));
    // Not `toContain`, which would print the whole page.
    expect(manual.includes(name)).toBe(true);
    expect(missing(manual, REGISTERED)).toEqual([`The manual does not name ${name} as evidence that works today`]);
  });

  it.each([
    ["row", ROW],
    ["cell", TODAY],
  ])(`is wrong without the %s (${AC})`, (_, part) => {
    expect(missing(MANUAL.replace(part, ""), REGISTERED)).toEqual(['The manual has no row "Evidence" with a cell for today']);
  });

  it.each(Object.keys(OUTSIDE_AWS))(`is wrong when the server has no source %s (${AC})`, (source) => {
    expect(missing(MANUAL, REGISTERED.filter((name) => name !== source))).toEqual([`The server has no source ${source}`]);
  });
});

describe("the menu of the manual", () => {
  it("leads to every section, in the order of the page (20270101-okta-in-the-manual/AC-8)", () => {
    const menu = /<nav[^>]*>.*?<\/nav>/s.exec(MANUAL)?.[0] ?? "";
    const links = [...menu.matchAll(/href="#([^"]*)"/g)].map((match) => match[1]);
    const sections = [...MANUAL.matchAll(/<section[^>]*\sid="([^"]*)"/g)].map((match) => match[1]);
    expect(sections.length).toBeGreaterThan(0);
    expect(links).toEqual(sections);
  });
});
