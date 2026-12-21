import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const VENDORED = ['colors.ts', 'typography.ts', 'spacing.ts', 'radius.ts'];

const MODULE_REFERENCES = [
  /^\s*import(?:\s|\{|\*|['"])[^;\n]*/gm,
  /^\s*export\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s*from\s*['"][^'"]*['"]/gm,
  /\bimport\s*\([^)]*\)/g,
  /\brequire\s*\([^)]*\)/g,
];

function moduleReferences(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  return MODULE_REFERENCES.flatMap((pattern) =>
    [...code.matchAll(pattern)].map((match) => match[0].trim().replace(/\s+/g, ' ')),
  );
}

describe('vendored token files', () => {
  it.each(VENDORED)('%s imports and re-exports nothing', (file) => {
    const source = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    expect(
      moduleReferences(source),
      `${file} is copied byte for byte into skkuverse-web and the mini-app repository, so it must stay standalone`,
    ).toEqual([]);
  });

  it('finds every form of import and re-export, and none in a comment', () => {
    const found = moduleReferences(
      [
        "import { Platform } from 'react-native';",
        "import type { FontWeightValue } from './fontFace';",
        "import './side-effect';",
        "export { wantedSans } from './textStyles';",
        "export * from './colors';",
        "const lazy = () => import('./lazy');",
        "const fs = require('fs');",
        "// import { Commented } from 'out';",
        "/** import { Doc } from 'out'; */",
        "export const SdsSpacing = { x1: 4 };",
      ].join('\n'),
    );
    expect(found).toEqual([
      "import { Platform } from 'react-native'",
      "import type { FontWeightValue } from './fontFace'",
      "import './side-effect'",
      "export { wantedSans } from './textStyles'",
      "export * from './colors'",
      "import('./lazy')",
      "require('fs')",
    ]);
  });
});
