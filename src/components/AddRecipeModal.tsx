import React, { useState } from 'react';
import { BookPlus, Plus, Trash2, X } from 'lucide-react';
import type { RawIngredient, Recipe, RegionName } from '../types';
import { COUNTRY_FLAGS, inferArchetype, inferDietary, inferDifficulty, REGIONS, slugify } from '../data/recipes';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreate: (recipe: Recipe) => void;
}

const SWATCHES = ['#c43d22', '#e09a3c', '#5d9a4a', '#b5432b', '#8a5a34', '#d9692e', '#6a4a8a', '#2f7d55'];

export const AddRecipeModal: React.FC<Props> = ({ open, onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [country, setCountry] = useState('Italy');
  const [region, setRegion] = useState<RegionName>('Europe');
  const [timeMin, setTimeMin] = useState(30);
  const [servings, setServings] = useState(4);
  const [summary, setSummary] = useState('');
  const [color, setColor] = useState(SWATCHES[0]);
  const [ingredients, setIngredients] = useState<RawIngredient[]>([
    { q: '2 tbsp', item: 'olive oil' },
    { q: '2', item: 'garlic cloves, minced' },
  ]);
  const [steps, setSteps] = useState<string[]>([
    'Prep all ingredients and heat your pan over medium heat.',
  ]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const cleanIngs = ingredients.filter((i) => i.item.trim());
    const cleanSteps = steps.map((s) => s.trim()).filter(Boolean);
    const raw = {
      i: Date.now(),
      title: title.trim(),
      country: country.trim() || 'Home Kitchen',
      timeMin: Math.max(5, Number(timeMin) || 30),
      servings: Math.max(1, Number(servings) || 4),
      summary: summary.trim() || 'A cherished home-kitchen family recipe.',
      color,
      ingredients: cleanIngs.length ? cleanIngs : [{ q: '', item: 'love and seasoning, to taste' }],
      steps: cleanSteps.length ? cleanSteps : ['Cook with care and enjoy warm.'],
    };

    const recipe: Recipe = {
      ...raw,
      id: `${slugify(raw.title)}-${Date.now().toString(36).slice(-4)}`,
      region,
      flag: COUNTRY_FLAGS[raw.country] || '🍳',
      archetype: inferArchetype(raw),
      dietary: inferDietary(raw),
      difficulty: inferDifficulty(raw),
      isCustom: true,
    };

    onCreate(recipe);
    setTitle('');
    setSummary('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="animate-fade-in fixed inset-0 bg-black/55 backdrop-blur-[3px]" onClick={onClose} />

      <form
        onSubmit={handleSubmit}
        className="animate-scale-in relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] shadow-[var(--shadow-lg)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <BookPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">Add Your Family Recipe</h2>
              <p className="text-xs text-[var(--mute)]">Saved right in your personal Recipe Kitchen</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[var(--bg-soft)] p-2 hover:bg-[var(--bg-soft-2)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">Dish Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Grandma’s Lemon Garlic Roast Chicken"
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/50 px-3.5 text-sm focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">Country / Origin</label>
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Italy, India, Family Classic"
                className="mt-1.5 h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/50 px-3.5 text-sm focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">Region</label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionName)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/50 px-3 text-sm focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">Total Time (min)</label>
              <input
                type="number"
                min={5}
                value={timeMin}
                onChange={(e) => setTimeMin(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/50 px-3.5 text-sm focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">Base Servings</label>
              <input
                type="number"
                min={1}
                max={50}
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/50 px-3.5 text-sm focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">Short Summary</label>
              <input
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="One-line appetizing description…"
                className="mt-1.5 h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/50 px-3.5 text-sm focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">Plate Color Accent</label>
              <div className="mt-2 flex gap-2">
                {SWATCHES.map((sw) => (
                  <button
                    type="button"
                    key={sw}
                    onClick={() => setColor(sw)}
                    className={`h-7 w-7 rounded-full transition cursor-pointer ${
                      color === sw ? 'ring-2 ring-offset-2 ring-[var(--ink)] scale-110' : ''
                    }`}
                    style={{ backgroundColor: sw }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Ingredients */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">Ingredients</label>
              <button
                type="button"
                onClick={() => setIngredients((prev) => [...prev, { q: '', item: '' }])}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Row
              </button>
            </div>
            {ingredients.map((ing, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  value={ing.q}
                  onChange={(e) =>
                    setIngredients((prev) => prev.map((x, i) => (i === idx ? { ...x, q: e.target.value } : x)))
                  }
                  placeholder="Qty (e.g. 200 g)"
                  className="h-9 w-28 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/40 px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
                />
                <input
                  value={ing.item}
                  onChange={(e) =>
                    setIngredients((prev) => prev.map((x, i) => (i === idx ? { ...x, item: e.target.value } : x)))
                  }
                  placeholder="Ingredient (e.g. fresh tomatoes, diced)"
                  className="h-9 flex-1 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/40 px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
                />
                {ingredients.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 text-[var(--mute)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Steps */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">Steps</label>
              <button
                type="button"
                onClick={() => setSteps((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Step
              </button>
            </div>
            {steps.map((st, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="mt-2 font-mono-num text-xs font-bold text-[var(--mute)] w-5">
                  {idx + 1}.
                </span>
                <textarea
                  rows={2}
                  value={st}
                  onChange={(e) =>
                    setSteps((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))
                  }
                  placeholder="Describe this step (tip: mention times like '15 minutes' to enable automatic kitchen timers!)"
                  className="flex-1 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/40 p-2.5 text-xs focus:border-[var(--accent)] focus:outline-none"
                />
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 text-[var(--mute)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-[var(--line)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-xs font-bold text-[var(--mute)] hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[var(--accent)] px-6 py-2.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)] transition cursor-pointer"
          >
            Save to Recipe Kitchen
          </button>
        </div>
      </form>
    </div>
  );
};
