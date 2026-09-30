# Admin Dashboard Specification — Ajora Collection

## Problem
The Ajora Collection e-commerce site currently has no backend administrative interface. Store owners cannot manage inventory, process orders, view customer data, or track business performance without manual work. A self-contained vanilla-JS admin dashboard is needed to perform all day-to-day store operations inside the same SPA, with localStorage-backed persistence so data survives page refreshes.

## Users
- **Primary**: Store admin (owner / operations manager) — non-technical, needs clear data views and one-click actions.
- **Secondary**: Fulfillment staff — needs only order tracking + fulfillment workflows.

## Goals
1. Add, edit, delete, and search products (Item Management) including stock levels per SKU.
2. View, filter, search, and advance orders through a 6-step fulfillment pipeline (Order Tracking / Fulfillment Workflows).
3. View registered user data (contact info, order history).
4. Store and display timestamped Activity Logs for every admin action (product CRUD, order status changes, etc.).
5. Surface Revenue Metrics and Order Statistics with visual charts (line, bar, donut, status tiles).
6. Integrate seamlessly into the existing SPA's visual identity (ivory / gold / espresso palette, Playfair + Manrope + Dancing Script typography) and navigation system.
7. Preserve all existing public-facing behaviour (shop, cart, checkout, order tracking for customers).

## Non-Goals
- No real backend / server integration — data stays in browser localStorage (demo environment).
- No role-based access control beyond a simple shared-password admin login gate.
- No multi-tenant admin, no CSV import/export, no printing.
- No replacement of customer-facing account pages or order tracking (those stay).
- No internationalisation — English + ₹ currency only.

## Functional Requirements

### F-1: Admin Gate & Navigation
- A dedicated `admin` page (section) is added to the SPA, reachable from the header only when an admin is signed in, or directly via a secret link/tab switch.
- Simple password-based admin login screen (default demo password `admin123`) gates the dashboard.
- Dashboard sidebar navigation with sections: **Dashboard (Overview)**, **Products**, **Orders**, **Users**, **Activity Logs**.

### F-2: Product / Item Management
- **List view**: table of all products showing image thumbnail, ID, name, category, price, badge, stock level (coloured pill: Low < 5, Medium 5–19, In Stock ≥ 20, Out = 0), actions (Edit / Delete / Duplicate).
- **Search + filter**: text search by name/ID + category filter dropdown.
- **Add product form**: name, category (dropdown of existing 5), price, stock count, badge (New/Bestseller/Trending/None), image URL (defaults to one of `images/1.png`–`images/4.png`), jewel type, description; validates price > 0, stock ≥ 0, name non-empty.
- **Edit product form**: pre-filled with existing data, same validation as Add.
- **Delete**: confirm dialog, removes product and logs the action.
- **Bulk stock adjust**: +/- buttons inline on each row plus a "Restock All Low Stock" bulk action.

### F-3: Stock Levels
- Stock count is a first-class field on every product (`stock` number, default 25 for seeded products, 0 for new ones).
- When an order is **placed**, stock is decremented per line item qty; when an order is **cancelled** before being shipped, stock is restored.
- Dashboard overview shows a "Low Stock Alert" card listing products with stock < 5, and "Out of Stock" list when stock = 0.

### F-4: Order Tracking & Fulfillment Workflows
- **Orders list**: paginated/searchable/filterable table of all orders — ID, customer name, date, items count, total, status (with coloured badge), payment method, actions.
- **Status filter**: tabs for All / Placed (0) / Confirmed (1) / Packed (2) / Shipped (3) / Out for Delivery (4) / Delivered (5) / Cancelled (-1).
- **Order detail modal**: shows line items (name, qty, price, line total), customer/shipping info, status timeline with current step highlighted, action buttons:
  - `Advance Status` (moves one step forward, disabled at Delivered)
  - `Mark as Delivered` (jump to final step)
  - `Cancel Order` (only allowed at ≤ Packed; restores stock)
- Every status change records the timestamp and admin name in Activity Logs.

### F-5: User Data
- Table of registered users: name, email, mobile, join date, orders count, total spent, last order date.
- Click a row to open a detail modal with full address book (if saved) and past order IDs with links to the Orders view.
- Search by name/email/mobile.

### F-6: Activity Logs
- Reverse-chronological table: timestamp, admin user, action type (Product Created / Product Edited / Product Deleted / Stock Adjusted / Order Status Changed / Admin Logged In / Admin Logged Out), target (e.g. order ID or product name), summary.
- Filter by action type + date range (Today / Last 7 / Last 30 / All).
- Max 500 entries retained; older entries pruned automatically on load.

### F-7: Revenue Metrics & Order Statistics — Visual Charts
- **Overview Dashboard cards (top row)**: Total Revenue, Orders Count, Avg Order Value, Products Sold — each with a "vs last 7 days" delta indicator (green up / red down).
- **Revenue line chart**: last 30 days, daily revenue.
- **Orders by status donut chart**: share of each status (pending → delivered + cancelled).
- **Top products bar chart**: top 5 products by revenue (units × price).
- **Category split bar chart**: revenue per of the 5 categories.
- Charts are rendered in pure SVG (no external chart library) so the app stays fully self-contained.

### F-8: Data Persistence
- On every state mutation (product CRUD, order status change, user registration, log insertion), write to `localStorage` keys:
  - `ajora_products` — PRODUCTS array override
  - `ajora_orders` — ORDERS object override
  - `ajora_users` — array of registered user profiles
  - `ajora_logs` — activity log array
  - `ajora_admin_session` — current admin login timestamp
- On app boot (`DOMContentLoaded`), hydrate in-memory stores from localStorage if keys exist, otherwise seed with demo data.

### F-9: Coexistence with Public Shop
- The existing `PRODUCTS` array in `script.js` is replaced at runtime by the hydrated store, so `addProduct`/`editProduct`/`deleteProduct` changes flow immediately into the Shop / Collections / Cart pages.
- Customer `placeOrder` (checkout) writes to the shared `ORDERS` store so new orders appear instantly in the admin.
- Customer order tracking (`doTrack`) reads from the same shared store so status advances made by admin are visible to the customer.

## Non-Functional Requirements

### NF-1: Styling Cohesion
- All dashboard UI uses the existing design tokens (CSS variables from `styles.css`): ivory, espresso, gold palette; same buttons, badges, fonts (Playfair Display for headings, Manrope for UI, Dancing Script for accents only where used in the store).
- Sidebar layout: fixed left bar (espresso background, gold accent) + main content area with ivory/cream panels, soft shadows, rounded-2px cards.
- Tables use thin gold borders, hover highlight, sticky header for scrollable tables.
- Modals match the existing product-modal visual pattern (espresso backdrop, ivory card, gold accent buttons).

### NF-2: Responsive Behaviour
- Desktop (≥980px): sidebar visible, tables full-width.
- Tablet (760–979px): sidebar collapsible to icon-only.
- Mobile (<760px): sidebar hidden behind a hamburger toggle, tables horizontal-scroll or card-view.
- Match existing breakpoints of 980px and 760px from the store.

### NF-3: Performance
- Charts render ≤100ms on a mid-range device for up to 365 data points.
- Tables with ≤1000 rows render with virtual scrolling not required but with pagination (25/50/100 per page).
- localStorage writes are debounced per event cycle so rapid actions don't thrash I/O.

### NF-4: Demo / Seed Data
- First load seeds demo orders (15 orders across all 6 statuses, dates spread over last 30 days), a handful of extra users, and plausible stock levels so every chart has meaningful data.
- Seeded product set is the existing 10 products from the store, with `stock` fields added.

## Constraints, Dependencies & Assumptions
- **Constraint**: Vanilla JavaScript only, no React/Vue. Reuse existing SPA router (`navigate()`).
- **Constraint**: No npm build step; scripts added as `<script>` tags in `index.html`.
- **Dependency**: Existing `jewel()` SVG generator can be reused for product thumbnails fallback.
- **Assumption**: Single admin user for demo; password `admin123` hardcoded with a note that in production this would be server-side.
- **Assumption**: "User data" = profiles created via the store's signup flow; we also add the ability to view those users in admin.

## Open Questions (Resolved by Assumption)
1. **Q**: Should there be a way to "reset demo data"? → **A**: Yes, a "Reset Demo Data" button in the dashboard footer that clears localStorage and re-seeds everything, hidden but reachable via long-press on the logo.
2. **Q**: How are chart dates handled with no real time-series data? → **A**: Seeded orders are backdated deterministically so charts always show a realistic 30-day curve.

---

## Acceptance Criteria

### Rule ACs
- **AC-1 (rule)**: Opening the `admin` route without a valid admin session redirects to the admin login form; submitting correct password `admin123` unlocks the dashboard and stores `ajora_admin_session` in localStorage.
- **AC-2 (rule)**: "Add Product" form with name="X", category="rings", price=500, stock=10 creates a new product visible in Shop, Collections, and Products list; stock is decremented by 1 after customer places order with 1 qty.
- **AC-3 (rule)**: Advancing an order from Placed → Confirmed → Packed → Shipped → Out for Delivery → Delivered updates the shared `ORDERS` store, visible in both the Admin Orders detail and the customer-facing Track Order page (status dot colours + labels match).
- **AC-4 (rule)**: Cancelling a "Placed" or "Confirmed" order restores each line item's `stock` by its qty, logs the action with target=orderId, and marks the order status as Cancelled.
- **AC-5 (rule)**: Revenue line chart on Overview sums `order.total` grouped by `order.placedOn` day for the last 30 days; seeded data renders at least 20 non-zero bars.
- **AC-6 (rule)**: Activity Logs record at least: "Product Created", "Order Status Changed" (with old → new status), and "Admin Logged In" entries within 1 second of the action being performed.
- **AC-7 (rule)**: After page refresh, products edited, orders advanced, and logs inserted before the refresh are still present (hydrated from localStorage).
- **AC-8 (rule)**: Deleting a product from the Products list removes it from the Shop grid within one `navigate('shop')` call.
- **AC-9 (rule)**: Overview Low-Stock card lists every product where `stock < 5`; changing a product's stock from 3 → 20 removes it from that card on next render.
- **AC-10 (rule)**: User data table contains at least the user profile created via the public Signup flow (name, email visible).

### Rubric ACs
- **AC-11 (rubric, 0–2, threshold ≥1)**: Styling cohesion — dashboard visually matches the Ajora store identity.
  - `2`: Every card, button, table, badge, and modal uses the correct design tokens (ivory/espresso/gold palette, Playfair/Manrope fonts, same border radii and shadows as store); feels like the same product.
  - `1`: Mostly uses correct tokens but 1–2 components (e.g. modal, table header) use a slightly different shade / font / shadow than the store — visually acceptable but not seamless.
  - `0`: Dashboard uses its own palette or fonts (e.g. plain white, sans-serif defaults) — clearly bolted on.
- **AC-12 (rubric, 0–2, threshold ≥1)**: Chart clarity.
  - `2`: All four charts (revenue line, status donut, top-products bar, category bar) are legible, labelled, coloured with gold/espresso accents, axes readable, and hover tooltips on each data point show exact values.
  - `1`: Charts render and are labelled but one chart is missing a legend/axis or hover tooltips are absent — still understandable at a glance.
  - `0`: Charts are missing, empty, or unreadable (no labels, overlapping text).
- **AC-13 (rubric, 0–2, threshold ≥1)**: Workflow usability for fulfillment.
  - `2`: Advancing an order takes ≤2 clicks from the orders list; status badges are colour-coded consistently across every screen; cancel/advance buttons are disabled/inactive in invalid states with tooltips explaining why.
  - `1`: Advancing an order works but takes ≥3 clicks OR badges have minor colour inconsistencies across screens; still usable.
  - `0`: Fulfillment flow is confusing (wrong labels, no way to see current step without opening detail, or buttons allow invalid transitions that corrupt data).
