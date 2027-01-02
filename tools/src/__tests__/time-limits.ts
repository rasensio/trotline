/** Finds tests with a shorter time limit than the common one in vitest.config.ts. Only tests use this. */

import { globSync } from "node:fs";
import ts from "typescript";
import { ROOT } from "./compiled-server.js";

export interface CommonLimits {
  testTimeout: number;
  hookTimeout: number;
}

const TESTS = ["it", "test", "describe", "suite"];
const SETUP = ["beforeAll", "beforeEach", "afterAll", "afterEach"];
/** Methods of a test whose arguments are data or other settings, not a limit of the test. */
const NO_LIMIT = ["each", "for", "extend", "skipIf", "runIf", "override", "scoped", "aroundEach", "aroundAll"];

/**
 * The test files that the patterns of vitest.config.ts name. Fails when a pattern finds none. Of the patterns
 * that it leaves out, only whole folders from the root count, such as "a/b/**": the others are for packages.
 */
export function testFiles(include: string[], exclude: string[] = []): string[] {
  const leftOut = exclude.filter((pattern) => /^[^*]+\/\*\*$/.test(pattern)).map((pattern) => pattern.slice(0, -2));
  const found = include.flatMap((pattern) => {
    const files = globSync(pattern, { cwd: ROOT });
    if (files.length === 0) throw new Error(`no test file matches ${pattern}`);
    return files;
  });
  return [...new Set(found)].filter((file) => !leftOut.some((folder) => file.startsWith(folder))).sort();
}

/** Each limit below the common one, as "file:line: 30000 ms is below the testTimeout of 120000 ms". */
export function shortLimits(files: Map<string, string>, common: CommonLimits): string[] {
  // Without this, a limit missing from the configuration would make every file pass.
  for (const kind of ["testTimeout", "hookTimeout"] as const) {
    if (!(common[kind] > 0)) throw new Error(`${kind} is not a number above 0: ${common[kind]}`);
  }
  const program = parse(files);
  const checker = program.getTypeChecker();
  const found = new Set<string>();

  /** The value that a `const` of the same file gets, for its name. */
  function constant(name: ts.Identifier): ts.Expression | undefined {
    const symbol = ts.isShorthandPropertyAssignment(name.parent)
      ? checker.getShorthandAssignmentValueSymbol(name.parent)
      : checker.getSymbolAtLocation(name);
    const declared = symbol?.valueDeclaration;
    if (!declared || !ts.isVariableDeclaration(declared) || !ts.isIdentifier(declared.name)) return undefined;
    return ts.getCombinedNodeFlags(declared) & ts.NodeFlags.Const ? declared.initializer : undefined;
  }

  /** The value of a property in an object, or in a constant that is one. */
  function property(of: ts.Expression, name: string): ts.Expression | undefined {
    const value = plain(of);
    if (ts.isIdentifier(value)) {
      const initial = constant(value);
      return initial && property(initial, name);
    }
    if (!ts.isObjectLiteralExpression(value)) return undefined;
    for (const entry of value.properties) {
      if (!entry.name || !ts.isPropertyName(entry.name) || ts.isComputedPropertyName(entry.name) || entry.name.text !== name) continue;
      if (ts.isPropertyAssignment(entry)) return entry.initializer;
      if (ts.isShorthandPropertyAssignment(entry)) return entry.name;
    }
    return undefined;
  }

  /** The number that an expression stands for, when this file says it. */
  function numberOf(expression: ts.Expression): number | undefined {
    const value = plain(expression);
    if (ts.isNumericLiteral(value)) return Number(value.text);
    if (ts.isIdentifier(value)) {
      const initial = constant(value);
      return initial && numberOf(initial);
    }
    if (ts.isPropertyAccessExpression(value)) {
      const initial = property(value.expression, value.name.text);
      return initial && numberOf(initial);
    }
    if (!ts.isBinaryExpression(value)) return undefined;
    const left = numberOf(value.left);
    const right = numberOf(value.right);
    if (left === undefined || right === undefined) return undefined;
    switch (value.operatorToken.kind) {
      case ts.SyntaxKind.PlusToken: return left + right;
      case ts.SyntaxKind.MinusToken: return left - right;
      case ts.SyntaxKind.AsteriskToken: return left * right;
      case ts.SyntaxKind.SlashToken: return left / right;
      default: return undefined;
    }
  }

  /** The name that a called expression has in Vitest, and the last method called on it, if any. */
  function calledName(called: ts.Expression): { name: string; method?: string; steps: number } | undefined {
    const steps: (string | undefined)[] = [];
    let at = plain(called);
    for (;;) {
      if (ts.isPropertyAccessExpression(at)) {
        steps.push(at.name.text);
        at = plain(at.expression);
      } else if (ts.isCallExpression(at)) {
        steps.push(undefined);
        at = plain(at.expression);
      } else if (ts.isTaggedTemplateExpression(at)) {
        steps.push(undefined);
        at = plain(at.tag);
      } else if (ts.isIdentifier(at)) {
        const initial = constant(at);
        if (!initial) break;
        at = plain(initial);
      } else {
        return undefined;
      }
    }
    const declared = checker.getSymbolAtLocation(at)?.declarations?.[0];
    if (!declared) return undefined;
    let name: string | undefined;
    if (ts.isImportSpecifier(declared) && isVitest(declared.parent.parent.parent)) name = (declared.propertyName ?? declared.name).text;
    else if (ts.isNamespaceImport(declared) && isVitest(declared.parent.parent)) name = steps.pop();
    return name === undefined ? undefined : { name, method: steps[0], steps: steps.length };
  }

  function report(limit: ts.Expression | undefined, kind: keyof CommonLimits) {
    const ms = limit && numberOf(limit);
    // Vitest takes 0 as no limit.
    if (!limit || ms === undefined || !(ms > 0 && ms < common[kind])) return;
    const file = limit.getSourceFile();
    const line = file.getLineAndCharacterOfPosition(limit.getStart(file)).line + 1;
    found.add(`${file.fileName}:${line}: ${ms} ms is below the ${kind} of ${common[kind]} ms`);
  }

  function visit(node: ts.Node) {
    ts.forEachChild(node, visit);
    if (!ts.isCallExpression(node)) return;
    const called = calledName(node.expression);
    if (!called) return;
    const { name, method, steps } = called;
    if (SETUP.includes(name) || (TESTS.includes(name) && method !== undefined && SETUP.includes(method))) {
      report(node.arguments[1], "hookTimeout");
    } else if (TESTS.includes(name) && !(method !== undefined && NO_LIMIT.includes(method))) {
      for (const argument of node.arguments.slice(1)) {
        report(argument, "testTimeout");
        report(property(argument, "timeout"), "testTimeout");
      }
    } else if ((name === "vi" || name === "vitest") && method === "setConfig" && steps === 1 && node.arguments[0]) {
      report(property(node.arguments[0], "testTimeout"), "testTimeout");
      report(property(node.arguments[0], "hookTimeout"), "hookTimeout");
    }
  }

  for (const name of files.keys()) visit(program.getSourceFile(name)!);
  return [...found];
}

/** Reads the syntax only: no library is loaded, no import is followed and nothing is run. */
function parse(files: Map<string, string>): ts.Program {
  const options: ts.CompilerOptions = {
    noLib: true,
    noResolve: true,
    types: [],
    target: ts.ScriptTarget.ES2022,
    moduleDetection: ts.ModuleDetectionKind.Force,
  };
  return ts.createProgram([...files.keys()], options, {
    getSourceFile: (name, language) => {
      const text = files.get(name);
      return text === undefined ? undefined : ts.createSourceFile(name, text, language, true);
    },
    fileExists: (name) => files.has(name),
    readFile: (name) => files.get(name),
    writeFile: () => {},
    getDefaultLibFileName: () => "lib.d.ts",
    getCurrentDirectory: () => "",
    getCanonicalFileName: (name) => name,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
  });
}

/** An expression without the parentheses and types around it. */
function plain(expression: ts.Expression): ts.Expression {
  let inner = expression;
  while (ts.isParenthesizedExpression(inner) || ts.isAsExpression(inner) || ts.isSatisfiesExpression(inner) || ts.isNonNullExpression(inner)) {
    inner = inner.expression;
  }
  return inner;
}

function isVitest(declaration: ts.Node): boolean {
  return ts.isImportDeclaration(declaration) && ts.isStringLiteral(declaration.moduleSpecifier) && declaration.moduleSpecifier.text === "vitest";
}
