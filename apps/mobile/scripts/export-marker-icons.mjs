#!/usr/bin/env node

import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SdsColors, SdsPalette } from '../../../packages/shared/src/tokens/colors.ts';
import { BUS_STOP_DOT, BUS_STOP_PIN, LABEL_BOX, ROUTE_STOP_DOT, BADGED_CIRCLE } from '../src/features/map/components/canvas/marker.constants.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '../../..');
const OUT_DIR = resolve(__dirname, '../assets/images');

const RING = 1.5;
const GLYPH_SHARE = 0.6;
const BOX_BORDER = SdsColors.grey500;

const busSvg = readFileSync(resolve(REPO_ROOT, 'node_modules/@phosphor-icons/core/assets/fill/bus-fill.svg'), 'utf-8');
const BUS_PATH = busSvg.match(/<path d="([^"]+)"/)[1];

function glyph(cx, cy, size) {
  const scale = size / 256;
  return `<path fill="#FFFFFF" transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${scale})" d="${BUS_PATH}"/>`;
}

function svg(width, height, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}

function busStopDot() {
  const { disc, canvas } = BUS_STOP_DOT;
  const c = canvas / 2;
  const r = disc / 2;
  return svg(
    canvas,
    canvas,
    `<circle cx="${c}" cy="${c}" r="${r + RING / 2}" fill="none" stroke="#FFFFFF" stroke-width="${RING}"/>` +
      `<circle cx="${c}" cy="${c}" r="${r}" fill="#000000"/>` +
      glyph(c, c, disc * GLYPH_SHARE),
  );
}

function routeStopDot() {
  const { disc, ring, canvas } = ROUTE_STOP_DOT;
  const c = canvas / 2;
  const r = disc / 2;
  return svg(
    canvas,
    canvas,
    `<circle cx="${c}" cy="${c}" r="${r + ring / 2}" fill="none" stroke="#FFFFFF" stroke-width="${ring}"/>` +
      `<circle cx="${c}" cy="${c}" r="${r}" fill="#000000"/>`,
  );
}

function busStopPin() {
  const { width, height } = BUS_STOP_PIN;
  const cx = width / 2;
  const r = 16;
  const cy = r + 2;
  const tipY = height - RING;
  const d = tipY - cy;
  const cos = r / d;
  const sin = Math.sqrt(1 - cos * cos);
  const [lx, rx, ty] = [cx - r * sin, cx + r * sin, cy + r * cos];
  const outline = `M${cx} ${tipY}L${rx} ${ty}A${r} ${r} 0 1 0 ${lx} ${ty}Z`;
  return svg(
    width,
    height,
    `<path d="${outline}" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="${RING * 2}" stroke-linejoin="round"/>` +
      `<path d="${outline}" fill="#000000"/>` +
      glyph(cx, cy, 2 * r * GLYPH_SHARE),
  );
}

function labelBox() {
  const { bakedWidth, height, radius, border } = LABEL_BOX;
  const inset = border / 2;
  return svg(
    bakedWidth,
    height,
    `<rect x="${inset}" y="${inset}" width="${bakedWidth - border}" height="${height - border}" rx="${radius - inset}" fill="#FFFFFF" stroke="${BOX_BORDER}" stroke-width="${border}"/>`,
  );
}

function badgedCircle(text) {
  const { circle, canvas, badge, ring, offset, textSize } = BADGED_CIRCLE;
  const c = canvas / 2;
  const [bx, by] = [c + offset, c - offset];
  return svg(
    canvas,
    canvas,
    `<circle cx="${c}" cy="${c}" r="${circle / 2}" fill="${SdsPalette.pine[700].light}"/>` +
      `<circle cx="${bx}" cy="${by}" r="${badge / 2}" fill="${SdsPalette.red[700].light}" stroke="#FFFFFF" stroke-width="${ring}"/>` +
      `<text x="${bx}" y="${by}" fill="#FFFFFF" font-family="Helvetica Neue, Arial" font-weight="700" font-size="${text.length > 1 ? textSize - 1.5 : textSize}" text-anchor="middle" dominant-baseline="central">${text}</text>`,
  );
}

const BADGE_TEXTS = { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', '9p': '9+' };

const ICONS = [
  { name: 'marker-bus-stop', width: BUS_STOP_DOT.canvas, svg: busStopDot() },
  { name: 'marker-bus-stop-pin', width: BUS_STOP_PIN.width, svg: busStopPin() },
  { name: 'marker-route-stop-dot', width: ROUTE_STOP_DOT.canvas, svg: routeStopDot() },
  { name: 'marker-label-box', width: LABEL_BOX.bakedWidth, svg: labelBox() },
  ...Object.entries(BADGE_TEXTS).map(([key, text]) => ({
    name: `marker-circle-badge-${key}`,
    width: BADGED_CIRCLE.canvas,
    svg: badgedCircle(text),
  })),
];

for (const { name, width, svg: source } of ICONS) {
  for (const scale of [1, 2, 3]) {
    const outName = `${name}${scale === 1 ? '' : `@${scale}x`}.png`;
    const resvg = new Resvg(source, { fitTo: { mode: 'width', value: width * scale }, background: 'rgba(0,0,0,0)' });
    const image = resvg.render();
    writeFileSync(resolve(OUT_DIR, outName), image.asPng());
    console.log(`  ${outName}  (${image.width}×${image.height})`);
  }
}
