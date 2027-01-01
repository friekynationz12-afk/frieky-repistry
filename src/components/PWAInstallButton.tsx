import { useState } from 'react';
import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'footer' | 'banner';
}

export function PWAInstallButton({ variant = 'footer' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Never show once the app is already running as an installed PWA
  if (isInstalled) return null;
  if (variant === 'banner' && bannerDismissed) return null;

  const handleInstallClick = async () => {
    if (isInstallable) {
      const result = await install();
      if (result === 'unavailable') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const guideModal = showGuide ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 text-left backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      onClick={() => setShowGuide(false)}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white p-6 text-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192x192.png"
              alt="Kisakye Market icon"
              className="h-10 w-10 rounded-xl shadow-xs ring-1 ring-slate-200"
            />
            <div>
              <h3
                id="pwa-install-title"
                className="font-display text-base font-extrabold text-brand"
              >
                Install Kisakye App
              </h3>
              <p className="text-[11px] font-medium text-slate-500">
                Fast home-screen access · No app store needed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label="Close install instructions"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100"
          >
            <X className="size-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="mt-4 space-y-2.5 rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
            <li className="flex items-start gap-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-royal text-[10px] font-bold text-white">
                1
              </span>
              <span>
                Tap the <Share className="inline size-3.5 text-brand-royal" aria-hidden="true" />{' '}
                <strong>Share</strong> button in your Safari toolbar.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-royal text-[10px] font-bold text-white">
                2
              </span>
              <span>
                Scroll down and tap <strong>Add to Home Screen</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-royal text-[10px] font-bold text-white">
                3
              </span>
              <span>
                Tap <strong>Add</strong> in the top-right corner to finish.
              </span>
            </li>
          </ol>
        ) : (
          <div className="mt-4 space-y-3 rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900">
              Install directly from your browser:
            </p>
            <ol className="space-y-2">
              <li className="flex items-start gap-2">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-royal text-[10px] font-bold text-white">
                  1
                </span>
                <span>
                  Tap your browser menu{' '}
                  <MoreVertical className="inline size-3.5 text-slate-600" aria-hidden="true" />{' '}
                  (top-right in Chrome / Edge / Samsung Internet).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-royal text-[10px] font-bold text-white">
                  2
                </span>
                <span>
                  Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-royal text-[10px] font-bold text-white">
                  3
                </span>
                <span>
                  On desktop Chrome or Edge, you can also click the <strong>Install icon</strong> in the address bar.
                </span>
              </li>
            </ol>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowGuide(false)}
          className="mt-5 w-full rounded-full bg-brand py-2.5 text-xs font-bold text-white transition hover:bg-brand-royal"
        >
          Got it
        </button>
      </div>
    </div>
  ) : null;

  if (variant === 'banner') {
    return (
      <>
        <div className="flex items-center justify-between gap-2.5 bg-gradient-to-r from-brand to-brand-royal px-4 py-2 text-white sm:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <Smartphone className="size-4 text-orange-300" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold leading-tight">Install Kisakye App</p>
              <p className="truncate text-[10.5px] text-white/80">
                Shop faster from your home screen
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-brand-orange px-3 text-[11px] font-bold text-white shadow-xs transition hover:bg-brand-orange-dark active:scale-95"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Install
            </button>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss install banner"
              className="grid h-7 w-7 place-items-center rounded-full text-white/75 transition hover:bg-white/15 hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
        {guideModal}
      </>
    );
  }

  const isHeader = variant === 'header';

  const buttonClass = isHeader
    ? 'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-brand-royal/25 bg-brand-royal/8 px-3.5 text-xs font-bold text-brand-royal shadow-xs transition hover:bg-brand-royal hover:text-white active:scale-95 sm:h-10 sm:px-4'
    : 'inline-flex items-center gap-2 rounded-full bg-brand-orange px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-orange-dark active:scale-95';

  return (
    <>
      <button type="button" onClick={() => void handleInstallClick()} className={buttonClass}>
        {isIOS && !isInstallable ? (
          <Share className="size-4" aria-hidden="true" />
        ) : (
          <Download className="size-4" aria-hidden="true" />
        )}
        <span>{isHeader ? 'Install App' : isIOS && !isInstallable ? 'Install on iPhone / iPad' : 'Install App'}</span>
      </button>
      {guideModal}
    </>
  );
}
