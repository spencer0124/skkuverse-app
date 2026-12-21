import { NativeTabsShell } from '@/bootstrap/NativeTabsShell';
import { SharedMapShell } from '@/bootstrap/SharedMapShell';
import { SHELL } from '@/bootstrap/shell.service';
import { initialTabRouteName } from '@/bootstrap/tabs.service';

export const unstable_settings = {
  initialRouteName: initialTabRouteName(),
};

export default SHELL === 'shared-map' ? SharedMapShell : NativeTabsShell;
