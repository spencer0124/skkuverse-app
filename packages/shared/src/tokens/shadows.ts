interface SdsShadowToken {
  boxShadow: string;
  shadowProps: {
    shadowColor: string;
    shadowOffset: { width: number; height: number };
    shadowOpacity: number;
    shadowRadius: number;
    elevation: number;
  };
}

const level1: SdsShadowToken = {
  boxShadow: '0px 1px 4px rgba(0, 0, 0, 0.18)',
  shadowProps: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
};

const level2: SdsShadowToken = {
  boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.1)',
  shadowProps: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
};

const level3: SdsShadowToken = {
  boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.12)',
  shadowProps: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
};

const glassFloat: SdsShadowToken = {
  boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.06)',
  shadowProps: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
};

const segmentedIndicator: SdsShadowToken = {
  boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.09)',
  shadowProps: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.09,
    shadowRadius: 2,
    elevation: 1,
  },
};

export const SdsShadows = {
  level1,
  level2,
  level3,
  glassFloat,
  segmentedIndicator,
} as const;

export type SdsShadowLevel = 'level1' | 'level2' | 'level3';
