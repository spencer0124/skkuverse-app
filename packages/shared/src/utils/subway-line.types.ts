export type SubwayDirectionKey = 'up' | 'down';

export interface SubwayChoice {
  line?: string;
  direction?: Record<string, SubwayDirectionKey>;
}
