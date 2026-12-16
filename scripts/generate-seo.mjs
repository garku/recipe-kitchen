/**
 * Static SEO Generator for Recipe Kitchen
 *
 * Runs right after `vite build` and outputs directly into `dist/`:
 *  1. 504 individual, fully crawlable recipe pages: dist/recipes/<slug>/index.html
 *     - Unique <title>, <meta description>, canonical URL, Open Graph & Twitter Cards
 *     - Valid Google Rich Results JSON-LD (Schema.org Recipe + BreadcrumbList)
 *     - Full semantic HTML ingredients, steps, nutrition, and regional internal links
 *     - 1-click button into the Interactive Kitchen (../../?recipe=<slug>)
 *  2. Full 504-recipe crawlable directory: dist/recipes/index.html
 *  3. XML Sitemap with Google Image extensions: dist/sitemap.xml
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const SITE_URL = 'https://garku.github.io/recipe-kitchen';
const GA_MEASUREMENT_ID = 'G-E21LNFEEPR';
const GA_SNIPPET = `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');</script>`;
const TODAY = new Date().toISOString().slice(0, 10);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str) {
  return escapeHtml(str);
}

function toIsoDuration(minutes) {
  const safe = Math.max(5, Math.round(minutes || 20));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h > 0 && m > 0) return `PT${h}H${m}M`;
  if (h > 0) return `PT${h}H`;
  return `PT${m}M`;
}

function formatTime(minutes) {
  const m = Math.round(minutes || 0);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h} hr ${rem} min` : `${h} hr`;
}

function mapCategory(archetype) {
  switch (archetype) {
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

async function loadProjectModules() {
  const tmpFile = path.join(ROOT, 'node_modules', '.cache', 'rk-seo-bundle.mjs');
  fs.mkdirSync(path.dirname(tmpFile), { recursive: true });

  await esbuild.build({
    stdin: {
      contents: `
        export { RECIPES, REGIONS, ALL_COUNTRIES } from './src/data/recipes.ts';
        export { estimateRecipeNutrition } from './src/utils/culinaryIntel.ts';
        export { KETO_PLAN, HIGH_PROTEIN_PLAN } from './src/data/dietPlans.ts';
      `,
      resolveDir: ROOT,
      loader: 'ts',
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: tmpFile,
    logLevel: 'silent',
  });

  const mod = await import(`${pathToFileURL(tmpFile).href}?t=${Date.now()}`);
  try {
    fs.unlinkSync(tmpFile);
  } catch {
    // ignore cleanup failure
  }
  return mod;
}

const SHARED_STYLES = `
  :root {
    --bg: #faf6f0;
    --card: #ffffff;
    --soft: #f2ebe1;
    --ink: #1c1613;
    --ink-soft: #4c423c;
    --mute: #756860;
    --accent: #c43d22;
    --accent-hover: #a6321a;
    --emerald: #047857;
    --line: rgba(28, 22, 19, 0.12);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--ink);
    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
    line-height: 1.65;
  }
  a { color: var(--accent); text-decoration: none; }
  a:hover { text-decoration: underline; }
  .wrap { max-width: 920px; margin: 0 auto; padding: 1.25rem 1.25rem 4rem; }
  .topbar {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 0.75rem; padding: 0.85rem 0 1.25rem; border-bottom: 1px solid var(--line); margin-bottom: 1.5rem;
  }
  .brand { font-family: 'Fraunces', Georgia, serif; font-weight: 800; font-size: 1.25rem; color: var(--ink); }
  .nav-links { display: flex; flex-wrap: wrap; gap: 0.65rem; font-size: 0.85rem; font-weight: 700; }
  .btn {
    display: inline-flex; align-items: center; gap: 0.45rem;
    padding: 0.65rem 1.15rem; border-radius: 999px; font-weight: 700; font-size: 0.88rem;
    transition: opacity 0.15s ease;
  }
  .btn:hover { text-decoration: none; opacity: 0.92; }
  .btn-primary { background: var(--accent); color: #fff; }
  .btn-emerald { background: var(--emerald); color: #fff; }
  .btn-ghost { background: var(--card); color: var(--ink); border: 1px solid var(--line); }
  .crumbs { font-size: 0.8rem; color: var(--mute); margin-bottom: 0.9rem; }
  .crumbs a { color: var(--mute); font-weight: 600; }
  h1 {
    font-family: 'Fraunces', Georgia, serif; font-size: clamp(2rem, 4.5vw, 3rem);
    line-height: 1.1; margin: 0.35rem 0 0.75rem; letter-spacing: -0.02em;
  }
  h2 {
    font-family: 'Fraunces', Georgia, serif; font-size: 1.55rem; margin: 2rem 0 0.85rem;
  }
  .lead { font-size: 1.08rem; color: var(--ink-soft); margin: 0 0 1.25rem; }
  .hero-img {
    width: 100%; max-height: 440px; object-fit: cover; border-radius: 1.5rem;
    display: block; box-shadow: 0 18px 40px rgba(28,22,19,0.12); background: var(--soft);
  }
  .meta-grid {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
    gap: 0.75rem; margin: 1.35rem 0;
  }
  .meta-card {
    background: var(--card); border: 1px solid var(--line); border-radius: 1rem; padding: 0.85rem 1rem;
  }
  .meta-label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--mute); font-weight: 700; }
  .meta-val { font-size: 1.08rem; font-weight: 800; margin-top: 0.15rem; }
  .cta-banner {
    background: linear-gradient(135deg, #1c1613, #33251e); color: #fffaf3;
    border-radius: 1.35rem; padding: 1.25rem 1.4rem; margin: 1.5rem 0;
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;
  }
  .cta-banner p { margin: 0.25rem 0 0; font-size: 0.86rem; color: rgba(255,250,243,0.8); }
  .tags { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0.75rem 0 1rem; }
  .tag {
    background: var(--soft); border: 1px solid var(--line); border-radius: 999px;
    padding: 0.22rem 0.65rem; font-size: 0.76rem; font-weight: 700; color: var(--ink-soft);
  }
  .panel {
    background: var(--card); border: 1px solid var(--line); border-radius: 1.25rem;
    padding: 1.25rem 1.4rem;
  }
  .ing-list { list-style: none; padding: 0; margin: 0; }
  .ing-list li {
    display: flex; gap: 0.85rem; padding: 0.6rem 0; border-bottom: 1px solid var(--line);
    font-size: 0.96rem;
  }
  .ing-list li:last-child { border-bottom: none; }
  .ing-qty { min-width: 92px; font-weight: 800; color: var(--accent); font-family: 'JetBrains Mono', monospace; font-size: 0.86rem; }
  .steps { padding-left: 1.3rem; margin: 0; }
  .steps li { margin-bottom: 0.95rem; font-size: 0.98rem; color: var(--ink); }
  .related-grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0.9rem;
  }
  .rel-card {
    display: block; background: var(--card); border: 1px solid var(--line); border-radius: 1rem;
    overflow: hidden; color: var(--ink); transition: transform 0.15s ease;
  }
  .rel-card:hover { transform: translateY(-2px); text-decoration: none; border-color: var(--accent); }
  .rel-card img { width: 100%; height: 145px; object-fit: cover; display: block; background: var(--soft); }
  .rel-body { padding: 0.8rem 0.95rem; }
  .rel-title { font-family: 'Fraunces', Georgia, serif; font-weight: 700; font-size: 1rem; margin: 0.2rem 0; }
  .rel-meta { font-size: 0.78rem; color: var(--mute); font-weight: 600; }
  footer {
    margin-top: 3rem; padding-top: 1.25rem; border-top: 1px solid var(--line);
    font-size: 0.82rem; color: var(--mute); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.75rem;
  }
`;

function renderRecipePage(recipe, nutrition, related) {
  const canonicalUrl = `${SITE_URL}/recipes/${recipe.id}/`;
  const imageRel = recipe.photo || 'images/hero-table.jpg';
  const imageAbs = `${SITE_URL}/${imageRel.replace(/^\/+/, '')}`;
  const timeText = formatTime(recipe.timeMin);
  const prepMin = Math.max(5, Math.round(recipe.timeMin * 0.35));
  const cookMin = Math.max(5, recipe.timeMin - prepMin);

  const pageTitle = `${recipe.title} Recipe — Authentic ${recipe.country} Dish (${timeText}) | Recipe Kitchen`;
  const metaDesc = `${recipe.summary} Ready in ${timeText}, serves ${recipe.servings}. Authentic ${recipe.country} recipe with exact ingredients, step-by-step instructions & nutrition facts.`;

  const diets = [];
  if (recipe.dietary.includes('Keto')) diets.push('https://schema.org/LowCarbDiet');
  if (recipe.dietary.includes('Vegan')) diets.push('https://schema.org/VeganDiet');
  if (recipe.dietary.includes('Vegetarian')) diets.push('https://schema.org/VegetarianDiet');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Recipe',
        name: recipe.title,
        description: recipe.summary,
        url: canonicalUrl,
        image: [imageAbs],
        author: {
          '@type': 'Organization',
          name: 'Recipe Kitchen',
          url: `${SITE_URL}/`,
        },
        datePublished: TODAY,
        recipeCuisine: recipe.country,
        recipeCategory: mapCategory(recipe.archetype),
        keywords: [
          `${recipe.title} recipe`,
          `how to make ${recipe.title}`,
          `authentic ${recipe.country} ${recipe.title}`,
          `${recipe.country} food`,
          `${recipe.region} recipes`,
          ...recipe.dietary.map((d) => `${d.toLowerCase()} recipe`),
        ].join(', '),
        prepTime: toIsoDuration(prepMin),
        cookTime: toIsoDuration(cookMin),
        totalTime: toIsoDuration(recipe.timeMin),
        recipeYield: `${recipe.servings} servings`,
        recipeIngredient: recipe.ingredients.map((ing) =>
          ing.q && ing.q.toLowerCase() !== 'to taste' ? `${ing.q} ${ing.item}` : ing.item
        ),
        recipeInstructions: recipe.steps.map((step, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: `Step ${i + 1}`,
          text: step,
        })),
        nutrition: {
          '@type': 'NutritionInformation',
          calories: `${nutrition.calories} calories`,
          proteinContent: `${nutrition.proteinG} g`,
          carbohydrateContent: `${nutrition.carbsG} g`,
          fatContent: `${nutrition.fatG} g`,
        },
        ...(diets.length > 0 ? { suitableForDiet: diets } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Recipe Kitchen', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'All Recipes', item: `${SITE_URL}/recipes/` },
          { '@type': 'ListItem', position: 3, name: recipe.title, item: canonicalUrl },
        ],
      },
    ],
  };

  const ingHtml = recipe.ingredients
    .map(
      (ing) =>
        `<li><span class="ing-qty">${escapeHtml(ing.q || 'to taste')}</span><span>${escapeHtml(ing.item)}</span></li>`
    )
    .join('\n');

  const stepsHtml = recipe.steps
    .map((step) => `<li>${escapeHtml(step)}</li>`)
    .join('\n');

  const tagsHtml = [recipe.difficulty, ...recipe.dietary]
    .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
    .join('');

  const relatedHtml = related
    .map(
      (rel) => `
      <a class="rel-card" href="../${escapeHtml(rel.id)}/">
        <img src="../../${escapeHtml(rel.photo || 'images/hero-table.jpg')}" alt="${escapeHtml(rel.title)} — ${escapeHtml(rel.country)} recipe" loading="lazy" />
        <div class="rel-body">
          <div class="rel-meta">${escapeHtml(rel.flag)} ${escapeHtml(rel.country)} · ${escapeHtml(formatTime(rel.timeMin))}</div>
          <div class="rel-title">${escapeHtml(rel.title)}</div>
        </div>
      </a>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <meta name="theme-color" content="#c43d22" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23c43d22'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-size='34'%3E%F0%9F%8D%B3%3C/text%3E%3C/svg%3E" />

  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Recipe Kitchen" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(imageAbs)}" />
  <meta property="og:image:alt" content="${escapeHtml(recipe.title)} (${escapeHtml(recipe.country)})" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
  <meta name="twitter:image" content="${escapeHtml(imageAbs)}" />

  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>${SHARED_STYLES}</style>
  ${GA_SNIPPET}
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <a class="brand" href="../../">🍳 Recipe Kitchen</a>
      <nav class="nav-links" aria-label="Primary navigation">
        <a class="btn btn-ghost" href="../">All 504 Recipes</a>
        <a class="btn btn-primary" href="../../?recipe=${encodeURIComponent(recipe.id)}">Open Interactive Mode →</a>
      </nav>
    </header>

    <main>
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="../../">Home</a> › <a href="../">All Recipes</a> › <span>${escapeHtml(recipe.region)}</span> › <strong>${escapeHtml(recipe.title)}</strong>
      </nav>

      <article>
        <div class="tags">
          <span class="tag">${escapeHtml(recipe.flag)} ${escapeHtml(recipe.country)}</span>
          <span class="tag">${escapeHtml(recipe.region)}</span>
          ${tagsHtml}
        </div>

        <h1>${escapeHtml(recipe.title)} Recipe</h1>
        <p class="lead">${escapeHtml(recipe.summary)}</p>

        <img
          class="hero-img"
          src="../../${escapeHtml(imageRel)}"
          alt="Authentic ${escapeHtml(recipe.title)} — traditional ${escapeHtml(recipe.country)} dish"
          width="920"
          height="440"
        />

        <div class="meta-grid">
          <div class="meta-card">
            <div class="meta-label">Total Time</div>
            <div class="meta-val">${escapeHtml(timeText)}</div>
          </div>
          <div class="meta-card">
            <div class="meta-label">Servings</div>
            <div class="meta-val">${recipe.servings} people</div>
          </div>
          <div class="meta-card">
            <div class="meta-label">Est. Calories</div>
            <div class="meta-val">~${nutrition.calories} kcal</div>
          </div>
          <div class="meta-card">
            <div class="meta-label">Macros / Serving</div>
            <div class="meta-val">P ${nutrition.proteinG}g · C ${nutrition.carbsG}g · F ${nutrition.fatG}g</div>
          </div>
        </div>

        <div class="cta-banner">
          <div>
            <strong>Cook ${escapeHtml(recipe.title)} in the Interactive Kitchen</strong>
            <p>Scale servings (1–50), toggle Metric/US units, use hands-free Voice Cook Mode, or send ingredients to Walmart, Superstore &amp; Instacart with Rapid Cart.</p>
          </div>
          <a class="btn btn-emerald" href="../../?recipe=${encodeURIComponent(recipe.id)}">Launch Interactive Kitchen →</a>
        </div>

        <section>
          <h2>Ingredients (${recipe.ingredients.length})</h2>
          <div class="panel">
            <ul class="ing-list">
              ${ingHtml}
            </ul>
          </div>
        </section>

        <section>
          <h2>Step-by-Step Instructions</h2>
          <div class="panel">
            <ol class="steps">
              ${stepsHtml}
            </ol>
          </div>
        </section>
      </article>

      <section>
        <h2>More Authentic ${escapeHtml(recipe.region)} Recipes</h2>
        <div class="related-grid">
          ${relatedHtml}
        </div>
      </section>
    </main>

    <footer>
      <span>🍳 Recipe Kitchen — 504 Authentic World Recipes from 197 Countries</span>
      <span><a href="../../">3D Culinary Globe</a> · <a href="../">Full Recipe Directory</a></span>
    </footer>
  </div>
</body>
</html>`;
}

function renderDirectoryPage(recipes, regions, countryCount) {
  const canonicalUrl = `${SITE_URL}/recipes/`;
  const pageTitle = `All ${recipes.length} World Recipes from ${countryCount} Countries | Recipe Kitchen`;
  const metaDesc = `Browse all ${recipes.length} authentic home-style recipes from ${countryCount} countries across 9 world regions, complete with ingredients, cooking times, and nutrition facts.`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: pageTitle,
    description: metaDesc,
    url: canonicalUrl,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: recipes.length,
      itemListElement: recipes.map((r, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${SITE_URL}/recipes/${r.id}/`,
        name: `${r.title} (${r.country})`,
      })),
    },
  };

  const regionSections = regions
    .map((region) => {
      const list = recipes.filter((r) => r.region === region);
      const cards = list
        .map(
          (r) => `
          <a class="rel-card" href="./${escapeHtml(r.id)}/">
            <img src="../${escapeHtml(r.photo || 'images/hero-table.jpg')}" alt="${escapeHtml(r.title)} (${escapeHtml(r.country)})" loading="lazy" />
            <div class="rel-body">
              <div class="rel-meta">${escapeHtml(r.flag)} ${escapeHtml(r.country)} · ${escapeHtml(formatTime(r.timeMin))}</div>
              <div class="rel-title">${escapeHtml(r.title)}</div>
            </div>
          </a>`
        )
        .join('\n');
      return `
      <section id="${escapeHtml(region.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}">
        <h2>${escapeHtml(region)} (${list.length})</h2>
        <div class="related-grid">${cards}</div>
      </section>`;
    })
    .join('\n');

  const quickNav = regions
    .map(
      (region) =>
        `<a class="tag" href="#${escapeHtml(region.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}">${escapeHtml(region)}</a>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta name="theme-color" content="#c43d22" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23c43d22'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-size='34'%3E%F0%9F%8D%B3%3C/text%3E%3C/svg%3E" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Recipe Kitchen" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${SITE_URL}/images/hero-table.jpg" />

  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>${SHARED_STYLES}</style>
  ${GA_SNIPPET}
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <a class="brand" href="../">🍳 Recipe Kitchen</a>
      <nav class="nav-links">
        <a class="btn btn-primary" href="../">Open Interactive World Atlas →</a>
      </nav>
    </header>
    <main>
      <h1>All ${recipes.length} Authentic World Recipes</h1>
      <p class="lead">Every home-style dish from ${countryCount} countries across ${regions.length} world regions — click any dish for full ingredients, nutrition facts, and step-by-step instructions.</p>
      <div class="tags">
        <a class="btn btn-emerald" href="./keto/">🥑 Keto Diet Plan &amp; Recipes →</a>
        <a class="btn btn-primary" href="./high-protein/">💪 High-Protein Diet Plan &amp; Recipes →</a>
      </div>
      <div class="tags">${quickNav}</div>
      ${regionSections}
    </main>
    <footer>
      <span>🍳 Recipe Kitchen — World Culinary Atlas</span>
      <a href="../">Back to Interactive Kitchen</a>
    </footer>
  </div>
</body>
</html>`;
}

function renderDietLandingPage(plan, matchingRecipes, estimateRecipeNutrition, slug, interactiveView) {
  const canonicalUrl = `${SITE_URL}/recipes/${slug}/`;
  const pageTitle = `${plan.name} — 7-Day Meal Plan, Macros & ${matchingRecipes.length} World Recipes | Recipe Kitchen`;
  const metaDesc = `${plan.summary} Includes a full 7-day ${plan.id === 'keto' ? 'keto' : 'high-protein'} meal plan, daily macro targets, foods to eat & avoid, and ${matchingRecipes.length} authentic global recipes.`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: pageTitle,
        description: metaDesc,
        url: canonicalUrl,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: matchingRecipes.length,
          itemListElement: matchingRecipes.map((r, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${SITE_URL}/recipes/${r.id}/`,
            name: `${r.title} (${r.country})`,
          })),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Recipe Kitchen', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'All Recipes', item: `${SITE_URL}/recipes/` },
          { '@type': 'ListItem', position: 3, name: plan.name, item: canonicalUrl },
        ],
      },
    ],
  };

  const kpiHtml = plan.keyTargets
    .map(
      (k) => `<div class="meta-card"><div class="meta-label">${escapeHtml(k.label)}</div><div class="meta-val">${escapeHtml(k.value)}</div><div style="font-size:0.78rem;color:var(--mute);margin-top:0.2rem">${escapeHtml(k.note)}</div></div>`
    )
    .join('');

  const rulesHtml = plan.protocolRules
    .map(
      (r) => `<li><strong>${escapeHtml(r.title)} (${escapeHtml(r.target)}):</strong> ${escapeHtml(r.detail)}</li>`
    )
    .join('');

  const daysHtml = plan.sevenDayPlan
    .map(
      (d) => `<div class="meta-card">
        <div class="meta-val" style="font-size:1rem">${escapeHtml(d.dayLabel)}</div>
        <p style="margin:0.4rem 0 0.25rem;font-size:0.86rem"><strong>Breakfast:</strong> ${escapeHtml(d.breakfast)}</p>
        <p style="margin:0.25rem 0;font-size:0.86rem"><strong>Lunch:</strong> ${d.lunchRecipeId ? `<a href="../${escapeHtml(d.lunchRecipeId)}/">${escapeHtml(d.lunch)}</a>` : escapeHtml(d.lunch)}</p>
        <p style="margin:0.25rem 0;font-size:0.86rem"><strong>Dinner:</strong> ${d.dinnerRecipeId ? `<a href="../${escapeHtml(d.dinnerRecipeId)}/">${escapeHtml(d.dinner)}</a>` : escapeHtml(d.dinner)}</p>
        <p style="margin:0.25rem 0 0.45rem;font-size:0.86rem"><strong>Snack:</strong> ${escapeHtml(d.snack)}</p>
        <div style="font-size:0.76rem;color:var(--mute);font-weight:700">${escapeHtml(d.dailySummary)}</div>
      </div>`
    )
    .join('');

  const recipeCardsHtml = matchingRecipes
    .map((r) => {
      const n = estimateRecipeNutrition(r);
      return `<a class="rel-card" href="../${escapeHtml(r.id)}/">
        <img src="../../${escapeHtml(r.photo || 'images/hero-table.jpg')}" alt="${escapeHtml(r.title)} (${escapeHtml(r.country)})" loading="lazy" />
        <div class="rel-body">
          <div class="rel-meta">${escapeHtml(r.flag)} ${escapeHtml(r.country)} · ${escapeHtml(formatTime(r.timeMin))}</div>
          <div class="rel-title">${escapeHtml(r.title)}</div>
          <div class="rel-meta" style="margin-top:0.25rem">P ${n.proteinG}g · Net C ${n.netCarbsG}g · F ${n.fatG}g · ~${n.calories} kcal</div>
        </div>
      </a>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <meta name="theme-color" content="#c43d22" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23c43d22'/%3E%3Ctext x='50%25' y='54%25' dominant-baseline='middle' text-anchor='middle' font-size='34'%3E%F0%9F%8D%B3%3C/text%3E%3C/svg%3E" />

  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Recipe Kitchen" />
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${SITE_URL}/images/hero-table.jpg" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(pageTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
  <meta name="twitter:image" content="${SITE_URL}/images/hero-table.jpg" />

  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>${SHARED_STYLES}</style>
  ${GA_SNIPPET}
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <a class="brand" href="../../">🍳 Recipe Kitchen</a>
      <nav class="nav-links">
        <a class="btn btn-ghost" href="../">All 504 Recipes</a>
        <a class="btn btn-emerald" href="../../?view=${encodeURIComponent(interactiveView)}">Open Interactive Diet Planner →</a>
      </nav>
    </header>
    <main>
      <nav class="crumbs"><a href="../../">Home</a> › <a href="../">All Recipes</a> › <strong>${escapeHtml(plan.name)}</strong></nav>
      <div class="tags"><span class="tag">${escapeHtml(plan.icon)} ${escapeHtml(plan.badge)}</span></div>
      <h1>${escapeHtml(plan.name)}</h1>
      <p class="lead">${escapeHtml(plan.summary)}</p>

      <div class="meta-grid">${kpiHtml}</div>

      <div class="cta-banner">
        <div>
          <strong>Calculate Your Personal Macros &amp; Auto-Build Your Grocery Cart</strong>
          <p>Use our interactive Macro Calculator, load this full 7-day plan into your Meal Planner, and shop every ingredient in Walmart, Superstore, or Instacart.</p>
        </div>
        <a class="btn btn-emerald" href="../../?view=${encodeURIComponent(interactiveView)}">Launch Interactive Diet Hub →</a>
      </div>

      <section>
        <h2>${escapeHtml(plan.protocolHeading)}</h2>
        <div class="panel">
          <p style="margin-top:0">${escapeHtml(plan.protocolSubtitle)}</p>
          <ul class="steps">${rulesHtml}</ul>
        </div>
      </section>

      <section>
        <h2>Complete 7-Day ${plan.id === 'keto' ? 'Keto' : 'High-Protein'} Meal Plan</h2>
        <div class="related-grid">${daysHtml}</div>
      </section>

      <section>
        <h2>All ${matchingRecipes.length} ${plan.id === 'keto' ? 'Keto-Friendly' : 'High-Protein'} World Recipes</h2>
        <div class="related-grid">${recipeCardsHtml}</div>
      </section>

      <p style="margin-top:2rem;font-size:0.8rem;color:var(--mute)">${escapeHtml(plan.clinicalNote)}</p>
    </main>
    <footer>
      <span>🍳 Recipe Kitchen — World Culinary Atlas</span>
      <span><a href="../keto/">Keto Diet Plan</a> · <a href="../high-protein/">High-Protein Diet Plan</a> · <a href="../">All 504 Recipes</a></span>
    </footer>
  </div>
</body>
</html>`;
}

function renderSitemap(recipes) {
  const urls = [
    `  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${SITE_URL}/images/hero-table.jpg</image:loc>
      <image:title>Recipe Kitchen — ${recipes.length} Authentic World Recipes from 197 Countries</image:title>
    </image:image>
  </url>`,
    `  <url>
    <loc>${SITE_URL}/recipes/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`,
    `  <url>
    <loc>${SITE_URL}/recipes/keto/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`,
    `  <url>
    <loc>${SITE_URL}/recipes/high-protein/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`,
    ...recipes.map((r) => {
      const imgAbs = `${SITE_URL}/${(r.photo || 'images/hero-table.jpg').replace(/^\/+/, '')}`;
      return `  <url>
    <loc>${SITE_URL}/recipes/${escapeXml(r.id)}/</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
    <image:image>
      <image:loc>${escapeXml(imgAbs)}</image:loc>
      <image:title>${escapeXml(`${r.title} Recipe (${r.country})`)}</image:title>
    </image:image>
  </url>`;
    }),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`;
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error(`dist/ not found at ${DIST_DIR}. Run vite build first.`);
  }

  const { RECIPES, REGIONS, ALL_COUNTRIES, estimateRecipeNutrition, KETO_PLAN, HIGH_PROTEIN_PLAN } =
    await loadProjectModules();
  const recipesDir = path.join(DIST_DIR, 'recipes');
  fs.mkdirSync(recipesDir, { recursive: true });

  // 1. Write individual static SEO recipe pages
  for (const recipe of RECIPES) {
    const nutrition = estimateRecipeNutrition(recipe);
    // Prioritize same-country then same-region recipes for strong internal linking
    const sameCountry = RECIPES.filter((r) => r.id !== recipe.id && r.country === recipe.country);
    const sameRegion = RECIPES.filter(
      (r) => r.id !== recipe.id && r.country !== recipe.country && r.region === recipe.region
    );
    const related = [...sameCountry, ...sameRegion].slice(0, 6);

    const outDir = path.join(recipesDir, recipe.id);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(
      path.join(outDir, 'index.html'),
      renderRecipePage(recipe, nutrition, related),
      'utf8'
    );
  }

  // 2. Write crawlable /recipes/ directory index & Keto / High-Protein Diet SEO landing pages
  fs.writeFileSync(
    path.join(recipesDir, 'index.html'),
    renderDirectoryPage(RECIPES, REGIONS, ALL_COUNTRIES.length),
    'utf8'
  );

  const ketoRecipes = RECIPES.filter((r) => r.dietary.includes('Keto'));
  const proteinRecipes = RECIPES.filter((r) => r.dietary.includes('High-Protein'));

  fs.mkdirSync(path.join(recipesDir, 'keto'), { recursive: true });
  fs.writeFileSync(
    path.join(recipesDir, 'keto', 'index.html'),
    renderDietLandingPage(KETO_PLAN, ketoRecipes, estimateRecipeNutrition, 'keto', 'keto'),
    'utf8'
  );

  fs.mkdirSync(path.join(recipesDir, 'high-protein'), { recursive: true });
  fs.writeFileSync(
    path.join(recipesDir, 'high-protein', 'index.html'),
    renderDietLandingPage(
      HIGH_PROTEIN_PLAN,
      proteinRecipes,
      estimateRecipeNutrition,
      'high-protein',
      'protein'
    ),
    'utf8'
  );

  // 3. Write XML sitemap with image tags
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), renderSitemap(RECIPES), 'utf8');

  console.log(
    `[SEO] Generated ${RECIPES.length} static recipe pages, /recipes/ index, /recipes/keto/ (${ketoRecipes.length}), /recipes/high-protein/ (${proteinRecipes.length}), and sitemap.xml (${RECIPES.length + 4} URLs).`
  );
}

main().catch((err) => {
  console.error('[SEO] Failed:', err);
  process.exit(1);
});
