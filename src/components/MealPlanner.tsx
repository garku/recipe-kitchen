import React, { useMemo, useState } from 'react';
import { BookOpen, CalendarDays, Dices, Plus, Search, Share2, ShoppingBasket, Trash2, X } from 'lucide-react';
import type { MealPlanSlot, Recipe } from '../types';
import { formatTime } from '../utils/culinary';
import { buildShareUrl } from '../utils/share';

interface Props {
  recipes: Recipe[];
  recipeMap: Map<string, Recipe>;
  slots: MealPlanSlot[];
  onSetSlot: (slot: MealPlanSlot) => void;
  onRemoveSlot: (day: MealPlanSlot['day'], meal: MealPlanSlot['meal']) => void;
  onClearPlan: () => void;
  onBuildWeeklyCart: () => void;
  onAutoFillWeek: () => void;
  onOpenRecipe: (recipe: Recipe) => void;
  onOpenCookbook: () => void;
  onToast: (msg: string) => void;
}

const DAYS: MealPlanSlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEALS: MealPlanSlot['meal'][] = ['Lunch', 'Dinner'];

export const MealPlanner: React.FC<Props> = ({
  recipes,
  recipeMap,
  slots,
  onSetSlot,
  onRemoveSlot,
  onClearPlan,
  onBuildWeeklyCart,
  onAutoFillWeek,
  onOpenRecipe,
  onOpenCookbook,
  onToast,
}) => {
  const [picking, setPicking] = useState<{ day: MealPlanSlot['day']; meal: MealPlanSlot['meal'] } | null>(null);
  const [search, setSearch] = useState('');

  const slotMap = useMemo(() => {
    const m = new Map<string, MealPlanSlot>();
    for (const s of slots) m.set(`${s.day}:${s.meal}`, s);
    return m;
  }, [slots]);

  const pickerList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return recipes.slice(0, 30);
    return recipes
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.country.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [recipes, search]);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] p-6 sm:p-8 shadow-[var(--shadow-sm)]">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
            <CalendarDays className="h-4 w-4" />
            Weekly Kitchen Schedule
          </div>
          <h2 className="font-display mt-1 text-3xl sm:text-4xl font-bold">
            Plan Your Week, Shop Once
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-[var(--ink-soft)]">
            Assign world dishes to any day of the week, then turn your entire menu into one consolidated, aisle-sorted shopping cart in a single click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onAutoFillWeek}
            className="inline-flex items-center gap-2 rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-4 py-2.5 text-xs font-bold hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
          >
            <Dices className="h-4 w-4 text-[var(--saffron)]" />
            Auto-Fill 7 Dinners
          </button>
          {slots.length > 0 && (
            <>
              <button
                onClick={async () => {
                  const url = buildShareUrl({ type: 'plan', slots });
                  try {
                    await navigator.clipboard.writeText(url);
                    onToast('Shareable Weekly Meal Plan link copied!');
                  } catch {
                    onToast('Could not copy link.');
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3.5 py-2.5 text-xs font-bold hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share Plan
              </button>
              <button
                onClick={onOpenCookbook}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3.5 py-2.5 text-xs font-bold hover:border-[var(--ink)] transition cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Cookbook PDF
              </button>
              <button
                onClick={onClearPlan}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--line)] px-3.5 py-2.5 text-xs font-bold text-[var(--mute)] hover:text-[var(--accent)] transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </>
          )}
          <button
            onClick={onBuildWeeklyCart}
            disabled={slots.length === 0}
            className="inline-flex items-center gap-2 rounded-2xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-40 hover:bg-[var(--accent-hover)] transition cursor-pointer"
          >
            <ShoppingBasket className="h-4 w-4" />
            Build Weekly Cart ({slots.length})
          </button>
        </div>
      </div>

      {/* 7-day grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3.5">
        {DAYS.map((day) => (
          <div
            key={day}
            className="flex flex-col rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3.5 shadow-[var(--shadow-sm)]"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[var(--line)] pb-2">
              <span className="font-display text-lg font-bold">{day}</span>
              <span className="text-[11px] font-semibold text-[var(--mute)]">
                {MEALS.filter((m) => slotMap.has(`${day}:${m}`)).length}/2
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-3">
              {MEALS.map((meal) => {
                const slot = slotMap.get(`${day}:${meal}`);
                const rec = slot ? recipeMap.get(slot.recipeId) : null;

                return (
                  <div key={meal} className="flex-1">
                    <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--mute)]">
                      {meal}
                    </div>
                    {rec && slot ? (
                      <div className="group relative flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/70 p-3 hover:border-[var(--accent)]/50 transition">
                        <button
                          onClick={() => onRemoveSlot(day, meal)}
                          className="absolute right-2 top-2 rounded-full p-1 text-[var(--mute)] opacity-0 group-hover:opacity-100 hover:bg-[var(--bg-elevated)] hover:text-[var(--accent)] transition cursor-pointer"
                          aria-label="Remove meal"
                        >
                          <X className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => onOpenRecipe(rec)}
                          className="text-left cursor-pointer pr-4"
                        >
                          <div className="text-base">{rec.flag}</div>
                          <div className="mt-1 line-clamp-2 text-xs font-bold leading-snug hover:text-[var(--accent)]">
                            {rec.title}
                          </div>
                          <div className="mt-1 font-mono-num text-[11px] text-[var(--mute)]">
                            {formatTime(rec.timeMin)} · {slot.servings}p
                          </div>
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setPicking({ day, meal });
                          setSearch('');
                        }}
                        className="flex h-24 w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-[var(--line-strong)] bg-[var(--bg-soft)]/30 text-xs font-semibold text-[var(--mute)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        Add {meal}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Picker Modal */}
      {picking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setPicking(null)} />
          <div className="animate-scale-in relative z-10 flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] shadow-[var(--shadow-lg)]">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <h3 className="font-display text-xl font-bold">
                Choose {picking.day} {picking.meal}
              </h3>
              <button
                onClick={() => setPicking(null)}
                className="rounded-full bg-[var(--bg-soft)] p-1.5 hover:bg-[var(--bg-soft-2)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 border-b border-[var(--line)]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]" />
                <input
                  autoFocus
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${recipes.length} dishes or countries…`}
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] pl-10 pr-4 text-sm focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {pickerList.map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    onSetSlot({
                      day: picking.day,
                      meal: picking.meal,
                      recipeId: r.id,
                      servings: r.servings,
                    });
                    setPicking(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left hover:bg-[var(--bg-soft)] transition cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-bold">
                      {r.flag} {r.title}
                    </div>
                    <div className="text-xs text-[var(--mute)]">
                      {r.country} · {formatTime(r.timeMin)} · {r.ingredients.length} ingredients
                    </div>
                  </div>
                  <Plus className="h-4 w-4 text-[var(--accent)]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
