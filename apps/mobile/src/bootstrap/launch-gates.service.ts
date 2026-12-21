import { readNowOutsideRender } from '@/platform/clock';
import { createLaunchGates } from './launch-gates.rules';

export const launchGates = createLaunchGates(readNowOutsideRender);
