import { rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { expo } from '@hot-updater/expo';

const platform = process.argv[2];
if (platform !== 'ios' && platform !== 'android') {
  console.error('usage: node ota/build-ota.mjs <ios|android>');
  process.exit(2);
}
if (process.env.RELEASE_CHANNEL !== 'beta' && process.env.RELEASE_CHANNEL !== 'production') {
  console.error('RELEASE_CHANNEL must be beta or production');
  process.exit(2);
}

const mapPath = path.resolve(`dist-ota/${platform}.map`);
await rm(mapPath, { force: true });
const adapter = expo({ outDir: `dist-ota/${platform}`, sourcemap: true })({ cwd: process.cwd() });
const { buildPath } = await adapter.build({ platform });

// With sourcemap on, the adapter's Hermes step composes Metro's map with the
// compiler's into <bundle>.hbc.map, which resolves bytecode offsets, the form a
// Hermes stack frame takes. Metro's own map covers only the JS the device never runs.
const bundle = path.join(buildPath, `index.${platform}.bundle`);
await rename(`${bundle}.hbc.map`, mapPath);
await rm(`${bundle}.map`);
console.error(`source map: ${mapPath}`);
console.log(buildPath);
