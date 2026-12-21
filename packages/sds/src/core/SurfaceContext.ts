import { createContext, useContext } from 'react';
import type { Surface } from './surface';

export const SurfaceContext = createContext<Surface>('opaque');

export function useSurface(): Surface {
  return useContext(SurfaceContext);
}
