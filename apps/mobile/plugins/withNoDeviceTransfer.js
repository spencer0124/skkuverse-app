/**
 * Expo config plugin: keep Android app data on the install that wrote it.
 *
 * WHY: a restore or a reinstall must look like a fresh install. Local state
 * holds the device id that keys push registration, the first-launch stamp that
 * defers App Check on a fresh install, OTA bundles and SDK install state, and
 * none of it is true on another install. `android.allowBackup: false` stops
 * cloud backup only. On Android 12 and later a device-to-device transfer can
 * ignore that flag and follow the data extraction rules alone
 * (developer.android.com/about/versions/12/behavior-changes-12#backup-restore),
 * and with no rules it copies every file, so this excludes every domain.
 *
 * Backup would not keep anyone signed in: Firebase Auth encrypts its stored
 * user with an Android Keystore key, which never leaves the install. Notice
 * preferences come back from Firestore at the next sign-in.
 */
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require("expo/config-plugins");
const fs = require("fs");
const path = require("path");

const RULES_NAME = "no_device_transfer";

const DOMAINS = [
  "root",
  "file",
  "database",
  "sharedpref",
  "external",
  "device_root",
  "device_file",
  "device_database",
  "device_sharedpref",
];

const RULES = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <device-transfer>
${DOMAINS.map((domain) => `    <exclude domain="${domain}" path="."/>`).join("\n")}
  </device-transfer>
</data-extraction-rules>
`;

module.exports = function withNoDeviceTransfer(config) {
  if (config.android?.allowBackup !== false) {
    throw new Error(
      "withNoDeviceTransfer: set android.allowBackup to false. These rules cover device transfer only, so cloud backup would copy everything.",
    );
  }

  config = withAndroidManifest(config, (config) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    application.$["android:dataExtractionRules"] = `@xml/${RULES_NAME}`;
    return config;
  });

  return withDangerousMod(config, [
    "android",
    (config) => {
      const dir = path.join(config.modRequest.platformProjectRoot, "app/src/main/res/xml");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${RULES_NAME}.xml`), RULES);
      return config;
    },
  ]);
};
