import type { Recipe } from '../types';
import { formatTime } from './culinary';
import { estimateRecipeNutrition } from './culinaryIntel';

export const SITE_URL = 'https://garku.github.io/recipe-kitchen';
const DEFAULT_TITLE = 'Recipe Kitchen — 504 Authentic World Recipes from 197 Countries';
const DEFAULT_DESC =
  'Explore 504 authentic home-style recipes from 197 countries across the entire globe — with a 3D culinary globe, Keto & High-Protein 7-day plans, serving scalers, voice cook mode, and Rapid Cart grocery shopping.';

function toIsoDuration(minutes: number): string {
  const safe = Math.max(5, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h > 0 && m > 0) return `PT${h}H${m}M`;
  if (h > 0) return `PT${h}H`;
  return `PT${m}M`;
}

function mapCategory(recipe: Recipe): string {
  switch (recipe.archetype) {
    case 'dessert':
      return 'Dessert';
    case 'dip':
      return 'Appetizer';
    case 'salad':
      return 'Salad';
    case 'soup':
      return 'Soup';
    default:
      return 'Main Course';
  }
}

export function buildRecipeJsonLd(recipe: Recipe): Record<string, unknown> {
  const nutrition = estimateRecipeNutrition(recipe);
  const prepMin = Math.max(5, Math.round(recipe.timeMin * 0.35));
  const cookMin = Math.max(5, recipe.timeMin - prepMin);
  const imageUrl = recipe.photo
    ? `${SITE_URL}/${recipe.photo.replace(/^\/+/, '')}`
    : `${SITE_URL}/images/hero-table.jpg`;
  const canonicalUrl = `${SITE_URL}/recipes/${recipe.id}/`;

  const diets: string[] = [];
  if (recipe.dietary.includes('Keto')) diets.push('https://schema.org/LowCarbDiet');
  if (recipe.dietary.includes('Vegan')) diets.push('https://schema.org/VeganDiet');
  if (recipe.dietary.includes('Vegetarian')) diets.push('https://schema.org/VegetarianDiet');

  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: recipe.title,
    description: recipe.summary,
    url: canonicalUrl,
    image: [imageUrl],
    author: {
      '@type': 'Organization',
      name: 'Recipe Kitchen',
      url: `${SITE_URL}/`,
    },
    recipeCuisine: recipe.country,
    recipeCategory: mapCategory(recipe),
    keywords: [
      `${recipe.title} recipe`,
      `authentic ${recipe.title}`,
      `${recipe.country} recipe`,
      `${recipe.region} cuisine`,
      ...recipe.dietary.map((d) => `${d.toLowerCase()} recipe`),
    ].join(', '),
    prepTime: toIsoDuration(prepMin),
    cookTime: toIsoDuration(cookMin),
    totalTime: toIsoDuration(recipe.timeMin),
    recipeYield: `${recipe.servings} servings`,
    recipeIngredient: recipe.ingredients.map((ing) =>
      ing.q && ing.q.toLowerCase() !== 'to taste' ? `${ing.q} ${ing.item}` : ing.item
    ),
    recipeInstructions: recipe.steps.map((text, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: `Step ${idx + 1}`,
      text,
    })),
    nutrition: {
      '@type': 'NutritionInformation',
      calories: `${nutrition.calories} calories`,
      proteinContent: `${nutrition.proteinG} g`,
      carbohydrateContent: `${nutrition.carbsG} g`,
      fatContent: `${nutrition.fatG} g`,
    },
    ...(diets.length > 0 ? { suitableForDiet: diets } : {}),
  };
}

function setMetaContent(selector: string, content: string) {
  const el = document.querySelector<HTMLMetaElement>(selector);
  if (el) el.content = content;
}

/** Dynamically keep document title, meta description, canonical URL & JSON-LD in sync when a recipe opens */
export function syncDocumentSeo(recipe: Recipe | null) {
  if (typeof document === 'undefined') return;

  const existing = document.getElementById('rk-recipe-jsonld');
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');

  if (!recipe) {
    document.title = DEFAULT_TITLE;
    setMetaContent('meta[name="description"]', DEFAULT_DESC);
    if (canonical) canonical.href = `${SITE_URL}/`;
    if (existing) existing.remove();
    return;
  }

  const title = `${recipe.title} Recipe (${recipe.country}) — ${formatTime(recipe.timeMin)} | Recipe Kitchen`;
  const desc = `${recipe.summary} Ready in ${formatTime(recipe.timeMin)}, serves ${recipe.servings}. Authentic ${recipe.country} recipe with ingredients, step-by-step instructions & nutrition facts.`;
  document.title = title;
  setMetaContent('meta[name="description"]', desc);
  if (canonical) {
    canonical.href = recipe.isCustom ? `${SITE_URL}/` : `${SITE_URL}/recipes/${recipe.id}/`;
  }

  const scriptEl = existing || document.createElement('script');
  scriptEl.id = 'rk-recipe-jsonld';
  scriptEl.setAttribute('type', 'application/ld+json');
  scriptEl.textContent = JSON.stringify(buildRecipeJsonLd(recipe));
  if (!existing) document.head.appendChild(scriptEl);

  const win = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof win.gtag === 'function') {
    win.gtag('event', 'view_recipe', {
      recipe_id: recipe.id,
      recipe_title: recipe.title,
      recipe_country: recipe.country,
      recipe_region: recipe.region,
    });
  }
}
