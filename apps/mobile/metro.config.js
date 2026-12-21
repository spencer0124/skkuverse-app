const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

config.watchFolders = [monorepoRoot];

config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
];

// In development Expo's virtual env module
// pulls every `.env*` file in the project root in through
// `require.context(projectRoot, false, /^\.\/\.env/)` (@expo/metro-config
// transform-worker), and only the standard names (.env, .env.local and the
// development and production variants) go through the dotenv parser that
// strips non-public keys. Any other `.env*` name would be bundled verbatim,
// secrets included.
config.resolver.blockList = [
  ...[config.resolver.blockList ?? []].flat(),
  /[\\/]\.env(\.[^\\/]*)?$/,
];

module.exports = config;
