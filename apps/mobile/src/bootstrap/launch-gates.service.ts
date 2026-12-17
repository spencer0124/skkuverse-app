import { readNow } from '@/platform/clock';
import { createLaunchGates } from './launch-gates.rules';

/** WHY: one per JS runtime, at module scope, because the launch's steps sit in files that cannot pass it along. */
export const launchGates = createLaunchGates(readNow);
