import { requireOptionalNativeModule } from 'expo';

/**
 * WHY: looked up by name and optionally, since this JS also reaches binaries built before expo-device was
 * linked, and the package's own entry throws on those at import. There it reads null.
 */
export function readTotalMemory(): number | null {
  const memory = requireOptionalNativeModule<{ totalMemory?: unknown }>('ExpoDevice')?.totalMemory;
  return typeof memory === 'number' ? memory : null;
}
