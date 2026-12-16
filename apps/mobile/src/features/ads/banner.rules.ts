import type { Platform } from 'react-native';

interface Screen {
  width: number;
  height: number;
}

/** EVIDENCE: the formula compiled into play-services-ads-api 25.6.0 for the standard anchored adaptive size, in dp. */
function androidAnchoredHeight(screen: Screen): number {
  const width = Math.floor(screen.width);
  const cap = Math.min(90, Math.round(screen.height * 0.15));
  let height: number;
  if (width > 655) height = Math.round((width / 728) * 90);
  else if (width > 632) height = 81;
  else if (width > 526) height = Math.round((width / 468) * 60);
  else if (width > 432) height = 68;
  else height = Math.round((width / 320) * 50);
  return Math.max(50, Math.min(height, cap));
}

/** WHY: the slot is reserved before load at the height the SDK will ask for, so nothing shifts when the ad arrives. */
export function bannerSlotHeight(os: typeof Platform.OS, screen: Screen): number {
  if (os === 'android') return androidAnchoredHeight(screen);
  if (screen.width <= 400) return 50;
  if (screen.width <= 728) return 60;
  return 90;
}
