import React from 'react';
import { registerSW } from 'virtual:pwa-register';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  private handleReset = () => {
    try {
      window.localStorage.removeItem('my_car_app_settings_v3');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#050608] p-6 text-center text-white">
          <h1 className="text-xl font-semibold">My Car App couldn&apos;t load</h1>
          <p className="mt-2 max-w-md text-xs text-zinc-400">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-5 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#050608]"
          >
            Reset &amp; reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

try {
  const isCapacitorNative =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
  if (!isCapacitorNative) {
    registerSW({ immediate: true });
  }
} catch {
  // ignore in native APK where service worker is removed
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
