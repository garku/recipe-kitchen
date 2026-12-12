import React from 'react';
import { BellRing, Pause, Play, Plus, RotateCcw, Timer, X } from 'lucide-react';
import type { ActiveTimer } from '../types';

interface Props {
  timers: ActiveTimer[];
  onToggle: (id: string) => void;
  onReset: (id: string) => void;
  onAddMinute: (id: string) => void;
  onRemove: (id: string) => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const FloatingTimers: React.FC<Props> = ({
  timers,
  onToggle,
  onReset,
  onAddMinute,
  onRemove,
}) => {
  if (timers.length === 0) return null;

  return (
    <div className="no-print fixed bottom-5 left-5 z-50 flex flex-col gap-2.5 max-w-[310px] w-[calc(100vw-2.5rem)]">
      {timers.map((t) => {
        const pct = t.totalSec > 0 ? Math.max(0, (t.remainingSec / t.totalSec) * 100) : 0;
        return (
          <div
            key={t.id}
            className={`animate-scale-in rounded-2xl border p-3.5 shadow-[var(--shadow-lg)] backdrop-blur-md transition-colors ${
              t.done
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--line-strong)] bg-[var(--bg-elevated)]/95 text-[var(--ink)]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold opacity-80">
                  {t.done ? <BellRing className="h-3.5 w-3.5 animate-bounce" /> : <Timer className="h-3.5 w-3.5 text-[var(--accent)]" />}
                  <span className="truncate">{t.recipeTitle}</span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="font-mono-num text-2xl font-bold tracking-tight">
                    {t.done ? 'Time’s up!' : formatClock(t.remainingSec)}
                  </span>
                  <span className="text-xs opacity-75">{t.label}</span>
                </div>
              </div>
              <button
                onClick={() => onRemove(t.id)}
                className={`rounded-lg p-1 transition ${
                  t.done ? 'hover:bg-white/20' : 'text-[var(--mute)] hover:bg-[var(--bg-soft)] hover:text-[var(--ink)]'
                }`}
                aria-label="Dismiss timer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!t.done && (
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-soft-2)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}

            <div className="mt-2.5 flex items-center gap-1.5">
              {!t.done && (
                <button
                  onClick={() => onToggle(t.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-soft-2)] transition"
                >
                  {t.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {t.running ? 'Pause' : 'Resume'}
                </button>
              )}
              <button
                onClick={() => onAddMinute(t.id)}
                className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-xs font-semibold transition ${
                  t.done
                    ? 'bg-white/20 text-white hover:bg-white/30'
                    : 'bg-[var(--bg-soft)] text-[var(--ink)] hover:bg-[var(--bg-soft-2)]'
                }`}
              >
                <Plus className="h-3 w-3" /> 1m
              </button>
              <button
                onClick={() => onReset(t.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition ${
                  t.done
                    ? 'bg-white/20 text-white hover:bg-white/30'
                    : 'text-[var(--mute)] hover:bg-[var(--bg-soft)] hover:text-[var(--ink)]'
                }`}
                title="Reset timer"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
