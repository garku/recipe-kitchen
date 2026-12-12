import type { MealPlanSlot, ShoppingCart } from '../types';

export type SharedPayload =
  | {
      type: 'cart';
      name: string;
      items: { recipeId: string; servings: number }[];
      customItems?: string[];
    }
  | {
      type: 'plan';
      slots: MealPlanSlot[];
    }
  | {
      type: 'recipe';
      recipeId: string;
      servings: number;
    };

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function buildShareUrl(payload: SharedPayload): string {
  const encoded = toBase64Url(JSON.stringify(payload));
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#rk=${encoded}`;
}

export function parseShareHash(hash: string): SharedPayload | null {
  if (!hash || !hash.startsWith('#rk=')) return null;
  try {
    const json = fromBase64Url(hash.slice(4));
    const parsed = JSON.parse(json) as SharedPayload;
    if (parsed && typeof parsed === 'object' && 'type' in parsed) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function createCartSharePayload(cart: ShoppingCart): SharedPayload {
  return {
    type: 'cart',
    name: cart.name,
    items: cart.items,
    customItems: cart.customItems,
  };
}
