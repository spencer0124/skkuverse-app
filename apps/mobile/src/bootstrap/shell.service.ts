import { GLASS_AVAILABLE } from '@skkuverse/sds';
import { decideShell, isNativeTabsActive, type Shell } from './shell.rules';

const SHELL_OVERRIDE: Shell | null = null;

export const SHELL: Shell = decideShell(SHELL_OVERRIDE);

export const IS_NATIVE_TABS_ACTIVE = isNativeTabsActive(SHELL, GLASS_AVAILABLE);
