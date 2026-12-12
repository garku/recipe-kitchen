import type { AisleCategory, CartEntry, RawIngredient, Recipe, UnitSystem } from '../types';

const UNICODE_FRACTIONS: Record<string, number> = {
  '¼': 0.25,
  '½': 0.5,
  '¾': 0.75,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
};

export interface ParsedQty {
  amount: number | null;
  unit: string;
}

export function parseQuantity(q: string): ParsedQty {
  const trimmed = (q || '').trim();
  if (!trimmed) return { amount: null, unit: '' };

  // Handle "1½", "½", "2.5", "1 1/2", "3/4", "400 g", "1.2 L", "1 pinch"
  const m = trimmed.match(/^(\d+(?:\.\d+)?|\d*\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+\s*\/\s*\d+|\d+\s+\d+\s*\/\s*\d+)\s*(.*)$/);
  if (!m) return { amount: null, unit: trimmed };

  const numStr = m[1].trim();
  const unit = m[2].trim();
  let amount = 0;

  if (/[¼½¾⅓⅔⅛⅜⅝⅞]/.test(numStr)) {
    const fracChar = numStr.match(/[¼½¾⅓⅔⅛⅜⅝⅞]/)![0];
    const wholePart = numStr.replace(fracChar, '').trim();
    amount = (wholePart ? parseFloat(wholePart) : 0) + (UNICODE_FRACTIONS[fracChar] || 0);
  } else if (numStr.includes('/')) {
    const parts = numStr.split(/\s+/);
    if (parts.length === 2) {
      const [n, d] = parts[1].split('/').map(Number);
      amount = Number(parts[0]) + n / d;
    } else {
      const [n, d] = numStr.split('/').map(Number);
      amount = n / d;
    }
  } else {
    amount = parseFloat(numStr);
  }

  return { amount: Number.isFinite(amount) ? amount : null, unit };
}

export function formatNumber(n: number): string {
  if (n <= 0) return '0';
  if (n >= 100) return String(Math.round(n));
  if (n >= 10) {
    const r = Math.round(n * 2) / 2;
    return Number.isInteger(r) ? String(r) : `${Math.floor(r)}½`;
  }

  const whole = Math.floor(n);
  const frac = n - whole;
  const targets: [number, string][] = [
    [0, ''],
    [0.25, '¼'],
    [1 / 3, '⅓'],
    [0.5, '½'],
    [2 / 3, '⅔'],
    [0.75, '¾'],
    [1, ''],
  ];

  let best = targets[0];
  let bestDiff = Infinity;
  for (const t of targets) {
    const d = Math.abs(frac - t[0]);
    if (d < bestDiff) {
      bestDiff = d;
      best = t;
    }
  }

  if (bestDiff <= 0.09) {
    const finalWhole = best[0] === 1 ? whole + 1 : whole;
    if (finalWhole === 0 && best[1]) return best[1];
    return `${finalWhole}${best[1]}`;
  }
  return n.toFixed(1).replace(/\.0$/, '');
}

export function convertUnit(amount: number, unit: string, system: UnitSystem): { amount: number; unit: string } {
  const u = unit.toLowerCase();
  if (system === 'metric') {
    if (u === 'g' && amount >= 1000) return { amount: amount / 1000, unit: 'kg' };
    if (u === 'ml' && amount >= 1000) return { amount: amount / 1000, unit: 'L' };
    return { amount, unit };
  }

  // Convert metric weights/volumes to US imperial
  if (u === 'g') {
    const oz = amount / 28.3495;
    if (oz >= 16) return { amount: oz / 16, unit: 'lb' };
    return { amount: oz, unit: 'oz' };
  }
  if (u === 'kg') {
    return { amount: amount * 2.20462, unit: 'lb' };
  }
  if (u === 'ml') {
    if (amount >= 235) return { amount: amount / 236.588, unit: 'cups' };
    if (amount >= 15) return { amount: amount / 14.7868, unit: 'tbsp' };
    return { amount: amount / 4.92892, unit: 'tsp' };
  }
  if (u === 'l') {
    return { amount: amount * 4.22675, unit: 'cups' };
  }
  return { amount, unit };
}

/** Fix plural/singular agreement like "1 garlic cloves, minced" -> "1 garlic clove, minced" */
export function inflectIngredientName(item: string, amount: number | null, unit: string): string {
  if (amount === null || unit !== '') return item;
  const singular = amount > 0 && amount <= 1;
  const pairs: [RegExp, string, string][] = [
    [/\bgarlic cloves\b/i, 'garlic clove', 'garlic cloves'],
    [/\blarge eggs\b/i, 'large egg', 'large eggs'],
    [/\begg yolks\b/i, 'egg yolk', 'egg yolks'],
    [/\begg whites\b/i, 'egg white', 'egg whites'],
    [/\beggs\b/i, 'egg', 'eggs'],
    [/\bonions\b/i, 'onion', 'onions'],
    [/\bred onions\b/i, 'red onion', 'red onions'],
    [/\bspring onions\b/i, 'spring onion', 'spring onions'],
    [/\btomatoes\b/i, 'tomato', 'tomatoes'],
    [/\bpotatoes\b/i, 'potato', 'potatoes'],
    [/\bsweet potatoes\b/i, 'sweet potato', 'sweet potatoes'],
    [/\bcarrots\b/i, 'carrot', 'carrots'],
    [/\bshallots\b/i, 'shallot', 'shallots'],
    [/\bavocados\b/i, 'avocado', 'avocados'],
    [/\bplantains\b/i, 'plantain', 'plantains'],
    [/\bbay leaves\b/i, 'bay leaf', 'bay leaves'],
    [/\bcloves\b/i, 'clove', 'cloves'],
    [/\bslices\b/i, 'slice', 'slices'],
    [/\bfillets\b/i, 'fillet', 'fillets'],
    [/\bsteaks\b/i, 'steak', 'steaks'],
    [/\btortillas\b/i, 'tortilla', 'tortillas'],
    [/\bflatbreads\b/i, 'flatbread', 'flatbreads'],
    [/\bburger buns\b/i, 'burger bun', 'burger buns'],
    [/\bpita breads\b/i, 'pita bread', 'pita breads'],
    [/\bchilies\b/i, 'chili', 'chilies'],
    [/\bgreen peppers\b/i, 'green pepper', 'green peppers'],
    [/\bred bell peppers\b/i, 'red bell pepper', 'red bell peppers'],
  ];

  let out = item;
  if (singular) {
    for (const [re, sing] of pairs) {
      if (re.test(out)) {
        out = out.replace(re, sing);
        break;
      }
    }
  }
  return out;
}

export function formatScaledIngredient(
  ing: RawIngredient,
  scale: number,
  system: UnitSystem
): { qtyText: string; itemText: string } {
  const parsed = parseQuantity(ing.q);
  if (parsed.amount === null) {
    return { qtyText: ing.q || 'to taste', itemText: ing.item };
  }
  const scaled = parsed.amount * scale;
  const converted = convertUnit(scaled, parsed.unit, system);
  let unit = converted.unit;
  if (unit === 'cups' && converted.amount <= 1.05) unit = 'cup';
  if (unit === 'cup' && converted.amount > 1.05) unit = 'cups';
  if (unit === 'pinch' && converted.amount > 1.25) unit = 'pinches';

  const qtyText = unit ? `${formatNumber(converted.amount)} ${unit}` : formatNumber(converted.amount);
  const itemText = inflectIngredientName(ing.item, converted.amount, unit);
  return { qtyText, itemText };
}

export function convertTempsInText(text: string, system: UnitSystem): string {
  if (system === 'metric') return text;
  // Convert standalone "180 °C" (without an existing "/ 350 °F") to °F
  return text.replace(/(\d+)\s*°C(?!\s*\/)/g, (_, cStr) => {
    const c = parseInt(cStr, 10);
    const f = Math.round((c * 9) / 5 + 32 / 5 * 5 / 5);
    const fRounded = Math.round(((c * 9) / 5 + 32) / 5) * 5;
    return `${fRounded} °F (${c} °C)`;
  });
}

/** Extract clickable cooking timer durations from a step string */
export interface StepTimerSuggestion {
  label: string;
  seconds: number;
}

export function extractStepTimers(step: string): StepTimerSuggestion[] {
  const results: StepTimerSuggestion[] = [];
  const seen = new Set<number>();

  // Match hours like "1½ hours", "1 hour 20 minutes", "2 hours", "1¼ hours"
  const hrMinRe = /(\d+)\s*hours?\s*(\d+)\s*min(?:ute)?s?/gi;
  for (const m of step.matchAll(hrMinRe)) {
    const hrs = parseInt(m[1], 10);
    const mins = parseInt(m[2], 10);
    const sec = hrs * 3600 + mins * 60;
    if (!seen.has(sec)) {
      seen.add(sec);
      results.push({ label: `${hrs}h ${mins}m`, seconds: sec });
    }
  }

  const re = /(\d+(?:[¼½¾])?(?:\s*[–-]\s*\d+(?:[¼½¾])?)?)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b/gi;
  for (const m of step.matchAll(re)) {
    const rawRange = m[1];
    const unit = m[2].toLowerCase();
    // Skip "24 hours" soaking or "overnight"
    const firstPart = rawRange.split(/[–-]/)[0].trim();
    const { amount } = parseQuantity(firstPart);
    if (!amount || amount <= 0) continue;

    let seconds = 0;
    if (unit.startsWith('sec')) seconds = Math.round(amount);
    else if (unit.startsWith('min')) seconds = Math.round(amount * 60);
    else if (unit.startsWith('h')) {
      if (amount > 10) continue; // ignore 24h soaking
      seconds = Math.round(amount * 3600);
    }

    if (seconds >= 15 && !seen.has(seconds)) {
      seen.add(seconds);
      const label =
        seconds >= 3600
          ? `${Math.floor(seconds / 3600)}h${seconds % 3600 ? ` ${Math.round((seconds % 3600) / 60)}m` : ''}`
          : seconds >= 60
            ? `${Math.round(seconds / 60)} min`
            : `${seconds} sec`;
      results.push({ label, seconds });
    }
  }
  return results.slice(0, 2);
}

/** Supermarket aisle categorization */
export function classifyAisle(itemName: string): AisleCategory {
  const s = itemName.toLowerCase();
  if (/(chicken|beef|pork|lamb|veal|mutton|goat|bacon|pancetta|guanciale|sausage|chorizo|bratwurst|ham|steak|salmon|tuna|cod|haddock|shrimp|fish|anchov|carp|sea bass|catfish|tilapia|crayfish|chicharrón|rookworst|linguiça|meat)/.test(s)) {
    return 'Meat & Seafood';
  }
  if (/(egg|milk|cream|butter|cheese|yogurt|feta|paneer|mozzarella|parmesan|pecorino|cheddar|gruyère|emmental|ghee|buttermilk|sirene|ricotta|queso|jameed|curds|tofu)/.test(s)) {
    return 'Dairy & Eggs';
  }
  if (/(bread|baguette|tortilla|pita|bun|flatbread|lavash|chapati|roshi|pastry|tart shell|dumpling wrapper|rice paper|nori|pide|somun|dosa batter)/.test(s)) {
    return 'Bakery & Breads';
  }
  if (/(black pepper|white pepper|peppercorn|chili powder|chili flakes|cayenne|paprika|salt|oil|vinegar|soy sauce|fish sauce|oyster sauce|hoisin|tamarind|tahini|mustard|ketchup|mayonnaise|worcestershire|salsa|hot sauce|gochujang|gochugaru|doubanjiang|curry paste|curry powder|masala|cumin|coriander|turmeric|cinnamon|cardamom|clove|allspice|nutmeg|oregano|saffron|sumac|berbere|baharat|ras el hanout|hawaij|za'atar|vanilla|sugar|honey|maple|syrup|mirin|wine|beer|kirsch|pomegranate molasses|kecap|ajvar|zhug|amba|chutney|jam|fenugreek|caraway|asafoetida|star anise|bay leaf|bay leaves|sesame|achiote|harissa|shrimp paste|barbecue|enchilada)/.test(s)) {
    return 'Spices, Oils & Sauces';
  }
  if (/(onion|garlic|ginger|tomato|potato|carrot|celery|bell pepper|green pepper|red pepper|poblano|scotch bonnet|chili|jalapeño|cilantro|parsley|basil|mint|dill|thyme|rosemary|scallion|shallot|lemon|lime|orange|apple|avocado|cucumber|lettuce|cabbage|spinach|kale|broccoli|mushroom|eggplant|zucchini|pea|bean sprout|corn|plantain|beet|leek|turnip|pumpkin|daikon|radish|bok choy|chayote|lemongrass|galangal|pear|berries|kiwi|pineapple|kumara|parsnip|tomatillo|curry leaves|pandan|kaffir)/.test(s) && !/(canned|paste|powder|dried|sauce|stock|juice|oil|frozen|passata|ketchup|vinegar|jam|pickle)/.test(s)) {
    return 'Produce';
  }
  return 'Pantry & Grains';
}

export interface AggregatedGroceryItem {
  key: string;
  name: string;
  qtyText: string;
  aisle: AisleCategory;
  fromRecipes: string[];
}

function normalizeIngredientKey(name: string): string {
  let clean = name
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/,.*$/, '')
    .replace(/\b(fresh|dried|frozen|canned|ripe|large|small|medium|thin|thick|warm|cold|hot|cooked|raw|boneless|skinless|lean|whole|ground|grated|minced|chopped|sliced|diced|crushed|peeled|seeded|trimmed|pitted|halved|quartered|softened|melted|beaten|whisked|sifted|rinsed|drained|soaked|toasted)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (clean === 'salt and pepper' || clean === 'salt') return 'salt';
  if (clean.endsWith('es') && clean.length > 4 && /(tomato|potato|chili)/.test(clean)) clean = clean.slice(0, -2);
  else if (clean.endsWith('s') && !clean.endsWith('ss') && clean.length > 3) clean = clean.slice(0, -1);
  return clean || name.toLowerCase();
}

export function buildAggregatedGroceries(
  entries: CartEntry[],
  recipeMap: Map<string, Recipe>,
  system: UnitSystem
): AggregatedGroceryItem[] {
  interface Bucket {
    displayName: string;
    aisle: AisleCategory;
    byUnit: Map<string, number>;
    hasUnquantified: boolean;
    recipes: Set<string>;
  }

  const buckets = new Map<string, Bucket>();

  for (const entry of entries) {
    const recipe = recipeMap.get(entry.recipeId);
    if (!recipe) continue;
    const scale = entry.servings / recipe.servings;

    for (const ing of recipe.ingredients) {
      const key = normalizeIngredientKey(ing.item);
      if (key === 'water' || key === 'ice water') continue; // don't put tap water on a grocery list!

      const parsed = parseQuantity(ing.q);
      let bucket = buckets.get(key);
      if (!bucket) {
        const cleanDisplay = ing.item.replace(/,.*$/, '').trim();
        bucket = {
          displayName: cleanDisplay.charAt(0).toUpperCase() + cleanDisplay.slice(1),
          aisle: classifyAisle(ing.item),
          byUnit: new Map(),
          hasUnquantified: false,
          recipes: new Set(),
        };
        buckets.set(key, bucket);
      }
      bucket.recipes.add(recipe.title);

      if (parsed.amount === null) {
        bucket.hasUnquantified = true;
      } else {
        let amt = parsed.amount * scale;
        let u = parsed.unit.toLowerCase();
        // Normalize compatible metric/volume units before summing
        if (u === 'kg') { amt *= 1000; u = 'g'; }
        if (u === 'l') { amt *= 1000; u = 'ml'; }
        if (u === 'cups') u = 'cup';
        bucket.byUnit.set(u, (bucket.byUnit.get(u) || 0) + amt);
      }
    }
  }

  const items: AggregatedGroceryItem[] = [];
  for (const [key, b] of buckets.entries()) {
    const parts: string[] = [];
    for (const [u, amt] of b.byUnit.entries()) {
      const conv = convertUnit(amt, u, system);
      let finalU = conv.unit;
      if (finalU === 'cup' && conv.amount > 1.05) finalU = 'cups';
      if (finalU === 'cups' && conv.amount <= 1.05) finalU = 'cup';
      parts.push(finalU ? `${formatNumber(conv.amount)} ${finalU}` : formatNumber(conv.amount));
    }
    if (parts.length === 0 && b.hasUnquantified) {
      parts.push('to taste');
    } else if (parts.length > 0 && b.hasUnquantified) {
      parts.push('+ to taste');
    }

    items.push({
      key,
      name: b.displayName,
      qtyText: parts.join(' + '),
      aisle: b.aisle,
      fromRecipes: Array.from(b.recipes),
    });
  }

  return items.sort((a, b) => a.aisle.localeCompare(b.aisle) || a.name.localeCompare(b.name));
}

export interface PantryMatch {
  recipe: Recipe;
  matched: string[];
  missing: string[];
  score: number; // 0..100
}

const IGNORED_PANTRY = /^(salt|salt and pepper|black pepper|water|ice water|warm water|oil|vegetable oil|olive oil|sugar)$/i;

export function matchRecipesToPantry(recipes: Recipe[], pantryItems: string[]): PantryMatch[] {
  const normalizedPantry = pantryItems.map((p) => p.toLowerCase().trim()).filter(Boolean);
  if (normalizedPantry.length === 0) return [];

  const matches: PantryMatch[] = [];
  for (const recipe of recipes) {
    const matched: string[] = [];
    const missing: string[] = [];

    for (const ing of recipe.ingredients) {
      const base = ing.item.replace(/,.*$/, '').trim().toLowerCase();
      if (IGNORED_PANTRY.test(base)) continue;

      const isHit = normalizedPantry.some((p) => base.includes(p) || p.includes(base));
      if (isHit) matched.push(ing.item);
      else missing.push(ing.item);
    }

    if (matched.length > 0) {
      const total = matched.length + missing.length;
      const score = total > 0 ? Math.round((matched.length / total) * 100) : 0;
      matches.push({ recipe, matched, missing, score });
    }
  }

  return matches.sort((a, b) => b.score - a.score || b.matched.length - a.matched.length || a.missing.length - b.missing.length);
}

export function formatTime(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} hr` : `${h}h ${m}m`;
}
