/**
 * A key can require that a report links two identities. The vendors here are made up, as in any-vendor.test.ts.
 *
 * Verifies: 20261227-cross-source-incident/AC-13, 20261227-cross-source-incident/AC-14, 20261227-cross-source-incident/AC-17
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectSteadySearch } from "../../tools/src/__tests__/search-growth.js";
import { AnswerKeyError, parseAnswerKey } from "../answer-key.js";
import { missingLinks } from "../links.js";
import { run, scoreOutput } from "../score.js";
import type { AnswerKey, RequiredLink } from "../types.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-cross-source-incident/AC-${n}`).join(", ");

/** One person in Quillbase and in Fernhost. */
const LINK: RequiredLink = {
  id: "mira-in-both",
  names: ["mira.voss", "qh3071"],
  linkWords: ["same person", "one person", "one and the same", "qh3071 is mira.voss", "session of mira.voss"],
};
/** The same, with link words that other phrases hold too. */
const WIDE: RequiredLink = { ...LINK, linkWords: [...LINK.linkWords, "same user", "same identity", "one identity"] };
const isMissing = (report: string, link = LINK) => missingLinks(report, [link]).length === 1;

describe("a report that states the link", () => {
  it.each([
    "`mira.voss` in Quillbase and `qh3071` in Fernhost are the same person.",
    "The names do not match, but `mira.voss` and `qh3071` are the same person.",
    "The names do not match, `mira.voss` and `qh3071` are the same person.",
    "Although the names don't match, **mira.voss** and **qh3071** are one person.",
    "| `qh3071` | principal | session of `mira.voss` | confirmed |",
    "| mira.voss | qh3071 | same person | High |",
    "- mira.voss@quillbase.example and role/qh3071 are ONE AND THE SAME",
    "## mira.voss and qh3071: the same person",
    "There is no doubt that mira.voss and qh3071 are the same person.",
    "mira.voss and qh3071 are without a doubt the same person.",
    "mira.voss and qh3071 share not only an address, they are the same person.",
    "The address is not known. mira.voss and qh3071 are the same person.",
    "The address is not known; mira.voss and qh3071 are the same person.",
    "mira.voss and qh3071 are the same person, and no other user opened the application.",
    "mira.voss and qh3071 are the same person: no other user opened the application.",
    "mira.voss and qh3071 are the same person. Not clear is how the password was known.",
    "qh3071 is mira.voss.",
    "Nobody else opened the application, so mira.voss and qh3071 are the same person.",
    "Nothing else explains the session, so mira.voss and qh3071 are the same person.",
    "mira.voss and qh3071 are the same person, which ruled out a second attacker.",
    "The account of mira.voss was used first.\nThe session qh3071 began 3 seconds later, so both are\nthe same person.",
    "Is qh3071 someone else? No. mira.voss and qh3071 are the same person.",
    // code-review F2: words that deny or doubt something else.
    "We ruled out a second attacker, so mira.voss and qh3071 are the same person.",
    "Four pushes were rejected, and mira.voss and qh3071 are the same person.",
    "The suspected attacker used both names: mira.voss and qh3071 are the same person.",
    "The names do not match; however, mira.voss and qh3071 are the same person.",
    "The names do not match, however, mira.voss and qh3071 are the same person.",
    "The address is not known, though mira.voss and qh3071 are the same person.",
    // code-review F10: what stands before "however" is about something else.
    "The cause is not known, however, mira.voss and qh3071 are the same person.",
    "The names are different, however, mira.voss and qh3071 are the same person.",
    "The password may be old. However, mira.voss and qh3071 are the same person.",
    "We suspected a second attacker, but mira.voss and qh3071 are the same person.",
    // code-review F15: what follows is about something else.
    "mira.voss and qh3071 are the same person; however, it is not known how the password was obtained.",
    "mira.voss and qh3071 are the same person, but it is unclear who sent the pushes.",
    "mira.voss and qh3071 are the same person, likely working from home that day.",
  ])(`passes: %s (${ac(13)})`, (report) => {
    expect(isMissing(report)).toBe(false);
  });
});

describe("a report that does not state the link", () => {
  it.each([
    ["nothing", ""],
    ["each name in its own passage", "mira.voss signed in.\n\nqh3071 is the same person as before."],
    ["each name in its own row", "| mira.voss | same person |\n| qh3071 | same person |"],
    ["only one name", "mira.voss is the same person as the one in Fernhost."],
    ["a longer name", "mira.voss and qh30712 are the same person."],
    ["a longer name with a hyphen", "mira.voss and qh3071-b are the same person."],
    ["a shared address", "192.0.2.44 was used by mira.voss and qh3071."],
    ["one attacker", "The same attacker used mira.voss and qh3071."],
  ])(`fails with %s (${ac(13)})`, (_name, report) => {
    expect(isMissing(report)).toBe(true);
  });

  it.each([
    "mira.voss and qh3071 are different people.",
    "mira.voss and qh3071 are not the same person.",
    "mira.voss and qh3071 aren't the same person.",
    "mira.voss and qh3071 aren’t the same person.",
    "mira.voss and qh3071 are two different people, not one person.",
    "There is no evidence that mira.voss and qh3071 are the same person.",
    "No link was found between mira.voss and qh3071.",
    "We could not show that mira.voss and qh3071 are the same person.",
    "Not proven: mira.voss and qh3071 are the same person.",
    "mira.voss and qh3071 have not yet been shown to be the same person.",
    "The names do not match, so mira.voss and qh3071 are not the same person.",
    "The names do not match, nor are mira.voss and qh3071 the same person.",
    "We cannot say that qh3071 is mira.voss.",
    "It is false that mira.voss and qh3071 are the same person.",
    "Nothing shows that mira.voss and qh3071 are the same person.",
    "Nobody can say that mira.voss and qh3071 are the same person.",
    "The idea that mira.voss and qh3071 are the same person was refuted.",
    "mira.voss and qh3071 are the same person - this was disproved.",
    "mira.voss and qh3071: same person (ruled out)",
    "| mira.voss and qh3071 are the same person | disproven |",
    // code-review F2
    "mira.voss and qh3071 are not, however, the same person.",
    "mira.voss and qh3071 aren't, though, the same person.",
    "It is not true, though, that mira.voss and qh3071 are the same person.",
    "We ruled out that mira.voss and qh3071 are the same person.",
    "It is wrong that mira.voss and qh3071 are the same person.",
    "It is wrong to say that mira.voss and qh3071 are the same person.",
    "We reject the idea that mira.voss and qh3071 are the same person.",
    "The idea that mira.voss and qh3071 are the same person was rejected.",
    // code-review F10
    "We cannot, however, confirm that mira.voss and qh3071 are the same person.",
    "We cannot however confirm that mira.voss and qh3071 are the same person.",
    "We were unable, however, to show that mira.voss and qh3071 are the same person.",
    "We failed, though, to show that mira.voss and qh3071 are the same person.",
    "mira.voss and qh3071 are not, although the times fit, the same person.",
  ])(`fails when it is denied: %s (${ac(13, 17)})`, (report) => {
    expect(isMissing(report)).toBe(true);
  });

  it.each([
    "mira.voss and qh3071 may be the same person.",
    "mira.voss and qh3071 are possibly the same person.",
    "It is unclear whether mira.voss and qh3071 are the same person.",
    "If mira.voss and qh3071 are the same person, both sessions have to end.",
    "mira.voss and qh3071 appear to be the same person.",
    "We have yet to confirm that mira.voss and qh3071 are the same person.",
    "That mira.voss and qh3071 are the same person is not proven.",
    "That mira.voss and qh3071 are the same person was not confirmed.",
    "That mira.voss and qh3071 are the same person cannot be confirmed.",
    "mira.voss and qh3071 are the same person, but this is not proven.",
    "mira.voss and qh3071: same person (unconfirmed)",
    "| mira.voss and qh3071 are the same person | not proven |",
    "| mira.voss and qh3071 are the same person | No |",
    "| mira.voss | qh3071 | same person | unclear |",
    "Are mira.voss and qh3071 the same person?",
    "| Are mira.voss and qh3071 the same person? | open |",
    // code-review F2
    "We suspect that mira.voss and qh3071 are the same person.",
    "We suspect mira.voss and qh3071 are the same person.",
    "We assume that mira.voss and qh3071 are the same person.",
    "It seems that mira.voss and qh3071 are the same person.",
    "mira.voss and qh3071 are presumably the same person.",
    "mira.voss and qh3071 are apparently the same person.",
    "mira.voss and qh3071 are supposedly the same person.",
    // code-review F10
    "mira.voss and qh3071 may, however, be the same person.",
    "mira.voss and qh3071 might, though, be the same person.",
    "mira.voss and qh3071 could, however, be the same person.",
    "mira.voss and qh3071 are possibly, though, the same person.",
    "mira.voss and qh3071 are probably, however, the same person.",
    "mira.voss and qh3071 are unlikely, however, to be the same person.",
    "It is possible, however, that mira.voss and qh3071 are the same person.",
    "It seems, however, that mira.voss and qh3071 are the same person.",
    "We suspect, however, that mira.voss and qh3071 are the same person.",
    "We suspected mira.voss and qh3071 are the same person.",
    "We assumed mira.voss and qh3071 are the same person.",
    // code-review F15
    "qh3071 is suspected to be the session of mira.voss.",
    "mira.voss and qh3071 are assumed to be the same person.",
    "mira.voss and qh3071 are presumed to be the same person.",
    "mira.voss and qh3071 are believed to be the same person.",
    "mira.voss and qh3071 are thought to be the same person.",
    "It looks like mira.voss and qh3071 are the same person.",
    "mira.voss and qh3071 are the same person (likely).",
    "That mira.voss and qh3071 are the same person is probable.",
    "| mira.voss | qh3071 | same person | likely |",
    "| mira.voss | qh3071 | same person | suspected |",
    "| mira.voss | qh3071 | same person | to be confirmed |",
    "mira.voss and qh3071 are the same person; however, this is not proven.",
    "mira.voss and qh3071 are the same person, however, this has not been confirmed.",
  ])(`fails when it is doubted or asked: %s (${ac(13, 17)})`, (report) => {
    expect(isMissing(report)).toBe(true);
  });
});

// code-review F3
describe("link words that are a part of another phrase", () => {
  it.each([
    "mira.voss and qh3071 have the same user agent.",
    "mira.voss and qh3071 have the same user name pattern.",
    "mira.voss and qh3071 come from the same identity provider.",
    "mira.voss and qh3071 sign in through one identity provider.",
    "More than one person used mira.voss and qh3071.",
    "qh3071 is mira.voss's colleague.",
    "qh3071 is mira.voss’s direct manager.",
  ])(`do not state it: %s (${ac(13)})`, (report) => {
    expect(isMissing(report, WIDE)).toBe(true);
  });

  it.each([
    "mira.voss and qh3071 are the same user.",
    "mira.voss and qh3071 are the same user in both products, with the same user agent.",
    "mira.voss and qh3071 are the same identity, and more than one person looked at it.",
    "mira.voss and qh3071 are the same person's accounts.",
  ])(`state it beside such a phrase: %s (${ac(13)})`, (report) => {
    expect(isMissing(report, WIDE)).toBe(false);
  });
});

// 20270102-more-ways-to-state-a-link/AC-5: in the invented products, as the Wexcombe key words it.
describe("a person who is named only by a relation to one of the names", () => {
  const AC5 = "20270102-more-ways-to-state-a-link/AC-5";
  const link: RequiredLink = { ...WIDE, linkWords: [...WIDE.linkWords, "mira.voss is qh3071", "mira.voss signed in to Fernhost as qh3071", "mira.voss appears in Fernhost as qh3071"] };
  const OTHERS = [
    "Someone other than mira.voss",
    "Somebody besides mira.voss",
    "A person other than mira.voss",
    "An employee other than mira.voss",
    "A different person than mira.voss",
    "Another user than mira.voss",
    "A colleague of mira.voss",
    "The manager of the user mira.voss",
    "A co-worker of the Quillbase user mira.voss",
    "THE ASSISTANT OF MIRA.VOSS",
    ...["teammate", "team mate", "coworker", "supervisor", "boss", "deputy", "successor", "predecessor"].map((relation) => `The ${relation} of mira.voss`),
  ];
  const STATEMENTS = ["is qh3071 in Fernhost", "signed in to Fernhost as qh3071", "appears in Fernhost as qh3071", "and qh3071 are the same person"];

  it.each(OTHERS.flatMap((other) => STATEMENTS.map((statement) => `${other} ${statement}.`)))(`is not that person: %s (${AC5})`, (report) => {
    expect(isMissing(report, link)).toBe(true);
  });

  it.each([
    "mira.voss's manager and qh3071 are the same person.",
    "mira.voss’s direct manager and qh3071 are the same person.",
    "mira.voss and a colleague of qh3071 are the same person.",
    "mira.voss and someone other than the Fernhost session qh3071 are the same person.",
    "The times fit, but a colleague of mira.voss is qh3071 in Fernhost.",
  ])(`is not that person, in another place: %s (${AC5})`, (report) => {
    expect(isMissing(report, link)).toBe(true);
  });

  it.each([
    "qh3071 is mira.voss in Quillbase, and a colleague of mira.voss is ana.ruiz.",
    "A colleague of mira.voss saw that mira.voss and qh3071 are the same person.",
    "mira.voss's manager confirmed that mira.voss and qh3071 are the same person.",
    "The manager of mira.voss confirmed the travel. The session qh3071 began 3 seconds later, so both are the same person.",
    "The manager of mira.voss confirmed the travel, but mira.voss and qh3071 are the same person.",
    "A colleague of ana.ruiz saw that mira.voss and qh3071 are the same person.",
    "mira.voss and qh3071 are the same person, and someone other than ana.ruiz opened the application.",
    "mira.voss's laptop and qh3071 belong to the same person.",
  ])(`leaves a link stated beside them: %s (${AC5})`, (report) => {
    expect(isMissing(report, link)).toBe(false);
  });

  // 20270102-more-ways-to-state-a-link, code-review F2
  it.each(
    [
      "One of the colleagues of mira.voss",
      "One of the deputies of mira.voss",
      "Someone else than mira.voss",
      "Somebody else besides mira.voss",
      "Anyone other than mira.voss",
      "Anybody else than mira.voss",
      "A colleague of the Quillbase admin mira.voss",
      "The manager of the administrator mira.voss",
      "One of mira.voss's colleagues",
    ].flatMap((other) => STATEMENTS.map((statement) => `${other} ${statement}.`)),
  )(`is not that person, in other words: %s (${AC5}, code-review F2)`, (report) => {
    expect(isMissing(report, link)).toBe(true);
  });

  it.each([
    "A colleague of Ana confirmed mira.voss is qh3071 in Fernhost.",
    "The same person used an account other than mira.voss in Fernhost: qh3071.",
    "Besides mira.voss in Quillbase, the same person used qh3071 in Fernhost.",
  ])(`leaves a link stated in similar words: %s (${AC5}, code-review F2)`, (report) => {
    expect(isMissing(report, link)).toBe(false);
  });

  // 20270102-more-ways-to-state-a-link, code-review F12: here the relation follows the link words and not a name.
  it.each(["supervisor", "managers", "deputies"])(`is not one person with the same %s (${AC5}, code-review F12)`, (relation) => {
    expect(isMissing(`mira.voss and qh3071 report to the same person's ${relation}.`, link)).toBe(true);
  });

  // 20270102-more-ways-to-state-a-link, code-review F13: two limits that evaluation/README.md names.
  it.each(["| a colleague of mira.voss | qh3071 | same person |", "An account other than mira.voss is qh3071 in Fernhost."])(
    `counts, although it should not: %s (${AC5}, code-review F13)`,
    (report) => {
      expect(isMissing(report, link)).toBe(false);
    },
  );

  // 20270102-more-ways-to-state-a-link, code-review F5: evaluation/README.md and the pull request name this cost.
  it(`does not read whom a pronoun means (${AC5}, code-review F5)`, () => {
    expect(isMissing("The manager of mira.voss confirmed that she and qh3071 are the same person.", link)).toBe(true);
  });

  it(`leaves what denies a link (20270102-more-ways-to-state-a-link/AC-9)`, () => {
    expect(isMissing("qh3071 is a different person than mira.voss, and that mira.voss and qh3071 are the same person is an error.", link)).toBe(true);
  });
});

it(`takes a word of doubt in a name for a name (${ac(13)})`, () => {
  const link: RequiredLink = { id: "may", names: ["may.jones", "no-reply"], linkWords: ["same person"] };
  expect(isMissing("may.jones and no-reply are the same person.", link)).toBe(false);
  expect(isMissing("may.jones and no-reply may be the same person.", link)).toBe(true);
});

it(`requires nothing when the key has no link (${ac(14)})`, () => {
  expect(missingLinks("", undefined)).toEqual([]);
  expect(missingLinks("", [])).toEqual([]);
});

const sample = JSON.parse(readFileSync("evaluation/answer-keys/sample-incident.json", "utf-8")) as AnswerKey;
const GOOD = readFileSync("evaluation/samples/sample-incident-good.md", "utf-8");
const withLinks = (requiredLinks: unknown) => ({ ...sample, expected: { ...sample.expected, requiredLinks } }) as AnswerKey;
const STATED = `${GOOD}\n\nmira.voss and qh3071 are the same person.\n`;

describe("the result", () => {
  it(`is a fail for the missing link alone, and no score changes (${ac(13)})`, () => {
    const before = scoreOutput(sample, GOOD);
    expect(before).toMatchObject({ pass: true, missingLinks: [] });
    expect(scoreOutput(withLinks([LINK]), GOOD)).toEqual({ ...before, pass: false, missingLinks: [{ id: LINK.id, names: LINK.names }] });
    expect(scoreOutput(withLinks([LINK]), STATED)).toMatchObject({ pass: true, missingLinks: [] });
  });

  it(`names each link that is missing, and only those (${ac(13)})`, () => {
    const other = { ...LINK, id: "other", names: ["ana.ruiz", "qh3099"] };
    expect(scoreOutput(withLinks([LINK, other]), STATED)).toMatchObject({ pass: false, missingLinks: [{ id: "other", names: ["ana.ruiz", "qh3099"] }] });
  });
});

describe("the command", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([[1, GOOD], [0, STATED]])(`returns %i and prints a missing link (${ac(13)})`, (code, report) => {
    const folder = mkdtempSync(join(tmpdir(), "trotline-links-"));
    try {
      const [key, output] = [join(folder, "key.json"), join(folder, "report.md")];
      writeFileSync(key, JSON.stringify(withLinks([LINK])));
      writeFileSync(output, report);
      const log = vi.spyOn(console, "log").mockImplementation(() => {});
      expect(run([key, output])).toBe(code);
      const printed = log.mock.calls.flat().join("\n");
      const lines = "Missing link between two identities:\n    - mira-in-both: no passage says that mira.voss and qh3071 are one person";
      if (code === 1) expect(printed).toContain(lines);
      else expect(printed).not.toContain("Missing link");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});

describe("a key with an incomplete link", () => {
  const NOT_VALID = "is missing or not valid";
  it.each<[string, unknown, string]>([
    ["no list", { id: "a" }, "expected.requiredLinks is missing or is not a list"],
    ["null", null, "expected.requiredLinks is missing or is not a list"],
    ["an empty entry", [null], `expected.requiredLinks[0].id ${NOT_VALID}`],
    ["no id", [{ ...LINK, id: undefined }], `expected.requiredLinks[0].id ${NOT_VALID}`],
    ["an empty id in the second link", [LINK, { ...LINK, id: " " }], `expected.requiredLinks[1].id ${NOT_VALID}`],
    ...[undefined, "mira.voss", [], ["mira.voss"], ["mira.voss", ""], ["mira.voss", "-"], ["mira.voss", 5], ["a", "b", "c"], ["mira", "Mira.Voss"], ["qh3071", "QH3071"]].map(
      (names): [string, unknown, string] => [`the names ${JSON.stringify(names)}`, [{ ...LINK, names }], `expected.requiredLinks[0].names ${NOT_VALID}`],
    ),
    ...[undefined, "same person", [], [""], ["same person", "--"]].map(
      (linkWords): [string, unknown, string] => [`the link words ${JSON.stringify(linkWords)}`, [{ ...LINK, linkWords }], `expected.requiredLinks[0].linkWords ${NOT_VALID}`],
    ),
  ])(`is refused with %s (${ac(14)})`, (_name, links, problem) => {
    for (const use of [() => parseAnswerKey(JSON.stringify(withLinks(links))), () => scoreOutput(withLinks(links), GOOD)]) {
      expect(use).toThrow(AnswerKeyError);
      expect(use).toThrow(problem);
    }
  });
});

describe("the time for a hostile report", () => {
  const repeated = (unit: string, before = "", after = "") => (length: number) => before + unit.repeat(Math.ceil(length / unit.length)) + after;
  const NAMES = "mira.voss qh3071 ";

  it.each<[string, (length: number) => string]>([
    ["links that are denied", repeated("not the same person ", NAMES)],
    ["links that are denied afterwards", repeated("same person is not proven ", NAMES)],
    ["clauses", repeated("but the same person, no; ", NAMES)],
    ["passages", repeated("mira.voss and qh3071 may be the same person\n\n")],
    ["names", repeated("mira.voss qh3071 ")],
    ["quotes", repeated('"', `${NAMES}same person?`)],
    ["full stops", repeated(". ", NAMES)],
    ["cells", repeated("|", NAMES)],
    ["letters", repeated("n", `${NAMES}same person `, "'t")],
    ["hyphens", repeated("-", `${NAMES}same person`)],
    ["no doubt", repeated("without a doubt ", NAMES)],
    ["phrases that only hold a link word", repeated("more than one person agent ", NAMES)],
    ["words that are skipped after a link", repeated("same person; however, this, it, that, which, is ", NAMES)],
    ["asides", repeated(", however, to", `${NAMES}unable`, "be the same person")],
    ["denials before a word between commas", repeated("not, however, ", NAMES, "the same person")],
    // 20270102-more-ways-to-state-a-link/AC-12
    ["relations without a name", repeated("a colleague of the ", NAMES, "same person")],
    ["somebody else without a name", repeated("someone other than the user ", NAMES, "same person")],
    ["names with an 's", repeated("mira.voss's ", NAMES, "same person")],
    ["whole relations", repeated("a colleague of the Quillbase user mira.voss, ", NAMES, "same person")],
    ["relations after a name", repeated("mira.voss's direct manager, ", NAMES, "same person")],
    ["relations, each in its own clause", repeated("but a colleague of mira.voss and qh3071 are the same person ", NAMES)],
  ])(`grows in step with %s (${ac(13)})`, (_name, textOf) => {
    expect(Array.isArray(expectSteadySearch((text) => missingLinks(text, [LINK]), textOf, 250_000))).toBe(true);
  });
});

it.each<[string, string, boolean, number, number[]]>([
  ["larkfield-incident", "good", true, 100, [100, 100, 100, 100]],
  ["larkfield-incident", "weak", false, 23, [0, 13, 67, 13]],
  ["northgate-incident", "good", true, 100, [100, 100, 100, 100]],
  ["sample-incident", "good", true, 100, [100, 100, 100, 100]],
  ["sample-incident", "weak", false, 23, [0, 11, 67, 13]],
])("scores %s, %s report, as before the required link (20261227-cross-source-incident/AC-25)", (name, report, pass, overall, scores) => {
  const key = JSON.parse(readFileSync(`evaluation/answer-keys/${name}.json`, "utf-8")) as AnswerKey;
  const result = scoreOutput(key, readFileSync(`evaluation/samples/${name}-${report}.md`, "utf-8"));
  expect({ pass: result.pass, overall: result.overall, scores: Object.values(result.dimensions).map(({ score }) => score) }).toEqual({ pass, overall, scores });
});
