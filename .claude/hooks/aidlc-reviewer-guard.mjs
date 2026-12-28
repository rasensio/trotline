#!/usr/bin/env node
// aidlc:generated — framework-owned. Edits are overwritten by `aidlc update`.
//
// PreToolUse guard for the aidlc-reviewer agent. Claude Code runs it before every
// Bash call the agent makes: exit 0 lets the command run, exit 2 blocks it and
// shows stderr to the agent. The hook command ends `|| exit 2`, so a guard that
// cannot run blocks too.

import { readFileSync } from 'node:fs';

const AGENT = "aidlc-reviewer";
const ALLOWED = ["git diff","git log","aidlc compliance list","aidlc compliance check"];
const DANGEROUS = ["output","ext-diff","textconv"];

// Operators, substitutions and expansions: anything that could turn one allowed
// command into two, redirect its output, or build an option the checks below
// never see.
const SHELL = /[;&|<>`$\\{}\n\r]/;

function refuse(reason) {
  process.stderr.write(
    `${AGENT}: ${reason}. This agent may run only ${ALLOWED.join(', ')}, with literal arguments.\n`,
  );
  process.exit(2);
}

let command;
try {
  command = JSON.parse(readFileSync(0, 'utf8'))?.tool_input?.command;
} catch {
  refuse('the hook input could not be read');
}
if (typeof command !== 'string') refuse('the hook input carried no command');

const text = command.trim();
if (SHELL.test(text)) refuse('shell operators, substitutions and expansions are refused');

// Quotes are removed before looking for options, because the shell removes them
// before git sees the word: "--out"put=x reaches git as --output=x.
for (const word of text.replace(/['"]/g, '').split(/\s+/)) {
  if (!word.startsWith('--')) continue;
  const name = word.slice(2).split('=')[0];
  if (name.length >= 2 && DANGEROUS.some((d) => d.startsWith(name) || name.startsWith(d))) {
    refuse(`--${name} can write a file or run a program`);
  }
}

if (!ALLOWED.some((allowed) => text === allowed || text.startsWith(`${allowed} `))) {
  refuse('that command is not allowed');
}

process.exit(0);
