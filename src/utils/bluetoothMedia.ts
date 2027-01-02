export type MediaSourceType = 'carplay' | 'bluetooth' | 'media' | 'none';

export interface BluetoothMediaState {
  available: boolean;
  connected: boolean;
  carplayActive: boolean;
  sourceType: MediaSourceType;
  deviceName: string;
  playing: boolean;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  positionSec: number;
  sourceApp: string;
  volume: number; // 0..1
  hasNotificationAccess: boolean;
}

export interface InstalledApp {
  label: string;
  packageName: string;
  icon: string;
}

interface NativeCarMediaPlugin {
  getState: () => Promise<Partial<BluetoothMediaState>>;
  playPause: () => Promise<void>;
  play: () => Promise<void>;
  pause: () => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  setVolume: (opts: { level: number }) => Promise<void>;
  setAutoPlay: (opts: { enabled: boolean }) => Promise<void>;
  setCarPlayPackage: (opts: { packageName: string }) => Promise<void>;
  setAndroidAutoPackage: (opts: { packageName: string }) => Promise<void>;
  openNotificationSettings: () => Promise<void>;
  openBluetoothSettings: () => Promise<void>;
  openHomeSettings: () => Promise<void>;
  getInstalledApps: () => Promise<{ apps: InstalledApp[] }>;
  launchApp: (opts: { packageName: string }) => Promise<{ launched?: boolean; packageName?: string }>;
  launchCarLink: (opts: {
    packageName: string;
    fallbacks?: string[];
    labelHint?: string;
  }) => Promise<{ launched?: boolean; matchedPackage?: string }>;
  openExternalUrl: (opts: { url: string }) => Promise<{ opened?: boolean }>;
  makePhoneCall: (opts: { number: string }) => Promise<{
    started?: boolean;
    method?: 'call' | 'dial' | 'bt-app' | 'none';
  }>;
  openBtPhoneApp: () => Promise<{ opened?: boolean }>;
  addListener: (
    eventName: 'mediaChanged',
    listener: (state: Partial<BluetoothMediaState>) => void
  ) =>
    | { remove: () => void | Promise<void> }
    | Promise<{ remove: () => void | Promise<void> }>;
}

const DEFAULT_BT_STATE: BluetoothMediaState = {
  available: false,
  connected: false,
  carplayActive: false,
  sourceType: 'none',
  deviceName: '',
  playing: false,
  title: '',
  artist: '',
  album: '',
  durationSec: 0,
  positionSec: 0,
  sourceApp: '',
  volume: 0.72,
  hasNotificationAccess: false,
};

function getNativePlugin(): NativeCarMediaPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (
    window as unknown as {
      Capacitor?: { Plugins?: { CarMedia?: NativeCarMediaPlugin } };
    }
  ).Capacitor;
  return cap?.Plugins?.CarMedia ?? null;
}

export function isNativeCarMediaAvailable(): boolean {
  return getNativePlugin() !== null;
}

function normalizeState(raw?: Partial<BluetoothMediaState>): BluetoothMediaState {
  if (!raw) return DEFAULT_BT_STATE;
  const sourceType: MediaSourceType =
    raw.sourceType === 'carplay' || raw.sourceType === 'bluetooth' || raw.sourceType === 'media'
      ? raw.sourceType
      : raw.carplayActive
      ? 'carplay'
      : raw.connected
      ? 'bluetooth'
      : 'none';
  return {
    available: true,
    connected: Boolean(raw.connected),
    carplayActive: Boolean(raw.carplayActive) || sourceType === 'carplay',
    sourceType,
    deviceName: raw.deviceName ?? '',
    playing: Boolean(raw.playing),
    title: raw.title ?? '',
    artist: raw.artist ?? '',
    album: raw.album ?? '',
    durationSec: typeof raw.durationSec === 'number' ? raw.durationSec : 0,
    positionSec: typeof raw.positionSec === 'number' ? raw.positionSec : 0,
    sourceApp: raw.sourceApp ?? '',
    volume: typeof raw.volume === 'number' ? Math.max(0, Math.min(1, raw.volume)) : 0.72,
    hasNotificationAccess: Boolean(raw.hasNotificationAccess),
  };
}

export async function getBluetoothMediaState(): Promise<BluetoothMediaState> {
  const plugin = getNativePlugin();
  if (!plugin) return DEFAULT_BT_STATE;
  try {
    const raw = await plugin.getState();
    return normalizeState(raw);
  } catch {
    return DEFAULT_BT_STATE;
  }
}

export function subscribeBluetoothMedia(
  onUpdate: (state: BluetoothMediaState) => void
): () => void {
  const plugin = getNativePlugin();
  if (!plugin || typeof plugin.addListener !== 'function') return () => {};

  type ListenerHandle = { remove: () => void | Promise<void> };
  let active = true;
  let removeHandle: ListenerHandle | null = null;

  try {
    const result = plugin.addListener('mediaChanged', (raw) => {
      if (active) onUpdate(normalizeState(raw));
    });

    if (result && typeof (result as Promise<ListenerHandle>).then === 'function') {
      void (result as Promise<ListenerHandle>)
        .then((h) => {
          if (active) {
            removeHandle = h;
          } else if (h && typeof h.remove === 'function') {
            void Promise.resolve(h.remove()).catch(() => {});
          }
        })
        .catch(() => {
          // ignore
        });
    } else if (result && typeof (result as ListenerHandle).remove === 'function') {
      removeHandle = result as ListenerHandle;
    }
  } catch {
    // ignore listener errors on older WebViews
  }

  return () => {
    active = false;
    if (removeHandle && typeof removeHandle.remove === 'function') {
      try {
        void Promise.resolve(removeHandle.remove()).catch(() => {});
      } catch {
        // ignore
      }
    }
  };
}

export async function btPlayPause(): Promise<boolean> {
  const plugin = getNativePlugin();
  if (!plugin) return false;
  try {
    await plugin.playPause();
    return true;
  } catch {
    return false;
  }
}

export async function btNext(): Promise<boolean> {
  const plugin = getNativePlugin();
  if (!plugin) return false;
  try {
    await plugin.next();
    return true;
  } catch {
    return false;
  }
}

export async function btPrevious(): Promise<boolean> {
  const plugin = getNativePlugin();
  if (!plugin) return false;
  try {
    await plugin.previous();
    return true;
  } catch {
    return false;
  }
}

export async function btSetVolume(level: number): Promise<boolean> {
  const plugin = getNativePlugin();
  if (!plugin) return false;
  try {
    await plugin.setVolume({ level: Math.max(0, Math.min(1, level)) });
    return true;
  } catch {
    return false;
  }
}

export async function btSetAutoPlay(enabled: boolean): Promise<void> {
  const plugin = getNativePlugin();
  if (!plugin) return;
  try {
    await plugin.setAutoPlay({ enabled });
  } catch {
    // ignore
  }
}

export async function btSetCarPlayPackage(packageName: string): Promise<void> {
  const plugin = getNativePlugin();
  if (!plugin) return;
  try {
    await plugin.setCarPlayPackage({ packageName });
  } catch {
    // ignore
  }
}

export async function btOpenNotificationSettings(): Promise<void> {
  const plugin = getNativePlugin();
  if (!plugin) return;
  try {
    await plugin.openNotificationSettings();
  } catch {
    // ignore
  }
}

export async function btOpenBluetoothSettings(): Promise<void> {
  const plugin = getNativePlugin();
  if (!plugin) return;
  try {
    await plugin.openBluetoothSettings();
  } catch {
    // ignore
  }
}

export async function openHomeLauncherSettings(): Promise<void> {
  const plugin = getNativePlugin();
  if (!plugin) return;
  try {
    await plugin.openHomeSettings();
  } catch {
    // ignore
  }
}

export async function getInstalledHeadUnitApps(): Promise<InstalledApp[]> {
  const plugin = getNativePlugin();
  if (!plugin) return [];
  try {
    const res = await plugin.getInstalledApps();
    return Array.isArray(res?.apps) ? res.apps : [];
  } catch {
    return [];
  }
}

export async function btSetAndroidAutoPackage(packageName: string): Promise<void> {
  const plugin = getNativePlugin();
  if (!plugin) return;
  try {
    await plugin.setAndroidAutoPackage({ packageName });
  } catch {
    // ignore
  }
}

export async function launchHeadUnitApp(packageName: string): Promise<boolean> {
  const plugin = getNativePlugin();
  if (!plugin) return false;
  try {
    const res = await plugin.launchApp({ packageName });
    return Boolean(res?.launched);
  } catch {
    return false;
  }
}

export async function launchNativeCarLink(
  packageName: string,
  fallbacks: string[],
  labelHint: string
): Promise<{ launched: boolean; matchedPackage: string }> {
  const plugin = getNativePlugin();
  if (!plugin) return { launched: false, matchedPackage: '' };
  try {
    const res = await plugin.launchCarLink({ packageName, fallbacks, labelHint });
    return {
      launched: Boolean(res?.launched),
      matchedPackage: res?.matchedPackage ?? '',
    };
  } catch {
    return { launched: false, matchedPackage: '' };
  }
}

export async function openNativeExternalUrl(url: string): Promise<boolean> {
  const plugin = getNativePlugin();
  if (!plugin) return false;
  try {
    const res = await plugin.openExternalUrl({ url });
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export interface CallResult {
  started: boolean;
  method: 'call' | 'dial' | 'bt-app' | 'web' | 'none';
}

export async function dialPhoneNumber(number: string): Promise<CallResult> {
  const clean = number.replace(/[^0-9+*#,;]/g, '');
  if (!clean) return { started: false, method: 'none' };

  const plugin = getNativePlugin();
  if (plugin) {
    try {
      const res = await plugin.makePhoneCall({ number: clean });
      return {
        started: Boolean(res?.started),
        method: res?.method ?? 'none',
      };
    } catch {
      return { started: false, method: 'none' };
    }
  }

  // Browser / mobile fallback using tel: link
  try {
    const a = document.createElement('a');
    a.href = `tel:${encodeURIComponent(clean)}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return { started: true, method: 'web' };
  } catch {
    return { started: false, method: 'none' };
  }
}

export async function openHeadUnitPhoneApp(): Promise<boolean> {
  const plugin = getNativePlugin();
  if (!plugin) return false;
  try {
    const res = await plugin.openBtPhoneApp();
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export { DEFAULT_BT_STATE };
