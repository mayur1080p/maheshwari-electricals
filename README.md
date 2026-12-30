# MAHESHWARI ELECTRICALS — Luxury E-Commerce Platform

A complete, full-stack, responsive e-commerce website built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Recharts**, **Lucide React**, **Zod**, and **SQLite (`better-sqlite3`)**.

## Key Features

- **Luxury Editorial Design**: Deep obsidian (`#08080a`), charcoal (`#121316`), studio grey (`#f5f5f7`), pure white, and brushed electric-gold (`#c9a24b`) accents with bespoke product photography.
- **Storefront Homepage**: Rotating announcement bar, sticky responsive navigation bar with mobile drawer, cinematic hero section, 10 featured category cards, Best Sellers / New Arrivals / Trending / Special Offers / Recommended sections, Why Choose Us, promotional banner, clearly labeled demo customer reviews, newsletter signup, and comprehensive footer.
- **Marketplace (`/shop`)**: Grid/list toggle, live search by name/brand/SKU, category/brand/price/rating/stock filters, sort controls, and pagination.
- **Product Detail (`/product/[slug]`)**: Multi-image gallery with hover zoom, SKU, pricing & discount, technical specs table, features, warranty & delivery info, customer review submission, related products, frequently bought together, recently viewed, and Product JSON-LD structured data.
- **Live Search Overlay**: Instant suggestions across names, brands, SKUs, and categories, plus popular & recent searches.
- **Shopping Cart & Checkout (`/cart`, `/checkout`)**: Persistent DB-synced cart (logged-in) & localStorage (guest), coupon validation (`MAHESHWARI10`, `POWER500`, `WELCOME15`), free shipping progress bar, multi-step checkout, server-side total calculation, Cash on Delivery, and Razorpay HMAC-SHA256 verification architecture.
- **Customer Account (`/account`)**: Sign Up, Login, Logout, Forgot/Reset Password, Profile management, Order history, Wishlist, Saved Addresses, Change Password.
- **Order Tracking (`/track-order`)**: Verified tracking requiring Order ID + registered email/phone with a 7-step visual timeline. Try demo order `ME-DEMO-1001` with `customer@maheshwarielectricals.example`.
- **Protected Admin Dashboard (`/admin`)**: Role-gated console with live KPIs, Recharts revenue & inventory analytics, Product Management CRUD, Order & Payment status updates, Customer directory, Coupon manager, Review moderation, Contact inquiries inbox, Storefront settings, and Sales CSV export.
- **SEO & Legal Pages**: Dynamic `sitemap.xml`, `robots.txt`, Organization & Product JSON-LD, About Us, Contact Us (DB-persisted inquiry form + WhatsApp), Privacy Policy, Terms & Conditions, Shipping Policy, Return & Refund Policy, and Cancellation Policy.

## Running Locally

```bash
cd maheshwari-electricals
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

See `.env.example`:

- `NEXT_PUBLIC_SITE_URL` — Public site URL for sitemap & metadata.
- `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` — Admin account created on first database initialization.
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` — Required for live online payments (UPI/Cards/Net Banking). When unset, online payment options are disabled and never simulated; Cash on Delivery works immediately.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — Optional for automated confirmation and password-reset emails.

## Database

On first request, SQLite initializes automatically at `data/maheshwari.db` with full schema and clearly marked **demo catalog data** (`is_demo = 1`) and sample reviews. To reset the database, stop the server and delete `data/maheshwari.db`.

## Default Seeded Accounts (Demo Only — Rotate in Production)

- **Admin**: `admin@maheshwarielectricals.example` / `Admin@Maheshwari2026`
- **Customer**: `customer@maheshwarielectricals.example` / `Customer@2026`

## Deployment Notes

For production serverless deployments (such as Vercel), swap `src/lib/db.ts` to PostgreSQL / Supabase using the same table schema, configure strong `INITIAL_ADMIN_PASSWORD` and Razorpay production keys, and run `npm run build && npm start` on a persistent Node host if keeping SQLite.
