import { describe, it, expect } from 'vitest';
import { SdsColors, SdsPalette, type AdaptiveColor, type ColorMode } from '../colors';
import {
  SdsSemanticColors,
  resolveSemanticColors,
  semanticColorSteps,
  type BgColorName,
  type FgColorName,
  type SemanticColors,
} from '../semanticColors';
import { contrast, luminance, over } from './contrast';

const MODES: ColorMode[] = ['light', 'dark'];
const HEX = /^#[0-9A-F]{6}([0-9A-F]{2})?$/;

const groups = Object.entries(semanticColorSteps) as [keyof SemanticColors, Record<string, AdaptiveColor>][];

function paletteValues(mode: ColorMode): Set<string> {
  const { static: staticColors, ...hues } = SdsPalette;
  const values = new Set<string>(Object.values(staticColors));
  for (const scale of Object.values(hues)) {
    for (const color of Object.values(scale as Record<string, AdaptiveColor>)) values.add(color[mode]);
  }
  return values;
}

describe('semanticColorSteps', () => {
  it('gives every token a light and a dark value', () => {
    for (const [group, tokens] of groups) {
      for (const [name, color] of Object.entries(tokens)) {
        expect(Object.keys(color).sort(), `${group}.${name}`).toEqual(['dark', 'light']);
        for (const mode of MODES) expect(color[mode], `${group}.${name}.${mode}`).toMatch(HEX);
      }
    }
  });

  it('takes every value from the palette', () => {
    for (const mode of MODES) {
      const palette = paletteValues(mode);
      for (const [group, tokens] of groups) {
        for (const [name, color] of Object.entries(tokens)) {
          expect(palette.has(color[mode]), `${group}.${name}.${mode} ${color[mode]}`).toBe(true);
        }
      }
    }
  });
});

describe('resolveSemanticColors', () => {
  it('reads each token in the mode asked for', () => {
    for (const mode of MODES) {
      const resolved = resolveSemanticColors(mode);
      for (const [group, tokens] of groups) {
        expect(Object.keys(resolved[group]).sort(), group).toEqual(Object.keys(tokens).sort());
        for (const [name, color] of Object.entries(tokens)) {
          expect((resolved[group] as Record<string, string>)[name], `${group}.${name}`).toBe(color[mode]);
        }
      }
    }
  });

  it('is what SdsSemanticColors holds', () => {
    for (const mode of MODES) expect(SdsSemanticColors[mode]).toEqual(resolveSemanticColors(mode));
  });
});

describe('brand roles', () => {
  const brand: [string, AdaptiveColor, AdaptiveColor][] = [
    ['bg.brandSolid', semanticColorSteps.bg.brandSolid, { light: SdsPalette.pine[900].light, dark: SdsPalette.pine[500].dark }],
    ['bg.brandSolidPressed', semanticColorSteps.bg.brandSolidPressed, { light: SdsPalette.pine[1000].light, dark: SdsPalette.pine[600].dark }],
    ['bg.brandWeak', semanticColorSteps.bg.brandWeak, { light: SdsPalette.pine[100].light, dark: SdsPalette.pine[200].dark }],
    ['bg.brandWeakPressed', semanticColorSteps.bg.brandWeakPressed, { light: SdsPalette.pine[200].light, dark: SdsPalette.pine[300].dark }],
    ['fg.brand', semanticColorSteps.fg.brand, { light: SdsPalette.pine[800].light, dark: SdsPalette.pine[700].dark }],
    ['fg.brandContrast', semanticColorSteps.fg.brandContrast, SdsPalette.pine[900]],
    ['fg.onBrandSolid', semanticColorSteps.fg.onBrandSolid, { light: SdsPalette.static.white, dark: SdsPalette.static.white }],
    ['stroke.brandSolid', semanticColorSteps.stroke.brandSolid, SdsPalette.pine[900]],
    ['stroke.brandWeak', semanticColorSteps.stroke.brandWeak, SdsPalette.pine[300]],
  ];

  it('names its pine steps', () => {
    for (const [name, actual, expected] of brand) expect(actual, name).toEqual(expected);
  });

  it('defaults a data color to the brand green', () => {
    expect(semanticColorSteps.bg.dataBrand).toEqual(SdsPalette.pine[700]);
    expect(SdsSemanticColors.light.bg.dataBrand).toBe(SdsColors.brand);
  });

  it('fills the CTA with the deep green, and reads as text on white', () => {
    expect(SdsSemanticColors.light.bg.brandSolid).toBe('#1F3D2E');
    expect(contrast(SdsPalette.pine[700].light, SdsPalette.static.white)).toBeLessThan(4.5);
    expect(contrast(SdsSemanticColors.light.fg.brand, SdsPalette.static.white)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('light parity with SdsColors', () => {
  const light = SdsSemanticColors.light;
  const pairs: [string, string, string][] = [
    ['fg.neutral', light.fg.neutral, SdsColors.grey900],
    ['fg.neutralMuted', light.fg.neutralMuted, SdsColors.grey700],
    ['fg.neutralSubtle', light.fg.neutralSubtle, SdsColors.grey600],
    ['fg.onBrandSolid', light.fg.onBrandSolid, SdsColors.background],
    ['fg.onNeutralSolid', light.fg.onNeutralSolid, SdsColors.background],
    ['fg.critical', light.fg.critical, SdsColors.red500],
    ['bg.layerDefault', light.bg.layerDefault, SdsColors.background],
    ['bg.neutralSolid', light.bg.neutralSolid, SdsColors.grey700],
    ['bg.neutralWeak', light.bg.neutralWeak, SdsColors.grey100],
    ['bg.criticalSolid', light.bg.criticalSolid, SdsColors.red500],
    ['bg.overlay', light.bg.overlay, SdsColors.scrim],
  ];

  const drawn: [string, string, string][] = [
    ['bg.toast', light.bg.toast, '#212121EB'],
    ['fg.onToast', light.fg.onToast, SdsPalette.static.white],
    ['fg.onToastAction', light.fg.onToastAction, SdsColors.blue200],
    ['fg.onToastPositive', light.fg.onToastPositive, SdsColors.green500],
    ['fg.onToastWarning', light.fg.onToastWarning, '#FFA726'],
    ['stroke.control', light.stroke.control, '#B0B8C1'],
    ['fg.neutralFaint', light.fg.neutralFaint, SdsColors.grey300],
    ['bg.neutralInverted', light.bg.neutralInverted, SdsColors.grey900],
    ['fg.neutralInverted', light.fg.neutralInverted, SdsPalette.static.white],
    ['bg.glassTint', light.bg.glassTint, '#FFFFFFB8'],
  ];

  it('keeps the light value each component drew before its role', () => {
    for (const [name, role, drew] of drawn) expect(role, name).toBe(drew);
  });

  it('matches the TDS name each role replaces', () => {
    for (const [name, role, tds] of pairs) expect(role, name).toBe(tds);
  });
});

describe('state and elevation', () => {
  const roles = ['brand', 'critical', 'informative', 'positive', 'warning'] as const;

  it('moves a pressed color fill away from the background in both modes', () => {
    for (const role of roles) {
      for (const variant of ['Solid', 'Weak'] as const) {
        const rest = semanticColorSteps.bg[`${role}${variant}` as BgColorName];
        const pressed = semanticColorSteps.bg[`${role}${variant}Pressed` as BgColorName];
        expect(luminance(pressed.light), `${role}${variant} light`).toBeLessThan(luminance(rest.light));
        expect(luminance(pressed.dark), `${role}${variant} dark`).toBeGreaterThan(luminance(rest.dark));
      }
    }
  });

  it('moves the pressed AI fill away from the background in both modes', () => {
    const { aiWeak, aiWeakPressed } = semanticColorSteps.bg;
    expect(luminance(aiWeakPressed.light)).toBeLessThan(luminance(aiWeak.light));
    expect(luminance(aiWeakPressed.dark)).toBeGreaterThan(luminance(aiWeak.dark));
  });

  it('moves the pressed neutral solid toward the background', () => {
    const { neutralSolid, neutralSolidPressed } = semanticColorSteps.bg;
    expect(luminance(neutralSolidPressed.light)).toBeGreaterThan(luminance(neutralSolid.light));
    expect(luminance(neutralSolidPressed.dark)).toBeLessThan(luminance(neutralSolid.dark));
  });

  it('moves the pressed neutral surfaces like the color fills', () => {
    for (const role of ['layerBasement', 'neutralMuted'] as const) {
      const rest = semanticColorSteps.bg[role];
      const pressed = semanticColorSteps.bg[`${role}Pressed`];
      expect(luminance(pressed.light), `${role} light`).toBeLessThan(luminance(rest.light));
      expect(luminance(pressed.dark), `${role} dark`).toBeGreaterThan(luminance(rest.dark));
    }
    const { neutralInverted, neutralInvertedPressed } = semanticColorSteps.bg;
    expect(luminance(neutralInvertedPressed.light)).toBeGreaterThan(luminance(neutralInverted.light));
    expect(luminance(neutralInvertedPressed.dark)).toBeLessThan(luminance(neutralInverted.dark));
  });

  it('darkens the pressed overlay over any layer', () => {
    for (const mode of MODES) {
      const { bg } = SdsSemanticColors[mode];
      expect(luminance(over(bg.overlayPressed, bg.layerDefault)), mode).toBeLessThan(luminance(over(bg.overlay, bg.layerDefault)));
    }
  });

  it('lightens the layers as they rise in dark', () => {
    const { layerBasement, layerDefault, layerFloating } = SdsSemanticColors.dark.bg;
    expect(luminance(layerDefault)).toBeGreaterThan(luminance(layerBasement));
    expect(luminance(layerFloating)).toBeGreaterThan(luminance(layerDefault));
  });
});

const TEXT = 4.5;
const LARGE = 3;

const SURFACES: BgColorName[] = ['layerDefault', 'layerFloating'];

const PAIRS: [FgColorName, BgColorName[], number][] = [
  ['neutral', [...SURFACES, 'layerBasement', 'neutralWeak', 'neutralMuted'], TEXT],
  ['neutralMuted', [...SURFACES, 'layerBasement', 'neutralWeak', 'neutralMuted'], TEXT],
  ['neutralSubtle', SURFACES, TEXT],
  ['onNeutralSolid', ['neutralSolid'], TEXT],

  ['brand', [...SURFACES, 'layerBasement', 'neutralWeak', 'brandWeak'], TEXT],
  ['brandContrast', [...SURFACES, 'layerBasement', 'neutralWeak', 'brandWeak', 'brandWeakPressed'], TEXT],
  ['onBrandSolid', ['brandSolid'], TEXT],

  ['ai', [...SURFACES, 'aiWeak'], TEXT],

  ['critical', SURFACES, LARGE],
  ['criticalContrast', [...SURFACES, 'criticalWeak'], TEXT],
  ['onCriticalSolid', ['criticalSolid'], LARGE],
  ['informative', SURFACES, LARGE],
  ['informativeContrast', [...SURFACES, 'informativeWeak'], TEXT],
  ['onInformativeSolid', ['informativeSolid'], LARGE],
  ['positive', SURFACES, LARGE],
  ['positiveContrast', [...SURFACES, 'positiveWeak'], TEXT],
  ['onPositiveSolid', ['positiveSolid'], LARGE],
  ['warning', SURFACES, LARGE],
  ['warningContrast', [...SURFACES, 'warningWeak'], TEXT],
  ['onWarningSolid', ['warningSolid'], TEXT],
];

describe('contrast (WCAG 2.x)', () => {
  for (const mode of MODES) {
    it(`holds every pair in ${mode}`, () => {
      const { fg, bg } = SdsSemanticColors[mode];
      for (const [foreground, backgrounds, minimum] of PAIRS) {
        for (const background of backgrounds) {
          const ratio = contrast(fg[foreground], bg[background]);
          expect(ratio, `fg.${foreground} on bg.${background}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(minimum);
        }
      }
    });
  }

  it('keeps the CTA label readable while pressed', () => {
    for (const mode of MODES) {
      const { fg, bg } = SdsSemanticColors[mode];
      expect(contrast(fg.onBrandSolid, bg.brandSolidPressed), mode).toBeGreaterThanOrEqual(LARGE);
    }
  });
});

describe('component surfaces (WCAG 2.x)', () => {
  for (const mode of MODES) {
    const { fg, bg, stroke } = SdsSemanticColors[mode];
    const toast = over(bg.toast, bg.layerDefault);

    it(`holds the toast's label, action and icons in ${mode}`, () => {
      expect(contrast(fg.onToast, toast)).toBeGreaterThanOrEqual(TEXT);
      expect(contrast(fg.onToastAction, toast)).toBeGreaterThanOrEqual(TEXT);
      for (const icon of [fg.onToastPositive, fg.onToastWarning]) expect(contrast(icon, toast)).toBeGreaterThanOrEqual(LARGE);
    });

    it(`holds the inverted label on its fill in ${mode}`, () => {
      expect(contrast(fg.neutralInverted, bg.neutralInverted)).toBeGreaterThanOrEqual(TEXT);
      expect(contrast(fg.neutralInverted, bg.neutralInvertedPressed)).toBeGreaterThanOrEqual(LARGE);
      expect(contrast(fg.neutralInvertedMuted, bg.neutralInverted)).toBeGreaterThanOrEqual(TEXT);
    });

    it(`keeps text readable on the glass tint in ${mode}`, () => {
      expect(contrast(fg.neutral, over(bg.glassTint, bg.layerDefault))).toBeGreaterThanOrEqual(TEXT);
    });

    it(`draws the control outline further from the layer than the shape outline in ${mode}`, () => {
      expect(contrast(stroke.control, bg.layerDefault)).toBeGreaterThan(contrast(stroke.neutralWeak, bg.layerDefault));
    });
  }
});
