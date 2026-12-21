import { decideShell, type Shell } from './shell.rules';

const SHELL_OVERRIDE: Shell | null = null;

export const SHELL: Shell = decideShell(SHELL_OVERRIDE);
