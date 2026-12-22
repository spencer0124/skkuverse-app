// QUIRK(kakao): pf.kakao.com reaches the app by universal link (iOS) or `intent://`
// (Android), so it never goes through /webview; the path is what Kakao's iOS SDK builds.
export const KAKAO_CHANNEL = {
  appUrl: 'kakaoplus://plusfriend/talk/chat/_cjxexdG',
  url: 'https://pf.kakao.com/_cjxexdG/chat',
};
