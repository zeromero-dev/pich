@AGENTS.md

# Plai Pich

Plai Pich is a local art center and shop. This repo powers the storefront, events, and artist pages. HugeProfit holds products, prices, stock, images, and orders. The manager publishes events and edits artist profiles on the private Notion «Сайт» page.

**Current implementation.** The storefront reads products, prices, and stock from HugeProfit. Catalog reads use five-minute caching. Shop search, category filters, price sort, and stock filters run in the browser. The homepage shows Hero, «Категорії», «Новинки», «Події», and artists in that order.

Checkout uses plata by mono and creates the paid CRM order from Mono's signed webhook. Buyers choose pickup or Nova Poshta delivery to a branch, locker, or courier address. [Production cutover](.claude/docs/plans/2026-11-18-plata-by-mono-cutover.md) covers configuration and the first live payment. The public privacy policy displays the controller from `PRIVACY_DATA_CONTROLLER`. Meta Pixel, Conversions API Purchase and the `/feed.xml` catalog feed run only after cookie consent (see «Meta» below).

The Notion «Сайт» page contains the live «Події» and «Митці» databases, the «Оновити сайт» link, and the shop's payment reconciliation instructions. Many artist profiles still have space for photos and bios. Email and Instagram come from `lib/contacts.ts`. The footer includes the shop's address, hours, and funding notice.

UI conventions live in `lib/motion.ts`, `lib/i18n.ts`, `lib/format.ts`, and `app/globals.css`. Components use `m` from `motion/react` under `LazyMotion strict`. The homepage event teaser uses `public/images/events/events-teaser.jpg`.

## Stack

- Next.js 16.3.0 (App Router) + React 19 + TypeScript — **Next 16 has breaking changes vs. training data; read `node_modules/next/dist/docs/` before writing Next-specific code** (run `npm install` first if `node_modules/` is missing)
- Tailwind CSS 4 (via `@tailwindcss/postcss`)
- No DB, no ORM, no S3, no auth provider — deliberately
- Two locales: Ukrainian (default) + English — decided 2026-08-06, so build locale-aware routing from the start rather than retrofitting

## Scope / Requirements

1. **Landing** — about the art center
2. **Крамничка (Shop)** — catalog from CRM, product pages, cart, checkout that creates an order in the CRM
3. **Product search** — implemented in-app (the CRM API has no search endpoint)
4. **Events** — BUILT: store events from the Notion «Події» database (`lib/events.ts` via `lib/notion.ts`; PoC on branch `feat/notion-poc`, replaced the Google Sheet), «Майбутні»/«Минулі» split, permanent `/events/[slug]` pages.
5. **Artist pages** — BUILT: roster = CRM brands with works + every Notion «Митці» row (artists without works too, `rosterOf` in `lib/artists.ts`), per-artist pages at `/artists/<CRM brand id>` (or `ar-<n>` for Notion-only rows) — IDs only, names never in artist/event URLs. Photo + bio come from the Notion «Митці» database keyed by CRM brand id (`lib/artists.ts`), still unwritten
6. **Online payment** — BUILT: plata by mono hosted checkout (decided 2026-11-18, replacing LiqPay; design `.claude/docs/specs/2026-11-18-plata-by-mono-design.md`). Payment runs before order creation: the CRM order is created only in the `mono-callback` webhook. Live-mode switch-over: `.claude/docs/plans/2026-11-18-plata-by-mono-cutover.md`.

## Principles

1. **Don't assume — consult first.** When not explicitly asked to decide, ask before acting.
2. **Incomplete but accurate > complete but speculative.** State what you don't know rather than filling gaps with plausible-sounding guesses.
3. **Examine before agreeing.** Challenge flawed ideas with specific doubts, not reflexive validation.
4. **Tag your sources.** "From the code at…", "From the API docs…", "I'm assuming…", "I don't know whether…".
5. **Comments: 2–3 lines max, constraints only.** Never narrate what the next lines do; comment only what code cannot show.
6. **Keep this file honest.** It documents plans as plans and facts as facts; when you build something planned here, move it to fact (or correct it).

## Development Commands

```bash
npm install        # required once — node_modules is not committed
npm run dev        # dev server at http://localhost:3000 (regenerates AGENTS.md — commit it, don't fight it)
npx react-doctor@latest   # ALWAYS before `npm run build`: fix every finding, or record a deliberate exception with its reason in doctor.config.mjs
npm run build      # production build (also the de-facto typecheck)
npm run lint       # eslint
npm test           # plain asserts: artist roster, mono payment rules, CRM order rules, checkout result (npx tsx, no install)
```

Config and secrets live in `.env.local` (gitignored via `.env*`). `.env.example`
lists the same keys with placeholder values — copy it to `.env.local` and fill
in real ones:

```bash
WEBSITE_URL=https://www.pich.co.ua  # required — production builds throw without it. Exact origin, no trailing slash (see Key Gotchas)
DEV_ORIGIN=xxx.trycloudflare.com  # optional, dev only — tunnel host `next dev` lets load /_next/static; never commit one
HUGEPROFIT_API_KEY=...            # server-only — no NEXT_PUBLIC_ prefix, ever
CRM_WAREHOUSE_ID=51630            # required — warehouse the site sells from: 51630 (mock "dev") locally/Preview,
                                  # 34998 in production. Throws at import if unset; crmFetch refuses reads for any other
NOTION_TOKEN=...                  # server-only — Notion integration secret (read + insert + update content); unset = no events, no bios
NOTION_EVENTS_DATA_SOURCE=...     # «Події» data source id (••• → Manage data sources → Copy ID); unset = no events
NOTION_ARTISTS_DATA_SOURCE=...    # «Митці» data source id; unset = no bios, sync answers 500
SYNC_KEY=...                      # server-only — key in the Notion «Оновити сайт» link; unset = link always 403
MONO_TOKEN=...                    # server-only — plata by mono X-Token: test token locally/Preview, owners' token in Production
MONO_TEST_MERCHANT_ID=test_4U18rFLZus  # local/Preview only — test merchant id (GET /api/merchant/details)
MONO_MERCHANT_ID=...              # Production only — owners' merchant id; its match makes payments live
MONO_MAX_TOTAL_KOP=...            # required in Production — confirmed per-payment cap in kopecks, ≤100000000
PRIVACY_DATA_CONTROLLER=...       # required in Production — public legal name rendered in the privacy policy
MONO_PAYLOAD_KEYS=...             # server-only — {"active":"k1","keys":{"k1":"<base64 32 bytes>"}}; distinct per environment
CRM_INTEGRATION_ID=13585          # our HugeProfit integration id (13585 = dev integration, reserves into 51630)
REPORT_KEY=...                    # server-only — key in the daily payment report link (/api/payment-report); not SYNC_KEY
REPORT_WINDOW_DAYS=7              # optional — report lookback (1–31 days)
MONO_CALLBACK_MAX_BYTES=8000      # optional — full callback URL cap, including any Preview bypass parameter
MONO_RESULT_PENDING_MINUTES=15    # optional — result page wait for missing invoice data (1–1440 minutes)
MONO_PREVIEW_BYPASS_SECRET=...    # Preview only — Vercel automation bypass secret for the rehearsal
PAYMENTS_PAUSED=1                 # optional — stops new invoices; callbacks and the report keep working
META_PIXEL_ID=...                 # public value (the server layout injects it); unset = no pixel. Production: 1142689438442400
META_CAPI_TOKEN=...               # server-only — Conversions API token scoped to our pixel; unset = no server-side Purchase
META_TEST_EVENT_CODE=...          # optional — only lets test-mode payments send a test Purchase; rotates in Events Manager «Тестування подій»
```

`WEBSITE_URL` is the absolute origin baked into `metadataBase`, the sitemap, the
Organization JSON-LD `logo` and the OG card (`lib/site.ts`). Every consumer is
server-side, so it takes no `NEXT_PUBLIC_` prefix. It falls back to
`http://localhost:3000` in dev and **throws at build time in production** — a
wrong origin ships dead logo and preview URLs to Google rather than failing
visibly. **It must be set in the Vercel project settings, not just locally.**

## Meta (pixel, consent, Conversions API, feed) — BUILT 2026-11-12

- **Consent first**: `components/consent.tsx` + `lib/consent.ts` — bottom bar, choice in localStorage (`plai-pich-consent-v1`, 12 months), footer «Налаштування cookie» reopens it. Nothing Meta loads before «Прийняти». Cookie bar, footer link and the privacy paragraphs (Meta Platforms as recipient, `lib/info-pages.ts`) approved by Roman 2026-11-24.
- **Pixel**: `components/meta-pixel.tsx` + `lib/meta/pixel.ts` — PageView per route, ViewContent, AddToCart, InitiateCheckout, and a browser `Purchase` on `/checkout/result` (only when this tab's attempt is paid and its cart unchanged — the moment the cart is cleared) with `eventID` = the reference, so Meta dedups it against the CAPI Purchase and shows «Браузер · Сервер» (added 2026-11-29 at Ірина's request). Events fired before `fbq` exists are queued; a first-time Accept clears the pre-consent ones. Domain-verification tag in `app/layout.tsx` (`metadata.other`).
- **Purchase via Conversions API**: sent from `app/api/checkout/mono-callback/route.ts` once that delivery has written the CRM order, only when the encrypted payload carries `meta` (i.e. the buyer accepted); `event_id` = the 15-digit reference. `lib/meta/capi.ts` builds (pure, hashed email/phone), `lib/meta/capi-send.ts` sends (Graph v27.0). Live payment mode sends the real event; test mode sends only when `META_TEST_EVENT_CODE` is set. Over the callback URL cap, checkout drops `meta` rather than the sale.
- **Feed**: `app/feed.xml/route.ts` + `lib/meta/feed.ts` — RSS from `getCatalog()`; see `.claude/docs/domain/catalog.md` for the exclusion rule. Connect only `https://www.pich.co.ua/feed.xml`, never a local/tunnel feed (dev warehouse = mock products).
- **Env**: `META_PIXEL_ID`, `META_CAPI_TOKEN`, `META_TEST_EVENT_CODE` (see Development Commands). Must also be set in Vercel Production.
- Account (Meta, 2026-11-12): dataset «Мистецька крамничка Піч» in the "Plai Business Manager" portfolio, which also holds other projects' pixels — never touch those. Domain `pich.co.ua` is Not Verified; no Commerce catalog yet (create it after the feed is live). Design: `.claude/docs/specs/2026-11-12-meta-pixel-design.md` («Deploy steps»).

## Architecture

Server-first for backends: all CRM and Notion calls happen in Server Components / Route Handlers so tokens never reach the browser.

```
app/                 # BUILT: /, /shop, /shop/[slug], /events, /events/[slug], /about, /artists, /artists/[slug], /collaboration, /delivery, /returns, /privacy, /checkout
components/          # BUILT: header, footer, cart-drawer, per-page views, motion primitives (reveal.tsx)
lib/data.ts          # BUILT: domain types + mock events (catalog and artist mocks are gone)
lib/artists.ts       # BUILT: layers Notion photo + bio onto the CRM-derived roster
lib/hugeprofit/      # BUILT: typed CRM client — client.ts (authed fetch), map.ts (CRM→domain), index.ts (catalog API)
lib/notion.ts        # BUILT: Notion data-source query (ids from env), cached 5 min
lib/events.ts        # BUILT: Notion «Події» → events (URL = Notion «ID» number). Every page URL is an ID: /shop/<CRM product id>, /artists/<CRM brand id | ar-n>, /events/<n>
app/api/checkout/    # BUILT: validate fresh stock + price → mono invoice → mono-callback webhook → POST /bapi/remote_orders (paid)
app/api/payment-report/  # BUILT: daily payment report (mono statement vs CRM), Ukrainian plain text
lib/mono/            # BUILT: plata by mono — money.ts (kopecks), payload.ts (AES-GCM order in the webhook URL), rules.ts, client.ts, report.ts
lib/hugeprofit/orders.ts  # BUILT: order payload mapping + crmPost with payment tracking
app/api/update-site/      # BUILT: «Оновити сайт» — CRM → «Митці» sync by brand id (add rows, fill CRM ID; never renames or deletes), expire caches, plain-text report of what to fix. ?key=SYNC_KEY link only (no cron)
app/api/notion-file/[id]/  # BUILT: 302 to a freshly signed Notion «Фото» URL (Notion signs uploads for ~1 h), CDN-cached until just before expiry
lib/artist-roster.ts      # BUILT: pure roster/sync logic; `npm test` runs lib/artist-roster.test.ts
lib/checkout/schema.ts    # BUILT: zod checkout contract shared by the form and /api/checkout
lib/nova-poshta/          # BUILT: NP API client, address lookups; app/api/nova-poshta/* proxies them to the form
```

- **Catalog & search**: fetch the full product list server-side and cache it (Next fetch cache / ISR, ~5 min revalidate). Search and category filtering run over that cached list — an art-center catalog is small enough that this beats building infrastructure. Revisit only if the catalog outgrows one page (`limit` default is 500).
- **Cart**: client-side only (localStorage / context). No server session.
- **Checkout**: Route Handler validates fresh stock and price against CRM data (uncached), rejects sold/repriced works, computes the total server-side, then redirects to plata by mono's hosted payment page. Webhook creates the CRM order with `info.is_paid: true` on successful payment. Money is integer kopecks end to end (`lib/mono/money.ts`). `order_id` = mono `reference` = a random 15-digit string.
- **i18n**: UA (default) + EN via App Router locale segments; UI strings in per-locale dictionaries. Product names/descriptions come from the CRM in whatever language they're entered — don't promise translated catalog content.
- **Events and artists**: the site queries «Події» and «Митці» on the private Notion «Сайт» page, revalidated every five minutes in production. Managers edit the content in Notion. «Оновити сайт» syncs missing artist rows and CRM IDs and expires the `notion` and `crm` caches. Uploaded photos use `/api/notion-file/[id]` to refresh Notion's signed URLs.

## Knowledge Base

All AI context docs live under `.claude/docs/` — don't scatter `.md` files elsewhere in the repo.

```
.claude/docs/
├── ui-ux-guidelines.md   # design tokens, motion rules, page blueprints — read before styling anything
└── domain/               # spec-driven domain docs — read the relevant one before working in a context
    ├── README.md         # context map + ubiquitous language — start here
    ├── catalog.md        # Work entity, pricing rules, net_price rule, CRM mapping spec
    ├── cart.md           # draft-order semantics, snapshot staleness, never-authoritative policy
    ├── checkout.md       # ordering flow spec, payment-before-order rule, PaymentProvider interface
    ├── events.md         # store events from Notion «Події», columns, upcoming/past rules
    ├── artists.md        # Notion «Митці» + CRM brands roster, ID join, sync and its name matching
    └── i18n.md           # UI-bilingual rule, optional EN columns in Notion, formatting rules
├── specs/                # design docs (YYYY-MM-DD-<topic>-design.md) — decision records: the why, rejected options
└── plans/                # implementation and cutover plans (YYYY-MM-DD-<topic>.md)
```

Specs and plans go in `.claude/docs/specs/` and `.claude/docs/plans/` — never `docs/superpowers/` (overrides the superpowers skills' default location).

Domain docs record **what is built** vs **what is spec** — when you build something specified there, move it to fact. Doc style: business rules and use cases, boundaries named by real module paths; no invented interfaces (the payment provider is the one deliberate exception).

## HUGEPROFIT CRM API

Docs: https://api-doc.h-profit.com/api_documentation/ — base URL `https://crm.h-profit.com/bapi/`, auth via `Authorization: <token>` + `Content-Type: application/json` headers. (All field names below are from the API docs, not verified against a live account yet.)

Endpoints we care about:

| Endpoint | Use |
|----------|-----|
| `GET /bapi/products` | Catalog. Filters: `category_id`, `warehouse_id`, `product_id`, `modify_start`/`modify_end`; pagination `limit` (default 500) / `offset`; `count=1` returns just `{"total": n}`. Returns `name`, `description`, `sku`, `barcode`, `images[]` (full CRM-hosted URLs), `categories`, `brand`, `attr[]`, and per-warehouse `stock[]` with `instock`, `quantity`, `net_price`, `price`, `sale_price`. |
| `GET /bapi/product_categories` | Category tree for shop navigation. |
| `POST /bapi/remote_orders` | Checkout. Required: `order_id` (ours), `price`, `currency` (`"UAH"`), `first_name`, `address_1`, `order_data[]` (`product_id`, `sku`, `name`, `quantity`, `price`, `total`). Optional: `phone`, `email`, `last_name`, `status` (default `"pending"`), `info`. Response includes `reservedProducts`. |
| `GET /bapi/remote_orders` | Order status lookups; filters `start`/`end` on `date_modified`, defaults to last 3 months. |
| `GET /bapi/reference_info` | `types=` comma list: `sales_channels`, `warehouses`, `brand`, `accounts`, `products_category`. |

## Key Gotchas

- **The CRM `description` renders verbatim.** On 2026-08-12 171 of 258 were internal notes (bank cards, IBANs, tax ids, legal names, phones, cost prices, pasted chat messages); the owners have since cleaned the field — on 2026-11-12 all 65 works on the live site (www.pich.co.ua sitemap, 2026-11-12; the 252/258 counts are from 2026-08-12) were scanned for IBAN, cards, phones, ФОП, ІПН, рахунок, закуп with zero hits (3 have no description). Owners' decision 2026-08-12 stands: they clean the field in the CRM, the site just displays it. So **anything typed into that field is published** (and now also lands in the Meta feed). Don't add a sanitiser — it can't be done reliably and would read as safety it doesn't provide. It is kept out of `<meta description>`/JSON-LD deliberately. See `.claude/docs/domain/catalog.md` rule 3.
- **`net_price` is the cost price.** It arrives inside every product's `stock[]` entry. Strip it in `lib/hugeprofit/` before data ever reaches a component or API response — leaking merchant margins to shoppers is the second-worst realistic bug this site can have. Customer price is `price` / `sale_price`.
- **The CRM API has no text search and no webhooks.** Search is ours (over the cached catalog). Freshness is time-based revalidation only — treat displayed stock as advisory and re-check stock server-side at checkout.
- **CRM token is server-only.** Any `fetch` to `crm.h-profit.com` from client code is a bug by definition.
- **Use plain `<img>`, never `next/image`** — decided 2026-08-06, re-confirmed 2026-08-12 against live numbers. The `@next/next/no-img-element` ESLint rule is disabled for this. Keep the habits `next/image` gave for free: fixed `aspect-ratio` containers (no layout shift), `loading="lazy"` below the fold, `fetchPriority="high"` on hero/LCP images. Product images are CRM-hosted (`https://crm.h-profit.com/bimages/get/...`) and load directly from there, which costs Vercel nothing.

  Why not revisit it: **the project stays on the Vercel Hobby plan**, where blowing the Image Optimization quota does not bill you — it returns 402 and the browser renders `alt` text instead of the artwork. 298 CRM images × ~5 widths ≈ 1 500 transformations against a 5 000/month allowance, on a catalog that only grows. The shop grid is paginated instead (`PAGE_SIZE` in `components/shop/shop-view.tsx`), which caps what a scroll pulls. The CRM serves no resized variants, no WebP, and `Cache-Control: max-age=0` — all verified, don't re-probe.
- **`AGENTS.md` is auto-(re)generated by `next dev`.** Commit it alongside your work; deleting it from a diff just recreates an uncommitted change.
- **The mono webhook URL carries the order.** `webHookUrl` is `${WEBSITE_URL}/api/checkout/mono-callback?p=<AES-GCM envelope>` (mono echoes back only `reference` ≤1000 and `destination` ≤280 chars; a 4030-char URL was delivered intact, 2026-11-18). So `WEBSITE_URL` must be the exact canonical origin with **no trailing slash** — a 308 is assumed fatal, as it was for LiqPay. Losing or rotating `MONO_PAYLOAD_KEYS` makes open invoices' orders unreadable: keep old keys in the ring until those invoices are settled.
- **Testing payments locally needs a tunnel**: mono's webhook can't reach `localhost`. Run `npx cloudflared tunnel --url http://localhost:3000` (if the npm wrapper prints nothing, run the cached `cloudflared.exe` with `--logfile`), browse the tunnel URL, and set both `WEBSITE_URL` and `DEV_ORIGIN` to it. For protected Vercel previews use `MONO_PREVIEW_BYPASS_SECRET` during the rehearsal.
- **Payment mode is matched, not flagged.** Live = Production + `MONO_MERCHANT_ID` + warehouse 34998; test = not Production + `MONO_TEST_MERCHANT_ID` + 51630. Anything else answers `payments_disabled` and `crmPost` refuses order writes. There is no `sandbox` status in mono — a test-token payment is a plain `success`.
- **Vercel Hobby keeps runtime logs for one hour.** Webhook problems are therefore never only in logs: `/api/payment-report?key=REPORT_KEY` rebuilds them from mono's statement + the CRM. Someone must open it daily (owners' operator).
- **Rate limits are undocumented.** Don't hammer the CRM per-request — the catalog cache is also our politeness layer.
- **Next 16 makes fetch caching opt-in**, and a request carrying an `Authorization` header needs `cache: 'force-cache'` explicitly — `next.revalidate` alone is not enough. See `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/fetch.md`.
- **The API docs site mirrors cleanly.** `https://api-doc.h-profit.com/search/search_index.json` is the whole documentation (EN + UA + Types + Changelog) in one JSON — faster and more complete than scraping pages.
- **Live-account quirks** (verified 2026-08-12): the product field is `category` (singular), not `categories`; `brand` is an object that is `{}` when unset; `product_id` accepts one id only (a comma list errors); `warehouse_id` is ignored when `count=1`; product images are public and need no auth header. A category deleted in the CRM stays on its products as `{id: null, name: null}` (dropped in `lib/hugeprofit/map.ts`; it crashed the shop's category sort on 2026-11-01). A product POSTed without `category` lands in an auto-created «Общая» category.

## Open Decisions (do not build these without confirming)

- **Product photo frames** (client brief §3.2): A keep `object-contain` (nothing cropped, current), B `object-cover` (crops artwork edges, no focal-point data), C contain with less padding. One class in `components/product-card.tsx`.
- **Artist video** (brief §5): A YouTube/Instagram link in the Notion «Митці» database as a click-to-load embed (recommended), B self-hosted MP4 (not on Vercel Hobby bandwidth).
- **«Кожна — єдина»** (`shop.lead`) is false for a craft catalog with a quantity selector. Not in the brief; ask the owners.

### Production cutover

- Follow the [Mono cutover plan](.claude/docs/plans/2026-11-18-plata-by-mono-cutover.md) for the Production env values, shop warehouse, and live payment and refund checks.
- The live site already reads the production Notion content. Preserve its Notion environment variables and existing «Оновити сайт» link during the payment cutover.
- Multi-unit reservation passed the 2026-11-19 dev rehearsal. Verify converted-sales readback (`sales_id` and the invoice note) in the live smoke test.
- Meta: Vercel Production `META_PIXEL_ID` + `META_CAPI_TOKEN` (no test code), then Ірина verifies the domain and creates the catalog from `https://www.pich.co.ua/feed.xml` (design «Deploy steps»). The mono-callback Purchase path is not yet exercised end to end (ported from LiqPay 2026-11-24).

Settled 2026-08-12 (don't reopen without the owners): no sales channel; `delivery_cost` always 0; order status stays `"pending"` with `info.is_paid` signalling payment; CRM `size` is centimetres. Payment provider: LiqPay (decided 2026-08-16), replaced by plata by mono on 2026-11-18 before LiqPay ever went live.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
