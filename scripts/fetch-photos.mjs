import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'C:\\Users\\arun\\.gemini\\antigravity\\scratch\\recipe-kitchen';
const OUT_DIR = path.join(ROOT, 'public', 'images', 'dishes');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Parse all 171 recipes from recipesPart1..4.ts
function loadRawRecipes() {
  const all = [];
  for (const n of [1, 2, 3, 4]) {
    const src = fs.readFileSync(path.join(ROOT, 'src', 'data', `recipesPart${n}.ts`), 'utf8');
    const start = src.indexOf('= [') + 2;
    const end = src.lastIndexOf(']');
    const arr = JSON.parse(src.slice(start, end + 1));
    all.push(...arr);
  }
  return all;
}

function slugify(title) {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const ALREADY_GENERATED = new Set([
  'Spaghetti Carbonara',
  'Chicken Tikka Masala',
  'Ramen (Shoyu)',
  'Beef Tacos',
  'Pad Thai',
  'Shakshuka',
  'Jollof Rice',
  'Pavlova',
  'Ceviche',
]);

// Helpful Wikipedia title overrides for dishes with parentheticals or regional names
const WIKI_OVERRIDES = {
  'Greek Salad': 'Greek salad',
  'Mapo Tofu': 'Mapo tofu',
  'Sri Lankan Chicken Curry': 'Chicken curry',
  'Doro Wat': 'Wat (food)',
  'Egusi Soup': 'Egusi',
  'Lasagna': 'Lasagna',
  'Plov': 'Uzbek plov',
  'Peri-Peri Chicken': 'Piri piri chicken',
  'Classic Guacamole': 'Guacamole',
  'Vegetable Stir-Fry': 'Stir frying',
  'Teriyaki Salmon': 'Teriyaki',
  'Margherita Pizza': 'Pizza Margherita',
  'Chocolate Chip Cookies': 'Chocolate chip cookie',
  'Fluffy Pancakes': 'Pancake',
  'Creamy Tomato Soup': 'Tomato soup',
  'Spanish Tortilla': 'Spanish omelette',
  'Egg Fried Rice': 'Fried rice',
  'Ramen (Shoyu)': 'Ramen',
  'Chicken Katsu Curry': 'Katsu curry',
  'Sushi Rolls (Maki)': 'Makizushi',
  'Pork Dumplings (Jiaozi)': 'Jiaozi',
  'Green Curry': 'Green curry',
  'Tom Yum Goong': 'Tom yum',
  'Pho Bo': 'Pho',
  'Banh Mi': 'Bánh mì',
  'Fresh Spring Rolls (Goi Cuon)': 'Gỏi cuốn',
  'Chicken Adobo': 'Philippine adobo',
  'Momos': 'Momo (food)',
  'Tahdig (Crispy Persian Rice)': 'Tahdig',
  'Shawarma Chicken Wraps': 'Shawarma',
  'Masgouf-Style Grilled Fish': 'Masgouf',
  'Chicken Tagine with Preserved Lemon': 'Tajine',
  'Moroccan Couscous with Seven Vegetables': 'Couscous',
  'Groundnut Stew (Maafe)': 'Maafe',
  'Kenyan Pilau': 'Pilaf',
  'Lasagna': 'Lasagna',
  'Bratwurst with Sauerkraut': 'Bratwurst',
  'Classic Cheeseburger': 'Cheeseburger',
  'Mac and Cheese': 'Macaroni and cheese',
  'BBQ Pulled Pork': 'Pulled pork',
  'Southern Fried Chicken': 'Fried chicken',
  'Chicken Enchiladas': 'Enchilada',
  'Argentine Chimichurri Steak': 'Asado',
  'Beef Empanadas': 'Empanada',
  'Rice and Peas': 'Rice and peas',
  'Meat Pie': 'Australian and New Zealand meat pie',
  'Plov': 'Pilaf',
  'Doubles': 'Doubles (food)',
  'Griot': 'Griot (food)',
  'Chivito': 'Chivito (sandwich)',
  'Red Red': 'Red-red',
  'Chicken Yassa': 'Yassa (food)',
  'Rolex (Egg Chapati Roll)': 'Rolex (food)',
  'Pilau and Kachumbari': 'Kachumbari',
  'Peri-Peri Chicken': 'Piri piri',
  'Chorba Frik': 'Chorba',
  'Libyan Lamb and Potato Stew': 'Bazin (food)',
  'Dolma (Stuffed Grape Leaves)': 'Dolma',
  'Beef Noodle Soup': 'Taiwanese beef noodle soup',
  'Larb Gai': 'Larb',
  'Beef Bhuna Khichuri': 'Khichdi',
  'Kokoda': 'Kokoda (food)',
  'Roast Lamb with Kumara': 'Roast lamb',
  'Lohikeitto (Salmon Soup)': 'Lohikeitto',
  'Pozole Rojo': 'Pozole',
  'Zereshk Polo ba Morgh': 'Zereshk polo',
};

const USER_AGENT = 'RecipeKitchenApp/2.0 (https://localhost; contact@recipekitchen.local)';

async function fetchJson(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function downloadImage(url, destPath) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return false;
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('image') || ct.includes('svg')) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 7000) return false;
    // Check JPEG/PNG/WebP magic bytes
    const isJpg = buf[0] === 0xff && buf[1] === 0xd8;
    const isPng = buf[0] === 0x89 && buf[1] === 0x50;
    const isWebp = buf.slice(0, 4).toString('ascii') === 'RIFF';
    if (!isJpg && !isPng && !isWebp) return false;
    fs.writeFileSync(destPath, buf);
    return true;
  } catch {
    return false;
  }
}

const BAD_FILE_RE = /(flag|map|logo|icon|coat_of_arms|emblem|portrait|person|chef|market|street|building|restaurant|diagram|chart|stamp|coin|book|cover|\.svg|location|locator|symbol)/i;

async function tryTheMealDB(title) {
  const clean = title.replace(/\s*\(.*?\)/g, '').replace(/^(Classic|Fluffy|Creamy|Southern|Kenyan|Moroccan|Argentine|Libyan|Sri Lankan|Indonesian|Masgouf-Style)\s+/i, '').trim();
  for (const q of [title, clean]) {
    const data = await fetchJson(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`);
    if (data?.meals?.length) {
      // Find best title match
      const lower = q.toLowerCase();
      const exact = data.meals.find((m) => m.strMeal.toLowerCase() === lower)
        || data.meals.find((m) => m.strMeal.toLowerCase().includes(lower) || lower.includes(m.strMeal.toLowerCase()));
      if (exact?.strMealThumb) {
        return { url: exact.strMealThumb, source: `TheMealDB:${exact.strMeal}` };
      }
    }
  }
  return null;
}

async function tryWikipediaTitle(wikiTitle) {
  const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(wikiTitle)}&prop=pageimages&format=json&pithumbsize=900&redirects=1`;
  const data = await fetchJson(url);
  const pages = data?.query?.pages;
  if (!pages) return null;
  for (const p of Object.values(pages)) {
    const thumb = p?.thumbnail?.source;
    if (thumb && !BAD_FILE_RE.test(thumb)) {
      const w = p.thumbnail.width || 0;
      const h = p.thumbnail.height || 0;
      if (w >= 320 && h >= 200) {
        return { url: thumb, source: `Wikipedia:${p.title}` };
      }
    }
  }
  return null;
}

async function tryWikipediaSearch(query) {
  const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=5&prop=pageimages&pithumbsize=900&format=json`;
  const data = await fetchJson(url);
  const pages = data?.query?.pages;
  if (!pages) return null;
  const sorted = Object.values(pages).sort((a, b) => (a.index || 99) - (b.index || 99));
  for (const p of sorted) {
    const thumb = p?.thumbnail?.source;
    if (thumb && !BAD_FILE_RE.test(thumb)) {
      const w = p.thumbnail.width || 0;
      const h = p.thumbnail.height || 0;
      if (w >= 320 && h >= 200) {
        return { url: thumb, source: `WikiSearch:${p.title}` };
      }
    }
  }
  return null;
}

async function tryCommonsSearch(query) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=6&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=900&format=json`;
  const data = await fetchJson(url);
  const pages = data?.query?.pages;
  if (!pages) return null;
  const sorted = Object.values(pages).sort((a, b) => (a.index || 99) - (b.index || 99));
  for (const p of sorted) {
    const info = p?.imageinfo?.[0];
    if (!info) continue;
    if (info.mime !== 'image/jpeg' && info.mime !== 'image/png') continue;
    const imgUrl = info.thumburl || info.url;
    if (!imgUrl || BAD_FILE_RE.test(imgUrl) || BAD_FILE_RE.test(p.title || '')) continue;
    if ((info.width || 0) >= 400 && (info.height || 0) >= 260) {
      return { url: imgUrl, source: `Commons:${p.title}` };
    }
  }
  return null;
}

// Force Wikipedia/Commons instead of TheMealDB when TheMealDB only has a variant
const SKIP_MEALDB = new Set([
  'Greek Salad',
  'Sri Lankan Chicken Curry',
  'Lasagna',
  'Banh Mi',
]);

async function resolveDish(recipe) {
  const slug = slugify(recipe.title);
  const dest = path.join(OUT_DIR, `${slug}.jpg`);

  if (fs.existsSync(dest) && fs.statSync(dest).size > 8000) {
    return { slug, title: recipe.title, status: 'cached' };
  }

  // 1. Try TheMealDB (studio food photography!)
  if (!SKIP_MEALDB.has(recipe.title)) {
    const mdb = await tryTheMealDB(recipe.title);
    if (mdb && (await downloadImage(mdb.url, dest))) {
      return { slug, title: recipe.title, status: 'ok', source: mdb.source };
    }
  }

  // 2. Try Wikipedia direct title / override
  const wikiTitle = WIKI_OVERRIDES[recipe.title] || recipe.title.replace(/\s*\(.*?\)/g, '').trim();
  const wiki = await tryWikipediaTitle(wikiTitle);
  if (wiki && (await downloadImage(wiki.url, dest))) {
    return { slug, title: recipe.title, status: 'ok', source: wiki.source };
  }

  // 3. Try Wikipedia search with dish + country/dish
  const ws = await tryWikipediaSearch(`${wikiTitle} ${recipe.country} dish`);
  if (ws && (await downloadImage(ws.url, dest))) {
    return { slug, title: recipe.title, status: 'ok', source: ws.source };
  }

  // 4. Try Wikimedia Commons file search
  const cm = await tryCommonsSearch(`${wikiTitle} food`);
  if (cm && (await downloadImage(cm.url, dest))) {
    return { slug, title: recipe.title, status: 'ok', source: cm.source };
  }

  return { slug, title: recipe.title, status: 'MISSING' };
}

async function main() {
  const recipes = loadRawRecipes().filter((r) => !ALREADY_GENERATED.has(r.title));
  console.log(`Fetching real photos for ${recipes.length} recipes...`);
  const results = [];
  const CONCURRENCY = 2;

  for (let i = 0; i < recipes.length; i += CONCURRENCY) {
    const batch = recipes.slice(i, i + CONCURRENCY);
    const out = await Promise.all(batch.map(resolveDish));
    results.push(...out);
    if (out.some((o) => o.status !== 'cached')) {
      await new Promise((r) => setTimeout(r, 700));
    }
    const okCount = results.filter((r) => r.status !== 'MISSING').length;
    if (results.length % 10 === 0 || results.length === recipes.length) {
      console.log(`Progress: ${results.length}/${recipes.length} (${okCount} photos ready)`);
    }
  }

  const missing = results.filter((r) => r.status === 'MISSING');
  fs.writeFileSync(path.join(ROOT, 'photo-manifest.json'), JSON.stringify(results, null, 2));
  console.log(`\nDONE! Found ${results.length - missing.length}/${recipes.length} real photos. Missing: ${missing.length}`);
  if (missing.length) {
    console.log('Missing dishes:', missing.map((m) => m.title).join(', '));
  }
}

main();
