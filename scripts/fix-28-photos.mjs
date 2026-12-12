import fs from 'node:fs';
import path from 'node:path';

const OUT = 'C:\\Users\\arun\\.gemini\\antigravity\\scratch\\recipe-kitchen\\public\\images\\dishes';
const UA = 'RecipeKitchenApp/2.0 (https://localhost; contact@recipekitchen.local)';

// Targeted, super-specific queries for finished plated dishes (never raw ingredients or cities!)
const TARGETS = [
  { slug: 'argentine-chimichurri-steak', queries: ['chimichurri steak', 'steak chimichurri', 'bife chimichurri'] },
  { slug: 'bratwurst-with-sauerkraut', queries: ['bratwurst sauerkraut', 'bratwurst with sauerkraut', 'currywurst bratwurst plate'] },
  { slug: 'classic-cheeseburger', queries: ['cheeseburger plate', 'homemade cheeseburger', 'smash burger cheese'] },
  { slug: 'ema-datshi', queries: ['ema datshi', 'ema datshi bhutan', 'bhutanese chili cheese'] },
  { slug: 'goulash', queries: ['hungarian goulash bowl', 'goulash plate', 'gulyas soup'] },
  { slug: 'jerk-chicken', queries: ['jamaican jerk chicken plate', 'jerk chicken rice', 'jerk chicken grilled'] },
  { slug: 'joojeh-kabab', queries: ['joojeh kabab', 'jujeh kabab', 'persian chicken kebab saffron'] },
  { slug: 'kelewele', queries: ['kelewele', 'kelewele ghana', 'fried ripe plantain'] },
  { slug: 'kenyan-pilau', queries: ['kenyan pilau', 'swahili pilau', 'beef pilau'] },
  { slug: 'khachapuri', queries: ['adjarian khachapuri', 'acharuli khachapuri', 'khachapuri egg'] },
  { slug: 'machboos', queries: ['machboos', 'majboos chicken', 'kuwaiti machboos'] },
  { slug: 'meat-pie', queries: ['australian meat pie plate', 'meat pie tomato sauce', 'beef meat pie'] },
  { slug: 'menemen', queries: ['menemen turkish egg', 'menemen pan', 'menemen breakfast'] },
  { slug: 'nasi-lemak', queries: ['nasi lemak sambal', 'nasi lemak banana leaf', 'nasi lemak egg'] },
  { slug: 'paella-valenciana', queries: ['paella valenciana pan', 'paella chicken beans', 'spanish paella valenciana'] },
  { slug: 'pepian', queries: ['pepian guatemala', 'pepian de pollo', 'pepian plate'] },
  { slug: 'pilau-and-kachumbari', queries: ['pilau kachumbari', 'zanzibar pilau', 'tanzanian pilau'] },
  { slug: 'poke-bowl', queries: ['poke bowl tuna avocado', 'hawaiian poke bowl', 'ahi tuna poke bowl'] },
  { slug: 'sarmale', queries: ['sarmale polenta', 'sarmale mamaliga', 'romanian sarmale'] },
  { slug: 'shah-pilaf', queries: ['shah plov', 'shah pilaf', 'azerbaijani shah plov'] },
  { slug: 'shawarma-chicken-wraps', queries: ['chicken shawarma wrap', 'shawarma sandwich', 'shawarma pita'] },
  { slug: 'southern-fried-chicken', queries: ['fried chicken plate', 'southern fried chicken', 'buttermilk fried chicken'] },
  { slug: 'sri-lankan-chicken-curry', queries: ['chicken curry bowl rice', 'sri lankan curry', 'spicy chicken curry gravy'] },
  { slug: 'swedish-meatballs', queries: ['swedish meatballs lingonberry', 'kottbullar mashed potatoes', 'swedish meatballs gravy'] },
  { slug: 'tahdig-crispy-persian-rice', queries: ['tahdig rice', 'persian tahdig', 'crispy saffron tahdig'] },
];

const BAD_RE = /(flag|map|logo|icon|coat|emblem|portrait|street|square|town|city|market|umbrella|vendor|building|restaurant|spit|raw|seed|seeds|uncooked|dry|white_background|isolated|cutout|vector|diagram|chart|\.svg|\.png|person|chef|cooking_pot|cauldron|gravel|tongs|hand|hands)/i;

async function fetchJson(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function downloadImg(url, dest) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 12000) return false;
    const isJpg = buf[0] === 0xff && buf[1] === 0xd8;
    if (!isJpg) return false; // Prefer clean JPEGs (no transparent PNG cutouts!)
    fs.writeFileSync(dest, buf);
    return true;
  } catch {
    return false;
  }
}

async function searchCommons(query) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=12&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=900&format=json`;
  const data = await fetchJson(url);
  const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
  const candidates = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info || info.mime !== 'image/jpeg') continue;
    const title = p.title || '';
    const imgUrl = info.thumburl || info.url;
    if (!imgUrl || BAD_RE.test(title) || BAD_RE.test(imgUrl)) continue;
    const w = info.width || 0;
    const h = info.height || 0;
    if (w < 500 || h < 350) continue;
    // Prefer landscape / 4:3 food framing
    const aspect = w / h;
    if (aspect < 0.8 || aspect > 2.1) continue;
    candidates.push({ url: imgUrl, title, score: aspect >= 1.1 && aspect <= 1.65 ? 2 : 1 });
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

async function main() {
  for (const t of TARGETS) {
    const dest = path.join(OUT, `${t.slug}.jpg`);
    let found = false;
    for (const q of t.queries) {
      const cands = await searchCommons(q);
      for (const c of cands.slice(0, 3)) {
        if (await downloadImg(c.url, dest)) {
          console.log(`OK ${t.slug} <= [${q}] ${c.title}`);
          found = true;
          break;
        }
      }
      if (found) break;
      await new Promise((r) => setTimeout(r, 450));
    }
    if (!found) console.log(`MISS ${t.slug}`);
    await new Promise((r) => setTimeout(r, 450));
  }
}

main();
