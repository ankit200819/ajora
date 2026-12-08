# Staged multi-agent fix pipeline for Ajora Collection (executed via run_workflow)

STAGES = [
    (
        "Stage 1: Security & Secrets Hardening",
        "Security Engineer",
        """Read `ISSUES.md` and `AGENTS.md`. Implement every unchecked `- [ ]` item under
`Stage 1 — Security & Secrets Hardening` (SEC-1 through SEC-6):
1. `backend/server.js`: restrict `express.static` to `/css`, `/js`, `/images`, and `/index.html` only; enforce `allowedOrigins` in CORS in production.
2. `backend/controllers/adminAuthController.js`, `backend/middleware/auth.js`, `js/adminNav.js`, `backend/.env.example`: remove hardcoded `admin123` bypass on existing DB admins, match exact email, require `JWT_SECRET` in production, and remove on-screen fake 2FA code display.
3. Escape untrusted HTML (`escHtml`) in `js/script.js`, `js/adminOrders.js`, `js/adminUsers.js`, and `backend/services/emailService.js`.
4. Mask PII on unauthenticated `GET /api/orders/:id` and escape regex metacharacters in `orderController.js` and `adminProductController.js`.
5. Remove `svg` from allowed upload formats in `backend/middleware/upload.js`.
Run `node --check` on all edited JS files and mark completed Stage 1 items `- [x]` in `ISSUES.md`.
Return a concise summary of changes and verification."""
    ),
    (
        "Stage 2: Storefront <-> MongoDB Live Sync & Broken Flows",
        "Full-Stack Sync Engineer",
        """Read `ISSUES.md` and `AGENTS.md`. Implement every unchecked `- [ ]` item under
`Stage 2 — Storefront ↔ MongoDB Live Sync & Broken Flows` (SYNC-1 through SYNC-4, BUG-1):
1. `js/script.js`: fetch `GET ${API_BASE_URL}/products` on boot, populate `PRODUCTS` (excluding `Inactive`), render featured products + Shop + Cart.
2. `js/adminProducts.js`: replace undefined `saveLS(...)` with `saveStore()` + `syncWindowGlobals()`.
3. `js/adminOrders.js`: pass `getAdminAuthHeaders()` to `GET /api/orders` and `PUT /api/orders/:id/status`.
4. `js/adminCharts.js`: fix stats endpoint to `${API_BASE_URL}/admin/products/dashboard/stats`.
5. `index.html` & `js/script.js`: add `#otpResendBtn` + `#otpTimer` in `#otpOverlay` and guard null refs in `startOtpTimer()`.
Run `node --check` on all edited JS files and mark completed Stage 2 items `- [x]` in `ISSUES.md`.
Return a concise summary of changes and verification."""
    ),
    (
        "Stage 3: Stock Atomicity, Order Statuses & Serverless Reliability",
        "Backend Reliability Engineer",
        """Read `ISSUES.md` and `AGENTS.md`. Implement every unchecked `- [ ]` item under
`Stage 3 — Stock Atomicity, Order Status Alignment & Serverless Reliability` (DATA-1, DATA-2, INFRA-1):
1. Align the 6-step order statuses (`Order Placed`, `Confirmed`, `Packed`, `Shipped`, `Out for Delivery`, `Delivered`, `Cancelled`) across `Order.js`, `validateOrder.js`, `orderController.js`, `js/script.js`, and `js/adminOrders.js`, and restore stock when cancelling an unshipped order.
2. Use atomic `Product.findOneAndUpdate({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })` with rollback on partial failure in `orderController.js`.
3. In `backend/server.js` & `orderController.js`: set `app.set('trust proxy', 1)`, raise JSON limit to `'200kb'`, and await notifications when `process.env.VERCEL` is truthy.
Run `node --check` on all edited JS files and mark completed Stage 3 items `- [x]` in `ISSUES.md`.
Return a concise summary of changes and verification."""
    ),
    (
        "Stage 4: UX, Routing, Cleanup & Automated Tests",
        "UX & QA Engineer",
        """Read `ISSUES.md` and `AGENTS.md`. Implement every unchecked `- [ ]` item under
`Stage 4 — UX, URL Routing, Persistence & Dead-Code Cleanup` (UX-1, CLEAN-1):
1. `js/script.js` & `index.html`: sync `navigate()` with `location.hash`, persist `cart` in `localStorage`, disable Add-to-Cart when `stock <= 0`, and add SEO/OpenGraph `<meta>` tags.
2. Delete unused `js/app.js`, stop `js/hero3d.js` rAF loop when no `.jewel-canvas` exists, remove dead `#heroWrap` functions in `js/script.js`, and add `backend/tests/smoke.test.js` covering security/sync/payment helpers.
3. Run all tests (`node backend/tests/razorpay.test.js` and `node backend/tests/smoke.test.js`) and mark Stage 4 items `- [x]` in `ISSUES.md`.
Return test output and summary."""
    ),
]


async def run_stage(item):
    title, role, prompt = item
    phase(title)
    res = await agent(prompt=prompt, schema={"type": "string"}, role=role)
    log(f"[{title}] {res}")
    return res


results = await pipeline(STAGES, run_stage)

phase("Final Audit & Sign-off")
final_check = await agent(
    prompt="""Verify `ISSUES.md` has all items checked `- [x]`, run `node --check` on `backend/server.js` and `frontend/js/script.js`, and run `npm test` (`backend/tests/`). Fix any remaining failure if found. Return final status.""",
    schema={"type": "string"},
    role="Release Verifier",
)
log(final_check)
print("\n\n".join(results + [final_check]))

