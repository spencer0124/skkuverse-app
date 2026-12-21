import { NativeTabsShell } from '@/bootstrap/NativeTabsShell';
import { SharedMapShell } from '@/bootstrap/SharedMapShell';
import { SHELL } from '@/bootstrap/shell.service';
import { INITIAL_TAB_ROUTE_NAME } from '@/bootstrap/tabs.service';

export const unstable_settings = {
  initialRouteName: INITIAL_TAB_ROUTE_NAME,
};

export default SHELL === 'shared-map' ? SharedMapShell : NativeTabsShell;
