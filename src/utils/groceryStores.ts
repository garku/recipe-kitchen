export interface GroceryStoreApp {
  id: string;
  name: string;
  shortName: string;
  region: 'North America' | 'Canada' | 'US' | 'UK' | 'Device' | 'Custom';
  icon: string;
  accent: string;
  description: string;
  /** URL template containing {query} for single-item product search */
  searchUrlTemplate: string;
  /** Storefront home / grocery page */
  homeUrl: string;
  /** True for native OS share sheet (Apple Reminders, Keep, WhatsApp, Notes, etc.) */
  isNativeShare?: boolean;
  isCustom?: boolean;
}

export const BUILTIN_STORES: GroceryStoreApp[] = [
  {
    id: 'walmart-ca',
    name: 'Walmart Canada',
    shortName: 'Walmart CA',
    region: 'Canada',
    icon: '🛒',
    accent: '#0071ce',
    description: 'Opens Walmart.ca or the Walmart app on your phone',
    searchUrlTemplate: 'https://www.walmart.ca/en/search?q={query}',
    homeUrl: 'https://www.walmart.ca/en/grocery',
  },
  {
    id: 'walmart-us',
    name: 'Walmart (US)',
    shortName: 'Walmart',
    region: 'US',
    icon: '🛒',
    accent: '#0071ce',
    description: 'Opens Walmart.com or the Walmart app on your phone',
    searchUrlTemplate: 'https://www.walmart.com/search?q={query}',
    homeUrl: 'https://www.walmart.com/cp/food/976759',
  },
  {
    id: 'instacart',
    name: 'Instacart',
    shortName: 'Instacart',
    region: 'North America',
    icon: '🥕',
    accent: '#003d29',
    description: 'Same-day delivery via Instacart web or mobile app',
    searchUrlTemplate: 'https://www.instacart.com/store/s?k={query}',
    homeUrl: 'https://www.instacart.com/store',
  },
  {
    id: 'superstore',
    name: 'Real Canadian Superstore',
    shortName: 'Superstore',
    region: 'Canada',
    icon: '🛍️',
    accent: '#d71920',
    description: 'PC Express pickup & delivery on Superstore web/app',
    searchUrlTemplate: 'https://www.realcanadiansuperstore.ca/en/search?search-bar={query}',
    homeUrl: 'https://www.realcanadiansuperstore.ca/en',
  },
  {
    id: 'nofrills',
    name: 'No Frills',
    shortName: 'No Frills',
    region: 'Canada',
    icon: '💛',
    accent: '#e3a800',
    description: 'PC Express grocery search on NoFrills.ca',
    searchUrlTemplate: 'https://www.nofrills.ca/en/search?search-bar={query}',
    homeUrl: 'https://www.nofrills.ca/en',
  },
  {
    id: 'costco-instacart',
    name: 'Costco (Instacart)',
    shortName: 'Costco',
    region: 'North America',
    icon: '📦',
    accent: '#e31837',
    description: 'Shop Costco bulk groceries via Instacart',
    searchUrlTemplate: 'https://www.instacart.com/store/costco/search/{query}',
    homeUrl: 'https://www.instacart.com/store/costco/storefront',
  },
  {
    id: 'amazon-fresh',
    name: 'Amazon Fresh',
    shortName: 'Amazon Fresh',
    region: 'North America',
    icon: '🍃',
    accent: '#232f3e',
    description: 'Search groceries in Amazon Fresh / Amazon app',
    searchUrlTemplate: 'https://www.amazon.com/s?k={query}&i=amazonfresh',
    homeUrl: 'https://www.amazon.com/alm/storefront?almBrandId=QW1hem9uIEZyZXNo',
  },
  {
    id: 'target',
    name: 'Target',
    shortName: 'Target',
    region: 'US',
    icon: '🎯',
    accent: '#cc0000',
    description: 'Drive Up & Same-Day delivery via Target web/app',
    searchUrlTemplate: 'https://www.target.com/s?searchTerm={query}',
    homeUrl: 'https://www.target.com/c/grocery/-/N-5xt1a',
  },
  {
    id: 'kroger',
    name: 'Kroger',
    shortName: 'Kroger',
    region: 'US',
    icon: '🏪',
    accent: '#0056a3',
    description: 'Pickup & delivery on Kroger.com or Kroger app',
    searchUrlTemplate: 'https://www.kroger.com/search?query={query}',
    homeUrl: 'https://www.kroger.com/',
  },
  {
    id: 'metro-ca',
    name: 'Metro (Canada)',
    shortName: 'Metro',
    region: 'Canada',
    icon: '🥖',
    accent: '#c8102e',
    description: 'Online grocery search on Metro.ca',
    searchUrlTemplate: 'https://www.metro.ca/en/online-grocery/search?filter={query}',
    homeUrl: 'https://www.metro.ca/en/online-grocery',
  },
  {
    id: 'tesco',
    name: 'Tesco Groceries',
    shortName: 'Tesco',
    region: 'UK',
    icon: '🇬🇧',
    accent: '#00539f',
    description: 'UK grocery search on Tesco.com or Tesco app',
    searchUrlTemplate: 'https://www.tesco.com/groceries/en-GB/search?query={query}',
    homeUrl: 'https://www.tesco.com/groceries/',
  },
  {
    id: 'device-app',
    name: 'Phone / Laptop App Picker',
    shortName: 'Device App',
    region: 'Device',
    icon: '📱',
    accent: '#3d6b47',
    description: 'Opens your phone or laptop share sheet (Notes, Reminders, Keep, WhatsApp, AnyList, Bring!)',
    searchUrlTemplate: '',
    homeUrl: '',
    isNativeShare: true,
  },
];

export interface StoreConfig {
  selectedStoreId: string;
  customStores: GroceryStoreApp[];
  autoCopyListOnOpen: boolean;
  /** Optional Cloudflare Worker proxy URL for 1-click Instacart Auto-Fill Checkout */
  instacartProxyUrl: string;
}

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  selectedStoreId: 'instacart',
  customStores: [],
  autoCopyListOnOpen: true,
  instacartProxyUrl: '',
};

export function getAllStores(config: StoreConfig): GroceryStoreApp[] {
  return [...BUILTIN_STORES, ...(config.customStores || [])];
}

export function getActiveStore(config: StoreConfig): GroceryStoreApp {
  const all = getAllStores(config);
  return all.find((s) => s.id === config.selectedStoreId) || BUILTIN_STORES[0];
}

/** Clean ingredient name for crisp store search (strip prep adjectives like "minced", "cubed") */
export function cleanSearchQuery(itemName: string): string {
  return itemName
    .replace(/\(.*?\)/g, '')
    .replace(/,.*$/, '')
    .replace(
      /\b(finely|thinly|roughly|coarsely|freshly|minced|chopped|diced|sliced|grated|crushed|peeled|seeded|trimmed|cubed|halved|quartered|softened|melted|beaten|whisked|rinsed|drained|soaked|toasted|julienned|shredded|slivered|bruised|pounded)\b/gi,
      ''
    )
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildStoreItemUrl(store: GroceryStoreApp, itemName: string): string {
  const cleaned = cleanSearchQuery(itemName) || itemName;
  if (!store.searchUrlTemplate) return store.homeUrl;
  return store.searchUrlTemplate.replace('{query}', encodeURIComponent(cleaned));
}

export function buildStoreMultiQueryUrl(store: GroceryStoreApp, itemNames: string[]): string {
  if (!store.searchUrlTemplate) return store.homeUrl;
  const first = itemNames[0];
  if (!first) return store.homeUrl;
  return buildStoreItemUrl(store, first);
}

export async function shareToDeviceApp(title: string, text: string): Promise<'shared' | 'copied'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      // User canceled share sheet or unsupported desktop context -> fall through to copy
      if ((err as Error)?.name === 'AbortError') return 'shared';
    }
  }
  try {
    await navigator.clipboard.writeText(`${title}\n\n${text}`);
  } catch {
    // ignore clipboard fallback
  }
  return 'copied';
}
