import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { SCORE_ORDER_BY_GAME_ID } from './score-order.constants';
import { FIRST_PARTY_GAMES } from './registry.rules';

const GAMES_DIR = dirname(fileURLToPath(import.meta.url));
const ORDERING = new Set([ts.SyntaxKind.LessThanToken, ts.SyntaxKind.GreaterThanToken, ts.SyntaxKind.LessThanEqualsToken, ts.SyntaxKind.GreaterThanEqualsToken]);
const SCORE_NAME = /^(score|myScore|best|myBest|hi|highScore)$/;
const BOUND_NAME = /^(maxEntry|NO_BEST)$/;

function trailingName(node: ts.Expression): string | null {
  if (ts.isParenthesizedExpression(node) || ts.isNonNullExpression(node)) return trailingName(node.expression);
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  return null;
}

function isOrderIndependentBound(node: ts.Expression): boolean {
  if (ts.isNumericLiteral(node)) return true;
  const name = trailingName(node);
  return name !== null && BOUND_NAME.test(name);
}

function orderedScoreComparisons(source: string): string[] {
  const file = ts.createSourceFile('x.ts', source, ts.ScriptTarget.Latest, true);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isBinaryExpression(node) && ORDERING.has(node.operatorToken.kind)) {
      const { left, right } = node;
      const leftName = trailingName(left);
      const rightName = trailingName(right);
      const leftIsScore = leftName !== null && SCORE_NAME.test(leftName);
      const rightIsScore = rightName !== null && SCORE_NAME.test(rightName);
      const bounded = (leftIsScore && isOrderIndependentBound(right)) || (rightIsScore && isOrderIndependentBound(left));
      if ((leftIsScore || rightIsScore) && !bounded) found.push(node.getText(file));
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

function gameSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__fixtures__' ? [] : gameSources(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('score order', () => {
  it.each([
    ['a score against another score', 'if (entry.score > best.score) save();', ['entry.score > best.score']],
    ['a score against the device best', 'const better = m.score < hi;', ['m.score < hi']],
    ['a score against a stored best, either side', 'ok(myBest >= over.score)', ['myBest >= over.score']],
    ['a score against zero', 'if (m.score > 0 || over?.score <= 0) skip();', []],
    ['a score against its cap', 'if (input.score > input.maxEntry) reject();', []],
    ['a score through isBetter', 'isBetter(order, m.score, best)', []],
    ['two values that are not scores', 'if (lines.length < compactRows) pad();', []],
  ])('finds %s', (_name, source, expected) => {
    expect(orderedScoreComparisons(source)).toStrictEqual(expected);
  });

  it('is decided by isBetter everywhere in the games feature, with only floors and caps compared directly', () => {
    const offenders = gameSources(GAMES_DIR).flatMap((path) =>
      orderedScoreComparisons(readFileSync(path, 'utf8')).map((text) => `${path.slice(GAMES_DIR.length + 1)}: ${text}`),
    );
    expect(offenders).toStrictEqual([]);
  });

  it('is held once, in SCORE_ORDER_BY_GAME_ID, which the registry reads', () => {
    const registry = ts.createSourceFile('registry.rules.ts', readFileSync(join(GAMES_DIR, 'registry.rules.ts'), 'utf8'), ts.ScriptTarget.Latest, true);
    const literalOrders: string[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isPropertyAssignment(node) && node.name.getText(registry) === 'order' && ts.isStringLiteralLike(node.initializer)) {
        literalOrders.push(node.getText(registry));
      }
      ts.forEachChild(node, visit);
    };
    visit(registry);
    expect(literalOrders).toStrictEqual([]);
    expect(Object.keys(SCORE_ORDER_BY_GAME_ID).sort()).toStrictEqual(Object.keys(FIRST_PARTY_GAMES).sort());
    for (const [id, game] of Object.entries(FIRST_PARTY_GAMES)) {
      expect(game.score.order, id).toBe(SCORE_ORDER_BY_GAME_ID[id as keyof typeof SCORE_ORDER_BY_GAME_ID]);
    }
  });
});
