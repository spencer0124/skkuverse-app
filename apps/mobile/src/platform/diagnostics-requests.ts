import { AppState } from 'react-native';
import { setRequestObserver } from '@skkuverse/shared';
import { nextInFrontSince, slowRequestReport, type InFrontSince } from './diagnostics-requests.rules';
import type { DiagnosticReport, DiagnosticSource } from './diagnostics.types';

const BEFORE_ANY_CALL = 0;
let inFrontSince: InFrontSince = AppState.currentState === 'background' ? 'background' : BEFORE_ANY_CALL;
AppState.addEventListener('change', (state) => {
  inFrontSince = nextInFrontSince(inFrontSince, state, Date.now());
});

// WHY: observed from module scope, since the launch's own calls finish before any source may start.
const duringLaunch: DiagnosticReport[] = [];
let report = (slow: DiagnosticReport): void => {
  duringLaunch.push(slow);
};
setRequestObserver((timing) => {
  const slow = slowRequestReport(timing, inFrontSince);
  if (slow) report(slow);
});

export const slowRequests: DiagnosticSource = {
  name: 'slow-requests',
  // WHY: past ten, a run is on a bad network rather than in front of a slow endpoint.
  maxPerRun: 10,
  start({ emit }) {
    report = (slow) => emit(() => [slow]);
    emit(() => duringLaunch.splice(0));
    return 'started';
  },
};
