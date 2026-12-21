import { describe, expect, it } from 'vitest';
import { translations } from '../translations';

const FINAL_CONSONANT_PARTICLE =
  /\{\d+\}(?:이에요|예요|으로|이라|이나|이랑|이든|이야|이며|을|를|이|가|은|는|과|와|로|라|나|랑|든|야|며)(?![가-힣(])/;

describe('Korean copy with a placeholder', () => {
  it('never glues a particle to a value whose last syllable is unknown', () => {
    const glued = Object.entries(translations.ko)
      .filter(([, text]) => FINAL_CONSONANT_PARTICLE.test(text))
      .map(([key]) => key);

    expect(glued).toEqual([]);
  });
});
