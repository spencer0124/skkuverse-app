const {
  withDangerousMod,
  withXcodeProject,
} = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const LOCALIZED_NAMES = {
  en: "skkuverse",
  ko: "스꾸버스",
  zh: "成均館 公交",
};

function iosLprojName(locale) {
  return locale === "zh" ? "zh-Hans" : locale;
}

function withLocalizedAppNameIOS(config, trackingUsage) {
  config = withDangerousMod(config, [
    "ios",
    (config) => {
      const iosDir = config.modRequest.platformProjectRoot;

      for (const [locale, name] of Object.entries(LOCALIZED_NAMES)) {
        const lprojDir = path.join(iosDir, `${iosLprojName(locale)}.lproj`);
        fs.mkdirSync(lprojDir, { recursive: true });

        let content = `CFBundleDisplayName = "${name}";\nCFBundleName = "${name}";\n`;
        if (trackingUsage?.[locale]) {
          content += `NSUserTrackingUsageDescription = ${JSON.stringify(trackingUsage[locale])};\n`;
        }
        fs.writeFileSync(path.join(lprojDir, "InfoPlist.strings"), content);
      }

      return config;
    },
  ]);

  config = withXcodeProject(config, (config) => {
    const proj = config.modResults;

    const variantGroup = proj.addLocalizationVariantGroup("InfoPlist.strings");
    const variantGroupKey = variantGroup.fileRef;

    for (const locale of Object.keys(LOCALIZED_NAMES)) {
      const region = iosLprojName(locale);
      proj.addKnownRegion(region);
      proj.addResourceFile(
        `${region}.lproj/InfoPlist.strings`,
        { variantGroup: true },
        variantGroupKey
      );
    }

    return config;
  });

  return config;
}

function withLocalizedAppNameAndroid(config) {
  return withDangerousMod(config, [
    "android",
    (config) => {
      const resDir = path.join(
        config.modRequest.platformProjectRoot,
        "app",
        "src",
        "main",
        "res"
      );

      for (const [locale, name] of Object.entries(LOCALIZED_NAMES)) {
        if (name === config.name) continue;

        const suffix = locale === "zh" ? "zh-rCN" : locale;
        const valuesDir = path.join(resDir, `values-${suffix}`);
        fs.mkdirSync(valuesDir, { recursive: true });

        const xml = [
          '<?xml version="1.0" encoding="utf-8"?>',
          "<resources>",
          `    <string name="app_name">${name}</string>`,
          "</resources>",
          "",
        ].join("\n");
        fs.writeFileSync(path.join(valuesDir, "strings.xml"), xml);
      }

      return config;
    },
  ]);
}

module.exports = function withLocalizedAppName(config, props = {}) {
  config = withLocalizedAppNameIOS(config, props.userTrackingUsageDescription);
  config = withLocalizedAppNameAndroid(config);
  return config;
};
