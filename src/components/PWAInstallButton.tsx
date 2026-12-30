import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-300">
        <Smartphone className="h-4 w-4" />
        <span>Installed on head unit</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-full bg-white text-[#08090c] font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap ${
          compact ? 'min-h-[42px] px-4 text-xs' : 'min-h-[48px] px-6 text-xs tracking-[0.08em]'
        }`}
      >
        <Download className="h-4 w-4" />
        <span>Install on Head Unit</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`flex items-center justify-center gap-2 rounded-full border border-white/[0.16] bg-white/[0.08] text-white font-semibold transition-colors hover:bg-white/15 whitespace-nowrap ${
          compact ? 'min-h-[42px] px-4 text-xs' : 'min-h-[48px] px-5 text-xs tracking-[0.08em]'
        }`}
      >
        <Download className="h-4 w-4" />
        <span>How to Install</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-white/[0.14] bg-[#11141a] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-xl font-semibold text-white">
                {isIOS ? 'Install on iPhone / iPad' : 'Install on Android Head Unit'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-zinc-200 hover:bg-white/15"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-zinc-300 list-decimal list-inside leading-relaxed">
                <li>Tap the <strong>Share</strong> button in Safari.</li>
                <li>Select <strong>Add to Home Screen</strong>.</li>
                <li>Open <strong>My Car App</strong> from your home screen in landscape.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-zinc-300 list-decimal list-inside leading-relaxed">
                <li>Open the published app link in <strong>Chrome</strong> on your Android head unit.</li>
                <li>Tap the menu button (<strong>⋮</strong>) in the top-right corner.</li>
                <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                <li>Launch <strong>My Car App</strong> from your car home screen — it runs full-screen and offline.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[46px] w-full rounded-full bg-white text-xs font-semibold tracking-[0.1em] text-[#08090c]"
            >
              GOT IT
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-24 z-40 flex items-center gap-2 rounded-full border border-amber-400/30 bg-[#1a160c]/92 px-3.5 py-1.5 text-[11px] font-medium text-amber-200 backdrop-blur-md">
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>Offline mode — cached app active</span>
    </div>
  );
};
