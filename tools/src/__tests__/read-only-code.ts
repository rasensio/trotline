/**
 * Finds code that can do more than read. Only tests use this.
 *
 * It reads the syntax of one file, so comments and texts do not count. It does not follow the code
 * of a package, and it cannot see code that is put together while it runs.
 */

import { posix } from "node:path";
import ts from "typescript";

/** What code of the server may import from outside this project. */
export const APPROVED: Record<string, readonly string[]> = {
  "node:crypto": ["createHash"],
  "node:fs": ["accessSync", "closeSync", "existsSync", "lstatSync", "openSync", "readFileSync", "readSync", "readlinkSync", "realpathSync", "statSync"],
  "node:net": ["isIP"],
  "node:path": ["basename", "dirname", "join"],
  "node:url": ["fileURLToPath"],
  "@modelcontextprotocol/sdk/server/mcp.js": ["McpServer"],
  "@modelcontextprotocol/sdk/server/stdio.js": ["StdioServerTransport"],
  zod: ["z"],
};

/** Operations that an argument can turn into a write, with the only one that is allowed. */
const ONLY_WITH: Record<string, string> = { openSync: "r", readFileSync: "utf-8" };
/** `process.getBuiltinModule()` loads any module. */
const PROCESS = ["argv", "cwd", "env", "exit"];
/** Each of these reaches any module, runs a text as code, or sends data without an import. */
const NEVER = ["require", "eval", "Function", "globalThis", "global", "module", "fetch", "WebSocket", "EventSource"];
/** The constructor of a function is `Function`, so this is refused as a member too. */
const CONSTRUCTOR = "constructor";

const isOwn = (module: string) => module.startsWith("./") || module.startsWith("../");

const parse = (file: string, text: string) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);

/**
 * These files, and every file of this project that they import, directly or through others. It reads
 * the same syntax as `problemsIn`, which allows an import of an own file because that file is in this list.
 */
export function filesFrom(entries: string[], readFile: (path: string) => string): string[] {
  const files = new Set(entries);
  // A set also gives the files that are added while it is read.
  for (const file of files) {
    for (const node of parse(file, readFile(file)).statements) {
      if (!(ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) || !node.moduleSpecifier) continue;
      const { text: module } = node.moduleSpecifier as ts.StringLiteral;
      if (isOwn(module)) files.add(posix.join(posix.dirname(file), module).replace(/\.js$/, ".ts"));
    }
  }
  return [...files].sort();
}

/** Each thing in this file that is not only reading, with the name of the file. */
export function problemsIn(file: string, text: string): string[] {
  const source = parse(file, text);
  const found: string[] = [];
  const problem = (what: string) => found.push(`${file}: ${what}`);

  function checkImport(node: ts.ImportDeclaration): void {
    const module = (node.moduleSpecifier as ts.StringLiteral).text;
    if (isOwn(module)) return;
    const approved = Object.hasOwn(APPROVED, module) ? APPROVED[module] : undefined;
    if (!approved) return void problem(`imports from ${module}`);
    const names = node.importClause?.namedBindings;
    if (!names || node.importClause?.name || !ts.isNamedImports(names)) return void problem(`imports the whole module ${module}`);
    for (const { name, propertyName } of names.elements) {
      if (propertyName) problem(`imports ${propertyName.text} from ${module} as ${name.text}`);
      else if (!approved.includes(name.text)) problem(`imports ${name.text} from ${module}`);
    }
  }

  function checkName(node: ts.Identifier): void {
    const { text: name, parent } = node;
    if (name === CONSTRUCTOR) problem(`uses ${name}`);
    // The name of a member or of a field, such as `x.module` or `{ module: 1 }`, is not the global one.
    const isMember = (ts.isPropertyAccessExpression(parent) && parent.name === node) || (ts.isPropertyAssignment(parent) && parent.name === node) ||
      ((ts.isPropertySignature(parent) || ts.isPropertyDeclaration(parent)) && parent.name === node);
    if (isMember) return;
    if (NEVER.includes(name)) problem(`uses ${name}`);
    if (name === "process" && !(ts.isPropertyAccessExpression(parent) && PROCESS.includes(parent.name.text))) problem(`uses process other than ${PROCESS.join(", ")}`);
    if (Object.hasOwn(ONLY_WITH, name) && !ts.isImportSpecifier(parent)) {
      const second = ts.isCallExpression(parent) && parent.expression === node && parent.arguments.length === 2 ? parent.arguments[1] : undefined;
      if (!second || !ts.isStringLiteral(second) || second.text !== ONLY_WITH[name]) problem(`uses ${name} other than with "${ONLY_WITH[name]}"`);
    }
  }

  function visit(node: ts.Node): void {
    if (ts.isImportDeclaration(node)) checkImport(node);
    if (ts.isExportDeclaration(node) && node.moduleSpecifier && !isOwn((node.moduleSpecifier as ts.StringLiteral).text)) {
      problem(`exports from ${(node.moduleSpecifier as ts.StringLiteral).text}`);
    }
    if (ts.isImportEqualsDeclaration(node)) problem(`uses ${node.getText()}`);
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) problem(`uses ${node.getText()}`);
    if (ts.isIdentifier(node)) checkName(node);
    if (ts.isStringLiteralLike(node) && node.text === CONSTRUCTOR) problem(`uses ${CONSTRUCTOR}`);
    ts.forEachChild(node, visit);
  }
  visit(source);
  return found;
}
