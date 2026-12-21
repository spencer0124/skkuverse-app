import { AppState } from 'react-native';
import { jsStartedAt } from '@/platform/analytics';
import { createLaunchStuckWatch } from './launch-stuck.rules';

export const launchStuckWatch = createLaunchStuckWatch(jsStartedAt, AppState.currentState === 'active');
