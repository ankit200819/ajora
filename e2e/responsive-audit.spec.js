const path = require('path');
const { test, expect } = require('@playwright/test');
require('dotenv').config({ path: path.join(__dirname, '..', 'backend', '.env') });

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5000';

/**
 * Deep DOM geometry audit:
 * - Horizontal page overflow (scrollWidth > innerWidth)
 * - Viewport zoom-out detection (window.innerWidth > expected viewport width)
 * - Header / announcement / footer clipping
 * - Double hamburger detection
 * - Clipped interactive controls (buttons, inputs, selects, links)
 * - Horizontal text overflow inside buttons/tabs/headings
 * - Overlapping visible elements inside header/nav/forms/modals
 * - Broken visible images
 */
async function auditState(page, label, expectedWidth) {
  return page.evaluate(({ lbl, expW }) => {
    const issues = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // 0. Mobile viewport zoom-out caused by wide element
    if (expW && vw > expW + 2) {
      issues.push(`[${lbl}] Mobile viewport zoomed out from ${expW}px to ${vw}px (caused by wide off-screen element)`);
    }

    // 1. Document horizontal overflow
    const docOverflow = document.documentElement.scrollWidth - vw;
    if (docOverflow > 1) {
      const offenders = [];
      for (const el of document.querySelectorAll('body *')) {
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > vw + 2) {
          const id = el.id ? `#${el.id}` : '';
          const cls = typeof el.className === 'string' && el.className.trim()
            ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
            : '';
          offenders.push(`${el.tagName.toLowerCase()}${id}${cls}(right=${Math.round(r.right)}/${vw})`);
          if (offenders.length >= 4) break;
        }
      }
      issues.push(`[${lbl}] Horizontal overflow +${Math.round(docOverflow)}px: ${offenders.join(', ')}`);
    }

    // 2. Header, announcement & footer clipping
    for (const sel of [
      '.announce-center',
      '.site-header .hamburger',
      '.site-header .logo',
      '.site-header .nav-icons',
      '.site-header .cart-btn',
      '.footer-news-form',
      '.footer-news-form button'
    ]) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.left < -2 || r.right > vw + 2) {
        issues.push(`[${lbl}] "${sel}" clipped off-screen (left=${Math.round(r.left)}, right=${Math.round(r.right)}, vw=${vw})`);
      }
    }

    // 3. Double hamburger check
    const visibleHamburgers = Array.from(document.querySelectorAll('.hamburger, .admin-hamburger')).filter((el) => {
      const st = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return st.display !== 'none' && st.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    });
    if (visibleHamburgers.length > 1) {
      issues.push(`[${lbl}] Double hamburger icon visible (${visibleHamburgers.length})`);
    }

    // 4. Clipped controls & overflowing containers inside active page + open modals
    const roots = [
      document.querySelector('.page.active'),
      document.querySelector('.modal-overlay.open .modal-card, .modal-overlay.open .modal-box'),
      document.querySelector('#adminModal.open .admin-modal-card'),
      document.querySelector('.cart-drawer.open'),
      document.querySelector('#searchOverlay.open .search-box')
    ].filter(Boolean);

    for (const root of roots) {
      const clipped = [];
      for (const el of root.querySelectorAll('button, input, select, textarea, a.btn, .filter-pill, .tab, .auth-tab')) {
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') continue;
        // Skip elements inside closed off-canvas drawers or intentionally horizontally-scrollable wrappers
        let skipEl = false;
        let p = el.parentElement;
        while (p && p !== document.body) {
          if (
            (p.id === 'adminSidebar' && !p.classList.contains('mobile-open') && getComputedStyle(p).position === 'fixed') ||
            (p.id === 'mainNav' && !p.classList.contains('open') && getComputedStyle(p).position === 'fixed')
          ) {
            skipEl = true;
            break;
          }
          const pst = getComputedStyle(p);
          if ((pst.overflowX === 'auto' || pst.overflowX === 'scroll') && p.scrollWidth > p.clientWidth + 2) {
            skipEl = true;
            break;
          }
          p = p.parentElement;
        }
        if (skipEl) continue;

        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > vw + 2 || r.left < -2) {
          const tag = el.tagName.toLowerCase();
          const name = (el.textContent || el.placeholder || el.id || el.className || '').trim().replace(/\s+/g, ' ').slice(0, 22);
          clipped.push(`${tag}("${name}" left=${Math.round(r.left)} right=${Math.round(r.right)}/${vw})`);
          if (clipped.length >= 5) break;
        }
      }
      if (clipped.length) {
        issues.push(`[${lbl}] Clipped controls: ${clipped.join('; ')}`);
      }

      // 5. Tables overflowing parent without horizontal scroll wrapper
      for (const tbl of root.querySelectorAll('table')) {
        const st = getComputedStyle(tbl);
        if (st.display === 'none' || st.visibility === 'hidden') continue;
        const r = tbl.getBoundingClientRect();
        if (r.width === 0) continue;
        if (r.right > vw + 4) {
          const parentSt = tbl.parentElement ? getComputedStyle(tbl.parentElement) : null;
          if (!parentSt || (parentSt.overflowX !== 'auto' && parentSt.overflowX !== 'scroll')) {
            issues.push(`[${lbl}] Table overflows viewport (right=${Math.round(r.right)}/${vw}) without overflow-x scroll`);
          }
        }
      }

      // 6. Broken visible images
      const broken = [];
      for (const img of root.querySelectorAll('img')) {
        const st = getComputedStyle(img);
        if (st.display === 'none' || st.visibility === 'hidden') continue;
        if (img.complete && img.naturalWidth === 0) broken.push(img.getAttribute('src') || 'empty');
      }
      if (broken.length) issues.push(`[${lbl}] Broken images: ${broken.join(', ')}`);
    }

    // 7. Header overlap check (logo vs nav vs icons)
    const logo = document.querySelector('.site-header .logo');
    const nav = document.querySelector('.site-header .main-nav');
    const icons = document.querySelector('.site-header .nav-icons');
    if (logo && icons) {
      const lr = logo.getBoundingClientRect();
      const ir = icons.getBoundingClientRect();
      if (lr.width > 0 && ir.width > 0 && lr.right > ir.left + 1) {
        issues.push(`[${lbl}] Header overlap: .logo(right=${Math.round(lr.right)}) overlaps .nav-icons(left=${Math.round(ir.left)})`);
      }
      if (nav && getComputedStyle(nav).position === 'static') {
        const nr = nav.getBoundingClientRect();
        if (nr.width > 0 && (lr.right > nr.left + 1 || nr.right > ir.left + 1)) {
          issues.push(`[${lbl}] Header overlap: .main-nav(${Math.round(nr.left)}..${Math.round(nr.right)}) collides with logo/icons`);
        }
      }
    }

    // 8. Check open modal fits inside viewport height/width
    const openModal = document.querySelector('.modal-overlay.open .modal-card, #adminModal.open .admin-modal-card');
    if (openModal) {
      const mr = openModal.getBoundingClientRect();
      if (mr.left < -2 || mr.right > vw + 2) {
        issues.push(`[${lbl}] Open modal overflows horizontally (left=${Math.round(mr.left)}, right=${Math.round(mr.right)}, vw=${vw})`);
      }
      if (mr.top < -2) {
        issues.push(`[${lbl}] Open modal clipped above top edge (top=${Math.round(mr.top)})`);
      }
      if (mr.height > vh + 2 && getComputedStyle(openModal).overflowY !== 'auto' && getComputedStyle(openModal).overflowY !== 'scroll') {
        issues.push(`[${lbl}] Open modal taller than viewport (${Math.round(mr.height)}>${vh}) without vertical scroll`);
      }
    }

    return issues;
  }, { lbl: label, expW: expectedWidth });
}

test.describe('Deep Interactive Responsive Audit (All Screens, Buttons, Modals, Lists & Admin)', () => {
  test('Storefront screens, filters, search, product modal, cart & checkout', async ({ page }) => {
    const vp = page.viewportSize();
    const allIssues = [];
    const runtimeErrors = [];
    page.on('pageerror', (err) => runtimeErrors.push(err.message));

    // 1. HOME
    await page.goto('/#home', { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    allIssues.push(...await auditState(page, 'home', vp.width));

    // 2. SEARCH OVERLAY
    await page.click('button[aria-label="Search"]');
    await page.waitForTimeout(250);
    allIssues.push(...await auditState(page, 'search-overlay', vp.width));
    await page.click('button[aria-label="Close search"]');
    await page.waitForTimeout(200);

    // 3. MOBILE NAV DRAWER (<= 760px)
    if (vp.width <= 760) {
      await page.click('.site-header .hamburger');
      await page.waitForTimeout(400);
      const navBox = await page.locator('#mainNav').boundingBox();
      if (!navBox || Math.round(navBox.y) !== 0 || Math.round(navBox.x) !== 0) {
        allIssues.push(`[mobile-nav] Drawer misaligned: ${JSON.stringify(navBox)}`);
      } else if (navBox.height < vp.height - 2) {
        allIssues.push(`[mobile-nav] Drawer height ${Math.round(navBox.height)}px < viewport ${vp.height}px`);
      }
      allIssues.push(...await auditState(page, 'mobile-nav-open', vp.width));
      await page.click('.mobile-nav-close');
      await page.waitForTimeout(350);
    }

    // 4. SHOP + FILTER PILLS + PRODUCT MODAL + ADD TO CART
    await page.goto('/#shop', { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    allIssues.push(...await auditState(page, 'shop', vp.width));

    const filterPills = page.locator('#filterPills button');
    if (await filterPills.count() > 1) {
      await filterPills.nth(1).click();
      await page.waitForTimeout(150);
      allIssues.push(...await auditState(page, 'shop-filtered', vp.width));
      await filterPills.nth(0).click();
      await page.waitForTimeout(150);
    }

    const firstCard = page.locator('#shopGrid .card').first();
    if (await firstCard.count() > 0) {
      await firstCard.click();
      await page.waitForTimeout(300);
      allIssues.push(...await auditState(page, 'product-modal', vp.width));
      const addBtn = page.locator('#productModal .modal-add-btn, #productModal button:has-text("Add to")').first();
      if (await addBtn.count() > 0 && await addBtn.isEnabled()) {
        await addBtn.click();
        await page.waitForTimeout(250);
      }
      const closeModalBtn = page.locator('#productModal .modal-close-btn').first();
      if (await closeModalBtn.isVisible().catch(() => false)) {
        await closeModalBtn.click();
        await page.waitForTimeout(200);
      }
    }

    // 5. CART DRAWER + CHECKOUT
    await page.click('.cart-btn');
    await page.waitForTimeout(400);
    allIssues.push(...await auditState(page, 'cart-drawer', vp.width));
    const checkoutBtn = page.locator('#cartDrawer button:has-text("Checkout"), #cartDrawer button:has-text("Proceed")').first();
    if (await checkoutBtn.count() > 0 && await checkoutBtn.isVisible()) {
      await checkoutBtn.click();
      await page.waitForTimeout(300);
      allIssues.push(...await auditState(page, 'checkout', vp.width));
    } else {
      await page.click('#cartDrawer button[aria-label="Close cart"]').catch(() => {});
    }

    // 6. COLLECTIONS, ABOUT (FAQ), CONTACT, LOGIN (SIGNIN/SIGNUP + EMAIL/MOBILE), TRACK
    for (const id of ['collections', 'about', 'contact', 'track']) {
      await page.goto(`/#${id}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(200);
      allIssues.push(...await auditState(page, id, vp.width));
    }

    // Click first FAQ item on FAQ page
    await page.goto('/#faq', { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    allIssues.push(...await auditState(page, 'faq', vp.width));
    const faqBtn = page.locator('#faqList .faq-q').first();
    if (await faqBtn.count() > 0 && await faqBtn.isVisible()) {
      await faqBtn.click();
      await page.waitForTimeout(150);
      allIssues.push(...await auditState(page, 'faq-open', vp.width));
    }

    // Login tabs & methods
    await page.goto('/#login', { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    allIssues.push(...await auditState(page, 'login-email', vp.width));
    await page.click('#methodMobile');
    await page.waitForTimeout(150);
    allIssues.push(...await auditState(page, 'login-mobile', vp.width));
    await page.click('#tabSignup');
    await page.waitForTimeout(150);
    allIssues.push(...await auditState(page, 'signup', vp.width));

    if (runtimeErrors.length) allIssues.push(`JS pageerrors: ${runtimeErrors.join(' | ')}`);
    expect(allIssues, allIssues.join('\n')).toEqual([]);
  });

  test('Admin login, sidebar, all 5 admin tabs & Add Product modal', async ({ page, request }) => {
    const vp = page.viewportSize();
    const allIssues = [];

    // Authenticate once against local backend if credentials exist in backend/.env
    const email = (process.env.ADMIN_DEFAULT_EMAIL || 'admin@ajoracollection.com').trim();
    const password = (process.env.ADMIN_DEFAULT_PASSWORD || '').trim();
    let token = '';
    if (password) {
      const loginRes = await request.post(`${BASE_URL}/api/admin/auth/login`, {
        data: { email, password }
      });
      if (loginRes.ok()) {
        const body = await loginRes.json();
        token = body.token || '';
      }
    }

    await page.goto('/#admin', { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    allIssues.push(...await auditState(page, 'admin-login', vp.width));

    if (token) {
      await page.evaluate((tok) => {
        localStorage.setItem('ajora_admin_jwt', tok);
        if (typeof adminLogin === 'function') adminLogin('Store Owner');
        if (typeof unlockDashboard === 'function') unlockDashboard();
      }, token);
      await page.waitForTimeout(450);

      // Check mobile admin sidebar opening from single header hamburger
      if (vp.width <= 760) {
        await page.click('.site-header .hamburger');
        await page.waitForTimeout(400);
        const sbBox = await page.locator('#adminSidebar').boundingBox();
        if (!sbBox || Math.round(sbBox.y) !== 0 || Math.round(sbBox.x) !== 0) {
          allIssues.push(`[admin-sidebar] Misaligned: ${JSON.stringify(sbBox)}`);
        } else if (sbBox.height < vp.height - 2) {
          allIssues.push(`[admin-sidebar] Height ${Math.round(sbBox.height)}px < viewport ${vp.height}px`);
        }
        allIssues.push(...await auditState(page, 'admin-sidebar-open', vp.width));
        await page.click('.admin-sidebar-close');
        await page.waitForTimeout(350);
      }

      // Switch through all 5 Admin tabs
      for (const tab of ['overview', 'products', 'orders', 'users', 'logs']) {
        await page.evaluate((t) => switchAdminTab(t), tab);
        await page.waitForTimeout(350);
        allIssues.push(...await auditState(page, `admin-${tab}`, vp.width));
      }

      // Open Add Product modal
      await page.evaluate(() => switchAdminTab('products'));
      await page.waitForTimeout(250);
      const addProdBtn = page.locator('#admin-products button:has-text("Add Product"), #admin-products button:has-text("+ Add")').first();
      if (await addProdBtn.count() > 0 && await addProdBtn.isVisible()) {
        await addProdBtn.click();
        await page.waitForTimeout(300);
        allIssues.push(...await auditState(page, 'admin-add-product-modal', vp.width));
        await page.evaluate(() => closeAdminModal());
      }
    }

    expect(allIssues, allIssues.join('\n')).toEqual([]);
  });
});
