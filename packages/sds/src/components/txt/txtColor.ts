import type { FgColorName, SemanticColors } from '@skkuverse/shared';

export type TxtColor = FgColorName;

export function resolveTxtColor(color: string | undefined, fg: SemanticColors['fg']): string {
  if (color === undefined) return fg.neutral;
  return Object.prototype.hasOwnProperty.call(fg, color) ? (fg as Readonly<Record<string, string>>)[color] : color;
}
