#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

import { runCodemod } from './codemod.mjs';
import { addNamedImports, nodeTestedFiles, parse } from './imports.mjs';

const MAP = JSON.parse(readFileSync(new URL('./migration-map.json', import.meta.url), 'utf8'));
const SPACING_KEY = /^(?:(?:padding|margin)(?:Top|Bottom|Left|Right|Horizontal|Vertical|Start|End|Block|BlockStart|BlockEnd|Inline|InlineStart|InlineEnd)?|gap|rowGap|columnGap)$/;
const RADIUS_KEY = /^border(?:(?:Top|Bottom)(?:Left|Right|Start|End)|(?:Start|End)(?:Start|End)|)Radius$/;
const HORIZONTAL_INSET = /^(?:padding|margin)(?:Horizontal|Left|Right|Start|End|Inline|InlineStart|InlineEnd)$/;
const STYLE_CALL = /^(?:StyleSheet\.(?:create|flatten|compose)|createThemedStyles)$|Recipe$/;
const STYLE_NAME = /style/i;

export const NOT_GUTTER = new Set([
  'apps/mobile/app/webview.tsx#retryButton',
  'apps/mobile/src/features/home/components/HeroBanner.tsx#card',
]);

const GUTTER = 'SdsSpacing.gutter';

function propName(n) {
  return n && (ts.isIdentifier(n) || ts.isStringLiteral(n) || ts.isNumericLiteral(n)) ? n.text : null;
}

function numberOf(n) {
  while (n && (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isSatisfiesExpression(n))) n = n.expression;
  if (!n) return null;
  if (ts.isNumericLiteral(n)) return { node: n, value: Number(n.text) };
  if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(n.operand)) return { node: n, value: -Number(n.operand.text) };
  return null;
}

function inStyle(node, sf) {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isCallExpression(p) && STYLE_CALL.test(p.expression.getText(sf))) return true;
    if (ts.isJsxAttribute(p)) return /^style$|Style$/.test(p.name.getText(sf));
    if (ts.isPropertyAssignment(p) && STYLE_NAME.test(propName(p.name) ?? '')) return true;
    if (ts.isVariableDeclaration(p)) return STYLE_NAME.test(p.name.getText(sf)) || (!!p.type && STYLE_NAME.test(p.type.getText(sf)));
    if (ts.isFunctionDeclaration(p) || ts.isMethodDeclaration(p)) return STYLE_NAME.test(p.name?.getText(sf) ?? '');
    if (ts.isSourceFile(p)) return false;
  }
  return false;
}

function styleKeyOf(prop) {
  const obj = prop.parent;
  const holder = obj && obj.parent;
  if (holder && ts.isPropertyAssignment(holder)) return propName(holder.name) ?? '';
  if (holder && ts.isVariableDeclaration(holder)) return holder.name.getText();
  return '';
}

function isHalfOfSide(prop, size) {
  const sides = {};
  for (const q of prop.parent.properties) {
    if (!ts.isPropertyAssignment(q)) continue;
    const k = propName(q.name);
    if (k === 'height' || k === 'width') sides[k] = numberOf(q.initializer)?.value ?? null;
  }
  const { height: h, width: w } = sides;
  if (h && h === size * 2) return true;
  return !!w && w === size * 2 && (h === undefined || h === w);
}

export function replacementFor({ file, key, value, prop }) {
  const size = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (SPACING_KEY.test(key)) {
    if (size === 20 && value > 0 && HORIZONTAL_INSET.test(key) && !(prop && NOT_GUTTER.has(`${file}#${styleKeyOf(prop)}`))) return { text: GUTTER, api: 'SdsSpacing' };
    const step = MAP.spacing[String(size)];
    if (!step) return { reason: `${key}: ${value} is off the spacing scale` };
    return { text: `${sign}${step.next}`, api: 'SdsSpacing' };
  }
  if (size >= 999) return { text: `${sign}SdsRadius.full`, api: 'SdsRadius' };
  if (prop && key === 'borderRadius' && isHalfOfSide(prop, size)) return { text: 'SdsRadius.full', api: 'SdsRadius' };
  const step = MAP.radius[String(size)];
  if (!step) return { reason: `${key}: ${value} is off the radius scale` };
  return { text: `${sign}${step.next}`, api: 'SdsRadius' };
}

export function transform(file, text) {
  const sf = parse(file, text);
  const edits = [];
  const unresolved = [];
  const apis = new Set();
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const nodeTested = nodeTestedFiles().has(file);
  const consider = (key, valueNode, prop, site) => {
    if (!SPACING_KEY.test(key) && !RADIUS_KEY.test(key)) return;
    const num = numberOf(valueNode);
    if (!num || num.value === 0) return;
    const at = line(num.node);
    if (prop && !inStyle(prop, sf)) return unresolved.push({ line: at, reason: `${key}: ${num.value} is not in a style object` });
    if (nodeTested) return unresolved.push({ line: at, reason: `${key}: ${num.value} is in a file a plain-Node test imports` });
    const r = replacementFor({ file, key, value: num.value, prop });
    if (r.reason) return unresolved.push({ line: at, reason: r.reason });
    edits.push({ start: num.node.getStart(sf), end: num.node.getEnd(), text: r.text });
    apis.add(r.api);
  };
  (function visit(n) {
    if (ts.isPropertyAssignment(n) && ts.isObjectLiteralExpression(n.parent)) consider(propName(n.name) ?? '', n.initializer, n, 'prop');
    if (ts.isJsxAttribute(n) && n.initializer && ts.isJsxExpression(n.initializer) && n.initializer.expression) consider(n.name.getText(sf), n.initializer.expression, null, 'jsx');
    ts.forEachChild(n, visit);
  })(sf);
  if (edits.length) {
    const bound = new Set();
    for (const st of sf.statements) {
      if (!ts.isImportDeclaration(st) || !st.importClause) continue;
      const nb = st.importClause.namedBindings;
      if (nb && ts.isNamedImports(nb)) for (const el of nb.elements) if (st.moduleSpecifier.text !== '@skkuverse/shared') bound.add(el.name.text);
    }
    const clash = [...apis].filter((a) => bound.has(a));
    if (clash.length) return { edits: [], unresolved: [{ line: 1, reason: `${clash.join(', ')} is imported from another module here` }] };
    edits.push(...addNamedImports(sf, [...apis], '@skkuverse/shared'));
  }
  return { edits, unresolved };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) runCodemod({ name: 'spacing-radius', transform });
