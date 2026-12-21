#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

import { runCodemod } from './codemod.mjs';

export const RENAMES = {
  Button: {
    type: { to: 'tone', values: { primary: 'brand', danger: 'critical', dark: 'neutral' } },
    style: { to: 'variant', values: { fill: 'solid', weak: 'weak' } },
    size: { to: 'size', values: { tiny: 'xsmall', medium: 'small', large: 'medium', big: 'large' } },
  },
  Loader: {
    type: { to: 'tone', values: { primary: 'brand', dark: 'neutral', light: 'staticWhite' } },
  },
  Border: {
    type: { to: 'variant', values: { full: 'full', padding24: 'padding24', height16: 'height16' } },
  },
  'ListRow.Texts': {
    type: {
      to: 'layout',
      values: Object.fromEntries(
        ['1RowTypeA', '1RowTypeB', '1RowTypeC', '2RowTypeA', '2RowTypeB', '2RowTypeC', '2RowTypeD', '2RowTypeE', '2RowTypeF', '3RowTypeA', '3RowTypeB', '3RowTypeC'].map((v) => [v, v]),
      ),
    },
  },
  ListRow: {
    verticalPadding: { to: 'verticalPadding', values: { extraSmall: 'xsmall', small: 'small', medium: 'medium', large: 'large' } },
  },
  Badge: {
    size: { to: 'size', values: { tiny: 'xsmall', small: 'small', medium: 'medium', large: 'large' } },
  },
  IconButton: {
    variant: { to: 'variant', values: { fill: 'weak', clear: 'ghost', border: 'outline' } },
  },
};

const ROOTS = new Set(Object.keys(RENAMES).map((tag) => tag.split('.')[0]));

const only = process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length).split(',');

function sdsBindings(sf, file) {
  const bindings = new Map();
  const insideSds = file.startsWith('packages/sds/');
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !st.importClause || st.importClause.isTypeOnly) continue;
    const from = st.moduleSpecifier.text;
    if (from !== '@skkuverse/sds' && !(insideSds && /^\.\.?\//.test(from))) continue;
    const named = st.importClause.namedBindings;
    if (named && ts.isNamedImports(named)) {
      for (const el of named.elements) {
        const imported = (el.propertyName ?? el.name).text;
        if (ROOTS.has(imported)) bindings.set(el.name.text, imported);
      }
    }
    if (st.importClause.name && insideSds) {
      const local = st.importClause.name.text;
      if (ROOTS.has(local)) bindings.set(local, local);
    }
  }
  return bindings;
}

function tagKey(tagName, bindings) {
  const parts = [];
  let n = tagName;
  while (ts.isPropertyAccessExpression(n)) {
    parts.unshift(n.name.text);
    n = n.expression;
  }
  if (!ts.isIdentifier(n) || !bindings.has(n.text)) return null;
  const key = [bindings.get(n.text), ...parts].join('.');
  if (only && !only.includes(key)) return null;
  return RENAMES[key] ? key : null;
}

function stringLeaves(expr) {
  while (ts.isParenthesizedExpression(expr)) expr = expr.expression;
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) return [expr];
  if (ts.isConditionalExpression(expr)) {
    const a = stringLeaves(expr.whenTrue);
    const b = stringLeaves(expr.whenFalse);
    return a && b ? [...a, ...b] : null;
  }
  return null;
}

export function transform(file, text) {
  if (!/\.tsx$/.test(file)) return { edits: [] };
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const bindings = sdsBindings(sf, file);
  const edits = [];
  const unresolved = [];
  if (bindings.size === 0) return { edits, unresolved };
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;

  const visit = (node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const key = tagKey(node.tagName, bindings);
      if (key) {
        for (const attr of node.attributes.properties) {
          if (!ts.isJsxAttribute(attr)) continue;
          const rule = RENAMES[key][attr.name.getText(sf)];
          if (!rule) continue;
          if (rule.to !== attr.name.getText(sf)) {
            edits.push({ start: attr.name.getStart(sf), end: attr.name.getEnd(), text: rule.to });
          }
          const init = attr.initializer;
          const leaves = !init
            ? null
            : ts.isStringLiteral(init)
              ? [init]
              : ts.isJsxExpression(init) && init.expression
                ? stringLeaves(init.expression)
                : null;
          if (!leaves) {
            unresolved.push({ line: lineOf(attr), reason: `<${key} ${attr.name.getText(sf)}>: not a string value; left for the typecheck` });
            continue;
          }
          for (const leaf of leaves) {
            const to = rule.values[leaf.text];
            if (to === undefined) {
              unresolved.push({ line: lineOf(leaf), reason: `<${key} ${attr.name.getText(sf)}="${leaf.text}">: no mapping` });
            } else if (to !== leaf.text) {
              const quote = text[leaf.getStart(sf)];
              edits.push({ start: leaf.getStart(sf), end: leaf.getEnd(), text: `${quote}${to}${quote}` });
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { edits, unresolved };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCodemod({ name: 'prop-vocabulary', transform });
}
