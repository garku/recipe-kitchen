import React, { useEffect, useState } from 'react';
import { Download, Film, Play, Smartphone, Tv, X } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const VideoTrailerModal: React.FC<Props> = ({ open, onClose }) => {
  const [reel, setReel] = useState<'promo' | 'vertical'>('promo');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const src =
    reel === 'promo'
      ? 'videos/recipe-kitchen-promo.mp4'
      : 'videos/carbonara-reel.mp4';

  const downloadName =
    reel === 'promo'
      ? 'recipe-kitchen-launch-trailer.mp4'
      : 'recipe-kitchen-carbonara-reel.mp4';

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Recipe Kitchen Launch Film"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-black/80 backdrop-blur-md"
        onClick={onClose}
      />

      <div className="animate-scale-in relative z-10 flex w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#14100e] text-[#fffaf2] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
              <Film className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">
                Recipe Kitchen Films
              </h2>
              <p className="text-xs text-white/60">
                Rendered in HD with Remotion · Real photography & 3D globe flyover
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/15 bg-white/5 p-0.5 text-xs font-bold">
              <button
                onClick={() => setReel('promo')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition cursor-pointer ${
                  reel === 'promo'
                    ? 'bg-[var(--saffron)] text-[#1c1613]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Tv className="h-3.5 w-3.5" />
                16:9 Launch Trailer
              </button>
              <button
                onClick={() => setReel('vertical')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition cursor-pointer ${
                  reel === 'vertical'
                    ? 'bg-[var(--saffron)] text-[#1c1613]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                9:16 Dish Reel
              </button>
            </div>

            <a
              href={src}
              download={downloadName}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 transition"
            >
              <Download className="h-3.5 w-3.5" />
              MP4
            </a>

            <button
              onClick={onClose}
              className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition cursor-pointer"
              aria-label="Close video player"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Video Stage */}
        <div className="flex items-center justify-center bg-black p-3 sm:p-5">
          <video
            key={src}
            src={src}
            controls
            autoPlay
            playsInline
            loop
            className={
              reel === 'promo'
                ? 'aspect-video max-h-[70vh] w-full rounded-2xl bg-black object-contain shadow-2xl'
                : 'aspect-[9/16] max-h-[72vh] rounded-2xl bg-black object-contain shadow-2xl'
            }
          />
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3 text-xs text-white/60">
          <span className="inline-flex items-center gap-1.5">
            <Play className="h-3.5 w-3.5 text-[var(--saffron)]" />
            {reel === 'promo'
              ? '24s Full HD (1920×1080 · 30fps) — Opening Hero, 6-Dish Tasting Montage, 3D Globe Flyover, Kitchen Tools & Finale'
              : '10s Vertical Social Reel (1080×1920 · 30fps) — Spaghetti Carbonara (Italy) Step-by-Step'}
          </span>
          <span>Press ESC to close</span>
        </div>
      </div>
    </div>
  );
};
