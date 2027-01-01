import { isAndroidDevice } from './maps';

export const DEFAULT_CARPLAY_PACKAGE = 'com.shihab.diplay';
export const DIPLAY_DOWNLOAD_URL = 'https://diplay.org/download/';

/**
 * Builds an Android intent URI that launches the installed DiPlay CarPlay
 * receiver app directly on Android head units (including inside Capacitor APK).
 * Falls back to the official DiPlay download page if the app is not installed.
 */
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

export function openDiPlay(packageName = DEFAULT_CARPLAY_PACKAGE): void {
  const url = getDiPlayLaunchUrl(packageName);
  const android = isAndroidDevice();

  const a = document.createElement('a');
  a.href = url;
  if (!android) {
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
