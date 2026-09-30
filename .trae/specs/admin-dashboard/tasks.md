# Admin Dashboard — Implementation Tasks

All tasks target the Ajora Collection SPA at `c:\Users\ASUS\New folder\Ankit personal\ajora-collection\`.

---

## Task 1: Data Layer (localStorage Hydration + Stock/Orders/User/Logs stores)

**Priority**: high
**Dependencies**: none
**Status**: pending
**Completion Evidence**: `js/adminData.js` file created; running in browser with DevTools shows `localStorage` keys populated after first load; product objects include `stock`; refresh preserves state.

### Work
1. Create `js/adminData.js` exposing:
   - `STORE = { products, orders, users, logs, adminSession }` — mutable, hydrated from localStorage keys `ajora_products`, `ajora_orders`, `ajora_users`, `ajora_logs`, `ajora_admin_session`.
   - `seedAdminDemoData()` — generates 15 plausible backdated orders, 5 extra users, stock values for existing 10 products, and an initial empty log array; only runs when stores are empty (first load).
   - `saveStore(storeKey?)` — writes to localStorage; debounce-wrapped per 100ms.
   - Mutator helpers that call `saveStore()` after mutation:
     - `addProduct(p)`, `editProduct(id, patch)`, `deleteProduct(id)`, `duplicateProduct(id)`, `adjustStock(id, delta)`
     - `setOrderStatus(orderId, newStatus, adminName)` — with stock-restore on cancel if `oldStatus <= 2` (Packed) and `newStatus === -1` (Cancelled)
     - `registerUser(profile)` — called from existing Signup flow so users list is populated
     - `pushLog({ action, target, summary })` — auto-fills timestamp + admin name
   - Backdate helper: `daysAgo(n)` returns a Date shifted `n` days back.
2. **Modify `js/script.js`**:
   - Replace hardcoded `PRODUCTS` constant with a runtime reference: on boot, `STORE.products` hydrates; if empty, seed, then overwrite `PRODUCTS` array so existing renderers (`renderShop`, etc.) work unchanged.
   - Make the in-memory `ORDERS` object reference `STORE.orders` so `placeOrder()` writes into the shared store and `doTrack()` reads from it.
   - In `placeOrder()`, after creating the order, call `adjustStock()` per line item to decrement stock.
   - In `handleSignup()` success path, call `registerUser(profile)` to persist the user.
3. Add `<script src="js/adminData.js"></script>` BEFORE `script.js` in `index.html`.

### Test Requirements
- **TR-1.1 (rule)**: After opening the site in a fresh private window, localStorage key `ajora_products` exists with 10 products each having a numeric `stock` field between 0 and 80.
- **TR-1.2 (rule)**: Placing an order for 2× the lowest-stock product (stock=3 before) results in that product's stock being 1 in localStorage after checkout.
- **TR-1.3 (rule)**: Manually setting `ajora_orders` to `{}` in DevTools then refreshing the page re-seeds 15 demo orders (keys length = 15).
- **TR-1.4 (rubric, 0–2, threshold ≥1)**: Store integrity.
  - `2`: All mutators validate inputs silently (e.g. `adjustStock` clamps stock ≥ 0, `setOrderStatus` ignores invalid status jumps not in spec) and never write an invalid object shape.
  - `1`: A minor edge case exists (e.g. stock can technically go slightly negative on a race) but normal flows are safe.
  - `0`: Mutators can write malformed data that crashes a renderer.

---

## Task 2: Admin Gate + Navigation (Login + Sidebar Router)

**Priority**: high
**Dependencies**: Task 1
**Status**: pending
**Completion Evidence**: Navigating to `admin` route shows login form; correct password unlocks sidebar; sidebar switches 5 sub-views correctly.

### Work
1. Add a new `<section class="page" data-page="admin">` to `index.html`, placed after the FAQ page, containing:
   - An admin login overlay (`.admin-login-wrap`) hidden when logged in: logo, "Admin Portal" heading, password input, submit button, demo password hint.
   - An admin layout shell: `.admin-layout > aside.admin-sidebar + main.admin-main`.
2. Create `js/adminNav.js`:
   - `openAdminGate()` — called when user clicks a secret entry point (long-press the Ajora logo for 1.2s, or query `?admin=1` on load) OR a header nav link added when admin is logged in.
   - `adminLogin(password)` — checks against `admin123`, sets `STORE.adminSession = { loggedInAt: Date.now(), name: 'Admin' }`, logs "Admin Logged In".
   - `adminLogout()` — clears session, logs out, returns to store home.
   - Tab state `let adminTab = 'overview'` with switcher `switchAdminTab(tab)` that shows/hides each sub-view section in `.admin-main`.
3. Build sidebar markup (in the HTML section) with 5 buttons/icons:
   - `📊 Dashboard` → `overview`
   - `📦 Products` → `products`
   - `🛒 Orders` → `orders`
   - `👥 Users` → `users`
   - `📋 Activity Logs` → `logs`
   - Plus a footer `Logout` button.
4. Add matching CSS to `css/styles.css` under a `/* ============ ADMIN DASHBOARD ============ */` block (espresso sidebar, ivory main, gold active pill, responsive collapsible).
5. Hook into the existing `navigate('admin')` flow: in `navigate()`, if the page is `admin` and no valid session exists, show the login overlay; else render the dashboard.

### Test Requirements
- **TR-2.1 (rule)**: Opening `index.html` in a fresh tab does NOT show an admin UI anywhere visible (no sidebar, no login overlay) — only the normal store; long-pressing the logo for >1s then releasing shows the admin login overlay.
- **TR-2.2 (rule)**: Typing `wrongpass` and submitting shakes the input (or shows red error toast) and does NOT write a session to localStorage; typing `admin123` redirects to the Dashboard overview view within 400ms.
- **TR-2.3 (rule)**: Clicking each sidebar button switches the main content to the matching view; the active sidebar button has the gold accent underline/highlight.
- **TR-2.4 (rubric, 0–2, threshold ≥1)**: Responsive sidebar behaviour.
  - `2`: At ≥980px sidebar is full-width with text + icons; 760–979px sidebar collapses to icon-only with tooltips on hover; <760px sidebar becomes an off-canvas drawer toggle via hamburger. Collapse animations match the store's `--ease` curve.
  - `1`: Breakpoints work but one screen size has a minor visual glitch (icon misalignment, or hamburger appears at the wrong size).
  - `0`: Sidebar layout breaks visibly on at least one breakpoint.

---

## Task 3: Products + Stock Management View

**Priority**: high
**Dependencies**: Task 2
**Status**: pending
**Completion Evidence**: Products list renders 10+ rows with working Add/Edit/Delete + stock adjust; Shop page reflects changes.

### Work
1. Inside the `#admin-products` view container, add:
   - Top bar: search input, category filter `<select>`, "Low Stock" toggle filter, `+ Add Product` button (gold), `Restock All Low Stock` bulk button.
   - `.admin-table-wrap` → `<table class="admin-table">` with columns: Thumb, ID, Name, Category, Price, Stock (coloured badge), Badge, Actions (Edit · Duplicate · Delete).
   - Pagination row (25 / 50 / 100 per page) with prev/next.
2. Create `js/adminProducts.js`:
   - `renderAdminProducts()` — filters, sorts, paginates, renders the table.
   - `showProductModal(productId?)` — empty form for add, pre-filled form for edit; fields: name, category (select from CATEGORIES or STORE), price (₹, number), stock (number ≥0), badge (select: None/New/Bestseller/Trending), image (text input, default `images/N.png`), jewel type, description (textarea).
   - Submit handler validates all fields, calls `addProduct` or `editProduct`, refreshes table, toasts.
   - Inline stock stepper: `−` / `+` buttons on each row call `adjustStock(id, ±1 or ±5)` with shift-click for ±5.
   - `restockLowStock()` — bumps any product with stock < 5 to stock = 25, logs a "Stock Adjusted" bulk entry.
   - Delete confirmation modal (re-use the store's modal overlay pattern).
3. CSS: table striping, stock badges (low/med/high/out colours), hover row highlight, modal form grid layout matching the store's form fields.

### Test Requirements
- **TR-3.1 (rule)**: Adding a product with name="Test Ring", category="rings", price=999, stock=7, image="images/4.png" appears at the bottom of the admin products table AND at the end of the Shop grid (after `navigate('shop')`).
- **TR-3.2 (rule)**: Editing the price of `p7` from 999 → 1299 updates the price shown on the Home "Worn On Repeat" card for Zara Solitaire within the same session (no refresh needed).
- **TR-3.3 (rule)**: Deleting the product just added removes it from both the admin table AND the shop grid after navigating; a "Product Deleted: Test Ring" entry appears in Activity Logs.
- **TR-3.4 (rule)**: "Low Stock" toggle filter hides all products with stock ≥ 5.
- **TR-3.5 (rubric, 0–2, threshold ≥1)**: Modal form UX.
  - `2`: Form validates inline (red border + helper text on blur) BEFORE submit; focus advances logically; image field has a 4-tile picker of `images/1.png`…`images/4.png` for one-click selection; cancel button discards dirty data with a confirmation if changed.
  - `1`: Validation runs only on submit (toast errors) but all fields still correctly enforce constraints.
  - `0`: Form can submit empty/invalid data and crash a renderer.

---

## Task 4: Orders + Fulfillment Workflow View

**Priority**: high
**Dependencies**: Task 2
**Status**: pending
**Completion Evidence**: Orders list with status tabs, detail modal, advance/cancel buttons work; customer Track Order sees the updates.

### Work
1. Inside `#admin-orders` view:
   - Top bar: search input (by ID / customer name), tabs for All / Placed / Confirmed / Packed / Shipped / Out for Deliv. / Delivered / Cancelled (each tab has a count badge).
   - Orders table: ID, Customer, Date, Items (count), Total (₹), Status badge, Payment, Actions (View · Advance).
   - Pagination same as Products.
2. Create `js/adminOrders.js`:
   - `renderAdminOrders()` — filters by tab + search, paginates, renders.
   - `showOrderDetail(orderId)` — modal with:
     - Line items table (name, qty, price, line total)
     - Shipping block: customer name, phone, address (from the order object — add a `customer` field to placed orders in `placeOrder()` in script.js)
     - Status stepper: 6 steps + Cancelled visually; current step highlighted gold, completed steps espresso check, future steps ivory outline.
     - Action bar: `Advance Status` (disabled at Delivered/Cancelled), `Mark as Delivered` (only when ≤ Shipped), `Cancel Order` (only when ≤ Packed).
   - `advanceOrder(orderId)` — calls `setOrderStatus(orderId, current+1, 'Admin')`, toasts, re-renders modal stepper + list row.
   - `cancelOrder(orderId)` — confirm dialog, then `setOrderStatus(orderId, -1, 'Admin')` which restores stock per Task-1 logic.
3. **Modify `script.js` placeOrder()**: capture the form fields (name / phone / address) into the order object as `order.customer = { name, phone, address, pincode, payMethod }`.
4. CSS: status badges coloured consistently:
   - Placed: grey stone pill
   - Confirmed → Packed → Shipped → Out: escalating gold shades
   - Delivered: emerald pill (the `--emerald` token)
   - Cancelled: garnet pill (the `--garnet` token)

### Test Requirements
- **TR-4.1 (rule)**: A newly placed customer order appears within 1 second in the "All" and "Placed" tabs in Admin Orders, with the correct customer name from the checkout form, items count, and total.
- **TR-4.2 (rule)**: Opening that order detail, clicking "Advance Status" five times in sequence moves through Confirmed → Packed → Shipped → Out for Delivery → Delivered; the 6th click disables the button (greyed out). After the third advance (Shipped), clicking "Cancel Order" does NOT appear as an available action.
- **TR-4.3 (rule)**: Cancelling a "Placed" order for 1× a product with stock=4 results in that product's stock becoming 5 (restored). Cancelling a "Shipped" order is not possible (button absent or disabled).
- **TR-4.4 (rule)**: After advancing order `AJR-10293` from its seeded status to "Shipped", opening the customer Track Order page for `AJR-10293` shows 4 green step dots ("Order Placed" through "Shipped") matching the admin change.
- **TR-4.5 (rubric, 0–2, threshold ≥1)**: Status stepper clarity.
  - `2`: The 6-step stepper matches the exact style/layout of the customer Track Order stepper visually (same gold dot size, line between dots, labels under each dot); current step has a pulsing gold halo; Cancelled is shown as a red crossed-out step to the side when applicable.
  - `1`: Stepper shows steps and highlights current one but styling differs slightly from the customer version.
  - `0`: Stepper is missing, mislabeled, or current step is not clearly visible.

---

## Task 5: Users View

**Priority**: medium
**Dependencies**: Task 2
**Status**: pending
**Completion Evidence**: Users table renders at least the demo-seeded users; clicking a row shows a modal; signup from store flow adds a row.

### Work
1. Inside `#admin-users` view:
   - Top bar: search (name/email/mobile).
   - Table: Name, Email, Mobile, Joined, Orders Count, Total Spent, Last Order Date, (View action).
2. Create `js/adminUsers.js`:
   - `renderAdminUsers()` — sorts by newest joined first; joins orders to compute stats per user.
   - User detail modal: full profile fields, address book (if any), mini list of past order IDs with "Open in Orders" links that pre-filter the Orders tab by that ID.
3. Ensure the demo seed data creates 5 plausible users; ensure `registerUser()` from Task 1 pushes into the same array with `joinedAt: Date.now()`.

### Test Requirements
- **TR-5.1 (rule)**: Signing up via the store (new user "Test User", email test@test.com) results in a new row appearing at the top of the Users table within the same session.
- **TR-5.2 (rule)**: The demo-seeded user with the most orders has an Orders Count ≥ 2 in the Users table (matches seeded orders data).
- **TR-5.3 (rule)**: Searching "test@test.com" filters the table to exactly the new user from TR-5.1.

---

## Task 6: Activity Logs View

**Priority**: medium
**Dependencies**: Task 1
**Status**: pending
**Completion Evidence**: Logs table populates from actions taken in Tasks 2–5; filters and date-range tabs work.

### Work
1. Inside `#admin-logs` view:
   - Top bar: date-range tab buttons (Today / Last 7 / Last 30 / All) + action type filter dropdown.
   - Table: Timestamp (localised en-IN), Admin, Action, Target, Summary.
2. Create `js/adminLogs.js`:
   - `renderAdminLogs()` — filters, reverse-chronological sort, no pagination needed but truncate at 200 rows with "Showing first 200 of N" note.
   - `pruneLogs(limit=500)` — called on boot: if `STORE.logs.length > limit`, truncate to newest `limit`.
3. Add timestamp colour + icon per action type (e.g. red trash for Delete, gold pen for Edit, green check for Order Delivered).

### Test Requirements
- **TR-6.1 (rule)**: After creating + deleting a test product (Task 3 steps), the Logs view contains at least two new rows: "Product Created" and "Product Deleted", both with timestamps within the last minute and `target` equal to the test product name/ID.
- **TR-6.2 (rule)**: Date-range tab "Today" hides entries with timestamps older than midnight today; "All" shows them.
- **TR-6.3 (rule)**: Filter dropdown selecting "Order Status Changed" shows only rows whose action is that type — no other actions visible.

---

## Task 7: Overview Dashboard — Cards + SVG Charts (Revenue, Orders, Top Products, Categories)

**Priority**: high
**Dependencies**: Task 1, Task 2
**Status**: pending
**Completion Evidence**: Overview view shows 4 KPI cards + 4 SVG charts with real data; numbers match underlying stores.

### Work
1. Inside `#admin-overview` view, create:
   - Top KPI row: 4 cards (`📈 Total Revenue`, `🛍️ Orders Count`, `💎 Avg Order Value`, `📦 Products Sold`) each with primary big number, small "vs last 7 days" delta % with green 🔺 / red 🔻 indicator.
   - Chart grid (2×2 on desktop, 1×4 on mobile):
     1. **Daily Revenue — Line Chart** (last 30 days, X-axis date short labels, Y-axis ₹ in K, gold line, espresso-filled area under, hover tooltip showing exact date + ₹)
     2. **Orders by Status — Donut Chart** (6 statuses + Cancelled as 7 segments; each segment coloured per status badge colour; centre hole shows Total Orders big number; legend with counts)
     3. **Top 5 Products by Revenue — Bar Chart** (horizontal bars, longest top, gold gradient bars, labels show product name + units sold, bar end shows total ₹)
     4. **Revenue per Category — Bar Chart** (vertical bars, one per CATEGORIES id, espresso outline with gold fill, Hover shows exact ₹)
   - Third row: two side-by-side panels:
     - **Low Stock Alert** card (list products with stock < 5 with stock count, "Restock Now" button per product that jumps to Products edit)
     - **Recent Orders** mini-table (last 8 orders: ID, customer, total, status badge, quick-advance button)
2. Create `js/adminCharts.js` with pure-SVG renderers:
   - `renderRevenueLineChart(container, days=30)` — groups orders by `new Date(order.placedOn)` day into a 30-length array, draws `<svg>` with `<polyline>` for line, `<path>` for filled area, axis lines/ticks, and `<g class="hover-dot">` that catches mouse movement to show/hide absolute-positioned tooltip (no external libs).
   - `renderStatusDonut(container)` — uses `STORE.orders` statuses, computes arc angles with `Math.sin/cos`, draws `<path d="...">` arc segments per slice, centre text, legend `<ul>`.
   - `renderTopProductsBar(container, n=5)` — aggregates revenue per product across orders, sorts, draws horizontal `<rect>` bars + labels.
   - `renderCategoryBar(container)` — aggregates order totals split by line-item category, vertical bars.
   - All charts auto-redraw on window `resize` with a 200ms debounce (fit container width).
3. Hook re-renders: whenever `STORE.orders` or `STORE.products` change via a mutator, schedule a debounced refresh of all 4 charts (but only when overview tab is currently visible).

### Test Requirements
- **TR-7.1 (rule)**: Total Revenue KPI equals the sum of `order.total` for every order in STORE.orders where `order.status !== -1` (exclude cancelled).
- **TR-7.2 (rule)**: Orders by Status donut segments sum exactly to `Object.keys(STORE.orders).length` (visible in the legend count column).
- **TR-7.3 (rule)**: Top Products bar chart's #1 bar value (₹) is ≥ the #2 bar value (descending sort correctness).
- **TR-7.4 (rule)**: Low Stock Alert panel lists exactly the products with `stock < 5` (matches what the Products Low-Stock toggle shows).
- **TR-7.5 (rubric, 0–2, threshold ≥1)**: Chart visual quality.
  - `2`: Every chart uses gold/espresso/ivory tokens (no blue/green defaults), axis text is Manrope 11px, numbers use ₹ Indian locale formatting (e.g. ₹1,24,500), hover tooltips appear within 80ms of mouseenter with a small gold arrow pointing to the data point, and bars/segments are distinguishable even for small values.
  - `1`: Charts render with roughly correct shapes and colours but tooltips are absent OR axis labels are not localised to ₹/Indian format; still legible.
  - `0`: One or more charts fail to render (blank SVG), or shapes don't match data (e.g. donut segments visually overlap, bars have wrong heights).

---

## Task 8: Styling Pass — Full Cohesion Audit + Mobile Tweaks

**Priority**: medium
**Dependencies**: Tasks 2–7 (all views exist)
**Status**: pending
**Completion Evidence**: Final visual pass over every admin view matches store identity at all breakpoints.

### Work
1. Consolidate all admin CSS in `css/styles.css` into a single well-organised block (move inline styles if any were added during Tasks 3–7).
2. Ensure:
   - All tables use `--line` for borders, `--ivory-2` for stripe rows, `--gold-light` highlight on hover with 0.15 opacity.
   - Buttons across admin exactly reuse `.btn`, `.btn--dark`, `.btn--gold`, `.btn--outline` from store (no new button classes unless a semantic variant is truly needed — then define it with the same token mix).
   - Modals use the same `product-modal-overlay` / card structure from the existing store; only new classes for admin-specific content widths (e.g. `.admin-modal--wide` 880px max).
   - Badges (stock, order status) all reuse the `.badge` base class with modifier colours mapped 1:1 to tokens (`--emerald`, `--garnet`, `--gold-deep`, `--stone`).
3. Mobile (<760px) pass: convert tables to stacked cards (each row becomes a card with label:value pairs) for Products / Orders / Users tables; sidebar becomes an off-canvas drawer (re-use the existing drawer backdrop pattern from the cart drawer — same transition curve).
4. Add a subtle espresso/gold favicon treatment for the admin tab (optional but cohesive).

### Test Requirements
- **TR-8.1 (rule)**: Admin modals have identical dark espresso backdrop, ivory card, 2px border-radius, and gold-accent buttons as the store's product detail modal (visually identical backdrop blur + opacity).
- **TR-8.2 (rule)**: On a 375px-wide viewport, no horizontal scrollbar appears on any admin view; all content is readable without horizontal scroll (tables → cards).
- **TR-8.3 (rubric, 0–2, threshold ≥1)**: Overall aesthetic cohesion (rubric AC-11 from spec.md — the independent Reviewer will re-score, but we self-score here as a pre-check).

---

## Task 9: Integration Pass + Reset Demo Data + Final Script Linking

**Priority**: medium
**Dependencies**: All tasks 1–8
**Status**: pending
**Completion Evidence**: All `<script>` tags in correct order in `index.html`; long-press logo → Reset Demo Data button works; full user/admin round-trip works end-to-end.

### Work
1. Finalise script load order at the bottom of `index.html` (before `</body>`):
   ```
   js/adminData.js        → exposes STORE + mutators, seeds on boot
   js/script.js           → existing; uses STORE for products/orders/users
   js/adminNav.js         → login + tabs + layout toggles
   js/adminCharts.js      → pure SVG chart renderers
   js/adminProducts.js    → products view
   js/adminOrders.js      → orders view
   js/adminUsers.js       → users view
   js/adminLogs.js        → logs view
   js/hero3d.js (module)  → existing (last, module)
   ```
2. Wire the secret "Reset Demo Data" button:
   - Long-press (1.2s) the admin-session-only logo fires a confirm dialog.
   - Confirmation calls: `localStorage` remove all 5 `ajora_*` keys, reload window → re-seed from scratch.
3. End-to-end integration smoke test (written as comments in code; self-verify manually):
   - [ ] Store: home loads, cart → checkout → new order appears in Admin Orders
   - [ ] Admin: add product → visible in Shop
   - [ ] Admin: advance order → Track Order (customer) sees update
   - [ ] Admin: cancel order → stock restored
   - [ ] Refresh page → all state preserved
   - [ ] Signup new user → appears in Admin Users
4. Remove any leftover `console.log` debug lines from production code (keep the OTP demo log only — it's intentional).

### Test Requirements
- **TR-9.1 (rule)**: Clicking "Reset Demo Data" via the long-press mechanism reloads the page and localStorage shows exactly the seed set (10 products, 15 orders, 5 users, empty logs with only the post-reset "Admin Logged In" after next login).
- **TR-9.2 (rule)**: All 8 admin JS files are referenced in `index.html`, load without 404 errors (check Network tab), and no global JavaScript errors are thrown on first load.
- **TR-9.3 (rubric, 0–2, threshold ≥1)**: End-to-end flow robustness.
  - `2`: Every step in the smoke-test checklist works on the first try with no manual refresh needed, and toasts confirm every successful state change.
  - `1`: One or two steps require a manual `navigate('shop')` / refresh to become visible due to a missing re-render hook, but data is otherwise correct.
  - `0`: Data does not flow between store and admin (e.g. new orders not seen, new products not in shop) due to a broken script ordering or store-reference issue.
