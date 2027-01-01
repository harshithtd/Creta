/**
 * Opens Google Maps directly.
 * - On Android (including Capacitor car head-unit APK), uses native `geo:` /
 *   `google.navigation:` intents which Android opens straight in Google Maps.
 * - On desktop/other browsers, opens Google Maps in a new tab via anchor click
 *   (avoiding blocked window.open popups).
 */
export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent);
}

export function getGoogleMapsUrl(query?: string, navigate = false): string {
  const trimmed = query?.trim();
  const android = isAndroidDevice();

  if (android) {
    if (trimmed) {
      return navigate
        ? `google.navigation:q=${encodeURIComponent(trimmed)}`
        : `geo:12.9716,77.5946?q=${encodeURIComponent(trimmed)}`;
    }
    return 'geo:12.9716,77.5946?q=Bengaluru';
  }

  if (trimmed) {
    return navigate
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(trimmed)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
  }

  return 'https://www.google.com/maps/@12.9716,77.5946,13z';
}

export function openGoogleMaps(query?: string, navigate = false): void {
  const url = getGoogleMapsUrl(query, navigate);
  const android = isAndroidDevice();

  if (android && (url.startsWith('geo:') || url.startsWith('google.navigation:'))) {
    // Navigate via anchor element so Android WebView / Capacitor triggers ACTION_VIEW
    const a = document.createElement('a');
    a.href = url;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }

  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
