import React from 'react';
import {
  CheckCircle2,
  Download,
  Laptop,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface Props {
  open: boolean;
  onClose: () => void;
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  onTriggerInstall: () => Promise<void>;
}

export const InstallAppModal: React.FC<Props> = ({
  open,
  onClose,
  deferredPrompt,
  isInstalled,
  onTriggerInstall,
}) => {
  if (!open) return null;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] shadow-[var(--shadow-lg)] animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative bg-gradient-to-br from-[#c43d22] to-[#982714] px-6 py-6 text-white">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition cursor-pointer"
            aria-label="Close install dialog"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-4">
            <img
              src="icons/icon-192.png"
              alt="Recipe Kitchen App Icon"
              className="h-16 w-16 rounded-2xl shadow-lg ring-2 ring-white/25"
            />
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                <Smartphone className="h-3 w-3" />
                Installable Web App
              </div>
              <h2 className="font-display mt-1 text-2xl font-extrabold leading-tight">
                Install Recipe Kitchen
              </h2>
              <p className="text-xs text-white/85">
                Full-screen home screen app · Works offline in the kitchen
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6">
          {/* Benefits */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)] p-3">
              <div className="font-extrabold text-[var(--ink)] flex items-center gap-1.5">
                <WifiOff className="h-3.5 w-3.5 text-[var(--accent)]" />
                Offline Mode
              </div>
              <p className="mt-1 text-[var(--mute)]">
                All 504 recipes, timers &amp; grocery lists work without Wi-Fi.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)] p-3">
              <div className="font-extrabold text-[var(--ink)] flex items-center gap-1.5">
                <Smartphone className="h-3.5 w-3.5 text-[var(--accent)]" />
                Full-Screen
              </div>
              <p className="mt-1 text-[var(--mute)]">
                Launches cleanly from your home screen with zero browser bars.
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)] p-3">
              <div className="font-extrabold text-[var(--ink)] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Always Fresh
              </div>
              <p className="mt-1 text-[var(--mute)]">
                Zero App Store fees or manual updates — stays up to date automatically.
              </p>
            </div>
          </div>

          {isInstalled ? (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-bold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              Recipe Kitchen is already installed on this device!
            </div>
          ) : deferredPrompt ? (
            <div className="space-y-3">
              <button
                onClick={onTriggerInstall}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-5 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-[var(--accent-hover)] transition cursor-pointer"
              >
                <Download className="h-4.5 w-4.5" />
                Install Recipe Kitchen Now
              </button>
              <p className="text-center text-xs text-[var(--mute)]">
                Adds the Recipe Kitchen icon straight to your home screen or desktop apps.
              </p>
            </div>
          ) : isIOS ? (
            <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)] p-4">
              <div className="text-sm font-extrabold text-[var(--ink)]">
                Install on iPhone or iPad (Safari — 3 quick taps):
              </div>
              <ol className="space-y-2 text-xs text-[var(--ink-soft)]">
                <li className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[11px] font-extrabold text-white">
                    1
                  </span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-1"><Share className="h-3.5 w-3.5" /> Share</strong> button at the bottom of Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[11px] font-extrabold text-white">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong className="inline-flex items-center gap-1"><PlusSquare className="h-3.5 w-3.5" /> Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[11px] font-extrabold text-white">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> in the top-right corner — done!
                  </span>
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)] p-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--ink)]">
                <Laptop className="h-4 w-4 text-[var(--accent)]" />
                Install on Android, Windows, or Mac:
              </div>
              <ul className="space-y-1.5 text-xs text-[var(--ink-soft)] list-disc pl-5">
                <li>
                  <strong>Chrome / Edge (Desktop):</strong> Click the <strong>Install icon</strong> in the right side of the address bar (or menu <strong>⋮ → Cast, save, and share → Install Recipe Kitchen</strong>).
                </li>
                <li>
                  <strong>Chrome (Android):</strong> Tap menu <strong>⋮ → Add to Home screen → Install</strong>.
                </li>
                <li>
                  <strong>Safari (iPhone / iPad):</strong> Tap <strong>Share → Add to Home Screen → Add</strong>.
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
