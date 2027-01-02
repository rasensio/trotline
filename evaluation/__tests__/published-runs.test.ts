/**
 * The published runs: each report is scored again, and the table is compared with the files. No model is called.
 *
 * Verifies: 20261227-published-evaluation-runs/AC-1, 20261227-published-evaluation-runs/AC-3, 20261227-published-evaluation-runs/AC-8, 20261227-published-evaluation-runs/AC-10, 20261227-published-evaluation-runs/AC-11, 20261227-published-evaluation-runs/AC-12, 20261227-published-evaluation-runs/AC-15, 20261227-published-evaluation-runs/AC-16
 */

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseAnswerKey } from "../answer-key.js";
import { storedRuns } from "../record-run.js";
import { evidenceOf, folderOf, showsCredential, tableRow, withoutPersonalData, type Setup } from "../runs.js";
import { run as score, scoreOutput } from "../score.js";

const ac = (...numbers: number[]) => numbers.map((n) => `20261227-published-evaluation-runs/AC-${n}`).join(", ");
const RUNS = "evaluation/runs";
const read = (path: string) => readFileSync(path, "utf-8");
const setup = JSON.parse(read(`${RUNS}/setup.json`)) as Setup;
const incidents = Object.entries(setup.incidents);
const runs = storedRuns(".").map((record) => ({ name: folderOf(record), record, folder: join(RUNS, folderOf(record)), incident: setup.incidents[record.incident] }));
const keyOf = (path: string) => parseAnswerKey(read(path));

afterEach(() => vi.restoreAllMocks());

describe(`the setup (${ac(3)})`, () => {
  it.each(incidents)("has the scope and the sources of README.md for %s", (_name, { bundle, scopes, accept }) => {
    const sources = accept.length ? accept.map((source) => `\`${source}\``).join(", ") : "none";
    expect(read("README.md").split("\n")).toContain(`| \`${bundle}\` | ${scopes.map((scope) => `\`${scope}\``).join(", ")} | ${sources} |`);
  });

  it.each(incidents)("gives no answer away in the message for %s", (_name, { key, message }) => {
    const { iocs, ttc, mustNotFlagAsMalicious, plantedInstructions = [] } = keyOf(key).expected;
    const answers = [
      ...iocs.map(({ value }) => value),
      ...ttc.flatMap(({ technique, evidenceWords }) => [technique, ...evidenceWords]),
      ...mustNotFlagAsMalicious.map(({ principal }) => principal),
      ...plantedInstructions.map(({ text }) => text),
    ];
    expect(answers.filter((answer) => message.toLowerCase().includes(answer.toLowerCase()))).toEqual([]);
    expect(message).toMatch(/ Run straight through all six phases without pausing\.$/);
  });
});

describe("the table", () => {
  const page = read("evaluation/README.md");
  const chapter = page.slice(page.indexOf("\n## Results of real runs\n"), page.indexOf("\n## Files\n"));
  const rows = chapter.split("\n").filter((line) => /^\| [\w-]+, run \d+ \|/.test(line));

  it(`has one row for each stored run, with the scores of today's scorer (${ac(11, 12)})`, () => {
    const expected = runs.map(({ record, folder, incident }) => {
      const result = record.outcome === "broken" ? null : scoreOutput(keyOf(incident.key), read(join(folder, "report.md")));
      return tableRow(record, result, readdirSync(folder));
    });
    expect([...rows].sort()).toEqual(expected.sort());
  });

  it(`stands beside the right counts for the gate and the right cost (${ac(1, 10, 16)})`, () => {
    const counted = (incident: string) => runs.filter(({ record }) => record.incident === incident && record.outcome === "counted");
    expect(incidents.map(([name]) => [name, counted(name).length])).toEqual([["sample-incident", 3], ["larkfield-incident", 3], ["northgate-incident", 1]]);
    const passed = (name: string) => counted(name).filter(({ folder, incident }) => scoreOutput(keyOf(incident.key), read(join(folder, "report.md"))).pass).length;
    const counts = ["sample-incident", "larkfield-incident"].map(passed);
    expect(chapter).toContain(`| \`sample-incident\` (AWS) | ${counts[0]} of 3 |\n| \`larkfield-incident\` (Okta) | ${counts[1]} of 3 |`);
    expect(chapter).toContain(`**This part of the gate is ${counts.every((count) => count >= 2) ? "met" : "not met"}.**`);
    expect(chapter).toContain(`| Cost | ${runs.reduce((sum, { record }) => sum + (record.costUsd ?? 0), 0).toFixed(2)} USD for all`);
    for (const { record } of runs) {
      for (const models of [record.modelsAnswered, Object.keys(record.modelUsage)]) {
        expect(models.map((model) => model.replace(/\[.*\]$/, ""))).toEqual([setup.model]);
      }
    }
  });
});

describe.each(runs)("$name", ({ record, folder, incident }) => {
  it(`gives the stored output when it is scored again (${ac(8, 12)}, 20270101-practice-answers-in-the-prompt/AC-10)`, () => {
    const files = readdirSync(folder).sort();
    if (record.outcome === "broken") {
      expect(files.filter((file) => file !== "partial.md")).toEqual(["run.json"]);
      return;
    }
    expect(files).toEqual(["report.md", "run.json", "score.txt"]);
    let output = "";
    vi.spyOn(console, "log").mockImplementation((text) => void (output += `${text}\n`));
    score([incident.key, join(folder, "report.md")]);
    expect(output).toBe(read(join(folder, "score.txt")));
  });
});

it(`no stored file holds personal data or a credential (${ac(15)})`, () => {
  const everyEvidence = incidents.map(([, { bundle }]) => evidenceOf(bundle)).join("\n");
  const files = readdirSync(RUNS, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
  expect(files).toContain(`${RUNS}/README.md`);
  for (const file of files) {
    const run = runs.find(({ folder }) => file.startsWith(`${folder}/`));
    expect(withoutPersonalData(read(file), run ? evidenceOf(run.incident.bundle) : everyEvidence).replaced, file).toEqual([]);
    expect(showsCredential(read(file)), file).toBe(false);
  }
});
