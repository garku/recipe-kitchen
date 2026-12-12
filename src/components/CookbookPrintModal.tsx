import React, { useMemo, useState } from 'react';
import { BookOpen, Clock, Flame, Printer, Users, X } from 'lucide-react';
import type { MealPlanSlot, Recipe, UnitSystem } from '../types';
import { convertTempsInText, formatScaledIngredient, formatTime } from '../utils/culinary';
import { estimateRecipeNutrition } from '../utils/culinaryIntel';

interface Props {
  open: boolean;
  onClose: () => void;
  allRecipes: Recipe[];
  favoriteIds: string[];
  mealPlan: MealPlanSlot[];
  unitSystem: UnitSystem;
}

type SourceType = 'favorites' | 'plan' | 'classics';

export const CookbookPrintModal: React.FC<Props> = ({
  open,
  onClose,
  allRecipes,
  favoriteIds,
  mealPlan,
  unitSystem,
}) => {
  const [source, setSource] = useState<SourceType>(() =>
    favoriteIds.length > 0 ? 'favorites' : mealPlan.length > 0 ? 'plan' : 'classics'
  );
  const [bookTitle, setBookTitle] = useState('My World Recipe Kitchen');
  const [subtitle, setSubtitle] = useState('A curated home-kitchen collection of global dishes');

  const selectedRecipes = useMemo(() => {
    const map = new Map(allRecipes.map((r) => [r.id, r]));
    if (source === 'favorites') {
      return favoriteIds.map((id) => map.get(id)).filter((r): r is Recipe => Boolean(r));
    }
    if (source === 'plan') {
      const seen = new Set<string>();
      const out: Recipe[] = [];
      for (const s of mealPlan) {
        if (seen.has(s.recipeId)) continue;
        const r = map.get(s.recipeId);
        if (r) {
          seen.add(s.recipeId);
          out.push(r);
        }
      }
      return out;
    }
    return allRecipes.slice(0, 10);
  }, [source, allRecipes, favoriteIds, mealPlan]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[75] flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      {/* Control Toolbar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--bg-elevated)] px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold leading-tight">Printable Mini-Cookbook</h2>
            <p className="text-xs text-[var(--mute)]">Format & save as PDF or print cleanly</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] p-0.5 text-xs font-bold">
            <button
              onClick={() => setSource('favorites')}
              className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                source === 'favorites' ? 'bg-[var(--ink)] text-[var(--bg-elevated)]' : 'text-[var(--mute)]'
              }`}
            >
              Favorites ({favoriteIds.length})
            </button>
            <button
              onClick={() => setSource('plan')}
              className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                source === 'plan' ? 'bg-[var(--ink)] text-[var(--bg-elevated)]' : 'text-[var(--mute)]'
              }`}
            >
              Meal Plan ({mealPlan.length})
            </button>
            <button
              onClick={() => setSource('classics')}
              className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                source === 'classics' ? 'bg-[var(--ink)] text-[var(--bg-elevated)]' : 'text-[var(--mute)]'
              }`}
            >
              Top 10 Classics
            </button>
          </div>

          <button
            onClick={() => window.print()}
            disabled={selectedRecipes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-40 hover:bg-[var(--accent-hover)] transition cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>

          <button
            onClick={onClose}
            className="rounded-full bg-[var(--bg-soft)] p-2 hover:bg-[var(--bg-soft-2)] cursor-pointer"
            aria-label="Close cookbook"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Cookbook Customizer Bar */}
      <div className="no-print flex flex-wrap items-center gap-3 border-b border-[var(--line)] bg-[var(--bg-soft)]/60 px-5 py-2.5 text-xs">
        <label className="font-bold text-[var(--mute)]">Cover Title:</label>
        <input
          value={bookTitle}
          onChange={(e) => setBookTitle(e.target.value)}
          className="h-8 w-64 rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-2.5 font-semibold focus:border-[var(--accent)] focus:outline-none"
        />
        <label className="font-bold text-[var(--mute)]">Subtitle:</label>
        <input
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className="h-8 flex-1 min-w-[200px] rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-2.5 focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      {/* Printable Editorial Cookbook Pages */}
      <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-8">
        {selectedRecipes.length === 0 ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-dashed border-[var(--line-strong)] bg-[var(--bg-elevated)] p-12 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-[var(--mute)]" />
            <h3 className="font-display mt-3 text-2xl font-bold">No recipes in this collection yet</h3>
            <p className="mt-1.5 text-sm text-[var(--mute)]">
              Save some favorites with the heart button, schedule dishes in your Meal Plan, or switch to “Top 10 Classics” above!
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-10">
            {/* Editorial Cover Page */}
            <div className="rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] p-10 sm:p-14 text-center shadow-[var(--shadow-md)] print:border-0 print:shadow-none print:break-after-page">
              <div className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--accent)]">
                Recipe Kitchen · Personal Edition
              </div>
              <h1 className="font-display mt-4 text-4xl sm:text-5xl font-bold tracking-tight">
                {bookTitle}
              </h1>
              <p className="mx-auto mt-3 max-w-xl text-base text-[var(--ink-soft)]">{subtitle}</p>

              <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-left border-t border-[var(--line)] pt-6">
                {selectedRecipes.map((r, i) => (
                  <div key={r.id} className="text-xs">
                    <span className="font-mono-num font-bold text-[var(--accent)] mr-1.5">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="font-bold">{r.title}</span>
                    <span className="text-[var(--mute)]"> · {r.country}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Individual Formatted Recipe Pages */}
            {selectedRecipes.map((rec, idx) => {
              const nut = estimateRecipeNutrition(rec);
              return (
                <article
                  key={rec.id}
                  className="overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] shadow-[var(--shadow-sm)] print:rounded-none print:border-0 print:shadow-none print:break-after-page"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 border-b border-[var(--line)]">
                    <div className="md:col-span-5 h-56 md:h-auto">
                      <img
                        src={rec.photo}
                        alt={rec.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
                      <div className="text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                        Recipe {String(idx + 1).padStart(2, '0')} · {rec.country} ({rec.region})
                      </div>
                      <h2 className="font-display mt-1.5 text-3xl font-bold">{rec.title}</h2>
                      <p className="mt-2 text-sm text-[var(--ink-soft)]">{rec.summary}</p>
                      <div className="mt-4 flex flex-wrap gap-4 font-mono-num text-xs font-bold text-[var(--mute)]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[var(--accent)]" /> {formatTime(rec.timeMin)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[var(--saffron)]" /> Serves {rec.servings}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3.5 w-3.5 text-[var(--sage)]" /> ~{nut.calories} kcal (P{nut.proteinG}g C{nut.carbsG}g F{nut.fatG}g)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 sm:p-8">
                    <div className="md:col-span-5">
                      <h3 className="font-display text-lg font-bold mb-3">Ingredients</h3>
                      <ul className="space-y-1.5 text-sm">
                        {rec.ingredients.map((ing, i) => {
                          const f = formatScaledIngredient(ing, 1, unitSystem);
                          return (
                            <li key={i} className="flex gap-2">
                              <span className="font-mono-num w-20 shrink-0 font-bold text-[var(--accent)]">
                                {f.qtyText}
                              </span>
                              <span>{f.itemText}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <div className="md:col-span-7">
                      <h3 className="font-display text-lg font-bold mb-3">Method</h3>
                      <ol className="space-y-2.5 text-sm leading-relaxed">
                        {rec.steps.map((st, i) => (
                          <li key={i} className="flex gap-3">
                            <span className="font-mono-num font-bold text-[var(--accent)]">
                              {i + 1}.
                            </span>
                            <span>{convertTempsInText(st, unitSystem)}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
