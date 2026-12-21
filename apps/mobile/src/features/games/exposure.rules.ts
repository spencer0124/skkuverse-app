import type { GameExposure, GamePage, GameRegistryEntry } from './games.types';

export interface ResolveGameExposureInputs {
  index: readonly GameRegistryEntry[] | null;
  hostProtocol: number;
}

export function resolveGameExposure(id: string, { index, hostProtocol }: ResolveGameExposureInputs): GameExposure {
  const entry = index?.find((game) => game.id === id);
  if (!entry) return { kind: 'unknown' };
  const { enabled, entryUrl, minHostProtocol } = entry;
  if (!enabled || entryUrl === null || minHostProtocol === null || minHostProtocol > hostProtocol) {
    return { kind: 'hidden' };
  }
  return { kind: 'hosted', entryUrl };
}

export function toGamePage(id: string, exposure: GameExposure, origins: Readonly<Record<string, string>>): GamePage | null {
  if (exposure.kind !== 'hosted') return null;
  let url: URL;
  try {
    url = new URL(exposure.entryUrl);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !Object.hasOwn(origins, url.origin) || origins[url.origin] !== id) return null;
  return { kind: 'hosted', entryUrl: exposure.entryUrl, origin: url.origin };
}

export interface ResolveGamePageInputs extends ResolveGameExposureInputs {
  origins: Readonly<Record<string, string>>;
}

export function resolveGamePage(id: string, { origins, ...inputs }: ResolveGamePageInputs): GamePage | null {
  return toGamePage(id, resolveGameExposure(id, inputs), origins);
}

export function toOpenableGameIds<Id extends string>(ids: readonly Id[], inputs: ResolveGamePageInputs): Id[] {
  return ids.filter((id) => resolveGamePage(id, inputs) !== null);
}
