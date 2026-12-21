import { StatusBar } from 'expo-status-bar';
import { useResolvedScheme } from '@skkuverse/sds';

export function SchemeStatusBar() {
  const scheme = useResolvedScheme();
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
}
