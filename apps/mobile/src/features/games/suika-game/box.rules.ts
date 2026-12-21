export interface BoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BoxInput {
  reported: BoxRect | null;
  width: number;
  height: number;
}

export function boxOf({ reported, width, height }: BoxInput): BoxRect {
  return reported ?? { x: 0, y: 0, width, height };
}
