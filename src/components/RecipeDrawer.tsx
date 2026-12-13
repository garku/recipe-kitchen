import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarPlus,
  Check,
  ChefHat,
  Clock,
  ExternalLink,
  Flame,
  Heart,
  Loader2,
  Minus,
  Play,
  Plus,
  Printer,
  Settings2,
  Share2,
  ShoppingBasket,
  StickyNote,
  Timer,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { Recipe, ShoppingCart, UnitSystem } from '../types';
import {
  convertTempsInText,
  extractStepTimers,
  formatScaledIngredient,
  formatTime,
} from '../utils/culinary';
import { estimateRecipeNutrition, getIngredientSubstitution } from '../utils/culinaryIntel';
import {
  buildStoreItemUrl,
  getActiveStore,
  getAllStores,
  shareToDeviceApp,
  type StoreConfig,
} from '../utils/groceryStores';
import { createInstacartRecipeCheckout, isValidProxyUrl } from '../utils/instacartCheckout';
import { buildShareUrl } from '../utils/share';
import { DishIllustration } from './DishIllustration';
import { RapidCartModal, type RapidCartItem } from './RapidCartModal';

interface Props {
  recipe: Recipe | null;
  initialServings?: number;
  onClose: () => void;
  unitSystem: UnitSystem;
  onToggleUnit: (u: UnitSystem) => void;
  carts: ShoppingCart[];
  activeCartId: string;
  onAddToCart: (recipeId: string, servings: number, cartId: string, newCartName?: string) => void;
  isFavorite: boolean;
  onToggleFavorite: (recipeId: string) => void;
  cookedCount: number;
  onMarkCooked: (recipeId: string) => void;
  note: string;
  onSaveNote: (recipeId: string, text: string) => void;
  onStartTimer: (label: string, seconds: number, recipeTitle: string) => void;
  onOpenCookMode: (recipe: Recipe, servings: number) => void;
  onQuickAddMealPlan: (recipe: Recipe, servings: number) => void;
  storeConfig: StoreConfig;
  onChangeStoreConfig: (next: StoreConfig) => void;
  onOpenStoreConfig: (focusAutoFill?: boolean) => void;
  onToast: (msg: string) => void;
}

export const RecipeDrawer: React.FC<Props> = ({
  recipe,
  initialServings,
  onClose,
  unitSystem,
  onToggleUnit,
  carts,
  activeCartId,
  onAddToCart,
  isFavorite,
  onToggleFavorite,
  cookedCount,
  onMarkCooked,
  note,
  onSaveNote,
  onStartTimer,
  onOpenCookMode,
  onQuickAddMealPlan,
  storeConfig,
  onChangeStoreConfig,
  onOpenStoreConfig,
  onToast,
}) => {
  const [servings, setServings] = useState(4);
  const [checkedIngs, setCheckedIngs] = useState<Record<number, boolean>>({});
  const [openSwapIdx, setOpenSwapIdx] = useState<number | null>(null);
  const [doneSteps, setDoneSteps] = useState<Record<number, boolean>>({});
  const [selectedCart, setSelectedCart] = useState(activeCartId);
  const [newCartName, setNewCartName] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [autoFilling, setAutoFilling] = useState(false);
  const [rapidCartOpen, setRapidCartOpen] = useState(false);

  useEffect(() => {
    if (recipe) {
      setServings(initialServings || recipe.servings);
      setCheckedIngs({});
      setOpenSwapIdx(null);
      setDoneSteps({});
      setSelectedCart(activeCartId);
      setNewCartName('');
      setNoteDraft(note);
      setShowNotes(Boolean(note));
    }
  }, [recipe?.id, initialServings, activeCartId]);

  useEffect(() => {
    if (!recipe) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [recipe, onClose]);

  const scale = recipe ? servings / recipe.servings : 1;

  const scaledIngredients = useMemo(() => {
    if (!recipe) return [];
    return recipe.ingredients.map((ing) => ({
      ...formatScaledIngredient(ing, scale, unitSystem),
      sub: getIngredientSubstitution(ing.item),
    }));
  }, [recipe, scale, unitSystem]);

  const nutrition = useMemo(() => (recipe ? estimateRecipeNutrition(recipe) : null), [recipe]);

  if (!recipe || !nutrition) return null;

  const activeStore = getActiveStore(storeConfig);
  const allStores = getAllStores(storeConfig);
  const hasAutoFillProxy = isValidProxyUrl(storeConfig.instacartProxyUrl);

  const handleAdd = () => {
    if (selectedCart === '__new__') {
      const name = newCartName.trim() || 'Weekend Groceries';
      onAddToCart(recipe.id, servings, '__new__', name);
      setNewCartName('');
    } else {
      onAddToCart(recipe.id, servings, selectedCart);
    }
  };

  const handleAutoFillCheckout = async () => {
    handleAdd();
    if (!hasAutoFillProxy) {
      setRapidCartOpen(true);
      return;
    }

    setAutoFilling(true);
    // Open tab synchronously inside click handler to avoid popup blockers
    const popup = window.open('', '_blank', 'noopener,noreferrer');
    try {
      const result = await createInstacartRecipeCheckout({
        proxyUrl: storeConfig.instacartProxyUrl,
        recipe,
        servings,
        unitSystem,
        excludeIndexes: checkedIngs,
      });
      if (popup && !popup.closed) {
        popup.location.href = result.url;
      } else {
        window.open(result.url, '_blank', 'noopener,noreferrer');
      }
      onToast(`All ingredients matched! Ready to add to store cart & pay.`);
    } catch (err) {
      if (popup && !popup.closed) popup.close();
      onToast(err instanceof Error ? err.message : 'Auto-fill checkout failed.');
    } finally {
      setAutoFilling(false);
    }
  };

  const handleAddAndShop = async () => {
    handleAdd();
    const unpicked = scaledIngredients.filter((_, idx) => !checkedIngs[idx]);
    const listText = unpicked
      .map((i) => `${i.qtyText === 'to taste' ? '' : `${i.qtyText} `}${i.itemText}`.trim())
      .join('\n');

    if (activeStore.isNativeShare) {
      const res = await shareToDeviceApp(`${recipe.title} (${servings} servings) — Ingredients`, listText);
      onToast(
        res === 'shared'
          ? `Sent ${unpicked.length} ingredients to your device app!`
          : `Copied ${unpicked.length} ingredients — paste into your preferred app!`
      );
      return;
    }

    if (storeConfig.autoCopyListOnOpen) {
      try {
        await navigator.clipboard.writeText(listText);
      } catch {
        // ignore
      }
    }
    const targetUrl = unpicked[0]
      ? buildStoreItemUrl(activeStore, unpicked[0].itemText)
      : activeStore.homeUrl;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    onToast(
      storeConfig.autoCopyListOnOpen
        ? `Added to cart, copied list & opened ${activeStore.shortName}!`
        : `Added to cart & opened ${activeStore.shortName}!`
    );
  };

  const handleShare = async () => {
    const url = buildShareUrl({ type: 'recipe', recipeId: recipe.id, servings });
    try {
      await navigator.clipboard.writeText(url);
      onToast(`Share link copied for ${recipe.title} (${servings} servings)!`);
    } catch {
      onToast('Could not copy share link.');
    }
  };

  const completedStepsCount = Object.values(doneSteps).filter(Boolean).length;
  const swapCount = scaledIngredients.filter((x) => Boolean(x.sub)).length;
  const macroTotal = Math.max(1, nutrition.proteinG + nutrition.carbsG + nutrition.fatG);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={recipe.title}>
      <div className="animate-fade-in fixed inset-0 bg-black/55 backdrop-blur-[3px]" onClick={onClose} />

      <div className="animate-slide-right relative z-10 flex h-full w-full max-w-[740px] flex-col bg-[var(--bg-elevated)] text-[var(--ink)] shadow-[var(--shadow-lg)]">
        {/* Top sticky bar */}
        <div className="no-print flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--bg-elevated)]/95 px-5 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg" aria-hidden="true">{recipe.flag}</span>
            <span className="truncate text-sm font-semibold text-[var(--mute)]">
              {recipe.country} · {recipe.region}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onToggleFavorite(recipe.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                isFavorite
                  ? 'border-rose-400/50 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  : 'border-[var(--line)] bg-[var(--bg-soft)] text-[var(--ink-soft)] hover:border-[var(--line-strong)]'
              }`}
              title="Save to favorites"
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              {isFavorite ? 'Saved' : 'Save'}
            </button>
            <button
              onClick={() => onQuickAddMealPlan(recipe, servings)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--bg-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-soft)] hover:border-[var(--line-strong)] transition cursor-pointer"
              title="Add to weekly meal plan"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Plan</span>
            </button>
            <button
              onClick={handleShare}
              className="rounded-full border border-[var(--line)] bg-[var(--bg-soft)] p-1.5 text-[var(--ink-soft)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
              title="Copy shareable recipe link"
              aria-label="Share recipe link"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              onClick={() => window.print()}
              className="rounded-full border border-[var(--line)] bg-[var(--bg-soft)] p-1.5 text-[var(--ink-soft)] hover:border-[var(--line-strong)] transition cursor-pointer"
              title="Print recipe"
              aria-label="Print recipe"
            >
              <Printer className="h-4 w-4" />
            </button>
            <button
              onClick={onClose}
              className="ml-1 rounded-full bg-[var(--bg-soft)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
              aria-label="Close recipe"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto">
          {/* Hero visual */}
          <div className="relative h-60 sm:h-72 w-full">
            <DishIllustration recipe={recipe} size="hero" className="h-full w-full" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {recipe.dietary.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md"
                  >
                    {tag}
                  </span>
                ))}
                <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md">
                  {recipe.difficulty}
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight tracking-tight drop-shadow-sm">
                {recipe.title}
              </h2>
            </div>
          </div>

          <div className="p-6 sm:p-7 space-y-7">
            {/* Lead & quick stats */}
            <div className="space-y-4">
              <p className="text-base sm:text-lg leading-relaxed text-[var(--ink-soft)]">
                {recipe.summary}
              </p>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--mute)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                    Total Time
                  </div>
                  <div className="mt-1 font-mono-num text-lg font-bold">{formatTime(recipe.timeMin)}</div>
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--mute)]">
                    <Users className="h-3.5 w-3.5 text-[var(--saffron)]" />
                    Base Yield
                  </div>
                  <div className="mt-1 font-mono-num text-lg font-bold">{recipe.servings} people</div>
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--mute)]">
                    <Flame className="h-3.5 w-3.5 text-[var(--sage)]" />
                    Est. Energy
                  </div>
                  <div className="mt-1 font-mono-num text-lg font-bold">~{nutrition.calories} kcal</div>
                </div>
              </div>

              {/* Estimated Nutrition & Macros Breakdown */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/45 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold uppercase tracking-wider text-[var(--mute)]">
                    Est. Nutrition / Serving
                  </span>
                  <div className="flex items-center gap-3 font-mono-num font-bold">
                    <span className="text-emerald-700 dark:text-emerald-400">
                      P {nutrition.proteinG}g
                    </span>
                    <span className="text-amber-700 dark:text-amber-400">
                      C {nutrition.carbsG}g <span className="opacity-75 font-semibold">(Net {nutrition.netCarbsG}g)</span>
                    </span>
                    <span className="text-rose-700 dark:text-rose-400">
                      F {nutrition.fatG}g
                    </span>
                  </div>
                </div>
                <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-soft-2)]">
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${(nutrition.proteinG / macroTotal) * 100}%` }}
                  />
                  <div
                    className="h-full bg-amber-400"
                    style={{ width: `${(nutrition.carbsG / macroTotal) * 100}%` }}
                  />
                  <div
                    className="h-full bg-rose-400"
                    style={{ width: `${(nutrition.fatG / macroTotal) * 100}%` }}
                  />
                </div>
              </div>

              {/* Start Hands-Free Cook Mode CTA */}
              <div className="no-print flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => onOpenCookMode(recipe, servings)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--ink)] px-5 py-3 text-sm font-bold text-[var(--bg-elevated)] shadow-[var(--shadow-sm)] hover:opacity-90 transition cursor-pointer"
                >
                  <ChefHat className="h-4 w-4" />
                  Launch Voice & Hands-Free Cook Mode
                </button>
                <button
                  onClick={() => onMarkCooked(recipe.id)}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-4 py-3 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--bg-soft-2)] transition cursor-pointer"
                  title="Stamps this country in your 3D Culinary Passport!"
                >
                  <Check className="h-4 w-4 text-[var(--sage)]" />
                  {cookedCount > 0 ? `Cooked ${cookedCount}× · Stamp` : 'I made this'}
                </button>
              </div>
            </div>

            {/* Servings & Units Bar */}
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
                    Scale Servings
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={() => setServings((s) => Math.max(1, s - 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] transition cursor-pointer"
                      aria-label="Decrease servings"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={servings}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!Number.isNaN(v)) setServings(Math.max(1, Math.min(50, v)));
                      }}
                      className="font-mono-num h-9 w-14 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-center text-base font-bold focus:border-[var(--accent)] focus:outline-none"
                    />
                    <button
                      onClick={() => setServings((s) => Math.min(50, s + 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] transition cursor-pointer"
                      aria-label="Increase servings"
                    >
                      <Plus className="h-4 w-4" />
                    </button>

                    <div className="ml-1 hidden sm:flex items-center gap-1">
                      {[1, 2, 4, 6, 8].map((n) => (
                        <button
                          key={n}
                          onClick={() => setServings(n)}
                          className={`font-mono-num rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                            servings === n
                              ? 'bg-[var(--accent)] text-white'
                              : 'bg-[var(--bg-elevated)] text-[var(--mute)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Metric / Imperial toggle */}
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
                    Units
                  </div>
                  <div className="mt-2 inline-flex rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] p-0.5">
                    {(['metric', 'imperial'] as UnitSystem[]).map((u) => (
                      <button
                        key={u}
                        onClick={() => onToggleUnit(u)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                          unitSystem === u
                            ? 'bg-[var(--ink)] text-[var(--bg-elevated)]'
                            : 'text-[var(--mute)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {u === 'metric' ? 'Metric (g/ml)' : 'US (oz/cups)'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Ingredients with Smart Substitutions */}
            <section>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-2xl font-bold">Ingredients</h3>
                <span className="text-xs text-[var(--mute)]">
                  Tap row to check off{swapCount > 0 ? ` · ${swapCount} chef swaps available` : ''}
                </span>
              </div>
              <ul className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)]">
                {scaledIngredients.map((ing, idx) => {
                  const checked = Boolean(checkedIngs[idx]);
                  const swapOpen = openSwapIdx === idx;
                  return (
                    <li key={idx} className="transition">
                      <div className="flex items-center gap-2 pr-3">
                        <button
                          onClick={() => setCheckedIngs((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                          className={`flex flex-1 items-center gap-3.5 px-4 py-3 text-left transition hover:bg-[var(--bg-soft)]/60 cursor-pointer ${
                            checked ? 'opacity-45' : ''
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              checked
                                ? 'border-[var(--sage)] bg-[var(--sage)] text-white'
                                : 'border-[var(--line-strong)] bg-[var(--bg-elevated)]'
                            }`}
                          >
                            {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>
                          <span className="font-mono-num w-24 shrink-0 text-sm font-bold text-[var(--accent)]">
                            {ing.qtyText}
                          </span>
                          <span className={`text-sm sm:text-[15px] ${checked ? 'line-through' : ''}`}>
                            {ing.itemText}
                          </span>
                        </button>

                        {ing.sub && (
                          <button
                            onClick={() => setOpenSwapIdx(swapOpen ? null : idx)}
                            className={`no-print inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                              swapOpen
                                ? 'border-[var(--saffron)] bg-[var(--saffron)] text-[#1c1613]'
                                : 'border-[var(--line-strong)] bg-[var(--bg-soft)] text-[var(--ink-soft)] hover:border-[var(--saffron)]'
                            }`}
                            title="View chef substitution"
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            Swap
                          </button>
                        )}

                        {!activeStore.isNativeShare && (
                          <a
                            href={buildStoreItemUrl(activeStore, ing.itemText, ing.qtyText, true)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="no-print inline-flex shrink-0 items-center justify-center rounded-lg p-1.5 text-[var(--mute)] hover:bg-[var(--bg-soft)] hover:text-[var(--accent)] transition"
                            title={`Search "${ing.itemText}" (${ing.qtyText}) on ${activeStore.name}`}
                            aria-label={`Buy ${ing.itemText} on ${activeStore.name}`}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>

                      {ing.sub && swapOpen && (
                        <div className="animate-fade-in mx-4 mb-3 rounded-xl border border-[var(--saffron)]/40 bg-[var(--saffron-soft)] px-3.5 py-2.5 text-xs">
                          <div className="font-bold text-[var(--ink)]">
                            Chef Swap: <span className="text-[var(--accent)]">{ing.sub.swap}</span>
                          </div>
                          <p className="mt-0.5 text-[var(--ink-soft)]">{ing.sub.tip}</p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Directions with Inline Live Timers */}
            <section>
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="font-display text-2xl font-bold">Directions</h3>
                <span className="font-mono-num text-xs font-semibold text-[var(--mute)]">
                  {completedStepsCount}/{recipe.steps.length} done
                </span>
              </div>
              <ol className="space-y-3">
                {recipe.steps.map((rawStep, idx) => {
                  const stepText = convertTempsInText(rawStep, unitSystem);
                  const timers = extractStepTimers(rawStep);
                  const done = Boolean(doneSteps[idx]);

                  return (
                    <li
                      key={idx}
                      className={`rounded-2xl border p-4 transition ${
                        done
                          ? 'border-[var(--line)] bg-[var(--bg-soft)]/50 opacity-55'
                          : 'border-[var(--line)] bg-[var(--bg-elevated)] hover:border-[var(--line-strong)]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <button
                          onClick={() => setDoneSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold transition cursor-pointer ${
                            done
                              ? 'bg-[var(--sage)] text-white'
                              : 'bg-[var(--saffron)] text-[#1c1613]'
                          }`}
                          title="Mark step complete"
                        >
                          {done ? <Check className="h-4 w-4 stroke-[3]" /> : idx + 1}
                        </button>
                        <div className="flex-1 space-y-2.5">
                          <p
                            onClick={() => setDoneSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                            className={`cursor-pointer text-[15px] leading-relaxed ${
                              done ? 'line-through' : ''
                            }`}
                          >
                            {stepText}
                          </p>
                          {timers.length > 0 && (
                            <div className="no-print flex flex-wrap gap-2">
                              {timers.map((tm) => (
                                <button
                                  key={tm.seconds}
                                  onClick={() => onStartTimer(tm.label, tm.seconds, recipe.title)}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition cursor-pointer"
                                >
                                  <Timer className="h-3.5 w-3.5" />
                                  Start {tm.label} timer
                                  <Play className="h-2.5 w-2.5 fill-current" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* Personal Chef's Notes */}
            <section className="no-print rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/60 p-4">
              <button
                onClick={() => setShowNotes((v) => !v)}
                className="flex w-full items-center justify-between text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-sm font-bold">
                  <StickyNote className="h-4 w-4 text-[var(--saffron)]" />
                  Personal Kitchen Notes
                </span>
                <span className="text-xs font-semibold text-[var(--mute)]">
                  {showNotes ? 'Hide' : note ? 'Edit note' : '+ Add note'}
                </span>
              </button>
              {showNotes && (
                <div className="mt-3 space-y-2">
                  <textarea
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    onBlur={() => onSaveNote(recipe.id, noteDraft)}
                    placeholder="E.g. Used smoked paprika instead of chili powder, kids loved extra garlic..."
                    className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] p-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={() => onSaveNote(recipe.id, noteDraft)}
                      className="rounded-lg bg-[var(--ink)] px-3 py-1.5 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 transition cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Sticky Add-to-Cart & Store Selector Footer */}
        <div className="no-print border-t border-[var(--line)] bg-[var(--bg-elevated)] px-5 py-3.5 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] space-y-2.5">
          {/* Store / App quick config strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-[var(--mute)] shrink-0">Shop with:</span>
              <select
                value={storeConfig.selectedStoreId}
                onChange={(e) => {
                  if (e.target.value === '__config__') {
                    onOpenStoreConfig();
                  } else {
                    onChangeStoreConfig({ ...storeConfig, selectedStoreId: e.target.value });
                  }
                }}
                className="h-8 rounded-lg border border-[var(--line-strong)] bg-[var(--bg-soft)] px-2.5 text-xs font-bold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                aria-label="Choose grocery store or app"
              >
                {allStores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.icon} {s.name}
                  </option>
                ))}
                <option value="__config__">⚙ Configure / Add custom app…</option>
              </select>
            </div>
            <button
              onClick={() => onOpenStoreConfig(false)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5" />
              All Stores & Apps
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCart}
              onChange={(e) => setSelectedCart(e.target.value)}
              className="h-11 min-w-[130px] flex-1 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3 text-sm font-semibold text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              aria-label="Choose shopping cart"
            >
              {carts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.items.length})
                </option>
              ))}
              <option value="__new__">+ Create new cart…</option>
            </select>

            {selectedCart === '__new__' && (
              <input
                type="text"
                value={newCartName}
                onChange={(e) => setNewCartName(e.target.value)}
                placeholder="Cart name (e.g. Friday Dinner)"
                className="h-11 flex-1 min-w-[150px] rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
              />
            )}

            <button
              onClick={handleAdd}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[var(--accent-hover)] transition cursor-pointer"
            >
              <ShoppingBasket className="h-4 w-4" />
              Add ({servings}p)
            </button>

            <button
              onClick={handleAddAndShop}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] px-3.5 text-xs sm:text-sm font-bold text-[var(--ink)] hover:border-[var(--accent)] transition cursor-pointer"
              title={`Add to cart and open in ${activeStore.name}`}
            >
              <span>{activeStore.icon}</span>
              <span>{activeStore.isNativeShare ? 'App' : activeStore.shortName}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>

            <button
              onClick={handleAutoFillCheckout}
              disabled={autoFilling}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 transition cursor-pointer"
              title={
                hasAutoFillProxy
                  ? 'Auto-match every ingredient via Instacart API and go straight to payment'
                  : `Launch Rapid Cart Mode with portion-sized ${activeStore.shortName} links & 1-click checkout`
              }
            >
              {autoFilling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4 fill-current" />
              )}
              <span>{hasAutoFillProxy ? 'Auto-Fill & Pay' : 'Rapid Cart'}</span>
            </button>
          </div>
        </div>
      </div>

      <RapidCartModal
        open={rapidCartOpen}
        title={`${recipe.title} (${servings} servings)`}
        items={scaledIngredients.map(
          (ing, idx): RapidCartItem => ({
            key: String(idx),
            name: ing.itemText,
            qtyText: ing.qtyText,
            checked: Boolean(checkedIngs[idx]),
          })
        )}
        onToggleItem={(key) => {
          const idx = Number(key);
          if (!Number.isNaN(idx)) {
            setCheckedIngs((prev) => ({ ...prev, [idx]: !prev[idx] }));
          }
        }}
        storeConfig={storeConfig}
        onChangeStoreConfig={onChangeStoreConfig}
        onOpenStoreConfig={() => {
          setRapidCartOpen(false);
          onOpenStoreConfig(false);
        }}
        onClose={() => setRapidCartOpen(false)}
        onToast={onToast}
      />
    </div>
  );
};
