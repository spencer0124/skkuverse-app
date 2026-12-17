/**
 * Expo config plugin: build settings R8 needs, beyond expo-build-properties.
 *
 * Google Play requires R8 obfuscation, optimization and shrinking of at least
 * 25% each from 2027-02-15, read from the bundle's r8.json.
 * https://support.google.com/googleplay/android-developer/answer/18852573
 *
 * - AGP 8.12.3: React Native pins 8.12.0, whose R8 (8.12.14) writes r8.json
 *   statistics that Play ignores; 8.12.3 ships R8 8.12.22.
 *   https://developer.android.com/topic/performance/vitals/code-optimization
 * - proguard-android-optimize.txt: the default proguard-android.txt sets
 *   -dontoptimize, so Play would read 0% optimization.
 * - A 4 GB Gradle heap: R8 runs inside the Gradle daemon and runs out of memory
 *   at the template's 2 GB.
 *
 * Drop the AGP line once React Native pins 8.12.3 or later, and the ProGuard
 * line once the Expo template uses the optimize file (SDK 58).
 */
const {
  withAppBuildGradle,
  withGradleProperties,
  withProjectBuildGradle,
} = require("expo/config-plugins");

const AGP_VERSION = "8.12.3";
const AGP_UNPINNED = "classpath('com.android.tools.build:gradle')";
const AGP_PINNED = `classpath('com.android.tools.build:gradle:${AGP_VERSION}')`;
const DEFAULT_PROGUARD = 'getDefaultProguardFile("proguard-android.txt")';
const OPTIMIZE_PROGUARD = 'getDefaultProguardFile("proguard-android-optimize.txt")';
const JVM_ARGS = "-Xmx4096m -XX:MaxMetaspaceSize=512m";

function swap(contents, from, to, file) {
  if (contents.includes(to)) return contents;
  if (!contents.includes(from)) {
    throw new Error(`withR8: ${from} not found in ${file}; the template changed.`);
  }
  return contents.replace(from, to);
}

function setJvmArgs(properties) {
  const entry = properties.find(
    (item) => item.type === "property" && item.key === "org.gradle.jvmargs",
  );
  if (entry) entry.value = JVM_ARGS;
  else properties.push({ type: "property", key: "org.gradle.jvmargs", value: JVM_ARGS });
  return properties;
}

module.exports = function withR8(config) {
  config = withProjectBuildGradle(config, (config) => {
    config.modResults.contents = swap(config.modResults.contents, AGP_UNPINNED, AGP_PINNED, "android/build.gradle");
    return config;
  });
  config = withAppBuildGradle(config, (config) => {
    config.modResults.contents = swap(config.modResults.contents, DEFAULT_PROGUARD, OPTIMIZE_PROGUARD, "android/app/build.gradle");
    return config;
  });
  return withGradleProperties(config, (config) => {
    config.modResults = setJvmArgs(config.modResults);
    return config;
  });
};

module.exports.swap = swap;
module.exports.setJvmArgs = setJvmArgs;
