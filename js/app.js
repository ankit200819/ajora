const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => '₹' + Number(n).toLocaleString('en-IN');
const load = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

let cart = load('ga_cart');   // [{id, qty}] only; prices always come from the server
let wish = load('ga_wish');   // [id]
const catalog = {};           // id -> product, filled from API responses

const api = async (path, opts = {}) => {
  const res = await fetch('/api' + path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts });
  if (!res.ok) throw new Error(res.status);
  return res.json();
};

/* ---- DEMO FALLBACK: used only when /api is unreachable so the layout can be previewed. Delete once the backend is live. ---- */
const DEMO = (() => {
  const c = [['Hamper', 'The perfect gifting bundle.', '🎁'], ['Rings', 'Small piece. Big energy.', '💍'], ['Bracelets', 'Wrist candy.', '✨'], ['Earrings', 'Little details. Big difference.', '👂'], ['Fragrances', 'Wear your mood.', '🌸']];
  const p = [['Classic pendant necklace', 1299, 1999, 4.6, 124, 'BESTSELLER', '📿'], ['Minimal watch', 2499, 3499, 4.5, 89, 'NEW', '⌚'], ['Retro sunglasses', 1499, 2499, 4.4, 203, 'SALE', '🕶️'], ['Everyday tote bag', 2999, 4499, 4.7, 67, '', '👜'], ['Layered necklace', 1799, 2499, 4.5, 56, '', '📿'], ['Statement ring', 999, 1499, 4.6, 98, 'BESTSELLER', '💍'], ['Pearl drop earrings', 899, 1399, 4.3, 41, 'NEW', '✨'], ['Gold-tone bracelet', 1199, 1699, 4.5, 72, 'NEW', '✨'], ['Cat-eye shades', 1399, 1999, 4.4, 38, 'NEW', '🕶️'], ['Gift set: ring + box', 1599, 2299, 4.8, 24, 'LIMITED', '🎁']];
  const items = p.map(([name, price, mrp, rating, reviews, badge, glyph], i) => ({ _id: 'd' + i, slug: 'd' + i, name, price, mrp, rating, reviews, badge, glyph, stock: 9 }));
  return {
    settings: {},
    categories: { items: c.map(([name, blurb, glyph]) => ({ slug: name.toLowerCase().replace(/\W+/g, '-'), name, blurb, glyph })) },
    best: { items: items.slice(0, 6) }, fresh: { items: items.slice(6).concat(items.slice(0, 2)) }, all: items
  };
})();
const demoQuote = () => {
  const lines = cart.filter(i => catalog[i.id]).map(i => ({ productId: i.id, name: catalog[i.id].name, image: catalog[i.id].image, glyph: catalog[i.id].glyph, price: catalog[i.id].price, qty: i.qty }));
  const subtotal = lines.reduce((s, l) => s + catalog[l.productId].mrp * l.qty, 0);
  const paid = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const shipping = paid && paid < 999 ? 79 : 0;
  return { lines, subtotal, discount: subtotal - paid, gst: Math.round(paid * 18 / 118), shipping, total: paid + shipping };
};
/* ---- end demo ---- */

const TINTS = [['#E9DDC4', '#F6EFE0'], ['#BBD6E2', '#E2EEF3'], ['#F0DFC2', '#FAF3E4'], ['#CFE0E6', '#EEF4F6']];
const pic = (src, alt, glyph = '✨', i = 0) => src
  ? `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`
  : `<div class="ph" role="img" aria-label="${esc(alt)}" style="--t1:${TINTS[i % 4][0]};--t2:${TINTS[i % 4][1]}">${glyph}</div>`;

const catCard = (c, i) => `<a class="cat${i >= 8 ? ' extra' : ''}" href="/shop?cat=${esc(c.slug)}">
  <div class="im">${pic(c.image, c.name, c.glyph, i)}</div><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p><span>Shop now</span></a>`;

const card = (p, i) => {
  const id = p._id, off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  const liked = wish.includes(id);
  return `<article class="card">
    ${p.badge ? `<span class="badge${p.badge === 'SALE' ? ' sale' : ''}">${esc(p.badge)}</span>` : ''}
    <button class="heart" data-wish="${id}" aria-pressed="${liked}" aria-label="${liked ? 'Remove from' : 'Add to'} wishlist"><svg><use href="#i-heart"/></svg></button>
    <a class="im" href="/product/${esc(p.slug)}">${pic(p.image, p.name, p.glyph, i)}</a>
    <a href="/product/${esc(p.slug)}"><h3>${esc(p.name)}</h3></a>
    <div class="rate"><i>★</i> ${Number(p.rating).toFixed(1)} (${p.reviews})</div>
    <div class="price"><b>${inr(p.price)}</b>${off ? `<s>${inr(p.mrp)}</s><em>${off}% off</em>` : ''}</div>
    <div class="gst">GST included</div>
    <button class="add" data-add="${id}" ${p.stock < 1 ? 'disabled' : ''}>${p.stock < 1 ? 'Sold out' : 'Add to cart <svg><use href="#i-bag"/></svg>'}</button>
  </article>`;
};

const remember = list => list.forEach(p => catalog[p._id] = p);
const fill = (el, list) => { remember(list); el.innerHTML = list.map(card).join(''); };

/* ---- toast, counts ---- */
let toastT;
const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); };
const counts = () => {
  const c = cart.reduce((s, i) => s + i.qty, 0);
  $$('[data-cart-count]').forEach(b => { b.textContent = c; b.hidden = !c; });
  $$('[data-wish-count]').forEach(b => { b.textContent = wish.length; b.hidden = !wish.length; });
};

/* ---- cart & wishlist ---- */
const addToCart = id => {
  const p = catalog[id], line = cart.find(i => i.id === id);
  if (p && (line ? line.qty : 0) + 1 > p.stock) return toast('That is all we have in stock');
  line ? line.qty++ : cart.push({ id, qty: 1 });
  save('ga_cart', cart); counts(); toast('Added to your bag');
};
const setQty = (id, d) => {
  const line = cart.find(i => i.id === id); if (!line) return;
  if (d > 0 && catalog[id] && line.qty + d > catalog[id].stock) return toast('That is all we have in stock');
  line.qty += d; if (line.qty < 1) cart = cart.filter(i => i.id !== id);
  save('ga_cart', cart); counts(); openPanel('cart', true);
};
const toggleWish = id => {
  wish = wish.includes(id) ? wish.filter(w => w !== id) : [...wish, id];
  save('ga_wish', wish); counts();
  $$(`[data-wish="${id}"]`).forEach(b => { const on = wish.includes(id); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? 'Remove from' : 'Add to') + ' wishlist'); });
  if ($('#panel').classList.contains('open') && $('#panelT').textContent === 'Wishlist') openPanel('wish', true);
};

const lineHTML = (l, i) => `<div class="line-item">
  <div class="im">${pic(l.image, l.name, l.glyph, i)}</div>
  <div><h3>${esc(l.name)}</h3><div class="p">${inr(l.price)}</div>
    <div class="qty"><button data-qty="${l.productId}:-1" aria-label="Decrease quantity">−</button><span>${l.qty}</span><button data-qty="${l.productId}:1" aria-label="Increase quantity">+</button></div></div>
  <button class="rm" data-qty="${l.productId}:-99" aria-label="Remove ${esc(l.name)}">×</button></div>`;

async function openPanel(mode, keepOpen) {
  const body = $('#panelBody'), foot = $('#panelFoot');
  $('#panelT').textContent = mode === 'cart' ? 'Your bag' : 'Wishlist';
  if (!keepOpen) show('panel');
  if (mode === 'cart') {
    if (!cart.length) { body.innerHTML = '<div class="empty"><span class="script">nothing here yet</span>Add a piece you love and it will show up here.</div>'; foot.innerHTML = ''; return; }
    let q;
    try { q = await api('/cart/quote', { method: 'POST', body: JSON.stringify({ items: cart.map(i => ({ productId: i.id, qty: i.qty })) }) }); }
    catch { q = demoQuote(); }
    body.innerHTML = q.lines.map(lineHTML).join('');
    foot.innerHTML = `<dl class="sum"><dt>Subtotal</dt><dd>${inr(q.subtotal)}</dd>
      ${q.discount ? `<dt class="save">Discount</dt><dd class="save">−${inr(q.discount)}</dd>` : ''}
      <dt>GST (included)</dt><dd>${inr(q.gst)}</dd><dt>Shipping</dt><dd>${q.shipping ? inr(q.shipping) : 'Free'}</dd>
      <dt class="tot">Total</dt><dd class="tot">${inr(q.total)}</dd></dl><a class="btn solid" href="/checkout">Checkout</a>`;
  } else {
    const missing = wish.filter(id => !catalog[id]);
    if (missing.length) { try { remember((await api('/products?ids=' + missing.join(','))).items); } catch { /* offline: show cached only */ } }
    const list = wish.map(id => catalog[id]).filter(Boolean);
    body.innerHTML = list.length ? list.map((p, i) => `<div class="line-item"><div class="im">${pic(p.image, p.name, p.glyph, i)}</div>
      <div><h3>${esc(p.name)}</h3><div class="p">${inr(p.price)}</div><button class="btn solid" style="min-height:38px;margin-top:6px;padding:0 16px;width:auto" data-add="${p._id}">Add to cart</button></div>
      <button class="rm" data-wish="${p._id}" aria-label="Remove ${esc(p.name)}">×</button></div>`).join('')
      : '<div class="empty"><span class="script">no favourites yet</span>Tap the heart on any product to save it here.</div>';
    foot.innerHTML = '';
  }
}

/* ---- overlays ---- */
const layers = { menu: '#menu', panel: '#panel', search: '#search' };
function show(name) {
  Object.keys(layers).forEach(n => n !== name && hide(n));
  const el = $(layers[name]); el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
  if (name !== 'search') $('#scrim').classList.add('on');
  document.body.style.overflow = 'hidden';
  if (name === 'search') $('#q').focus();
  if (name === 'panel') $('.panel .ib').focus();
}
function hide(name) { const el = $(layers[name]); el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); }
const closeAll = () => { Object.keys(layers).forEach(hide); $('#scrim').classList.remove('on'); document.body.style.overflow = ''; };

/* ---- search (debounced, server-side) ---- */
let st;
$('#q').addEventListener('input', e => {
  clearTimeout(st);
  const q = e.target.value.trim(), out = $('#results');
  if (q.length < 2) { out.innerHTML = '<div class="empty"><span class="script">looking for something?</span>Try a product, SKU or category.</div>'; return; }
  st = setTimeout(async () => {
    let items;
    try { items = (await api('/products?search=' + encodeURIComponent(q) + '&limit=8')).items; }
    catch { items = DEMO.all.filter(p => p.name.toLowerCase().includes(q.toLowerCase())); }
    remember(items);
    out.innerHTML = items.length ? items.map((p, i) => `<a href="/product/${esc(p.slug)}"><div class="im">${pic(p.image, p.name, p.glyph, i)}</div><b>${esc(p.name)}</b><span>${inr(p.price)}</span></a>`).join('')
      : `<div class="empty"><span class="script">no matches</span>Nothing found for “${esc(q)}”. Try rings, watches or bags.</div>`;
  }, 300);
});
$('#searchForm').addEventListener('submit', e => { e.preventDefault(); const q = $('#q').value.trim(); if (q) location.href = '/shop?search=' + encodeURIComponent(q); });

/* ---- global clicks ---- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-open],[data-close],[data-add],[data-wish],[data-qty],#viewMore,#menu a'); if (!t) return;
  if (t.dataset.open === 'menu') return show('menu');
  if (t.dataset.open === 'search') return show('search');
  if (t.dataset.open) return openPanel(t.dataset.open);
  if ('close' in t.dataset || t.matches('#menu a')) return closeAll();
  if (t.dataset.add) { addToCart(t.dataset.add); if ($('#panelT').textContent === 'Wishlist' && $('#panel').classList.contains('open')) toggleWish(t.dataset.add); return; }
  if (t.dataset.wish) return toggleWish(t.dataset.wish);
  if (t.dataset.qty) { const [id, d] = t.dataset.qty.split(':'); return setQty(id, +d); }
  if (t.id === 'viewMore') { const list = $('#catList'), open = list.classList.toggle('open'); t.setAttribute('aria-expanded', open); t.textContent = open ? 'Show less' : 'View more'; if (!open) $('#cats').scrollIntoView(); }
});
document.addEventListener('keydown', e => e.key === 'Escape' && closeAll());

$('#newsForm').addEventListener('submit', async e => {
  e.preventDefault();
  try { await api('/newsletter', { method: 'POST', body: JSON.stringify({ email: $('#nlEmail').value }) }); e.target.reset(); toast('You are on the list'); }
  catch { toast('Could not subscribe. Please try again.'); }
});

/* ---- boot ---- */
const get = (path, demo) => api(path).catch(() => demo);
(async () => {
  counts();
  const [s, cats, best, fresh] = await Promise.all([
    get('/settings/home', DEMO.settings), get('/categories', DEMO.categories),
    get('/products?badge=BESTSELLER&limit=6', DEMO.best), get('/products?sort=newest&limit=6', DEMO.fresh)
  ]);
  if (s.announcement) $('#ann').textContent = s.announcement;
  const h = s.hero || {};
  if (h.script) $('#hScript').textContent = h.script;
  if (h.title) $('#hTitle').textContent = h.title;
  if (h.aside) $('#hAside').textContent = h.aside;
  if (h.text) $('#hText').textContent = h.text;
  if (h.image) $('#hero').style.setProperty('--hero-img', `url("${encodeURI(h.image)}")`);
  [['#hCta1', h.cta1], ['#hCta2', h.cta2]].forEach(([sel, c]) => c && ($(sel).textContent = c.label, $(sel).href = c.href));
  const b = s.banner || {};
  if (b.title) $('#bTitle').textContent = b.title;
  if (b.text) $('#bText').textContent = b.text;

  $('#catList').innerHTML = cats.items.map(catCard).join('');
  $('#viewMore').hidden = cats.items.length <= 8;
  fill($('#bestList'), best.items);
  fill($('#newList'), fresh.items);
  DEMO.all.forEach(p => catalog[p._id] ??= p); // demo only
})();
