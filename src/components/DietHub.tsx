import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Dumbbell,
  ExternalLink,
  Flame,
  Info,
  Plus,
  Scale,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { Recipe } from '../types';
import {
  calculatePersonalMacros,
  DIET_COMPARISON,
  HIGH_PROTEIN_PLAN,
  KETO_PLAN,
  type DietPlanId,
  type FitnessGoal,
} from '../data/dietPlans';
import { formatTime } from '../utils/culinary';
import { estimateRecipeNutrition } from '../utils/culinaryIntel';
import { DishIllustration } from './DishIllustration';

export type DietHubTab = 'keto' | 'protein' | 'compare';

interface Props {
  activeTab: DietHubTab;
  onChangeTab: (tab: DietHubTab) => void;
  recipes: Recipe[];
  recipeMap: Map<string, Recipe>;
  onOpenRecipe: (recipe: Recipe) => void;
  onAddToCart: (recipeId: string, servings: number) => void;
  onLoadDietPlan: (planId: DietPlanId) => void;
}

export const DietHub: React.FC<Props> = ({
  activeTab,
  onChangeTab,
  recipes,
  recipeMap,
  onOpenRecipe,
  onAddToCart,
  onLoadDietPlan,
}) => {
  // Interactive Personal Macro Calculator state
  const [weightVal, setWeightVal] = useState(75);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>('kg');
  const [goal, setGoal] = useState<FitnessGoal>('cut');
  const [activity, setActivity] = useState<'light' | 'moderate' | 'active'>('moderate');
  const [subFilter, setSubFilter] = useState<'all' | 'strict' | 'quick' | 'hybrid'>('all');

  const weightKg = weightUnit === 'kg' ? weightVal : weightVal / 2.20462;
  const personal = useMemo(
    () => calculatePersonalMacros({ weightKg, goal, activity }),
    [weightKg, goal, activity]
  );

  const enrichedRecipes = useMemo(
    () =>
      recipes.map((r) => ({
        recipe: r,
        nutrition: estimateRecipeNutrition(r),
      })),
    [recipes]
  );

  const ketoRecipes = useMemo(
    () =>
      enrichedRecipes
        .filter(({ recipe }) => recipe.dietary.includes('Keto'))
        .sort((a, b) => a.nutrition.netCarbsG - b.nutrition.netCarbsG),
    [enrichedRecipes]
  );

  const proteinRecipes = useMemo(
    () =>
      enrichedRecipes
        .filter(({ recipe }) => recipe.dietary.includes('High-Protein'))
        .sort((a, b) => b.nutrition.proteinG - a.nutrition.proteinG),
    [enrichedRecipes]
  );

  const activePlan = activeTab === 'protein' ? HIGH_PROTEIN_PLAN : KETO_PLAN;

  const displayedRecipes = useMemo(() => {
    const base = activeTab === 'protein' ? proteinRecipes : ketoRecipes;
    return base.filter(({ recipe, nutrition }) => {
      if (subFilter === 'quick') return recipe.timeMin <= 30;
      if (subFilter === 'hybrid') {
        return recipe.dietary.includes('Keto') && recipe.dietary.includes('High-Protein');
      }
      if (subFilter === 'strict') {
        return activeTab === 'protein'
          ? nutrition.proteinG >= 45
          : nutrition.netCarbsG <= 10;
      }
      return true;
    });
  }, [activeTab, ketoRecipes, proteinRecipes, subFilter]);

  const handleToggleWeightUnit = (next: 'kg' | 'lb') => {
    if (next === weightUnit) return;
    setWeightVal((v) =>
      next === 'lb' ? Math.round(v * 2.20462) : Math.round(v / 2.20462)
    );
    setWeightUnit(next);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Section Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5" />
            Research-Backed Nutrition &amp; 7-Day Plans
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1">
            Keto Diet &amp; High-Protein Diet Plans
          </h1>
        </div>

        <div className="inline-flex flex-wrap rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] p-1 shadow-xs">
          {(
            [
              ['keto', `🥑 Keto Diet (${ketoRecipes.length})`],
              ['protein', `💪 High-Protein (${proteinRecipes.length})`],
              ['compare', '⚖️ Compare Both'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                onChangeTab(id);
                setSubFilter('all');
              }}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                activeTab === id
                  ? id === 'keto'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : id === 'protein'
                      ? 'bg-[var(--accent)] text-white shadow-xs'
                      : 'bg-[var(--ink)] text-[var(--bg-elevated)] shadow-xs'
                  : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* COMPARE VIEW */}
      {activeTab === 'compare' ? (
        <section className="space-y-6">
          <div className="rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] p-6 sm:p-8 shadow-[var(--shadow-sm)] space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Scale className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold">
                  Keto vs. High-Protein: Which Plan Fits Your Goal?
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-soft)]">
                  Clinical guidelines emphasize a key distinction: <strong>Keto is high-fat &amp; moderate-protein</strong> (designed to keep you in nutritional ketosis), while a <strong>High-Protein diet is protein-first &amp; flexible</strong> (designed for lean muscle retention, athletic performance, and sustainable fat loss).
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[var(--line)]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--bg-soft)] text-xs uppercase tracking-wider text-[var(--mute)]">
                  <tr>
                    <th className="px-4 py-3 font-bold">Clinical Factor</th>
                    <th className="px-4 py-3 font-bold text-emerald-700 dark:text-emerald-400">
                      🥑 Ketogenic (Keto) Diet
                    </th>
                    <th className="px-4 py-3 font-bold text-[var(--accent)]">
                      💪 High-Protein Diet
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {DIET_COMPARISON.map((row) => (
                    <tr key={row.metric} className="hover:bg-[var(--bg-soft)]/40">
                      <td className="px-4 py-3 font-bold text-[var(--ink)]">{row.metric}</td>
                      <td className="px-4 py-3 text-[var(--ink-soft)]">{row.keto}</td>
                      <td className="px-4 py-3 text-[var(--ink-soft)]">{row.protein}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl border border-emerald-600/35 bg-emerald-500/[0.06] p-5 space-y-3">
                <div className="text-lg font-display font-bold">Choose 🥑 Keto Diet if…</div>
                <p className="text-xs leading-relaxed text-[var(--ink-soft)]">
                  You want strict carb boundaries (≤20–30g net carbs/day), strong ketone-driven appetite suppression, and love rich whole-food meals built around olive oil, avocado, eggs, fatty fish, cheese, and meat.
                </p>
                <button
                  onClick={() => onChangeTab('keto')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition cursor-pointer"
                >
                  Open Full 7-Day Keto Plan →
                </button>
              </div>

              <div className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)]/50 p-5 space-y-3">
                <div className="text-lg font-display font-bold">Choose 💪 High-Protein Diet if…</div>
                <p className="text-xs leading-relaxed text-[var(--ink-soft)]">
                  You lift weights or stay active, want to build/protect lean muscle while losing fat, prefer keeping whole grains/fruit/legumes in your diet, and want an easy-to-sustain long-term eating plan.
                </p>
                <button
                  onClick={() => onChangeTab('protein')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)] transition cursor-pointer"
                >
                  Open Full 7-Day High-Protein Plan →
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* HERO PLAN BLUEPRINT */}
          <section
            className={`relative overflow-hidden rounded-[2rem] border p-6 sm:p-8 text-white shadow-[var(--shadow-lg)] ${
              activeTab === 'keto'
                ? 'border-emerald-700/40 bg-gradient-to-br from-[#0e2a20] via-[#133a2c] to-[#1b4d3a]'
                : 'border-[var(--accent)]/40 bg-gradient-to-br from-[#2a1410] via-[#4a1c12] to-[#742514]'
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md">
                  <span>{activePlan.icon}</span>
                  <span>{activePlan.badge}</span>
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                  {activePlan.name}
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-white/85 max-w-2xl">
                  {activePlan.summary}
                </p>

                {/* Macro Split Bar */}
                <div className="space-y-2 max-w-xl pt-1">
                  <div className="flex flex-wrap justify-between gap-2 text-xs font-bold">
                    <span className="text-amber-300">{activePlan.macroSplit.fatLabel}</span>
                    <span className="text-emerald-300">{activePlan.macroSplit.proteinLabel}</span>
                    <span className="text-sky-300">{activePlan.macroSplit.carbsLabel}</span>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-black/30">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${activePlan.macroSplit.fatPct}%` }}
                    />
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${activePlan.macroSplit.proteinPct}%` }}
                    />
                    <div
                      className="h-full bg-sky-400"
                      style={{ width: `${activePlan.macroSplit.carbsPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    onClick={() => onLoadDietPlan(activePlan.id)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[var(--saffron)] px-5 py-3 text-xs sm:text-sm font-extrabold text-[#1c1613] shadow-md hover:brightness-105 transition cursor-pointer"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    Load 7-Day {activeTab === 'keto' ? 'Keto' : 'High-Protein'} Plan into Meal Planner
                  </button>
                  <button
                    onClick={() => onChangeTab('compare')}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-white/25 bg-white/10 px-4 py-3 text-xs sm:text-sm font-bold text-white hover:bg-white/20 transition cursor-pointer"
                  >
                    <Scale className="h-4 w-4" />
                    Compare Keto vs. Protein
                  </button>
                </div>
              </div>

              {/* 4 Clinical KPI Cards */}
              <div className="lg:col-span-4 grid grid-cols-2 gap-2.5">
                {activePlan.keyTargets.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-white/15 bg-black/25 p-3.5 backdrop-blur-md"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-white/65">
                      {kpi.label}
                    </div>
                    <div className="font-mono-num mt-1 text-lg font-extrabold text-[#f6c453]">
                      {kpi.value}
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-white/75">{kpi.note}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* PERSONAL DAILY MACRO CALCULATOR */}
          <section className="rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--bg-soft)] text-[var(--accent)]">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold">
                    Personal {activeTab === 'keto' ? 'Keto' : 'High-Protein'} Macro Calculator
                  </h3>
                  <p className="text-xs text-[var(--mute)]">
                    Instant daily targets based on your weight, activity, and goal
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Weight */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/50 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
                    Body Weight
                  </label>
                  <div className="inline-flex rounded-lg border border-[var(--line-strong)] bg-[var(--bg-elevated)] p-0.5 text-[11px] font-bold">
                    {(['kg', 'lb'] as const).map((u) => (
                      <button
                        key={u}
                        onClick={() => handleToggleWeightUnit(u)}
                        className={`rounded-md px-2 py-0.5 cursor-pointer ${
                          weightUnit === u ? 'bg-[var(--ink)] text-[var(--bg-elevated)]' : 'text-[var(--mute)]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={weightUnit === 'kg' ? 40 : 90}
                  max={weightUnit === 'kg' ? 200 : 440}
                  value={weightVal}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) setWeightVal(n);
                  }}
                  className="font-mono-num h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 text-base font-bold focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {/* Goal */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/50 p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
                  Primary Goal
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['cut', 'Fat Loss'],
                      ['maintain', 'Maintain'],
                      ['build', 'Muscle'],
                    ] as const
                  ).map(([g, label]) => (
                    <button
                      key={g}
                      onClick={() => setGoal(g)}
                      className={`h-10 rounded-xl text-xs font-bold transition cursor-pointer ${
                        goal === g
                          ? 'bg-[var(--ink)] text-[var(--bg-elevated)]'
                          : 'border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink-soft)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Activity */}
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/50 p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
                  Activity Level
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['light', 'Light'],
                      ['moderate', 'Moderate'],
                      ['active', 'Active'],
                    ] as const
                  ).map(([act, label]) => (
                    <button
                      key={act}
                      onClick={() => setActivity(act)}
                      className={`h-10 rounded-xl text-xs font-bold transition cursor-pointer ${
                        activity === act
                          ? 'bg-[var(--ink)] text-[var(--bg-elevated)]'
                          : 'border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink-soft)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Calculated Output Cards */}
            {activeTab === 'keto' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/60 p-3.5">
                  <div className="text-[11px] font-bold text-[var(--mute)]">Daily Calories</div>
                  <div className="font-mono-num text-2xl font-extrabold">{personal.keto.calories}</div>
                  <div className="text-[11px] text-[var(--mute)]">kcal / day</div>
                </div>
                <div className="rounded-2xl border border-emerald-600/35 bg-emerald-500/10 p-3.5">
                  <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">Net Carbs Limit</div>
                  <div className="font-mono-num text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
                    ≤ {personal.keto.netCarbsG}g
                  </div>
                  <div className="text-[11px] text-[var(--ink-soft)]">strict ketosis target</div>
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/60 p-3.5">
                  <div className="text-[11px] font-bold text-[var(--mute)]">Moderate Protein</div>
                  <div className="font-mono-num text-2xl font-extrabold">{personal.keto.proteinG}g</div>
                  <div className="text-[11px] text-[var(--mute)]">~1.5 g/kg body weight</div>
                </div>
                <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5">
                  <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300">Healthy Fat Fuel</div>
                  <div className="font-mono-num text-2xl font-extrabold text-amber-700 dark:text-amber-300">
                    {personal.keto.fatG}g
                  </div>
                  <div className="text-[11px] text-[var(--ink-soft)]">primary ketone fuel</div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/60 p-3.5">
                  <div className="text-[11px] font-bold text-[var(--mute)]">Daily Calories</div>
                  <div className="font-mono-num text-2xl font-extrabold">{personal.protein.calories}</div>
                  <div className="text-[11px] text-[var(--mute)]">kcal / day</div>
                </div>
                <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3.5">
                  <div className="text-[11px] font-bold text-[var(--accent)]">Daily Protein Target</div>
                  <div className="font-mono-num text-2xl font-extrabold text-[var(--accent)]">
                    {personal.protein.proteinG}g
                  </div>
                  <div className="text-[11px] text-[var(--ink-soft)]">
                    ~{personal.protein.perMealG}g × 4 meals
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/60 p-3.5">
                  <div className="text-[11px] font-bold text-[var(--mute)]">Smart Carbs</div>
                  <div className="font-mono-num text-2xl font-extrabold">{personal.protein.carbsG}g</div>
                  <div className="text-[11px] text-[var(--mute)]">workout &amp; recovery fuel</div>
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/60 p-3.5">
                  <div className="text-[11px] font-bold text-[var(--mute)]">Healthy Fats</div>
                  <div className="font-mono-num text-2xl font-extrabold">{personal.protein.fatG}g</div>
                  <div className="text-[11px] text-[var(--mute)]">hormone &amp; joint support</div>
                </div>
              </div>
            )}
          </section>

          {/* PROTOCOL RULES (ELECTROLYTES FOR KETO / LEUCINE BLUEPRINT FOR PROTEIN) */}
          <section className="rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-4">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-bold">
                {activePlan.protocolHeading}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--ink-soft)] mt-1">
                {activePlan.protocolSubtitle}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {activePlan.protocolRules.map((rule) => (
                <div
                  key={rule.title}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/55 p-4 space-y-1.5"
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-[var(--mute)]">
                    {rule.title}
                  </div>
                  <div className={`font-mono-num text-base font-extrabold ${activePlan.accentText}`}>
                    {rule.target}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--ink-soft)]">{rule.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* COMPLETE 7-DAY MEAL PLAN */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                  Ready-to-Cook Weekly Schedule
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold">
                  7-Day {activeTab === 'keto' ? 'Keto' : 'High-Protein'} Meal Plan
                </h3>
              </div>
              <button
                onClick={() => onLoadDietPlan(activePlan.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-90 transition cursor-pointer ${activePlan.accentBg}`}
              >
                <CalendarPlus className="h-4 w-4" />
                Load Week into Meal Planner &amp; Shop Cart
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {activePlan.sevenDayPlan.map((d) => {
                const lunchRec = d.lunchRecipeId ? recipeMap.get(d.lunchRecipeId) : undefined;
                const dinnerRec = d.dinnerRecipeId ? recipeMap.get(d.dinnerRecipeId) : undefined;
                return (
                  <div
                    key={d.day}
                    className="flex flex-col rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-sm)] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] pb-2.5">
                      <span className="font-display text-lg font-bold">{d.dayLabel}</span>
                      <span className="rounded-full bg-[var(--bg-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--mute)]">
                        {d.day}
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs flex-1">
                      <div>
                        <div className="font-bold uppercase tracking-wider text-[10px] text-[var(--mute)]">
                          Breakfast
                        </div>
                        <p className="mt-0.5 text-[var(--ink-soft)] leading-snug">{d.breakfast}</p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold uppercase tracking-wider text-[10px] text-[var(--mute)]">
                            Lunch
                          </span>
                          {lunchRec && (
                            <button
                              onClick={() => onOpenRecipe(lunchRec)}
                              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
                            >
                              Open Recipe <ExternalLink className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        <p className="mt-0.5 text-[var(--ink)] font-semibold leading-snug">{d.lunch}</p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold uppercase tracking-wider text-[10px] text-[var(--mute)]">
                            Dinner
                          </span>
                          {dinnerRec && (
                            <button
                              onClick={() => onOpenRecipe(dinnerRec)}
                              className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[var(--accent)] hover:underline cursor-pointer"
                            >
                              Open Recipe <ExternalLink className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        <p className="mt-0.5 text-[var(--ink)] font-semibold leading-snug">{d.dinner}</p>
                      </div>

                      <div>
                        <div className="font-bold uppercase tracking-wider text-[10px] text-[var(--mute)]">
                          Snack
                        </div>
                        <p className="mt-0.5 text-[var(--ink-soft)] leading-snug">{d.snack}</p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[var(--bg-soft)]/75 px-3 py-2 font-mono-num text-[11px] font-bold text-[var(--ink-soft)]">
                      {d.dailySummary}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* FOODS TO EAT VS AVOID */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-3xl border border-emerald-600/30 bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                <h3 className="font-display text-xl font-bold">Foods to Prioritize</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activePlan.eatFoods.map((grp) => (
                  <div key={grp.category} className="rounded-2xl bg-emerald-500/[0.06] border border-emerald-600/20 p-3.5">
                    <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 mb-1.5">
                      {grp.category}
                    </div>
                    <ul className="space-y-1 text-xs text-[var(--ink-soft)]">
                      {grp.items.map((item) => (
                        <li key={item}>✓ {item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-rose-500/30 bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
                <XCircle className="h-5 w-5" />
                <h3 className="font-display text-xl font-bold">Foods to Limit or Avoid</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activePlan.avoidFoods.map((grp) => (
                  <div key={grp.category} className="rounded-2xl bg-rose-500/[0.06] border border-rose-500/20 p-3.5">
                    <div className="text-xs font-bold text-rose-800 dark:text-rose-300 mb-1.5">
                      {grp.category}
                    </div>
                    <ul className="space-y-1 text-xs text-[var(--ink-soft)]">
                      {grp.items.map((item) => (
                        <li key={item}>✕ {item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* MATCHING RECIPES GRID WITH LIVE MACRO BADGES */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                  Macro-Verified Global Dishes
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold">
                  {activeTab === 'keto'
                    ? `Keto-Friendly World Recipes (${displayedRecipes.length})`
                    : `High-Protein World Recipes (${displayedRecipes.length})`}
                </h3>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'All'],
                    [
                      'strict',
                      activeTab === 'keto' ? '🥑 Ultra-Low (≤10g Net C)' : '💪 45g+ Protein',
                    ],
                    ['hybrid', '⚡ Keto + High-Protein'],
                    ['quick', '⏱ ≤30 min'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setSubFilter(key)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                      subFilter === key
                        ? 'bg-[var(--ink)] text-[var(--bg-elevated)]'
                        : 'border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink-soft)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {displayedRecipes.map(({ recipe, nutrition }) => (
                <article
                  key={recipe.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--bg-elevated)] shadow-[var(--shadow-sm)] transition hover:-translate-y-1 hover:border-[var(--line-strong)] hover:shadow-[var(--shadow-md)]"
                >
                  <div
                    onClick={() => onOpenRecipe(recipe)}
                    className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden"
                  >
                    <DishIllustration recipe={recipe} size="card" className="h-full w-full" />
                    <div className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                      {recipe.flag} {recipe.country}
                    </div>
                    <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-[#1c1613] shadow-xs">
                      <Clock className="h-3 w-3 text-[var(--accent)]" />
                      {formatTime(recipe.timeMin)}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <button
                      onClick={() => onOpenRecipe(recipe)}
                      className="text-left cursor-pointer"
                    >
                      <h4 className="font-display text-lg font-bold leading-snug group-hover:text-[var(--accent)] transition">
                        {recipe.title}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-soft)]">
                        {recipe.summary}
                      </p>
                    </button>

                    {/* Live Macro Pills */}
                    <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono-num text-[11px] font-bold text-center">
                      <div className="rounded-lg bg-emerald-500/12 px-1.5 py-1 text-emerald-800 dark:text-emerald-300">
                        <Dumbbell className="mx-auto mb-0.5 h-3 w-3 inline mr-0.5" />
                        {nutrition.proteinG}g P
                      </div>
                      <div className="rounded-lg bg-sky-500/12 px-1.5 py-1 text-sky-800 dark:text-sky-300">
                        {nutrition.netCarbsG}g NC
                      </div>
                      <div className="rounded-lg bg-amber-500/12 px-1.5 py-1 text-amber-800 dark:text-amber-300">
                        {nutrition.fatG}g F
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3 mt-3">
                      <span className="inline-flex items-center gap-1 font-mono-num text-xs font-bold text-[var(--mute)]">
                        <Flame className="h-3.5 w-3.5 text-[var(--saffron)]" />
                        ~{nutrition.calories} kcal
                      </span>
                      <button
                        onClick={() => onAddToCart(recipe.id, recipe.servings)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-soft)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--accent)] hover:text-white transition cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Cart
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Clinical Safety Disclaimer */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/55 px-4 py-3 text-xs text-[var(--mute)] flex items-start gap-2.5">
            {activeTab === 'keto' ? (
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
            )}
            <span>{activePlan.clinicalNote}</span>
          </div>
        </>
      )}
    </div>
  );
};
