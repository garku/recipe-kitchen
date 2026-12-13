import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Globe2, Search, X } from 'lucide-react';
import type { Recipe } from '../types';
import { formatTime } from '../utils/culinary';

interface Props {
  open: boolean;
  onClose: () => void;
  recipes: Recipe[];
  countries: string[];
  onOpenRecipe: (r: Recipe) => void;
  onSelectCountry: (c: string) => void;
}

export const CommandPalette: React.FC<Props> = ({
  open,
  onClose,
  recipes,
  countries,
  onOpenRecipe,
  onSelectCountry,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const { matchedRecipes, matchedCountries } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        matchedRecipes: recipes.filter((r) => Boolean(r.photo)).slice(0, 8),
        matchedCountries: ['Italy', 'India', 'Japan', 'Mexico', 'Thailand', 'Morocco'].filter((c) =>
          countries.includes(c)
        ),
      };
    }
    const rMatches = recipes
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.country.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.item.toLowerCase().includes(q))
      )
      .slice(0, 10);
    const cMatches = countries.filter((c) => c.toLowerCase().includes(q)).slice(0, 6);
    return { matchedRecipes: rMatches, matchedCountries: cMatches };
  }, [query, recipes, countries]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[12vh] px-4" role="dialog" aria-modal="true">
      <div className="animate-fade-in fixed inset-0 bg-black/55 backdrop-blur-[3px]" onClick={onClose} />

      <div className="animate-scale-in relative z-10 w-full max-w-xl overflow-hidden rounded-3xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] shadow-[var(--shadow-lg)]">
        <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3.5">
          <Search className="h-5 w-5 text-[var(--accent)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any dish, country, or ingredient…"
            className="flex-1 bg-transparent text-base text-[var(--ink)] placeholder:text-[var(--mute)] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--mute)] hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-3 space-y-4">
          {matchedCountries.length > 0 && (
            <div>
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mute)]">
                Countries
              </div>
              <div className="flex flex-wrap gap-1.5 px-2">
                {matchedCountries.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      onSelectCountry(c);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--bg-soft)] px-3 py-1 text-xs font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
                  >
                    <Globe2 className="h-3 w-3" />
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--mute)]">
              {query ? 'Matching Dishes' : 'Editor’s Picks'}
            </div>
            {matchedRecipes.length === 0 ? (
              <div className="px-3 py-6 text-center text-sm text-[var(--mute)]">
                No dishes match “{query}”. Try “garlic”, “chicken”, or “Japan”.
              </div>
            ) : (
              <div className="space-y-0.5">
                {matchedRecipes.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      onOpenRecipe(r);
                      onClose();
                    }}
                    className="group flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-left hover:bg-[var(--bg-soft)] transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold group-hover:text-[var(--accent)]">
                        {r.flag} {r.title}
                      </div>
                      <div className="truncate text-xs text-[var(--mute)]">
                        {r.country} · {formatTime(r.timeMin)} · {r.summary}
                      </div>
                    </div>
                    <ArrowRight className="ml-3 h-4 w-4 shrink-0 text-[var(--mute)] opacity-0 group-hover:opacity-100 transition" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--line)] bg-[var(--bg-soft)]/60 px-4 py-2 text-[11px] text-[var(--mute)]">
          <span>Press ESC to close</span>
          <span>{recipes.length} recipes · {countries.length} countries</span>
        </div>
      </div>
    </div>
  );
};
