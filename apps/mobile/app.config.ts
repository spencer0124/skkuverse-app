import { ExpoConfig, ConfigContext } from "expo/config";
import { NAVER_MAP_CLIENT_ID, PROD_API_URL } from "./config/constants";
import { DECLARED_APP_PACKAGES, DECLARED_APP_SCHEMES } from "./config/external-apps";

const LOCAL_HOST_MARKERS = ["localhost", "127.0.0.1", "10.0.2.2", "http://"];

const SHIPPING_PROFILES = ["beta", "production"];

const ICON_BACKGROUND = "#1f3d2e";

const TRACKING_PURPOSE = {
  // conventions:allow-korean
  ko: "광고 식별자로 나에게 맞는 광고를 보여 드려요. 광고 수익으로 앱을 무료로 운영하고 있어요. 허용하지 않아도 모든 기능을 똑같이 쓸 수 있어요.",
  en: "Your advertising identifier is used to show you ads that fit you. Ad revenue keeps the app free. You can use every feature whether or not you allow it.",
  zh: "我们使用广告标识符为你展示更合适的广告，广告收入让应用保持免费。无论是否允许，你都可以使用全部功能。", // conventions:allow-korean
};

// Only expo-constants' build script writes `extra` into the binary, from Xcode's script phase
// or Gradle's createExpoConfig on every native build. Metro evaluates this file in its own process
// and serves `extra` to whoever reaches it.
const EVALUATED_FOR_BINARY = /[\\/]expo-constants[\\/]scripts[\\/]getAppConfig\.js$/.test(
  process.argv[1] ?? "",
);

function resolveBaseUrl(): string {
  const profile = process.env.EAS_BUILD_PROFILE ?? process.env.RELEASE_CHANNEL;
  const isShipping = profile !== undefined && SHIPPING_PROFILES.includes(profile);

  if (isShipping) {
    const localMarker = LOCAL_HOST_MARKERS.find((marker) =>
      PROD_API_URL.toLowerCase().includes(marker),
    );
    if (localMarker !== undefined) {
      const source =
        process.env.EAS_BUILD_PROFILE !== undefined
          ? "EAS_BUILD_PROFILE"
          : "RELEASE_CHANNEL";
      throw new Error(
        `PROD_API_URL is "${PROD_API_URL}", which points at a local ` +
          `development host (matched on "${localMarker}"), but ` +
          `${source} is "${profile}" — an artifact from that profile goes to ` +
          "real users, whose phones cannot reach it. This should be " +
          "impossible: PROD_API_URL is a committed constant in " +
          "apps/mobile/config/constants.js and EXPO_PUBLIC_BASE_URL is not " +
          "read on a shipping profile at all. Something upstream edited that " +
          "constant — fix it there, not here.",
      );
    }
    return PROD_API_URL;
  }

  // With no expo-dev-client, a debug build reads `extra`
  // from the app config compiled into the binary, so a changed override needs a
  // native rebuild (`expo run:ios`); restarting Metro changes nothing.
  return process.env.EXPO_PUBLIC_BASE_URL?.trim() || PROD_API_URL;
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "스꾸버스",
  slug: "skkubus",
  owner: "seungyongcho",
  version: "3.6.3",
  orientation: "default",
  icon: "./assets/images/icon.png",
  scheme: "skkuverse",
  userInterfaceStyle: "light",
  extra: {
    baseUrl: resolveBaseUrl(),
    // RN Firebase setenv()'s FIRAAppCheckDebugToken from provider.configure({ debugToken }), the
    // only App Check debug-token injection path that reliably works on iOS Simulator.
    ...(EVALUATED_FOR_BINARY &&
    process.env.EAS_BUILD_PROFILE === undefined &&
    process.env.RELEASE_CHANNEL === undefined
      ? {
          firebaseAppCheckDebugTokenIos:
            process.env.FIREBASE_APP_CHECK_DEBUG_TOKEN_IOS,
          firebaseAppCheckDebugTokenAndroid:
            process.env.FIREBASE_APP_CHECK_DEBUG_TOKEN_ANDROID,
        }
      : {}),
    eas: {
      projectId: "43e326a2-2f25-4317-a341-a107a52c5405",
    },
  },
  ios: {
    bundleIdentifier: "com.example.skkumap",
    // Read by @bacons/apple-targets for the extension targets' DEVELOPMENT_TEAM.
    appleTeamId: "95HGXTX76L",
    supportsTablet: true,
    buildNumber: "69",
    icon: "./assets/skkuverse-logo.icon",
    googleServicesFile: "./GoogleService-Info.plist",
    associatedDomains: ["applinks:skkuverse.com"],
    entitlements: {
      "aps-environment":
        process.env.APP_ENV === "development" ? "development" : "production",
    },
    requireFullScreen: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      UIBackgroundModes: ["remote-notification"],
      LSApplicationQueriesSchemes: [...DECLARED_APP_SCHEMES],
    },
  },
  android: {
    package: "com.zoyoong.skkubus",
    allowBackup: false,
    googleServicesFile: "./google-services.json",
    adaptiveIcon: {
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundColor: ICON_BACKGROUND,
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    blockedPermissions: ["android.permission.SYSTEM_ALERT_WINDOW"],
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        // The trailing slash is load-bearing: `pathPrefix` is a plain string
        // prefix, so "/p" would still match "/privacy".
        data: [{ scheme: "https", host: "skkuverse.com", pathPrefix: "/p/" }],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  plugins: [
    ["expo-screen-orientation", { initialOrientation: "DEFAULT" }],
    // RNFB 26 links Firebase through SPM by default, which refuses the static
    // frameworks below.
    ["@react-native-firebase/app", { ios: { disableSPM: true } }],
    "@react-native-firebase/auth",
    "@react-native-firebase/crashlytics",
    "@react-native-firebase/app-check",
    // RN Firebase's library manifest declares default_notification_color too, and only its own
    // plugin writes the tools:replace that lets this color win. Mods run last plugin first, so it stays listed after
    // this one. `defaultChannel` has no such escape and would fail the merge.
    [
      "expo-notifications",
      {
        icon: "./assets/images/notification-icon.png",
        color: ICON_BACKGROUND,
      },
    ],
    "@react-native-firebase/messaging",
    [
      "@hot-updater/expo",
      {
        channel:
          process.env.EAS_BUILD_PROFILE === "beta" ? "beta" : "production",
        publicKeyPath: "./keys/hot-updater-public.pem",
      },
    ],
    "@react-native-google-signin/google-signin",
    "expo-router",
    "./plugins/withNoDeviceTransfer",
    [
      "expo-build-properties",
      {
        ios: {
          useFrameworks: "static",
          // Expo SDK 56+ floor (React Native 0.85+). Below it expo-build-properties
          // refuses to evaluate the config at all.
          deploymentTarget: "16.4",
        },
        android: {
          extraMavenRepos: ["https://repository.map.naver.com/archive/maven"],
          manifestQueries: { package: [...DECLARED_APP_PACKAGES] },
          // Left in the APK, SoLoader looks only under Build.SUPPORTED_ABIS[0], not the ABI the
          // package manager installed, so an x86_64 emulator with ARM translation dies in MainApplication.onCreate
          // (facebook/react-native#55562). Dropping the x86 ABIs misses the reverse case. Costs on-device size.
          useLegacyPackaging: true,
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          // Hot-updater's in-process reload fallback sets this field by reflection, and R8 drops it.
          extraProguardRules:
            "-keepclassmembers class expo.modules.ExpoReactHostFactory$ExpoReactHostDelegate { private ** _jsBundleLoader; }",
        },
      },
    ],
    "./plugins/withR8",
    "./plugins/withFirebaseModularHeaders",
    "./plugins/withCrashlyticsNativeSymbols",
    "./plugins/withPushNotificationsCapability",
    "@bacons/apple-targets",
    ["./plugins/withLocalizedAppName", { userTrackingUsageDescription: TRACKING_PURPOSE }],
    [
      "expo-splash-screen",
      {
        backgroundColor: "#ffffff",
        image: "./assets/images/transparent_1x1.png",
        android: { image: "./assets/images/splash-icon.png", imageWidth: 160 },
      },
    ],
    [
      "expo-font",
      {
        fonts: [
          "./assets/fonts/WantedSans-Regular.otf",
          "./assets/fonts/WantedSans-Medium.otf",
          "./assets/fonts/WantedSans-Bold.otf",
          "./assets/fonts/TossFaceFontMac.ttf",
          "./assets/fonts/IBMPlexSansKR-Bold.ttf",
          "./assets/fonts/IBMPlexSansKR-SemiBold.ttf",
        ],
      },
    ],
    [
      "expo-localization",
      {
        supportedLocales: ["en", "ko", "zh"],
      },
    ],
    [
      // Location permission is declared HERE, not through the Naver Map plugin
      // below. That plugin accepts an `ios.NSLocationWhenInUseUsageDescription`
      // option and then writes the value to `NSLocationAlwaysUsageDescription`
      // instead (expo-config-plugin/build/index.js:15-17) — a different key,
      // deprecated since iOS 10. On iOS 11+ that leaves
      // `requestWhenInUseAuthorization` with no usage string, so the permission
      // prompt never appears and nothing errors. This plugin writes the correct
      // key and adds ACCESS_FINE_LOCATION / ACCESS_COARSE_LOCATION on Android.
      "expo-location",
      {
        // conventions:allow-korean
        locationWhenInUsePermission:
          "현위치를 지도에 표시하고 캠퍼스 내 위치를 안내하는 데 사용합니다.",
      },
    ],
    ["expo-tracking-transparency", { userTrackingPermission: TRACKING_PURPOSE.ko }],
    [
      "@mj-studio/react-native-naver-map",
      {
        client_id: NAVER_MAP_CLIENT_ID,
      },
    ],
    [
      "react-native-google-mobile-ads",
      {
        androidAppId: "ca-app-pub-5619947536545679~7806829793",
        iosAppId: "ca-app-pub-5619947536545679~7068085893",
        skAdNetworkItems: [
          "cstr6suwn9.skadnetwork",
          "22mmun2rn5.skadnetwork",
          "2fnua5tdw4.skadnetwork",
          "2u9pt9hc89.skadnetwork",
          "3qcr597p9d.skadnetwork",
          "3qy4746246.skadnetwork",
          "3rd42ekr43.skadnetwork",
          "3sh42y64q3.skadnetwork",
          "4468km3ulz.skadnetwork",
          "44jx6755aq.skadnetwork",
          "47vhws6wlr.skadnetwork",
          "4dzt52r2t5.skadnetwork",
          "4fzdc2evr5.skadnetwork",
          "578prtvx9j.skadnetwork",
          "7ug5zh24hu.skadnetwork",
          "8c4e2ghe7u.skadnetwork",
          "8s468mfl3y.skadnetwork",
          "97r2b46745.skadnetwork",
          "9t245vhmpl.skadnetwork",
          "a2p9lx4jpn.skadnetwork",
          "c3frkrj4fj.skadnetwork",
          "c6k4g5qg8m.skadnetwork",
          "cp8zw746q7.skadnetwork",
          "e5fvkxwrpn.skadnetwork",
          "f38h382jlk.skadnetwork",
          "gta9lk7p23.skadnetwork",
          "hs6bdukanm.skadnetwork",
          "k674qkevps.skadnetwork",
          "kbd757ywx3.skadnetwork",
          "kbmxgpxpgc.skadnetwork",
          "klf5c3l5u5.skadnetwork",
          "ludvb6z3bs.skadnetwork",
          "mlmmfzh3r3.skadnetwork",
          "n38lu8286q.skadnetwork",
          "p78axxw29g.skadnetwork",
          "ppxm28t8ap.skadnetwork",
          "s39g8k73mm.skadnetwork",
          "su67r6k2v3.skadnetwork",
          "t38b2kh725.skadnetwork",
          "tl55sbb4fm.skadnetwork",
          "uw77j35x4d.skadnetwork",
          "v4nxqhlyqp.skadnetwork",
          "v72qych5uu.skadnetwork",
          "v9wttpbfk9.skadnetwork",
          "vutu7akeur.skadnetwork",
          "wg4vff78zm.skadnetwork",
          "wzmmz9fp6w.skadnetwork",
          "y5ghdn5j9k.skadnetwork",
          "yclnxrl5pm.skadnetwork",
          "ydx93a7ass.skadnetwork",
        ],
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
    // @expo/cli turns this on only for a workspace, and
    // EXPO_NO_METRO_WORKSPACE_ROOT=1 in eas.json's beta and production env
    // stops it counting as one.
    autolinkingModuleResolution: true,
  },
});
