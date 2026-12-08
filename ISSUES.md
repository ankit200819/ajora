# Ajora Collection — Serial Architecture & Issues Backlog

> **One-instruction execution:** Run `/fix-pipeline` or tell the agent:
> `"Run the fix-pipeline skill to resolve all open issues in ISSUES.md"`

---

## Project Directory Layout (Serial Order)

1. **`frontend/`** — Storefront SPA & Admin Dashboard UI
   - `frontend/index.html` — Main Storefront + Admin SPA markup, SEO/OpenGraph tags, Razorpay Checkout script
   - `frontend/css/styles.css` — Design tokens & responsive styles
   - `frontend/js/script.js` — Storefront catalog sync, cart persistence, hash router, OTP modal, Razorpay checkout
   - `frontend/js/hero3d.js` — Lazy-loaded Three.js 3D jewel viewer
   - `frontend/js/adminData.js` — Admin `STORE`, `localStorage` cache, JWT session helpers
   - `frontend/js/adminNav.js` — Admin login gate, sidebar, modal helpers
   - `frontend/js/adminCharts.js` — Admin Overview KPIs + 4 pure-SVG charts
   - `frontend/js/adminProducts.js` — Admin Product CRUD, stock controls, Cloudinary image upload
   - `frontend/js/adminOrders.js` — Admin 6-step Order pipeline, payment badges, CSV export
   - `frontend/js/adminUsers.js` — Admin Customer directory & order history modal
   - `frontend/js/adminLogs.js` — Admin Activity audit log viewer
   - `frontend/images/` — Static jewellery & hero imagery (`1.png`–`4.png`, `aj.jpg`)

2. **`backend/`** — Express REST API, MongoDB Models & Services
   - `backend/server.js` — Express entry point, CORS, Helmet, rate limiting, `/frontend` static mount
   - `backend/config/db.js` — Mongoose connection handler
   - `backend/models/` — `Admin.js`, `Product.js`, `Order.js`
   - `backend/controllers/` — `adminAuthController.js`, `adminProductController.js`, `productController.js`, `orderController.js`
   - `backend/routes/` — `adminAuthRoutes.js`, `adminProductRoutes.js`, `productRoutes.js`, `orderRoutes.js`, `uploadRoutes.js`
   - `backend/services/` — `razorpayService.js`, `whatsappService.js`, `emailService.js`
   - `backend/middleware/` — `auth.js`, `upload.js`, `validateOrder.js`, `rateLimiter.js`, `errorHandler.js`
   - `backend/utils/` — `generateOrderId.js`, `generateSku.js`, `logger.js`
   - `backend/tests/` — Automated verification suites (`razorpay.test.js`, `stage1-security.test.js`, `stage2-sync.test.js`, `stage3-reliability.test.js`, `smoke.test.js`)
   - `backend/.env` & `backend/.env.example` — Environment configuration

3. **Others (Deployment, Serverless, Design & Automation)**
   - `api/index.js` & `vercel.json` — Vercel serverless entry & static `/frontend` CDN rewrites
   - `Dockerfile`, `docker-compose.yml`, `.dockerignore` — Container build & runtime config
   - `.github/workflows/docker-publish.yml` — CI/CD Docker Hub image publishing
   - `.agents/skills/fix-pipeline/` — One-instruction automated fix pipeline (`SKILL.md`, `pipeline.py`)
   - `package.json`, `AGENTS.md`, `ISSUES.md`, `design-system/`, `.trae/specs/` — Root scripts, rules, and specs

---

## 1. Frontend Issues (`frontend/`)

- [x] **01. [SYNC-1] Load live products from `GET /api/products` on storefront boot** (`frontend/js/script.js`)
  - **Problem:** `PRODUCTS` started as `[]` without fetching `/api/products`, leaving Shop and Home "Worn On Repeat" empty for visitors.
  - **Fix:** Added `loadStorefrontProducts()` on `DOMContentLoaded` to fetch active/out-of-stock products from MongoDB and render Featured, Shop, and Cart.

- [x] **02. [SYNC-2] Fix `saveLS` ReferenceError & `syncWindowGlobals()` in Admin Products** (`frontend/js/adminProducts.js`, `frontend/js/adminData.js`)
  - **Problem:** `adminProducts.js` called undefined `saveLS(...)` and skipped `syncWindowGlobals()`, leaving `window.PRODUCTS` stale and exposing `Inactive` drafts.
  - **Fix:** Replaced with `saveStore()` + `syncWindowGlobals()` and filtered `Inactive` products out of `window.PRODUCTS`.

- [x] **03. [SYNC-3] Send Admin `Authorization` headers & sync Overview quick-actions** (`frontend/js/adminOrders.js`, `frontend/js/adminCharts.js`)
  - **Problem:** `adminOrders.js` omitted `Bearer` JWT headers on `GET /api/orders` and `PUT /api/orders/:id/status` (`401`), and Overview quick-actions only mutated local state.
  - **Fix:** Attached `getAdminAuthHeaders()` to all Admin Orders requests and wired Overview advance/restock buttons to persist to MongoDB.

- [x] **04. [SYNC-4] Fix Admin Dashboard live stats URL (`404`)** (`frontend/js/adminCharts.js`)
  - **Problem:** `syncDashboardStats()` requested `/api/admin/dashboard/stats` instead of `/api/admin/products/dashboard/stats`.
  - **Fix:** Updated endpoint URL to `${API_BASE_URL}/admin/products/dashboard/stats`.

- [x] **05. [BUG-1] Fix Customer OTP Modal crash (`#otpTimer` / `#otpResendBtn` null)** (`frontend/index.html`, `frontend/js/script.js`)
  - **Problem:** `startOtpTimer()` threw a `TypeError` because `#otpResendBtn` and `#otpTimer` were missing from `#otpOverlay`.
  - **Fix:** Added `#otpResendBtn` and `#otpTimer` to `frontend/index.html` and null-guarded timer/input elements.

- [x] **06. [SEC-3] Escape untrusted HTML across Storefront & Admin views (XSS)** (`frontend/js/script.js`, `frontend/js/adminOrders.js`, `frontend/js/adminProducts.js`, `frontend/js/adminUsers.js`, `frontend/js/adminLogs.js`, `frontend/js/adminCharts.js`)
  - **Problem:** User names, addresses, product strings, and search queries were injected raw into `innerHTML`.
  - **Fix:** Added `escHtml()` across all storefront and admin templates (plus `backend/services/emailService.js`).

- [x] **07. [UX-1] Add URL hash routing, SEO/OpenGraph tags & Cart `localStorage` persistence** (`frontend/index.html`, `frontend/js/script.js`)
  - **Problem:** Refreshing reset every view to Home, cart emptied on reload, out-of-stock items could be added, and SEO/OpenGraph meta tags were missing.
  - **Fix:** Synced `navigate()` with `location.hash` + `hashchange`, persisted `ajora_cart` in `localStorage`, disabled Add-to-Cart when `stock <= 0`, and added SEO/OpenGraph metadata.

---

## 2. Backend Issues (`backend/`)

- [x] **08. [PAY-0] Razorpay Online Payment Gateway Integration** (`backend/services/razorpayService.js`, `backend/controllers/orderController.js`, `backend/routes/orderRoutes.js`, `backend/models/Order.js`, `frontend/js/script.js`)
  - **Problem:** UPI and Card checkout options submitted orders without collecting or verifying payment.
  - **Fix:** Added `POST /api/orders/razorpay-order` with server-verified pricing/stock check, timing-safe HMAC-SHA256 signature + paid-amount verification in `POST /api/orders`, replay protection, and Razorpay Checkout modal integration.

- [x] **09. [SEC-1] Lock down Express static file serving** (`backend/server.js`)
  - **Problem:** `express.static(rootDir)` exposed the entire repository root (including `/backend` source files) over HTTP.
  - **Fix:** Explicitly served only `frontend/css`, `frontend/js`, `frontend/images`, and `frontend/index.html`, blocking `/backend`, dotfiles, and unknown file extensions.

- [x] **10. [SEC-2] Remove hardcoded `admin123` backdoor, `.local` tokens & fallback `JWT_SECRET`** (`backend/controllers/adminAuthController.js`, `backend/middleware/auth.js`, `frontend/js/adminNav.js`, `frontend/js/adminData.js`)
  - **Problem:** `admin123` bypassed DB password checks, `JWT_SECRET` fell back to a public constant in production, and frontend minted unsigned `.local` tokens / printed fake 2FA codes on screen.
  - **Fix:** Enforced `admin.matchPassword`, exact email matching, required `JWT_SECRET` in production, and removed `.local` token minting and fake client-side 2FA display.

- [x] **11. [SEC-4] Enforce `allowedOrigins` in CORS** (`backend/server.js`)
  - **Problem:** CORS `origin` callback allowed every external origin unconditionally with `credentials: true`.
  - **Fix:** Rejected unlisted origins with `new Error('Not allowed by CORS')` when `NODE_ENV === 'production'`.

- [x] **12. [SEC-5] Mask public Order Tracking PII & escape MongoDB `$regex` inputs** (`backend/controllers/orderController.js`, `backend/controllers/adminProductController.js`)
  - **Problem:** Unauthenticated `GET /api/orders/:id` exposed full customer phone, email, and street address, and `search` queries passed unescaped strings to `$regex`.
  - **Fix:** Added `maskOrderForPublic()` for unauthenticated callers and escaped regex metacharacters on all search inputs.

- [x] **13. [SEC-6] Block SVG uploads in Cloudinary Multer filter** (`backend/middleware/upload.js`)
  - **Problem:** Allowing `.svg` uploads permitted stored XSS payloads via embedded SVG scripts.
  - **Fix:** Restricted `allowed_formats` and `fileFilter` to raster images (`jpg`, `jpeg`, `png`, `webp`, `gif`).

- [x] **14. [DATA-1 & DATA-2] Align 6-step Order Statuses, atomic stock deduction & cancel stock restore** (`backend/models/Order.js`, `backend/middleware/validateOrder.js`, `backend/controllers/orderController.js`)
  - **Problem:** Statuses were mismatched (5 backend strings vs 6 frontend steps), concurrent checkouts could oversell stock, and cancelling orders never restored MongoDB stock.
  - **Fix:** Unified all 7 statuses (`Order Placed`..`Delivered` + `Cancelled`), used atomic `findOneAndUpdate({ stock: { $gte: qty } }, { $inc: { stock: -qty } })` with rollback, and restored stock when cancelling unshipped orders.

---

## 3. Others — Infrastructure, Deployment & QA

- [x] **15. [INFRA-1] Serverless notification reliability, proxy rate-limiting & JSON body limit** (`backend/server.js`, `backend/controllers/orderController.js`)
  - **Problem:** Vercel froze background WhatsApp/Email notifications after `res.json()`, `trust proxy` was unset behind reverse proxies, and `10kb` JSON limit rejected larger payloads.
  - **Fix:** Enabled `app.set('trust proxy', 1)`, raised body limit to `200kb`, awaited MongoDB connection readiness, and awaited notifications (with timeout) on Vercel.

- [x] **16. [INFRA-2] Modular `frontend/` + `backend/` deployment wiring** (`Dockerfile`, `vercel.json`, `backend/server.js`)
  - **Problem:** Frontend files (`index.html`, `css/`, `js/`, `images/`) were mixed into the repository root alongside deployment and tooling configs.
  - **Fix:** Isolated all web client files under `frontend/` and updated `backend/server.js`, `Dockerfile`, and `vercel.json` CDN rewrites.

- [x] **17. [CLEAN-1] Dead-code removal & automated regression test suite** (`frontend/js/hero3d.js`, `package.json`, `backend/package.json`, `backend/tests/`)
  - **Problem:** Unused `js/app.js`, dead `#heroWrap` handlers, idle 60fps Three.js `requestAnimationFrame` loop, and zero automated tests.
  - **Fix:** Deleted `app.js` and dead hero code, lazy-guarded `hero3d.js`, and wired `npm test` to run all 5 test suites (`razorpay`, `stage1-security`, `stage2-sync`, `stage3-reliability`, `smoke`).
