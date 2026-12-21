import { describe, expect, it } from 'vitest';
import { settledControls } from './controls-measure.rules';

describe('settledControls: the top controls height the padding may use', () => {
  it('takes the height measured for the chrome now drawn', () => {
    expect(settledControls('world', { chrome: 'world', height: 118 })).toEqual({ settled: true, height: 118 });
  });

  it('holds back a height measured under the previous chrome, which a swap replaces a frame late', () => {
    expect(settledControls('taskField', { chrome: 'world', height: 118 })).toEqual({ settled: false, height: 0 });
  });

  it('waits for the first measurement of a drawn chrome', () => {
    expect(settledControls('world', null)).toEqual({ settled: false, height: 0 });
  });

  it('keeps the last measured height with no chrome drawn, so the sheet position is never rebuilt', () => {
    expect(settledControls('none', { chrome: 'taskField', height: 56 })).toEqual({ settled: true, height: 56 });
  });

  it('has no height to keep with no chrome and no measurement', () => {
    expect(settledControls('none', null)).toEqual({ settled: true, height: 0 });
  });
});
