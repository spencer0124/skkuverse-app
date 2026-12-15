#!/usr/bin/env node
// Flags first-launch code that changed since the latest store build. A fresh
// install runs the bundle its store build embeds until its first update
// applies, so a change to these paths reaches that launch only with a store
// build, never with an OTA.
//
//   node scripts/store-baseline.mjs                 warn about each listed file changed since the record
//   node scripts/store-baseline.mjs --set <commit>  record <commit> (default HEAD) as the latest store build
//
// store-baseline.json holds the public commit the latest store build's
// bundle was built from, and the app version that commit's app.config.ts
// names. The check only warns about changes. It fails when the record is
// missing or broken, or when a listed path matches no file, so the list
// cannot silently stop covering a renamed file.
// SEE: docs/explanation/ota-updates.md
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RECORD = 'store-baseline.json';

/** Git pathspecs from the repository root. */
export const FIRST_LAUNCH_PATHS = [
  'apps/mobile/src/bootstrap/InitGate.tsx',
  'apps/mobile/src/bootstrap/useAppInit.ts',
  'apps/mobile/src/bootstrap/useOTAUpdate.ts',
  'apps/mobile/src/bootstrap/ota-decision.rules.ts',
  'apps/mobile/src/features/auth/',
  'apps/mobile/src/platform/app-check*',
  'apps/mobile/src/platform/ota*',
];

const SET = 'node scripts/store-baseline.mjs --set <commit>';
const APP_CONFIG = 'apps/mobile/app.config.ts';

/** A test file never reaches a bundle. */
const ships = (path) => !/\.test\.[cm]?[jt]sx?$/.test(path);

class RecordError extends Error {}

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function gitOk(cwd, ...args) {
  try {
    git(cwd, ...args);
    return true;
  } catch {
    return false;
  }
}

const lines = (text) => text.split('\n').filter(Boolean);

// GitHub workflow commands: https://docs.github.com/actions/reference/workflow-commands-for-github-actions
const escapeData = (s) => s.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
const escapeProperty = (s) => escapeData(s).replaceAll(':', '%3A').replaceAll(',', '%2C');

function parseRecord(text) {
  let record;
  try {
    record = JSON.parse(text);
  } catch (err) {
    throw new RecordError(`${RECORD} is not JSON (${err.message}). Rewrite it with \`${SET}\`.`);
  }
  if (typeof record?.commit !== 'string' || !/^[0-9a-f]{40}$/.test(record.commit)) {
    throw new RecordError(`${RECORD} needs \`commit\`, a full 40-character sha. Rewrite it with \`${SET}\`.`);
  }
  if (typeof record.version !== 'string' || record.version === '') {
    throw new RecordError(`${RECORD} needs \`version\`, the store build's app version. Rewrite it with \`${SET}\`.`);
  }
  return { version: record.version, commit: record.commit };
}

function readRecord(root) {
  const file = join(root, RECORD);
  if (!existsSync(file)) {
    throw new RecordError(`${RECORD} is missing. Record the commit the latest store build came from with \`${SET}\`.`);
  }
  const record = parseRecord(readFileSync(file, 'utf8'));
  if (!gitOk(root, 'cat-file', '-e', `${record.commit}^{commit}`)) {
    throw new RecordError(
      `${RECORD} names ${record.commit}, which this checkout does not have. It must be a commit in this repository's public history, and the check needs a full clone.`,
    );
  }
  return record;
}

/**
 * Each shipped file under FIRST_LAUNCH_PATHS that HEAD changed since it left the
 * recorded commit, with the number of HEAD's commits that touch it.
 */
function check(root) {
  const record = readRecord(root);
  const unmatched = FIRST_LAUNCH_PATHS.filter((path) => git(root, 'ls-files', '--', path) === '');
  const changed = lines(git(root, 'diff', '--name-only', '--no-renames', `${record.commit}...HEAD`, '--', ...FIRST_LAUNCH_PATHS));
  const changes = changed.filter(ships).map((path) => ({
    path,
    commits: Number(git(root, 'rev-list', '--count', `${record.commit}..HEAD`, '--', path)),
  }));
  return { record, unmatched, changes };
}

function toAnnotations({ record, changes }) {
  const since = `the ${record.version} store build (${record.commit.slice(0, 8)})`;
  const title = escapeProperty(`Changed since the ${record.version} store build`);
  return changes.map(({ path, commits }) => {
    const counted = commits === 1 ? `1 commit since ${since} changes` : `${commits} commits since ${since} change`;
    const message = `${counted} this file. A change here reaches a fresh install's first launch only with a store build, never with an OTA.`;
    return `::warning file=${escapeProperty(path)},title=${title}::${escapeData(message)}`;
  });
}

function set(root, rev) {
  let commit;
  try {
    commit = git(root, 'rev-parse', '--verify', '--quiet', `${rev}^{commit}`);
  } catch {
    console.error(`store-baseline: ${rev} is not a commit here.`);
    return 1;
  }
  let config;
  try {
    config = git(root, 'show', `${commit}:${APP_CONFIG}`);
  } catch {
    console.error(`store-baseline: ${commit} has no ${APP_CONFIG}.`);
    return 1;
  }
  const version = /^\s*version:\s*["']([^"']+)["']/m.exec(config)?.[1];
  if (!version) {
    console.error(`store-baseline: found no \`version:\` in ${APP_CONFIG} at ${commit}.`);
    return 1;
  }
  writeFileSync(join(root, RECORD), `${JSON.stringify({ version, commit }, null, 2)}\n`);
  console.log(`store-baseline: recorded the ${version} store build at ${commit} in ${RECORD}. Commit it.`);
  return 0;
}

export function main(argv, cwd = process.cwd()) {
  const root = git(cwd, 'rev-parse', '--show-toplevel');
  if (argv[0] === '--set' && argv.length <= 2) return set(root, argv[1] ?? 'HEAD');
  if (argv.length > 0) {
    console.error(`usage: node scripts/store-baseline.mjs [--set <commit>]`);
    return 2;
  }
  let result;
  try {
    result = check(root);
  } catch (err) {
    if (!(err instanceof RecordError)) throw err;
    console.log(`::error file=${RECORD}::${escapeData(err.message)}`);
    return 1;
  }
  if (result.unmatched.length > 0) {
    for (const path of result.unmatched) {
      console.log(
        `::error file=scripts/store-baseline.mjs::${escapeData(`${path} in FIRST_LAUNCH_PATHS matches no file. Point it at the first-launch code it meant to cover.`)}`,
      );
    }
    return 1;
  }
  for (const line of toAnnotations(result)) console.log(line);
  console.log(
    `store-baseline: ${result.changes.length} first-launch file(s) changed since the ${result.record.version} store build (${result.record.commit}).`,
  );
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
