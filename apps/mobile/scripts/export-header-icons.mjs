#!/usr/bin/env node

import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SdsColors } from '../../../packages/shared/src/tokens/colors.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../../..');
const PHOSPHOR_ASSETS = resolve(REPO_ROOT, 'node_modules/@phosphor-icons/core/assets');
const OUT_DIR = resolve(__dirname, '../assets/header-icons');

const GREY_700 = SdsColors.grey700;
const GREY_500 = SdsColors.grey500;
const BLUE_500 = SdsColors.blue500;

const ICONS = [
  { name: 'magnifying-glass', phosphor: 'magnifying-glass', color: GREY_700 },
  { name: 'bookmark-simple', phosphor: 'bookmark-simple', color: GREY_700 },
  { name: 'archive', phosphor: 'archive', color: GREY_700 },
  { name: 'bookmark-simple-fill', phosphor: 'bookmark-simple-fill', weight: 'fill', color: BLUE_500 },
  { name: 'share-network', phosphor: 'share-network', color: GREY_700 },
  { name: 'bell', phosphor: 'bell', color: GREY_700 },
  { name: 'bell-slash', phosphor: 'bell-slash', color: GREY_500 },
  { name: 'caret-left', phosphor: 'caret-left', color: GREY_700 },
  { name: 'dots-three', phosphor: 'dots-three', color: GREY_700 },
  { name: 'user-circle', phosphor: 'user-circle', color: GREY_700 },
  { name: 'arrow-clockwise', phosphor: 'arrow-clockwise', color: GREY_700 },
];

const BASE_SIZE = 22;

mkdirSync(OUT_DIR, { recursive: true });

let count = 0;
for (const { name, phosphor, color, weight = 'regular' } of ICONS) {
  const svgPath = resolve(PHOSPHOR_ASSETS, weight, `${phosphor}.svg`);
  const rawSvg = readFileSync(svgPath, 'utf-8');
  const tinted = rawSvg.replaceAll('currentColor', color);

  for (const scale of [1, 2, 3]) {
    const size = BASE_SIZE * scale;
    const densitySuffix = scale === 1 ? '' : `@${scale}x`;
    const outName = `${name}${densitySuffix}.png`;
    const outPath = resolve(OUT_DIR, outName);

    const resvg = new Resvg(tinted, {
      fitTo: { mode: 'width', value: size },
      background: 'rgba(0,0,0,0)',
    });
    writeFileSync(outPath, resvg.render().asPng());
    console.log(`  ${outName}  (${size}×${size})`);
    count++;
  }
}

console.log(`\n✅ Exported ${count} header-icon PNG files to ${OUT_DIR}`);
