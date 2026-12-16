import { requireOptionalNativeModule } from 'expo';
import { systemReportsFrom } from './diagnostics-system.rules';
import type { AppImage, SystemReport } from './diagnostics-system.types';
import type { DiagnosticSource } from './diagnostics.types';

interface NativeDiagnostics {
  addListener(event: 'onReport', listener: (report: SystemReport) => void): unknown;
  getAppImages(): AppImage[];
}

/**
 * WHY: looked up by name and optionally, since this JS also reaches binaries built before the module
 * existed, and no Android binary has one.
 */
export const systemReports: DiagnosticSource = {
  name: 'system-reports',
  // EVIDENCE: the system hands over every day it has not delivered yet, so a run after a long gap brings several.
  maxPerRun: 20,
  start({ emit, releaseDuring }) {
    const native = requireOptionalNativeModule<NativeDiagnostics>('SkkuverseDiagnostics');
    if (!native) return 'unavailable';
    native.addListener('onReport', (report) => {
      emit(() => systemReportsFrom(report, { appImages: () => native.getAppImages(), releaseDuring }));
    });
    return 'started';
  },
};
