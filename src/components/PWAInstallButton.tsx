import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#C9A46B]/40 bg-[#C9A46B]/10 px-3.5 py-2 text-xs font-medium text-[#E5C99B] transition-colors hover:bg-[#C9A46B]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A46B] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Install Offline App
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/10 bg-[#1B2028] px-3.5 py-2 text-xs font-medium text-[#C5CCD4] transition-colors hover:border-white/20 hover:text-[#E6E2DA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A46B] whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
        {isIOS ? 'Install on iOS' : 'Offline App'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#161A20] p-6 text-[#E6E2DA] shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-guide-title" className="font-display text-lg font-medium text-[#F2EEE6]">
                {isIOS ? 'Install on iPhone or iPad' : 'Install for Airplane Mode'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close installation guide"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#9BA3AE] hover:bg-white/5 hover:text-[#E6E2DA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#B4BCC6]">
                <li>1. Tap the Share button in Safari&apos;s toolbar.</li>
                <li>2. Scroll down and select Add to Home Screen.</li>
                <li>3. Launch from your home screen so your active countdown continues in Airplane Mode.</li>
              </ol>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-[#B4BCC6]">
                This app caches its timer and your schedules offline via a Service Worker. Use your browser&apos;s Install App menu icon in the address bar to keep it on your desktop or phone home screen.
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-lg bg-[#C9A46B] px-4 py-2.5 text-sm font-medium text-[#0E1114] transition-colors hover:bg-[#D4B37E]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
