import {
  isNativeCarMediaAvailable,
  launchNativeCarLink,
  openNativeExternalUrl,
} from './bluetoothMedia';
import { isAndroidDevice } from './maps';

export const DEFAULT_CARPLAY_PACKAGE = 'com.shihab.diplay';
export const DIPLAY_DOWNLOAD_URL = 'https://diplay.org/download/';

export const DEFAULT_ANDROID_AUTO_PACKAGE = 'com.google.android.projection.gearhead';
export const ANDROID_AUTO_DOWNLOAD_URL =
  'https://play.google.com/store/apps/details?id=com.google.android.projection.gearhead';
export const HEADUNIT_RELOADED_URL =
  'https://play.google.com/store/apps/details?id=gb.xxy.hr';

export const CARPLAY_FALLBACK_PACKAGES = [
  'com.shihab.diplay',
  'com.zjinnova.zlink',
  'com.tlink.app',
  'cn.manstep.phonemirrorBox',
  'com.carlink.carlink',
  'com.link.carlink',
  'net.easyconn',
];

export const ANDROID_AUTO_FALLBACK_PACKAGES = [
  'com.google.android.projection.gearhead',
  'gb.xxy.hr',
  'com.zjinnova.zlink',
  'com.tlink.app',
  'cn.manstep.phonemirrorBox',
  'com.carlink.carlink',
  'com.link.carlink',
  'net.easyconn',
];

export interface LaunchResult {
  launched: boolean;
  matchedPackage: string;
  viaNative: boolean;
}

export function getDiPlayLaunchUrl(packageName = DEFAULT_CARPLAY_PACKAGE): string {
  const pkg = packageName.trim() || DEFAULT_CARPLAY_PACKAGE;
  if (isAndroidDevice()) {
    const fallback = encodeURIComponent(DIPLAY_DOWNLOAD_URL);
    return `intent:#Intent;package=${encodeURIComponent(
      pkg
    )};action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=${fallback};end`;
  }
  return DIPLAY_DOWNLOAD_URL;
}

export function getAndroidAutoLaunchUrl(packageName = DEFAULT_ANDROID_AUTO_PACKAGE): string {
  const pkg = packageName.trim() || DEFAULT_ANDROID_AUTO_PACKAGE;
  if (isAndroidDevice()) {
    const fallback = encodeURIComponent(ANDROID_AUTO_DOWNLOAD_URL);
    return `intent:#Intent;package=${encodeURIComponent(
      pkg
    )};action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=${fallback};end`;
  }
  return ANDROID_AUTO_DOWNLOAD_URL;
}

function triggerAnchor(url: string, openNewTab: boolean): void {
  const a = document.createElement('a');
  a.href = url;
  if (openNewTab) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Opens an external URL (DiPlay download page, Play Store, etc.) reliably
 * both inside the Android APK (via native ACTION_VIEW) and in browsers.
 */
export async function openPhoneLinkUrl(url: string): Promise<void> {
  if (isNativeCarMediaAvailable()) {
    const ok = await openNativeExternalUrl(url);
    if (ok) return;
  }
  triggerAnchor(url, !isAndroidDevice());
}

/**
 * Launches Apple CarPlay (DiPlay) directly via Android PackageManager inside
 * the APK so it works reliably on car head units where WebView blocks intent:// links.
 */
export async function openDiPlay(
  packageName = DEFAULT_CARPLAY_PACKAGE
): Promise<LaunchResult> {
  const pkg = packageName.trim() || DEFAULT_CARPLAY_PACKAGE;
  if (isNativeCarMediaAvailable()) {
    const res = await launchNativeCarLink(
      pkg,
      CARPLAY_FALLBACK_PACKAGES,
      'diplay,carplay,zlink,tlink,carlink,autokit'
    );
    return { ...res, viaNative: true };
  }
  triggerAnchor(getDiPlayLaunchUrl(pkg), !isAndroidDevice());
  return { launched: true, matchedPackage: pkg, viaNative: false };
}

/**
 * Launches Android Auto (or head-unit Android Auto receiver like Headunit Reloaded,
 * ZLink, TLink, CarLink, EasyConnect) directly via Android PackageManager inside the APK.
 */
export async function openAndroidAuto(
  packageName = DEFAULT_ANDROID_AUTO_PACKAGE
): Promise<LaunchResult> {
  const pkg = packageName.trim() || DEFAULT_ANDROID_AUTO_PACKAGE;
  if (isNativeCarMediaAvailable()) {
    const res = await launchNativeCarLink(
      pkg,
      ANDROID_AUTO_FALLBACK_PACKAGES,
      'android auto,headunit reloaded,zlink,tlink,carlink,easyconn,speedplay,carletter,gearhead'
    );
    return { ...res, viaNative: true };
  }
  triggerAnchor(getAndroidAutoLaunchUrl(pkg), !isAndroidDevice());
  return { launched: true, matchedPackage: pkg, viaNative: false };
}
