/** @type {ReadonlyArray<{ ios: readonly string[]; android: string }>} */
exports.EXTERNAL_APPS = [
  { ios: ['instagram'], android: 'com.instagram.android' },
  { ios: ['kakaotalk', 'kakaolink', 'kakaoplus'], android: 'com.kakao.talk' },
  { ios: ['nmap'], android: 'com.nhn.android.nmap' },
  { ios: ['kakaomap'], android: 'net.daum.android.map' },
  { ios: ['naversearchapp'], android: 'com.nhn.android.search' },
  { ios: ['navercafe'], android: 'com.nhn.android.navercafe' },
  { ios: ['naverblog2'], android: 'com.nhn.android.blog' },
];

/** @type {readonly string[]} */
exports.APP_LINK_HOSTS = [
  'instagram.com',
  'open.kakao.com',
  'pf.kakao.com',
  'youtube.com',
  'youtu.be',
  'zoom.us',
];

/** @type {readonly string[]} */
exports.DECLARED_APP_SCHEMES = exports.EXTERNAL_APPS.flatMap((app) => app.ios);

/** @type {readonly string[]} */
exports.DECLARED_APP_PACKAGES = exports.EXTERNAL_APPS.map((app) => app.android);

/** @type {readonly string[]} */
exports.OPENABLE_APP_SCHEMES = [
  ...exports.DECLARED_APP_SCHEMES,
  'youtube',
  'vnd.youtube',
  'spotify',
];
