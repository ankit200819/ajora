/* ============================================================
   ADMIN — Products + Stock Management (MongoDB Connected)
   ============================================================ */
(function(){
  const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';

  let state = {
    search: '',
    cat: 'all',
    status: 'all',
    lowOnly: false,
    page: 1,
    per: 25,
    sort: 'name_asc',
    modalImages: []
  };

  function $$(id){ return document.getElementById(id); }
  function money(n){ return '₹' + Math.round(n||0).toLocaleString('en-IN'); }
  function cap(s){ return (s||'').charAt(0).toUpperCase() + (s||'').slice(1); }
  const escHtml = window.escHtml || function(v){
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  function getAuthHeaders(isJson = true){
    if(typeof window.getAdminAuthHeaders === 'function'){
      return window.getAdminAuthHeaders(isJson);
    }
    const token = (typeof window.getAdminToken === 'function' ? window.getAdminToken() : localStorage.getItem('ajora_admin_jwt')) || '';
    const headers = {};
    if(isJson) headers['Content-Type'] = 'application/json';
    if(token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  }

  function stockBadgeClass(n, status){
    if(status === 'Inactive') return 'out';
    if(n <= 0 || status === 'out_of_stock') return 'out';
    if(n < 5)  return 'low';
    if(n < 20) return 'med';
    return 'ok';
  }

  function stockBadgeText(n, status){
    if(status === 'Inactive') return 'Inactive';
    if(n <= 0 || status === 'out_of_stock') return 'Out of Stock';
    if(n < 5)  return 'Low · ' + n + ' left';
    if(n < 20) return 'Medium · ' + n;
    return 'In Stock · ' + n;
  }

  async function syncProductsFromBackend(){
    try {
      const res = await fetch(`${API_BASE_URL}/admin/products?limit=200`, {
        headers: getAuthHeaders()
      });
      if(res.ok){
        const data = await res.json();
        if(data.products && Array.isArray(data.products)){
          if(window.STORE){
            STORE.products = data.products.map(p => ({
              id: p.productId || p._id,
              mongoId: p._id,
              name: p.name,
              cat: p.category,
              brand: p.brand || 'Ajora Collection',
              price: p.price,
              discountPrice: p.discountPrice || 0,
              stock: p.stock,
              image: (p.images && p.images[0]) || 'images/1.png',
              images: p.images || [],
              sizes: p.sizes || ['Free Size'],
              colors: p.colors || ['Gold'],
              sku: p.sku || '',
              rating: p.rating || 4.8,
              reviewCount: p.reviewCount || 0,
              status: p.status || 'Active',
              badge: p.badge || null,
              jewel: p.jewel || 'necklace',
              desc: p.description || '',
              has3D: Boolean(p.has3D)
            }));
            if(typeof saveStore === 'function') saveStore();
            if(typeof syncWindowGlobals === 'function') syncWindowGlobals();
          }
          renderAdminProductsTable();
        }
      }
    } catch(err){
      console.warn('Backend offline, using cached products:', err);
    }
  }

  function filteredList(){
    const prods = (window.STORE ? (STORE.products||[]) : []).slice();
    const q = state.search.trim().toLowerCase();
    return prods.filter(p => {
      if(state.lowOnly && (p.stock||0) >= 5) return false;
      if(state.cat !== 'all' && p.cat !== state.cat) return false;
      if(state.status !== 'all' && p.status !== state.status) return false;
      if(q){
        const hay = [p.id, p.name, p.desc, p.sku, p.jewel, p.brand].join(' ').toLowerCase();
        if(hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort((a,b)=>{
      switch(state.sort){
        case 'price_asc':  return a.price-b.price;
        case 'price_desc': return b.price-a.price;
        case 'stock_asc':  return (a.stock||0)-(b.stock||0);
        case 'stock_desc': return (b.stock||0)-(a.stock||0);
        case 'name_desc':  return (b.name||'').localeCompare(a.name||'');
        case 'name_asc':
        default: return (a.name||'').localeCompare(b.name||'');
      }
    });
  }

  function paginationHtml(total, onChangeJs){
    const pages = Math.max(1, Math.ceil(total/state.per));
    state.page = Math.max(1, Math.min(pages, state.page));
    const start = (state.page-1)*state.per;
    const end = Math.min(total, start+state.per);
    let pagesHtml = '';
    const minP = Math.max(1, state.page-2);
    const maxP = Math.min(pages, state.page+2);
    for(let i=minP;i<=maxP;i++){
      pagesHtml += `<button class="pg-btn ${i===state.page?'active':''}" onclick="${onChangeJs}(${i})">${i}</button>`;
    }
    return `<div class="admin-pagination">
      <span class="pg-result">Showing ${total ? start+1 : 0}–${end} of ${total}</span>
      <div class="pg-page-row">
        <button class="pg-btn" ${state.page<=1?'disabled':''} onclick="${onChangeJs}(${Math.max(1,state.page-1)})">‹</button>
        ${pagesHtml}
        <button class="pg-btn" ${state.page>=pages?'disabled':''} onclick="${onChangeJs}(${Math.min(pages,state.page+1)})">›</button>
        <select class="pg-per" onchange="window._pProdPer(this.value)">
          <option value="25" ${state.per===25?'selected':''}>25 / page</option>
          <option value="50" ${state.per===50?'selected':''}>50 / page</option>
          <option value="100" ${state.per===100?'selected':''}>100 / page</option>
        </select>
      </div>
    </div>`;
  }

  function renderAdminProducts(){
    const c = $$('admin-products');
    if(!c) return;
    const cats = window.CATEGORIES || [];
    syncProductsFromBackend();
    c.innerHTML = `
      <div class="admin-page-head">
        <div>
          <div class="admin-page-eyebrow">CATALOG & INVENTORY</div>
          <h2 class="admin-page-title">Products</h2>
        </div>
        <div class="admin-head-actions">
          <button class="btn btn--dark" onclick="window._restockAllProd()">↻ Restock All Low</button>
          <button class="btn btn--gold" onclick="showProductModal()">+ Add Product</button>
        </div>
      </div>
      <div class="admin-toolbar">
        <div class="admin-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.2" y2="16.2"/></svg>
          <input placeholder="Search products by name, SKU, ID, material…" value="${escHtml(state.search)}" oninput="window._pSearch(this.value)">
        </div>
        <select class="admin-select" onchange="window._pCat(this.value)">
          <option value="all">All Categories</option>
          ${cats.map(cat=>`<option value="${cat.id}" ${state.cat===cat.id?'selected':''}>${cap(cat.name)}</option>`).join('')}
        </select>
        <select class="admin-select" onchange="window._pSort(this.value)">
          <option value="name_asc" ${state.sort==='name_asc'?'selected':''}>Sort: Name A→Z</option>
          <option value="name_desc" ${state.sort==='name_desc'?'selected':''}>Sort: Name Z→A</option>
          <option value="price_asc" ${state.sort==='price_asc'?'selected':''}>Sort: Price Low→High</option>
          <option value="price_desc" ${state.sort==='price_desc'?'selected':''}>Sort: Price High→Low</option>
          <option value="stock_asc" ${state.sort==='stock_asc'?'selected':''}>Sort: Stock Low→High</option>
          <option value="stock_desc" ${state.sort==='stock_desc'?'selected':''}>Sort: Stock High→Low</option>
        </select>
        <label class="admin-toggle">
          <input type="checkbox" ${state.lowOnly?'checked':''} onchange="window._pLow(this.checked)">
          <span>⚠ Low stock only</span>
        </label>
      </div>
      <div id="adminProductsTable"></div>
    `;
    renderAdminProductsTable();
  }

  function renderAdminProductsTable(){
    const wrap = $$('adminProductsTable');
    if(!wrap) return;
    const list = filteredList();
    const total = list.length;
    const start = (state.page-1)*state.per;
    const pageList = list.slice(start, start+state.per);

    const rows = pageList.map(p => {
      const sbc = stockBadgeClass(p.stock, p.status);
      const sbt = stockBadgeText(p.stock, p.status);
      const discountTxt = p.discountPrice > 0 ? `<div style="font-size:0.78rem;color:var(--gold-deep);font-weight:600;">MRP: ${money(p.price)} (Sale: ${money(p.discountPrice)})</div>` : '';
      const displayPrice = p.discountPrice > 0 ? p.discountPrice : p.price;

      const encId = encodeURIComponent(p.id);
      return `<tr>
        <td style="width:64px;">
          <img src="${escHtml(p.image || 'images/1.png')}" class="thumb" alt="${escHtml(p.name)}" style="width:48px;height:48px;object-fit:cover;border-radius:4px;border:1px solid var(--line);">
        </td>
        <td>
          <div class="mono strong">${escHtml(p.id)}</div>
          <div class="mono small" style="color:var(--stone);">${escHtml(p.sku || 'NO-SKU')}</div>
        </td>
        <td>
          <div class="pname strong">${escHtml(p.name)}</div>
          <div class="psub">${escHtml(cap(p.cat||''))} · ${escHtml(p.brand || 'Ajora')} · <span style="color:var(--gold-deep);">${escHtml((p.sizes||[]).join(', '))}</span></div>
        </td>
        <td>
          <span class="strong">${money(displayPrice)}</span>
          ${discountTxt}
        </td>
        <td>
          <div class="stock-pill ${sbc}">${escHtml(sbt)}</div>
          <div class="stock-ctrls" style="margin-top:4px;">
            <button class="s-btn" onclick="window._pAdj(decodeURIComponent('${encId}'), -1, event)" title="Decrease stock">-</button>
            <span class="s-val mono">${Number(p.stock)||0}</span>
            <button class="s-btn" onclick="window._pAdj(decodeURIComponent('${encId}'), 1, event)" title="Increase stock">+</button>
          </div>
        </td>
        <td>${p.badge ? `<span class="badge badge--${escHtml(String(p.badge).toLowerCase())}">${escHtml(p.badge)}</span>` : '<span class="mono small">—</span>'}</td>
        <td class="row-actions">
          <button class="btn btn--small btn--gold" onclick="showProductModal(decodeURIComponent('${encId}'))">Edit</button>
          <button class="btn btn--small btn-outline-warn" onclick="window._pDel(decodeURIComponent('${encId}'))">Delete</button>
        </td>
      </tr>`;
    }).join('');

    wrap.innerHTML = `<div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr>
          <th style="width:64px;">Image</th>
          <th>ID / SKU</th>
          <th>Name & Category</th>
          <th>Price</th>
          <th style="width:180px;">Stock Control</th>
          <th>Badge</th>
          <th style="width:160px;">Actions</th>
        </tr></thead>
        <tbody>
          ${rows || `<tr><td colspan="7"><div class="empty-state compact"><p>No products match your filters.</p></div></td></tr>`}
        </tbody>
      </table>
    </div>
    ${paginationHtml(total, 'window._pPage')}`;
  }

  window._pSearch = function(v){ state.search = v||''; state.page = 1; renderAdminProductsTable(); };
  window._pCat    = function(v){ state.cat = v||'all'; state.page = 1; renderAdminProductsTable(); };
  window._pSort   = function(v){ state.sort = v||'name_asc'; state.page = 1; renderAdminProductsTable(); };
  window._pLow    = function(checked){ state.lowOnly = !!checked; state.page = 1; renderAdminProductsTable(); };
  window._pPage   = function(n){ state.page = Number(n)||1; renderAdminProductsTable(); };
  window._pProdPer= function(v){ state.per = Number(v)||25; state.page = 1; renderAdminProductsTable(); };

  window._pAdj = async function(id, delta, e){
    const amount = (e && e.shiftKey) ? delta*5 : delta;
    const p = (window.STORE ? (STORE.products||[]).find(x=>x.id===id) : null);
    if(!p) return;
    const newStock = Math.max(0, (p.stock||0) + amount);
    p.stock = newStock;
    if(newStock === 0 && p.status !== 'Inactive') p.status = 'out_of_stock';
    else if(newStock > 0 && p.status === 'out_of_stock') p.status = 'Active';

    if(typeof saveStore === 'function') saveStore();
    if(typeof syncWindowGlobals === 'function') syncWindowGlobals();
    renderAdminProductsTable();

    try {
      await fetch(`${API_BASE_URL}/admin/products/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ stock: newStock })
      });
    } catch(err){}
  };

  window._pDel = async function(id){
    const p = (window.STORE ? (STORE.products||[]).find(x=>x.id===id) : null);
    if(!confirm(`Delete "${p ? p.name : 'this product'}"? This cannot be undone.`)) return;

    if(window.STORE && STORE.products){
      STORE.products = STORE.products.filter(x => x.id !== id);
      if(typeof saveStore === 'function') saveStore();
      if(typeof syncWindowGlobals === 'function') syncWindowGlobals();
    }
    renderAdminProductsTable();

    try {
      const res = await fetch(`${API_BASE_URL}/admin/products/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      if(res.ok){
        toast && toast('Product deleted successfully from MongoDB.');
      }
    } catch(err){
      toast && toast('Product removed locally.');
    }
    if(typeof renderAdminOverview === 'function' && isOverviewActive()) renderAdminOverview();
  };

  window._restockAllProd = async function(){
    let count = 0;
    const prods = (window.STORE ? (STORE.products||[]) : []);
    for(const p of prods){
      if((p.stock||0) < 5){
        p.stock = 25;
        p.status = 'Active';
        count++;
        try {
          fetch(`${API_BASE_URL}/admin/products/${p.id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ stock: 25, status: 'Active' })
          });
        } catch(e){}
      }
    }
    if(count > 0){
      if(typeof saveStore === 'function') saveStore();
      if(typeof syncWindowGlobals === 'function') syncWindowGlobals();
    }
    renderAdminProductsTable();
    if(count > 0) toast && toast(`Restocked ${count} low-stock products to 25.`);
    else toast && toast('No products below low-stock threshold.');
  };

  function isOverviewActive(){
    const el = document.getElementById('admin-overview');
    return el && el.style.display !== 'none';
  }

  /* ---------- Product Modal (Add / Edit) ---------- */
  function showProductModal(productId){
    const editing = !!productId;
    const p = editing ? ((window.STORE ? (STORE.products||[]).find(x=>x.id===productId) : null) || {}) : {};
    const cats = window.CATEGORIES || [
      {id:'necklaces', name:'Necklaces'},
      {id:'earrings', name:'Earrings'},
      {id:'bangles', name:'Bangles'},
      {id:'rings', name:'Rings'},
      {id:'bracelets', name:'Bracelets'}
    ];
    const jewelTypes = ['necklace','earrings','bangle','ring','bracelet'];
    const badgeOpts = [['None',null],['New','New'],['Bestseller','Bestseller'],['Trending','Trending']];
    const statusOpts = [['Active (Live)','Active'],['Inactive (Draft)','Inactive'],['Out of Stock','out_of_stock']];

    state.modalImages = p.images && p.images.length > 0 ? [...p.images] : [(p.image || 'images/1.png')];

    const encProdId = encodeURIComponent(productId || '');
    const html = `
      <div class="admin-modal-head">
        <div>
          <span class="eyebrow" style="color:var(--gold-deep);">${editing ? 'EDIT PRODUCT' : 'NEW PRODUCT'}</span>
          <h3 style="margin:0.2rem 0;">${editing ? `Edit: ${escHtml(p.name)}` : 'Add New Product to Catalog'}</h3>
        </div>
        ${editing ? `<span class="mono small" style="background:var(--ivory-2);padding:4px 8px;border-radius:4px;border:1px solid var(--line);">${escHtml(p.id)}</span>` : ''}
      </div>

      <form class="admin-form" onsubmit="window._pSubmit(event,decodeURIComponent('${encProdId}'))">
        <div class="admin-form-grid" style="grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
          
          <div class="form-field af-wide" style="grid-column: 1 / -1;">
            <label>Product Name *</label>
            <input id="pfName" type="text" required placeholder="e.g. Royal Kundan Choker Necklace Set" value="${escHtml(p.name||'')}">
          </div>

          <div class="form-field">
            <label>Category *</label>
            <select id="pfCat" required>
              ${cats.map(c => `<option value="${escHtml(c.id)}" ${p.cat===c.id?'selected':''}>${escHtml(cap(c.name))}</option>`).join('')}
            </select>
          </div>

          <div class="form-field">
            <label>SKU (Stock Keeping Unit)</label>
            <input id="pfSku" type="text" placeholder="e.g. AJR-NCK-101 (Auto-generated if blank)" value="${escHtml(p.sku||'')}">
          </div>

          <div class="form-field">
            <label>Regular Price (₹) *</label>
            <input id="pfPrice" type="number" min="0" step="1" required placeholder="2499" value="${p.price||''}">
          </div>

          <div class="form-field">
            <label>Discount / Sale Price (₹)</label>
            <input id="pfDiscount" type="number" min="0" step="1" placeholder="Optional sale price" value="${p.discountPrice||''}">
          </div>

          <div class="form-field">
            <label>Stock Count *</label>
            <input id="pfStock" type="number" min="0" step="1" required placeholder="25" value="${typeof p.stock==='number'?p.stock:25}">
          </div>

          <div class="form-field">
            <label>Status</label>
            <select id="pfStatus">
              ${statusOpts.map(([l,v]) => `<option value="${v}" ${p.status===v?'selected':''}>${l}</option>`).join('')}
            </select>
          </div>

          <div class="form-field">
            <label>Brand</label>
            <input id="pfBrand" type="text" placeholder="Ajora Collection" value="${escHtml(p.brand||'Ajora Collection')}">
          </div>

          <div class="form-field">
            <label>Badge / Tag</label>
            <select id="pfBadge">
              ${badgeOpts.map(([l,v]) => `<option value="${v||''}" ${p.badge===v?'selected':''}>${l}</option>`).join('')}
            </select>
          </div>

          <div class="form-field">
            <label>Sizes (Comma-separated)</label>
            <input id="pfSizes" type="text" placeholder="Free Size, 2.4, 2.6, 2.8, S, M, L" value="${escHtml((p.sizes||['Free Size']).join(', '))}">
          </div>

          <div class="form-field">
            <label>Colors / Polish (Comma-separated)</label>
            <input id="pfColors" type="text" placeholder="Gold, Rose Gold, Silver, Antique Gold" value="${escHtml((p.colors||['Gold']).join(', '))}">
          </div>

          <div class="form-field af-wide" style="grid-column: 1 / -1;">
            <label>Description</label>
            <textarea id="pfDesc" rows="3" placeholder="Handcrafted with 22k gold polish and radiant stones...">${escHtml(p.desc||'')}</textarea>
          </div>

          <!-- Product Images Section -->
          <div class="form-field af-wide" style="grid-column: 1 / -1; background:var(--ivory-2); padding:1rem; border-radius:6px; border:1px solid var(--line);">
            <label style="display:flex; justify-content:space-between; align-items:center;">
              <span>Product Images</span>
              <span class="mono small" style="color:var(--stone);">Multi-image supported</span>
            </label>
            
            <div style="display:flex; gap:0.5rem; margin-top:0.5rem; flex-wrap:wrap;">
              <input id="pfImageUrl" type="text" placeholder="Enter image URL (e.g. images/1.png or https://...)" style="flex:1; min-width:240px;">
              <button class="btn btn--outline btn--small" type="button" onclick="window._pAddImageUrl()">+ Add URL</button>
              <label class="btn btn--dark btn--small" style="cursor:pointer; margin:0;">
                📁 Upload File
                <input type="file" id="pfImageFile" accept="image/*" multiple style="display:none;" onchange="window._pUploadFiles(event)">
              </label>
            </div>

            <div id="pfImagePreviews" style="display:flex; gap:0.6rem; margin-top:0.8rem; flex-wrap:wrap;">
              ${renderImagePreviewsHtml()}
            </div>
          </div>

        </div>

        <div class="admin-modal-actions" style="margin-top:1.5rem; display:flex; justify-content:flex-end; gap:0.8rem;">
          <button class="btn btn--outline" type="button" onclick="closeAdminModal()">Cancel</button>
          <button class="btn btn--gold" type="submit" id="pfSubmitBtn">${editing ? 'Save Changes' : 'Create Product'}</button>
        </div>
      </form>
    `;
    openAdminModalWide(html);
  }

  function renderImagePreviewsHtml(){
    if(!state.modalImages || state.modalImages.length === 0){
      return '<span class="small" style="color:var(--stone);">No images added yet.</span>';
    }
    return state.modalImages.map((src, idx) => `
      <div style="position:relative; width:64px; height:64px; border:1px solid var(--line); border-radius:4px; overflow:hidden; background:#fff;">
        <img src="${escHtml(src)}" style="width:100%; height:100%; object-fit:cover;">
        <button type="button" onclick="window._pRemoveImg(${idx})" style="position:absolute; top:2px; right:2px; background:rgba(0,0,0,0.7); color:#fff; border:none; border-radius:50%; width:18px; height:18px; font-size:12px; cursor:pointer; line-height:1; display:flex; align-items:center; justify-content:center;">&times;</button>
        ${idx === 0 ? '<span style="position:absolute; bottom:0; left:0; right:0; background:var(--gold-deep); color:#fff; font-size:9px; text-align:center;">Main</span>' : ''}
      </div>
    `).join('');
  }

  window._pAddImageUrl = function(){
    const inp = $$('pfImageUrl');
    if(!inp || !inp.value.trim()) return;
    state.modalImages.push(inp.value.trim());
    inp.value = '';
    const previewContainer = $$('pfImagePreviews');
    if(previewContainer) previewContainer.innerHTML = renderImagePreviewsHtml();
  };

  window._pRemoveImg = function(idx){
    state.modalImages.splice(idx, 1);
    const previewContainer = $$('pfImagePreviews');
    if(previewContainer) previewContainer.innerHTML = renderImagePreviewsHtml();
  };

  window._pUploadFiles = async function(e){
    const files = e.target.files;
    if(!files || files.length === 0) return;

    // Check admin authentication
    const token = (typeof window.getAdminToken === 'function' ? window.getAdminToken() : localStorage.getItem('ajora_admin_jwt')) || '';
    const isAdmin = token || (window.STORE && window.STORE.adminSession) || (document.getElementById('adminLayout') && document.getElementById('adminLayout').style.display !== 'none');

    if(!isAdmin){
      toast && toast('⚠️ Not logged in. Please log in again to upload images.');
      return;
    }

    const readLocalFiles = () => {
      let count = 0;
      for(let i = 0; i < files.length; i++){
        const reader = new FileReader();
        reader.onload = (ev) => {
          if(ev.target && ev.target.result){
            state.modalImages.push(ev.target.result);
          }
          count++;
          if(count === files.length){
            const previewContainer = $$('pfImagePreviews');
            if(previewContainer) previewContainer.innerHTML = renderImagePreviewsHtml();
            toast && toast('✓ Image(s) added successfully!');
          }
        };
        reader.onerror = () => {
          count++;
          if(count === files.length){
            const previewContainer = $$('pfImagePreviews');
            if(previewContainer) previewContainer.innerHTML = renderImagePreviewsHtml();
          }
        };
        reader.readAsDataURL(files[i]);
      }
    };

    // If online with a verified backend JWT, attempt remote upload
    if(token && !token.endsWith('.local')){
      const fd = new FormData();
      for(let i=0; i<files.length; i++){
        fd.append('images', files[i]);
      }

      try {
        toast && toast('Uploading image(s)...');
        const res = await fetch(`${API_BASE_URL}/upload`, {
          method: 'POST',
          headers: getAuthHeaders(false),
          body: fd
        });

        if(res.ok){
          const data = await res.json();
          if(data.urls && Array.isArray(data.urls)){
            data.urls.forEach(u => state.modalImages.push(u));
            const previewContainer = $$('pfImagePreviews');
            if(previewContainer) previewContainer.innerHTML = renderImagePreviewsHtml();
            toast && toast('Image(s) uploaded successfully!');
            e.target.value = '';
            return;
          }
        }
      } catch(err){
        console.warn('Backend upload unavailable, using local image data:', err);
      }
    }

    // Direct fallback for local / offline mode
    readLocalFiles();
    e.target.value = '';
  };

  window._pSubmit = async function(e, productId){
    e.preventDefault();
    const btn = $$('pfSubmitBtn');
    if(btn){
      btn.disabled = true;
      btn.textContent = 'Saving...';
    }

    const name = $$('pfName').value.trim();
    const cat = $$('pfCat').value;
    const sku = $$('pfSku').value.trim();
    const price = Number($$('pfPrice').value);
    const discountPrice = Number($$('pfDiscount').value) || 0;
    const stock = Number($$('pfStock').value);
    const status = $$('pfStatus').value;
    const brand = $$('pfBrand').value.trim();
    const badge = $$('pfBadge').value || null;
    const desc = $$('pfDesc').value.trim();

    const sizesStr = $$('pfSizes').value;
    const sizes = sizesStr.split(',').map(s => s.trim()).filter(Boolean);

    const colorsStr = $$('pfColors').value;
    const colors = colorsStr.split(',').map(c => c.trim()).filter(Boolean);

    const images = state.modalImages.length > 0 ? state.modalImages : ['images/1.png'];

    const payload = {
      name,
      category: cat,
      sku: sku || undefined,
      price,
      discountPrice,
      stock,
      status,
      brand,
      badge,
      description: desc,
      sizes: sizes.length > 0 ? sizes : ['Free Size'],
      colors: colors.length > 0 ? colors : ['Gold'],
      images,
      jewel: cat.replace(/s$/, '')
    };

    const saveLocally = () => {
      const localProduct = {
        name,
        cat,
        sku: sku || ('AJR-' + cat.toUpperCase().slice(0,3) + '-' + Math.floor(100 + Math.random()*900)),
        price,
        discountPrice,
        stock,
        status,
        brand,
        badge,
        desc,
        sizes: sizes.length > 0 ? sizes : ['Free Size'],
        colors: colors.length > 0 ? colors : ['Gold'],
        image: images[0] || 'images/1.png',
        images
      };
      if(productId && typeof editProduct === 'function'){
        editProduct(productId, localProduct);
      } else if(typeof addProduct === 'function'){
        addProduct(localProduct);
      }
    };

    const token = (typeof window.getAdminToken === 'function' ? window.getAdminToken() : localStorage.getItem('ajora_admin_jwt')) || '';

    try {
      if(!token || token.endsWith('.local')){
        saveLocally();
        toast && toast(productId ? '✓ Product updated successfully!' : '✓ Product created successfully!');
        closeAdminModal();
        renderAdminProductsTable();
        return;
      }

      let res;
      if(productId){
        res = await fetch(`${API_BASE_URL}/admin/products/${productId}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`${API_BASE_URL}/admin/products`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });
      }

      if(res.ok){
        toast && toast(productId ? 'Product updated in MongoDB!' : 'Product created in MongoDB!');
        closeAdminModal();
        await syncProductsFromBackend();
      } else {
        saveLocally();
        toast && toast(productId ? 'Product updated locally.' : 'Product created locally.');
        closeAdminModal();
        renderAdminProductsTable();
      }
    } catch(err){
      console.warn('Backend offline, saving to local catalog:', err);
      saveLocally();
      toast && toast(productId ? 'Product updated locally.' : 'Product created locally.');
      closeAdminModal();
      renderAdminProductsTable();
    } finally {
      if(btn){
        btn.disabled = false;
        btn.textContent = productId ? 'Save Changes' : 'Create Product';
      }
    }
  };

  Object.assign(window, {
    renderAdminProducts,
    showProductModal
  });
})();
