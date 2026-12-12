/**
 * Recipe Kitchen — Instacart Developer Platform (IDP) Checkout Proxy
 *
 * Keeps your INSTACART_API_KEY safely on the edge (never exposed in browser code)
 * and turns Recipe Kitchen dishes & shopping carts into pre-filled Instacart
 * "Add all to cart & pay" checkout links across Walmart, Real Canadian Superstore,
 * Costco, No Frills, Metro, Kroger, and 1,500+ grocers.
 *
 * Endpoints:
 *   GET  /health             -> verifies Worker reachability & API key presence
 *   POST /api/recipe-link    -> forwards to POST /idp/v1/products/recipe
 *   POST /api/shopping-list  -> forwards to POST /idp/v1/products/products_link
 */

export interface Env {
  INSTACART_API_KEY?: string;
  INSTACART_ENV?: 'dev' | 'prod';
  ALLOWED_ORIGINS?: string;
}

interface Measurement {
  quantity?: number;
  unit?: string;
}

interface RecipeIngredientInput {
  name: string;
  display_text?: string;
  measurements?: Measurement[];
}

interface RecipeLinkRequest {
  title: string;
  image_url?: string;
  servings?: number;
  cooking_time?: number;
  instructions?: string[];
  ingredients: RecipeIngredientInput[];
  partner_linkback_url?: string;
}

interface ShoppingListItemInput {
  name: string;
  display_text?: string;
  line_item_measurements?: Measurement[];
}

interface ShoppingListRequest {
  title: string;
  image_url?: string;
  line_items: ShoppingListItemInput[];
  partner_linkback_url?: string;
}

const DEFAULT_ALLOWED_ORIGINS = [
  'https://garku.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];

function resolveCorsOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;

  const extra = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const allowed = new Set([...DEFAULT_ALLOWED_ORIGINS, ...extra]);

  if (allowed.has('*')) return '*';
  if (allowed.has(origin)) return origin;

  // Also allow local dev ports on localhost / 127.0.0.1
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return origin;
  }
  return null;
}

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = resolveCorsOrigin(request, env);
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(
  body: unknown,
  status: number,
  request: Request,
  env: Env
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(request, env),
    },
  });
}

function getInstacartBaseUrl(env: Env): string {
  return env.INSTACART_ENV === 'prod'
    ? 'https://connect.instacart.com'
    : 'https://connect.dev.instacart.tools';
}

function sanitizeMeasurements(list?: Measurement[]): Measurement[] | undefined {
  if (!Array.isArray(list) || list.length === 0) return undefined;
  const cleaned = list
    .map((m) => ({
      quantity:
        typeof m.quantity === 'number' && Number.isFinite(m.quantity) && m.quantity > 0
          ? Number(m.quantity.toFixed(2))
          : 1,
      unit: typeof m.unit === 'string' && m.unit.trim() ? m.unit.trim() : 'each',
    }))
    .slice(0, 3);
  return cleaned.length > 0 ? cleaned : undefined;
}

async function callInstacart(
  env: Env,
  path: string,
  payload: unknown
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const baseUrl = getInstacartBaseUrl(env);
  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.INSTACART_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  const text = await res.text();
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    data = { raw: text };
  }

  return { ok: res.ok, status: res.status, data };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(request, env),
      });
    }

    // Health check for Store Config "Test Connection"
    if (request.method === 'GET' && (path === '/' || path === '/health')) {
      return jsonResponse(
        {
          ok: true,
          service: 'recipe-kitchen-instacart-proxy',
          configured: Boolean(env.INSTACART_API_KEY && env.INSTACART_API_KEY.trim()),
          env: env.INSTACART_ENV === 'prod' ? 'prod' : 'dev',
        },
        200,
        request,
        env
      );
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, request, env);
    }

    if (!env.INSTACART_API_KEY || !env.INSTACART_API_KEY.trim()) {
      return jsonResponse(
        {
          error:
            'INSTACART_API_KEY secret is not configured on this Worker. Run `npx wrangler secret put INSTACART_API_KEY`.',
        },
        503,
        request,
        env
      );
    }

    // POST /api/recipe-link -> Instacart Shoppable Recipe Page
    if (path === '/api/recipe-link') {
      let body: RecipeLinkRequest;
      try {
        body = (await request.json()) as RecipeLinkRequest;
      } catch {
        return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
      }

      if (!body?.title || !Array.isArray(body.ingredients) || body.ingredients.length === 0) {
        return jsonResponse(
          { error: 'Recipe title and at least one ingredient are required.' },
          400,
          request,
          env
        );
      }

      const instacartPayload: Record<string, unknown> = {
        title: String(body.title).slice(0, 140),
        link_type: 'recipe',
        ingredients: body.ingredients
          .filter((ing) => ing && typeof ing.name === 'string' && ing.name.trim().length > 0)
          .slice(0, 100)
          .map((ing) => {
            const measurements = sanitizeMeasurements(ing.measurements);
            return {
              name: ing.name.trim().slice(0, 120),
              ...(ing.display_text ? { display_text: ing.display_text.trim().slice(0, 160) } : {}),
              ...(measurements ? { measurements } : {}),
            };
          }),
        landing_page_configuration: {
          partner_linkback_url:
            body.partner_linkback_url || 'https://garku.github.io/recipe-kitchen/',
          enable_pantry_items: true,
        },
      };

      if (body.image_url && /^https:\/\//i.test(body.image_url)) {
        instacartPayload.image_url = body.image_url;
      }
      if (typeof body.servings === 'number' && body.servings > 0) {
        instacartPayload.servings = Math.round(body.servings);
      }
      if (typeof body.cooking_time === 'number' && body.cooking_time > 0) {
        instacartPayload.cooking_time = Math.round(body.cooking_time);
      }
      if (Array.isArray(body.instructions) && body.instructions.length > 0) {
        instacartPayload.instructions = body.instructions
          .filter((s) => typeof s === 'string' && s.trim())
          .slice(0, 40)
          .map((s) => s.trim());
      }

      const upstream = await callInstacart(env, '/idp/v1/products/recipe', instacartPayload);
      if (!upstream.ok) {
        return jsonResponse(
          {
            error: 'Instacart API rejected the recipe checkout request.',
            status: upstream.status,
            details: upstream.data,
          },
          upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
          request,
          env
        );
      }

      return jsonResponse(
        {
          products_link_url: upstream.data.products_link_url,
          env: env.INSTACART_ENV === 'prod' ? 'prod' : 'dev',
        },
        200,
        request,
        env
      );
    }

    // POST /api/shopping-list -> Instacart Shoppable Multi-Recipe Shopping List
    if (path === '/api/shopping-list') {
      let body: ShoppingListRequest;
      try {
        body = (await request.json()) as ShoppingListRequest;
      } catch {
        return jsonResponse({ error: 'Invalid JSON request body' }, 400, request, env);
      }

      if (!body?.title || !Array.isArray(body.line_items) || body.line_items.length === 0) {
        return jsonResponse(
          { error: 'Shopping list title and at least one line item are required.' },
          400,
          request,
          env
        );
      }

      const instacartPayload: Record<string, unknown> = {
        title: String(body.title).slice(0, 140),
        link_type: 'shopping_list',
        line_items: body.line_items
          .filter((item) => item && typeof item.name === 'string' && item.name.trim().length > 0)
          .slice(0, 150)
          .map((item) => {
            const measurements = sanitizeMeasurements(item.line_item_measurements);
            return {
              name: item.name.trim().slice(0, 120),
              ...(item.display_text ? { display_text: item.display_text.trim().slice(0, 160) } : {}),
              ...(measurements ? { line_item_measurements: measurements } : {}),
            };
          }),
        landing_page_configuration: {
          partner_linkback_url:
            body.partner_linkback_url || 'https://garku.github.io/recipe-kitchen/',
        },
      };

      if (body.image_url && /^https:\/\//i.test(body.image_url)) {
        instacartPayload.image_url = body.image_url;
      }

      const upstream = await callInstacart(
        env,
        '/idp/v1/products/products_link',
        instacartPayload
      );
      if (!upstream.ok) {
        return jsonResponse(
          {
            error: 'Instacart API rejected the shopping list checkout request.',
            status: upstream.status,
            details: upstream.data,
          },
          upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502,
          request,
          env
        );
      }

      return jsonResponse(
        {
          products_link_url: upstream.data.products_link_url,
          env: env.INSTACART_ENV === 'prod' ? 'prod' : 'dev',
        },
        200,
        request,
        env
      );
    }

    return jsonResponse({ error: 'Not found' }, 404, request, env);
  },
};
