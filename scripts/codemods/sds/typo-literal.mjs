#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

import { applyEdits, runCodemod } from './codemod.mjs';
import { addNamedImports, nodeTestedFiles, parse } from './imports.mjs';
import { loadTokens } from './tokens.mjs';
import { removeProp } from './txt-style-lift.mjs';

const MAP = JSON.parse(readFileSync(new URL('./migration-map.json', import.meta.url), 'utf8'));
const { SdsTypeScale } = loadTokens();

const propName = (n) => (n && (ts.isIdentifier(n) || ts.isStringLiteral(n)) ? n.text : null);

function numberOf(n) {
  while (n && (ts.isParenthesizedExpression(n) || ts.isAsExpression(n))) n = n.expression;
  return n && ts.isNumericLiteral(n) ? Number(n.text) : null;
}

function spreadStep(spread, sf) {
  const m = /^(?:SdsTypo\.(t\d+)[A-Z]\w*|SdsTypeScale\.(t\d+))$/.exec(spread.expression.getText(sf));
  return m ? (m[1] ?? m[2]) : null;
}

const setsFamily = (spread, sf) => /^(?:wantedSans\(|SdsTypo\.)/.test(spread.expression.getText(sf));

export function makeTransform({ allowAddedLineHeight = false } = {}) {
  return function transform(file, text) {
    const sf = parse(file, text);
    const edits = [];
    const unresolved = [];
    const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
    const nodeTested = nodeTestedFiles().has(file);
    (function visit(n) {
      if (ts.isObjectLiteralExpression(n)) {
        const props = n.properties;
        const size = props.find((p) => ts.isPropertyAssignment(p) && propName(p.name) === 'fontSize' && numberOf(p.initializer) !== null);
        if (size) {
          const leave = (reason) => unresolved.push({ line: line(size), reason: `fontSize: ${numberOf(size.initializer)}: ${reason}` });
          const value = numberOf(size.initializer);
          const entry = MAP.fontSize[String(value)];
          const family = props.find((p) => ts.isPropertyAssignment(p) && propName(p.name) === 'fontFamily');
          const weight = props.find((p) => ts.isPropertyAssignment(p) && propName(p.name) === 'fontWeight');
          const spreads = props.filter(ts.isSpreadAssignment);
          const lh = props.find((p) => ts.isPropertyAssignment(p) && propName(p.name) === 'lineHeight');
          if (nodeTested) leave('in a file a plain-Node test imports');
          else if (family) leave('sets its own fontFamily');
          else if (!spreads.some((s) => setsFamily(s, sf))) leave('sets no WantedSans family of its own (a Txt style is the style lift\'s; a Text moves to Txt in V4)');
          else if (weight) leave('sets a fontWeight literal');
          else if (!entry || !entry.exact) leave(entry ? `${entry.next} is not the same size` : 'off the type scale');
          else {
            const step = entry.next;
            const target = SdsTypeScale[step].lineHeight;
            const sizeAt = props.indexOf(size);
            let before = null;
            for (const p of props.slice(0, sizeAt)) {
              if (ts.isSpreadAssignment(p) && spreadStep(p, sf)) before = SdsTypeScale[spreadStep(p, sf)].lineHeight;
              if (p === lh) before = numberOf(lh.initializer);
            }
            const after = props.slice(sizeAt + 1).filter((p) => p === lh || (ts.isSpreadAssignment(p) && spreadStep(p, sf)));
            const lhValue = lh ? numberOf(lh.initializer) : null;
            if (lh && lhValue === null) leave('its lineHeight is not a literal');
            else if (lh && lhValue !== target) leave(`lineHeight ${lhValue} is not ${step}'s ${target} (H3)`);
            else if (!lh && after.length) leave('a later spread sets the line height');
            else if (!lh && before !== target && !allowAddedLineHeight) leave(`${step} adds a line height of ${target} (--allow-added-line-height)`);
            else {
              edits.push({ start: size.getStart(sf), end: size.getEnd(), text: `...SdsTypeScale.${step}` });
              if (lh) edits.push(removeProp(sf, lh));
              if (!lh && before !== target) unresolved.push({ line: line(size), reason: `moved; ${step} adds a line height of ${target}: check this screen` });
            }
          }
        }
      }
      ts.forEachChild(n, visit);
    })(sf);
    if (!edits.some((e) => e.text.startsWith('...SdsTypeScale'))) return { edits: [], unresolved };
    edits.push(...addNamedImports(sf, ['SdsTypeScale'], '@skkuverse/shared'));
    return { edits: [{ start: 0, end: text.length, text: applyEdits(text, edits) }], unresolved };
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  runCodemod({ name: 'typo-literal', transform: makeTransform({ allowAddedLineHeight: process.argv.includes('--allow-added-line-height') }) });
}
