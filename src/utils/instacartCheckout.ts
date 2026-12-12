import type { Recipe, UnitSystem } from '../types';
import {
  convertUnit,
  formatScaledIngredient,
  parseQuantity,
  type AggregatedGroceryItem,
} from './culinary';
import { cleanSearchQuery } from './groceryStores';

export interface InstacartMeasurement {
  quantity: number;
  unit: string;
}

export interface InstacartProxyHealth {
  ok: boolean;
  configured: boolean;
  env: 'dev' | 'prod';
  service?: string;
  error?: string;
}

export interface InstacartCheckoutResult {
  url: string;
  cached: boolean;
  env?: 'dev' | 'prod';
}

const checkoutUrlCache = new Map<string, { url: string; env?: 'dev' | 'prod' }>();

export function normalizeProxyUrl(raw: string): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function isValidProxyUrl(raw: string): boolean {
  const normalized = normalizeProxyUrl(raw);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

/** Map Recipe Kitchen / culinary units to valid Instacart IDP unit strings */
export function mapUnitToInstacart(rawUnit: string): string {
  const u = (rawUnit || '').trim().toLowerCase().replace(/\.$/, '');
  if (!u) return 'each';
  if (u === 'g' || u === 'gram' || u === 'grams') return 'gram';
  if (u === 'kg' || u === 'kilogram' || u === 'kilograms') return 'kilogram';
  if (u === 'ml' || u === 'milliliter' || u === 'milliliters') return 'milliliter';
  if (u === 'l' || u === 'liter' || u === 'liters' || u === 'litre' || u === 'litres') return 'liter';
  if (u === 'tbsp' || u === 'tbs' || u === 'tablespoon' || u === 'tablespoons') return 'tablespoon';
  if (u === 'tsp' || u === 'teaspoon' || u === 'teaspoons') return 'teaspoon';
  if (u === 'cup' || u === 'cups') return 'cup';
  if (u === 'oz' || u === 'ounce' || u === 'ounces') return 'ounce';
  if (u === 'lb' || u === 'lbs' || u === 'pound' || u === 'pounds') return 'pound';
  if (u === 'can' || u === 'cans' || u === 'tin' || u === 'tins') return 'can';
  if (u === 'bunch' || u === 'bunches') return 'bunch';
  if (u === 'clove' || u === 'cloves') return 'clove';
  if (u === 'slice' || u === 'slices') return 'slice';
  if (u === 'pkg' || u === 'pack' || u === 'packet' || u === 'package' || u === 'packages') return 'package';
  if (u === 'large' || u === 'medium' || u === 'small') return u;
  return 'each';
}

function resolvePublicImageUrl(photoPath?: string): string | undefined {
  if (!photoPath || typeof window === 'undefined') return undefined;
  try {
    const full = new URL(photoPath, window.location.href).href;
    return full.startsWith('https://') ? full : undefined;
  } catch {
    return undefined;
  }
}

function parseQtyTextToMeasurement(qtyText: string): InstacartMeasurement {
  const primary = (qtyText || '').split('+')[0].trim();
  if (!primary || /to taste|pinch|handful|garnish|as needed/i.test(primary)) {
    return { quantity: 1, unit: 'each' };
  }
  const { amount, unit } = parseQuantity(primary);
  if (amount === null || amount <= 0) {
    return { quantity: 1, unit: 'each' };
  }
  return {
    quantity: Number(Math.max(0.1, amount).toFixed(2)),
    unit: mapUnitToInstacart(unit),
  };
}

/** Test connectivity & API key readiness against the user's Cloudflare Worker proxy */
export async function testInstacartProxy(rawProxyUrl: string): Promise<InstacartProxyHealth> {
  const baseUrl = normalizeProxyUrl(rawProxyUrl);
  if (!isValidProxyUrl(baseUrl)) {
    return {
      ok: false,
      configured: false,
      env: 'dev',
      error: 'Enter a valid https:// Worker URL (e.g. https://recipe-kitchen-instacart-proxy.you.workers.dev).',
    };
  }

  try {
    const res = await fetch(`${baseUrl}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const data = (await res.json().catch(() => ({}))) as Partial<InstacartProxyHealth> & {
      error?: string;
    };
    if (!res.ok) {
      return {
        ok: false,
        configured: false,
        env: 'dev',
        error: data.error || `Proxy responded with HTTP ${res.status}`,
      };
    }
    return {
      ok: Boolean(data.ok),
      configured: Boolean(data.configured),
      env: data.env === 'prod' ? 'prod' : 'dev',
      service: data.service,
      error: data.configured
        ? undefined
        : 'Worker is reachable, but INSTACART_API_KEY secret is not set yet. Run `npx wrangler secret put INSTACART_API_KEY`.',
    };
  } catch (err) {
    return {
      ok: false,
      configured: false,
      env: 'dev',
      error:
        err instanceof Error
          ? `Could not reach proxy (${err.message}). Verify the Worker URL & CORS.`
          : 'Could not reach proxy URL.',
    };
  }
}

/** Generate a one-click Instacart Shoppable Recipe checkout link */
export async function createInstacartRecipeCheckout(params: {
  proxyUrl: string;
  recipe: Recipe;
  servings: number;
  unitSystem: UnitSystem;
  excludeIndexes?: Record<number, boolean>;
}): Promise<InstacartCheckoutResult> {
  const baseUrl = normalizeProxyUrl(params.proxyUrl);
  if (!isValidProxyUrl(baseUrl)) {
    throw new Error('Configure your Instacart Auto-Fill Proxy URL in Store Config first.');
  }

  const scale = params.servings / Math.max(1, params.recipe.servings);
  const ingredients = params.recipe.ingredients
    .map((ing, idx) => ({ ing, idx }))
    .filter(({ idx }) => !params.excludeIndexes?.[idx])
    .map(({ ing }) => {
      const formatted = formatScaledIngredient(ing, scale, params.unitSystem);
      const parsed = parseQuantity(ing.q);
      let measurement: InstacartMeasurement = { quantity: 1, unit: 'each' };
      if (parsed.amount !== null && parsed.amount > 0) {
        const scaled = parsed.amount * scale;
        const converted = convertUnit(scaled, parsed.unit, params.unitSystem);
        measurement = {
          quantity: Number(Math.max(0.1, converted.amount).toFixed(2)),
          unit: mapUnitToInstacart(converted.unit),
        };
      }
      const cleanName = cleanSearchQuery(ing.item) || ing.item;
      return {
        name: cleanName,
        display_text:
          formatted.qtyText === 'to taste'
            ? formatted.itemText
            : `${formatted.qtyText} ${formatted.itemText}`.trim(),
        measurements: [measurement],
      };
    });

  if (ingredients.length === 0) {
    throw new Error('All ingredients are already checked off!');
  }

  const payload = {
    title: `${params.recipe.title} (${params.servings} servings)`,
    image_url: resolvePublicImageUrl(params.recipe.photo),
    servings: params.servings,
    cooking_time: params.recipe.timeMin,
    instructions: params.recipe.steps,
    ingredients,
    partner_linkback_url:
      typeof window !== 'undefined' ? window.location.origin + window.location.pathname : undefined,
  };

  const cacheKey = `recipe:${baseUrl}:${JSON.stringify(payload)}`;
  const cached = checkoutUrlCache.get(cacheKey);
  if (cached) {
    return { url: cached.url, env: cached.env, cached: true };
  }

  const res = await fetch(`${baseUrl}/api/recipe-link`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    products_link_url?: string;
    env?: 'dev' | 'prod';
    error?: string;
  };

  if (!res.ok || !data.products_link_url) {
    throw new Error(data.error || `Checkout proxy error (HTTP ${res.status})`);
  }

  checkoutUrlCache.set(cacheKey, { url: data.products_link_url, env: data.env });
  return { url: data.products_link_url, env: data.env, cached: false };
}

/** Generate a one-click Instacart Shoppable Multi-Recipe Shopping List checkout link */
export async function createInstacartCartCheckout(params: {
  proxyUrl: string;
  cartName: string;
  groceries: AggregatedGroceryItem[];
  customItems: string[];
  heroPhoto?: string;
}): Promise<InstacartCheckoutResult> {
  const baseUrl = normalizeProxyUrl(params.proxyUrl);
  if (!isValidProxyUrl(baseUrl)) {
    throw new Error('Configure your Instacart Auto-Fill Proxy URL in Store Config first.');
  }

  const lineItems = [
    ...params.groceries.map((g) => ({
      name: cleanSearchQuery(g.name) || g.name,
      display_text: g.qtyText === 'to taste' ? g.name : `${g.qtyText} ${g.name}`.trim(),
      line_item_measurements: [parseQtyTextToMeasurement(g.qtyText)],
    })),
    ...params.customItems.map((text) => ({
      name: cleanSearchQuery(text) || text,
      display_text: text,
      line_item_measurements: [{ quantity: 1, unit: 'each' }],
    })),
  ];

  if (lineItems.length === 0) {
    throw new Error('All items in this basket are already checked off!');
  }

  const payload = {
    title: `${params.cartName} — Recipe Kitchen`,
    image_url: resolvePublicImageUrl(params.heroPhoto),
    line_items: lineItems,
    partner_linkback_url:
      typeof window !== 'undefined' ? window.location.origin + window.location.pathname : undefined,
  };

  const cacheKey = `cart:${baseUrl}:${JSON.stringify(payload)}`;
  const cached = checkoutUrlCache.get(cacheKey);
  if (cached) {
    return { url: cached.url, env: cached.env, cached: true };
  }

  const res = await fetch(`${baseUrl}/api/shopping-list`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    products_link_url?: string;
    env?: 'dev' | 'prod';
    error?: string;
  };

  if (!res.ok || !data.products_link_url) {
    throw new Error(data.error || `Checkout proxy error (HTTP ${res.status})`);
  }

  checkoutUrlCache.set(cacheKey, { url: data.products_link_url, env: data.env });
  return { url: data.products_link_url, env: data.env, cached: false };
}
