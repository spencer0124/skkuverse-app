const GAMES_SCHEMA = new URL('../src/features/games/games.schema.ts', import.meta.url).href;
const SHARED_SCHEMA_HELPERS = new URL('../../../packages/shared/src/schema/tolerant.ts', import.meta.url).href;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@skkuverse/shared' && context.parentURL === GAMES_SCHEMA) return nextResolve(SHARED_SCHEMA_HELPERS, context);
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (error?.code !== 'ERR_MODULE_NOT_FOUND' || !/^\.{1,2}\//.test(specifier)) throw error;
    return nextResolve(`${specifier}.ts`, context);
  }
}
