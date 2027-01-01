import { DEFAULT_WARNINGS } from '../data/catalog';
import { AppSettings } from '../types';

const STORAGE_KEY = 'my_car_app_settings_v3';
const LEGACY_STORAGE_KEY = 'my_car_app_settings_v2';

export const DEFAULT_SETTINGS: AppSettings = {
  driverName: 'Driver',
  welcomeTitle: '',
  badgeStyle: 'Toyota',
  themeId: 'blue',
  carId: 'toyota-fortuner-d4d',
  paintId: 'original',
  rimId: 'silver',
  plateStyle: 'none',
  plateText: 'MYC 2026',
  customCarPhoto: null,
  customHeadlights: [
    { x: 20.0, y: 49.0 },
    { x: 39.2, y: 49.8 },
  ],
  welcomeEnabled: true,
  welcomeSpeech: false,
  goodbyeEnabled: true,
  customWelcomeAudio: '/assets/aistudio/harshith_airlines_f78956d7.mp3',
  customWelcomeAudioName: 'harshith_airlines.mp3',
  headlightsOn: false,
  daylightBoost: false,
  unitsSpeed: 'kmh',
  unitsTemp: 'c',
  obdMode: 'demo',
  obdAddress: '192.168.0.10:35000',
  widgets: ['rpm', 'coolant', 'outsideTemp', 'battery'],
  bests: {
    '0-60': 5.3,
    '0-80': 7.0,
    '0-100': 8.7,
  },
  warningChime: true,
  warnings: DEFAULT_WARNINGS,
  carplayPackage: 'com.shihab.diplay',
  androidAutoPackage: 'com.google.android.projection.gearhead',
  defaultPhoneLink: 'carplay',
  btAutoPlay: true,
};

export function loadSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // One-time smooth migration from v2: preserve user preferences while switching startup car/badge to Toyota Fortuner
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as Partial<AppSettings>;
        const migrated: AppSettings = {
          ...DEFAULT_SETTINGS,
          ...legacy,
          badgeStyle: 'Toyota',
          carId: 'toyota-fortuner-d4d',
          customHeadlights: DEFAULT_SETTINGS.customHeadlights,
          bests: {
            ...DEFAULT_SETTINGS.bests,
            ...(legacy.bests ?? {}),
          },
          warnings: Array.isArray(legacy.warnings) ? legacy.warnings : DEFAULT_WARNINGS,
          widgets:
            Array.isArray(legacy.widgets) && legacy.widgets.length === 4
              ? (legacy.widgets as AppSettings['widgets'])
              : DEFAULT_SETTINGS.widgets,
        };
        saveSettings(migrated);
        return migrated;
      }
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      driverName: typeof parsed.driverName === 'string' ? parsed.driverName : DEFAULT_SETTINGS.driverName,
      welcomeTitle: typeof parsed.welcomeTitle === 'string' ? parsed.welcomeTitle : DEFAULT_SETTINGS.welcomeTitle,
      carplayPackage:
        typeof parsed.carplayPackage === 'string' && parsed.carplayPackage.trim()
          ? parsed.carplayPackage
          : DEFAULT_SETTINGS.carplayPackage,
      androidAutoPackage:
        typeof parsed.androidAutoPackage === 'string' && parsed.androidAutoPackage.trim()
          ? parsed.androidAutoPackage
          : DEFAULT_SETTINGS.androidAutoPackage,
      defaultPhoneLink:
        parsed.defaultPhoneLink === 'android-auto' ? 'android-auto' : 'carplay',
      customWelcomeAudio: parsed.customWelcomeAudio || DEFAULT_SETTINGS.customWelcomeAudio,
      customWelcomeAudioName: parsed.customWelcomeAudio
        ? parsed.customWelcomeAudioName ?? DEFAULT_SETTINGS.customWelcomeAudioName
        : DEFAULT_SETTINGS.customWelcomeAudioName,
      bests: {
        ...DEFAULT_SETTINGS.bests,
        ...(parsed.bests ?? {}),
      },
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : DEFAULT_WARNINGS,
      widgets:
        Array.isArray(parsed.widgets) && parsed.widgets.length === 4
          ? (parsed.widgets as AppSettings['widgets'])
          : DEFAULT_SETTINGS.widgets,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota exceeded (e.g. very large uploaded photo)
  }
}

export function formatSpeed(kmh: number, unit: 'kmh' | 'mph'): number {
  return unit === 'mph' ? Math.round(kmh * 0.621371) : Math.round(kmh);
}

export function formatTemp(c: number, unit: 'c' | 'f'): number {
  return unit === 'f' ? Math.round((c * 9) / 5 + 32) : Math.round(c);
}

export function formatDriveMinutes(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs}h ${rem}m`;
}

export function formatClockTime(d: Date): string {
  const h = d.getHours().toString().padStart(2, '0');
  const m = d.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}
