export type DialogKind = 'alert' | 'confirm';

export function closesOnDimmerTap(kind: DialogKind, closeOnDimmerClick: boolean | undefined): boolean {
  return closeOnDimmerClick ?? kind === 'alert';
}
