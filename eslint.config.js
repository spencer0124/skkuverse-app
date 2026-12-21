const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");
const sds = require("./scripts/eslint/plugin-sds.cjs");
const sdsExceptions = require("./scripts/eslint/sds-exceptions.cjs");
const arch = require("./scripts/eslint/plugin-arch.cjs");

const APP_UI = ["apps/mobile/app/**/*.{ts,tsx}", "apps/mobile/src/**/*.{ts,tsx}"];
const SDS_UI = [...APP_UI, "packages/sds/src/**/*.{ts,tsx}"];
const NOT_UI_CODE = ["**/__tests__/**", "**/*.test.*", "**/*.typetest.*"];
const APP_AND_SHARED = [...APP_UI, "packages/shared/src/**/*.{ts,tsx}"];

const USE_COLOR_SCHEME = {
  name: "react-native",
  importNames: ["useColorScheme"],
  message:
    "Read the scheme from SDS: useResolvedScheme(), useSemanticColors() or createThemedStyles() from @skkuverse/sds. The OS's answer ignores the app's colorMode policy.",
};

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["**/dist/**", "**/.expo/**", "**/*.generated.ts", ".claude/**"],
  },
  {
    rules: {
      "import/no-unresolved": "off",
    },
  },
  {
    ignores: ["apps/mobile/src/platform/handoff.ts"],
    rules: {
      "no-restricted-properties": [
        "error",
        ...[
          ["Linking", "openURL", "openExternalUrl"],
          ["Linking", "openSettings", "openAppSettings"],
          ["Linking", "sendIntent", "sendSettingsIntent"],
          ["WebBrowser", "openBrowserAsync", "openInAppBrowser"],
          ["Share", "share", "shareContent"],
        ].map(([object, property, wrapper]) => ({
          object,
          property,
          message: `Use ${wrapper}() from @/platform/handoff, which marks the hand-off for app_foreground.`,
        })),
      ],
    },
  },
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            USE_COLOR_SCHEME,
            {
              name: "@skkuverse/sds",
              importNames: ["Result", "ErrorPage"],
              message:
                'Deprecated. Use ResultSection from @skkuverse/sds (ADR 0015). See RESULT-01 in packages/sds/SDS.md "Lint rules".',
            },
            {
              name: "@skkuverse/sds",
              importNames: ["useAdaptive", "AdaptiveColorProvider", "colorSeeds", "getAdaptiveColors"],
              message:
                'The TDS theme layer. Read a role through useSemanticColors() or createThemedStyles(), and pin a subtree\'s scheme with ColorSchemeProvider. See COLOR-01 in packages/sds/SDS.md "Lint rules".',
            },
          ],
          patterns: [
            {
              group: ["@skkuverse/sds/*", "@skkuverse/shared/*", "!@skkuverse/shared/schema"],
              message:
                "Import from the package index: SDS and shared internals are not API, and a recipe table a screen needs belongs in the index.",
            },
          ],
        },
      ],
    },
  },
  {
    ignores: ["**/__tests__/**", "**/*.test.*"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "SpreadElement[argument.object.name='SdsTypo'] ~ Property[key.name='fontWeight']",
          message:
            "Overriding fontWeight on an SdsTypo token loses the font on Android. Spread `...wantedSans('<weight>')` instead.",
        },
        {
          selector: "Property[key.name='fontFamily'] > Literal[value=/^WantedSans/]",
          message:
            "Spell WantedSans through `...wantedSans('<weight>')` (or an SdsTypo token), which picks the Android font file.",
        },
        {
          selector:
            "MemberExpression[object.name='SdsSpacing'][property.name=/^(xxs|xs|sm|md|base|lg|xl|xxl)$/]",
          message: "A TDS spacing name. Use the SEED step: xxs→x0_5, xs→x1, sm→x2, md→x3, base→x4, lg→x5, xl→x6, xxl→x8.",
        },
        {
          selector: "MemberExpression[object.name='SdsRadius'][property.name=/^(xs|sm|md|lg|xl)$/]",
          message: "A TDS radius name. Use the SEED step: xs→r1, sm→r2, md→r3, lg→r3_5, xl→r4.",
        },
      ],
    },
  },
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    plugins: { sds },
    rules: {
      "sds/require-disable-reason": "error",
    },
  },
  {
    files: SDS_UI,
    ignores: NOT_UI_CODE,
    rules: {
      "sds/no-color-in-string": "error",
      "sds/no-static-theme": "error",
      "sds/no-font-family-literal": "error",
      "sds/no-vector-icons": "error",
      "sds/no-sds-colors": "error",
      "sds/no-color-literal": "error",
      "sds/no-raw-shadow": "error",
      "sds/no-fixed-scheme": "error",
      "sds/no-entering-over-glass": "error",
      "sds/role-placement": "error",
      "sds/no-rn-text": "error",
      "sds/no-type-size-literal": "error",
      "sds/no-font-weight-literal": "error",
      "sds/no-spacing-literal": "error",
      "sds/no-radius-literal": "error",
      "sds/no-rn-pressable": "error",
      "sds/no-press-opacity": "error",
      "sds/no-rn-primitive": "error",
      "sds/android-accessibility-role": "error",
    },
  },
  {
    files: APP_UI,
    ignores: NOT_UI_CODE,
    rules: {
      "sds/no-role-cast": "error",
      "sds/no-handbuilt-part": "error",
    },
  },
  {
    files: ["packages/sds/src/components/**/*.{ts,tsx}"],
    ignores: NOT_UI_CODE,
    rules: {
      "sds/no-use-adaptive": "error",
    },
  },
  {
    files: ["packages/sds/src/components/**/*Recipe.ts"],
    rules: {
      "sds/recipe-type-imports": "error",
    },
  },
  {
    files: APP_UI,
    ignores: NOT_UI_CODE,
    plugins: { arch },
    rules: {
      "arch/banned-folder-door": "error",
      "arch/data-direction": "error",
      "arch/feature-door": "error",
      "arch/file-size": "error",
      "arch/layer-imports": "error",
      "arch/pure-files": "error",
      "arch/shared-io": "error",
      "arch/sibling-import": "error",
      "arch/store-access": "error",
      "arch/view-data": "error",
      "max-statements-per-line": ["error", { max: 1 }],
    },
  },
  {
    files: [...APP_UI, "apps/mobile/index.ts"],
    ignores: NOT_UI_CODE,
    plugins: { arch },
    rules: {
      "arch/platform-sdk": "error",
    },
  },
  {
    files: APP_AND_SHARED,
    ignores: NOT_UI_CODE,
    plugins: { arch },
    rules: {
      "arch/schema-cast": "error",
      "arch/tolerant-schema": "error",
      "arch/zod-usage": "error",
    },
  },
  ...sdsExceptions.map(({ files, rules }) => ({
    files,
    rules: Object.fromEntries(rules.map((rule) => [rule, "off"])),
  })),
]);
