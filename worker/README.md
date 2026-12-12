# Recipe Kitchen — Instacart One-Click Auto-Fill Proxy

This lightweight **Cloudflare Worker** connects Recipe Kitchen to the official **Instacart Developer Platform (IDP)** so clicking **"Auto-Fill Cart & Pay"** matches every ingredient to real in-stock store portions across **Walmart, Real Canadian Superstore, Costco, No Frills, Metro, Kroger**, and 1,500+ grocers—ready to add all to cart and pay in one tap.

Your `INSTACART_API_KEY` stays safely encrypted on Cloudflare's edge and is never exposed in the browser.

## 60-Second Setup

### 1. Get a free Instacart Developer Platform (IDP) API Key
1. Sign up at [Instacart Developer Platform](https://docs.instacart.com/developer_platform_api/).
2. Copy your **Development API Key** (or Production API key once approved).

### 2. Deploy this Worker to Cloudflare (Free Tier)
```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put INSTACART_API_KEY
npx wrangler deploy
```
Wrangler will print your live Worker URL, for example:
```text
https://recipe-kitchen-instacart-proxy.<your-subdomain>.workers.dev
```

*(When you switch from an Instacart sandbox key to a production key, set `INSTACART_ENV = "prod"` in `wrangler.toml` and run `npx wrangler deploy` again.)*

### 3. Connect it in Recipe Kitchen
1. Open **Recipe Kitchen** → click the **Store Config** button in the top bar (or inside any recipe / Market Basket).
2. Paste your Worker URL into **One-Click Auto-Fill Store Cart (Instacart API)**.
3. Click **Test Connection** — once you see **Connected**, every recipe and Market Basket gains true **Auto-Fill Cart & Pay**!

## API Endpoints
- `GET /health` — Verifies Worker reachability, environment (`dev`/`prod`), and whether `INSTACART_API_KEY` is configured.
- `POST /api/recipe-link` — Calls `POST /idp/v1/products/recipe` to create a shoppable recipe page.
- `POST /api/shopping-list` — Calls `POST /idp/v1/products/products_link` to create a multi-recipe shoppable grocery list.
