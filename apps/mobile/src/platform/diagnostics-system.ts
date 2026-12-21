import { requireOptionalNativeModule } from 'expo';
import { systemReportsFrom } from './diagnostics-system.rules';
import type { AppImage, SystemReport } from './diagnostics-system.types';
import type { DiagnosticSource } from './diagnostics.types';

interface NativeDiagnostics {
  addListener(event: 'onReport', listener: (report: SystemReport) => void): unknown;
  getAppImages(): AppImage[];
}

export const systemReports: DiagnosticSource = {
  name: 'system-reports',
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
