import { jsStartedAt } from '@/platform/analytics';
import { createAppReadyReport } from './app-ready.rules';

export const reportAppReady = createAppReadyReport(jsStartedAt);
