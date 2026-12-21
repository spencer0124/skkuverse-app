import { readNow } from '@/platform/clock';
import { createLaunchGates } from './launch-gates.rules';

export const launchGates = createLaunchGates(readNow);
