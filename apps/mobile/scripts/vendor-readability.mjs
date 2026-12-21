import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../..');

const pkgJson = JSON.parse(
  readFileSync(resolve(repoRoot, 'node_modules/@mozilla/readability/package.json'), 'utf8'),
);
const src = readFileSync(
  resolve(repoRoot, 'node_modules/@mozilla/readability/Readability.js'),
  'utf8',
);

const out = `/**
 * ⚠️ 생성 파일 — 직접 수정하지 말 것.
 * @mozilla/readability v${pkgJson.version} 원본을 WebView 주입용 문자열로 박제.
 * 재생성: node apps/mobile/scripts/vendor-readability.mjs
 *
 * ⏰ 타임밤: @mozilla/readability 버전을 올리면 위 스크립트를 다시 돌려 동기화할 것.
 * (eslint.config.js의 ignores에 등록 — 이 파일은 린트 제외.)
 */
// prettier-ignore
export const READABILITY_VERSION = ${JSON.stringify(pkgJson.version)};
// prettier-ignore
export const READABILITY_SOURCE = ${JSON.stringify(src)};
`;

const dest = resolve(here, '../src/features/in-app-browser/readability.injected.ts');
writeFileSync(dest, out, 'utf8');
console.log(`vendored @mozilla/readability v${pkgJson.version} → ${dest} (${src.length} bytes)`);
