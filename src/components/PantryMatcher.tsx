import React, { useMemo, useState } from 'react';
import { Check, Plus, Refrigerator, Search, ShoppingBasket, Sparkles, X } from 'lucide-react';
import type { Recipe } from '../types';
import { PANTRY_STAPLES } from '../data/recipes';
import { formatTime, matchRecipesToPantry } from '../utils/culinary';
import { DishIllustration } from './DishIllustration';

interface Props {
  recipes: Recipe[];
  onOpenRecipe: (recipe: Recipe) => void;
  onAddToCart: (recipeId: string, servings: number) => void;
}

export const PantryMatcher: React.FC<Props> = ({ recipes, onOpenRecipe, onAddToCart }) => {
  const [selected, setSelected] = useState<string[]>(['chicken', 'garlic', 'onion', 'tomatoes', 'rice']);
  const [customInput, setCustomInput] = useState('');

  const toggleItem = (item: string) => {
    const lower = item.toLowerCase().trim();
    if (!lower) return;
    setSelected((prev) =>
      prev.includes(lower) ? prev.filter((x) => x !== lower) : [...prev, lower]
    );
  };

  const addCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.toLowerCase().trim();
    if (!cleaned) return;
    if (!selected.includes(cleaned)) setSelected((prev) => [...prev, cleaned]);
    setCustomInput('');
  };

  const matches = useMemo(() => matchRecipesToPantry(recipes, selected), [recipes, selected]);

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] p-6 sm:p-8 shadow-[var(--shadow-sm)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[var(--sage)]">
              <Refrigerator className="h-4 w-4" />
              What’s In My Fridge?
            </div>
            <h2 className="font-display mt-1 text-3xl sm:text-4xl font-bold">
              Cook with what you already have
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-soft)]">
              Tap ingredients from your kitchen (basic oil, salt, and water are assumed). We’ll rank all {recipes.length} world recipes by exact match so you waste less and buy only what’s missing.
            </p>
          </div>

          {selected.length > 0 && (
            <button
              onClick={() => setSelected([])}
              className="rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3.5 py-2 text-xs font-bold text-[var(--mute)] hover:text-[var(--ink)] transition cursor-pointer"
            >
              Clear all ({selected.length})
            </button>
          )}
        </div>

        {/* Selected active pantry pills + custom input */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {selected.map((item) => (
            <button
              key={item}
              onClick={() => toggleItem(item)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sage)] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:opacity-90 transition cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              {item}
              <X className="h-3.5 w-3.5 opacity-75" />
            </button>
          ))}

          <form onSubmit={addCustom} className="inline-flex items-center gap-1.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mute)]" />
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Add any ingredient…"
                className="h-8 w-44 rounded-full border border-[var(--line-strong)] bg-[var(--bg-soft)] pl-8 pr-3 text-xs focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--bg-elevated)] hover:opacity-90 transition cursor-pointer"
              aria-label="Add ingredient"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Quick staple selector */}
        <div className="mt-5 border-t border-[var(--line)] pt-4">
          <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
            Quick Pick Staples
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PANTRY_STAPLES.filter((s) => !selected.includes(s)).map((item) => (
              <button
                key={item}
                onClick={() => toggleItem(item)}
                className="rounded-full border border-[var(--line)] bg-[var(--bg-soft)]/70 px-3 py-1 text-xs font-semibold text-[var(--ink-soft)] hover:border-[var(--sage)] hover:text-[var(--sage)] transition cursor-pointer"
              >
                + {item}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      {selected.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--line-strong)] p-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[var(--saffron)]" />
          <h3 className="font-display mt-3 text-xl font-bold">Pick at least 1 ingredient above</h3>
          <p className="mt-1 text-sm text-[var(--mute)]">
            Try clicking chicken, eggs, chickpeas, or garlic to see instant matches across 101 countries.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl font-bold">
              Top Pantry Matches{' '}
              <span className="font-mono-num text-base font-normal text-[var(--mute)]">
                ({matches.length} dishes found)
              </span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {matches.slice(0, 24).map(({ recipe, matched, missing, score }) => (
              <div
                key={recipe.id}
                className="recipe-card group flex flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] shadow-[var(--shadow-sm)]"
              >
                <div
                  onClick={() => onOpenRecipe(recipe)}
                  className="relative h-40 cursor-pointer"
                >
                  <DishIllustration recipe={recipe} className="h-full w-full" />
                  <div className="absolute right-3 top-3 rounded-full bg-[#1c1613]/90 px-3 py-1 font-mono-num text-xs font-bold text-white backdrop-blur-md">
                    <span className={score >= 60 ? 'text-emerald-400' : 'text-[var(--saffron)]'}>
                      {score}% match
                    </span>
                  </div>
                  <div className="absolute left-3 bottom-3 rounded-full bg-black/55 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-md">
                    {recipe.flag} {recipe.country} · {formatTime(recipe.timeMin)}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <button
                    onClick={() => onOpenRecipe(recipe)}
                    className="font-display text-left text-xl font-bold hover:text-[var(--accent)] transition cursor-pointer"
                  >
                    {recipe.title}
                  </button>

                  <div className="mt-3 space-y-2 text-xs">
                    <div>
                      <span className="font-bold text-[var(--sage)]">
                        You have ({matched.length}):{' '}
                      </span>
                      <span className="text-[var(--ink-soft)]">
                        {matched.slice(0, 4).map((m) => m.replace(/,.*$/, '')).join(', ')}
                        {matched.length > 4 ? ` +${matched.length - 4}` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-[var(--accent)]">
                        Need ({missing.length}):{' '}
                      </span>
                      <span className="text-[var(--mute)]">
                        {missing.length === 0
                          ? 'Nothing! Ready to cook!'
                          : missing.slice(0, 4).map((m) => m.replace(/,.*$/, '')).join(', ') +
                            (missing.length > 4 ? ` +${missing.length - 4}` : '')}
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <button
                      onClick={() => onOpenRecipe(recipe)}
                      className="flex-1 rounded-xl bg-[var(--ink)] py-2 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 transition cursor-pointer"
                    >
                      View Recipe
                    </button>
                    <button
                      onClick={() => onAddToCart(recipe.id, recipe.servings)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3 py-2 text-xs font-bold hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
                      title="Add recipe to active shopping cart"
                    >
                      <ShoppingBasket className="h-3.5 w-3.5" />
                      Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
