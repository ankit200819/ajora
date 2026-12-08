/* ============================================================
   ADMIN — Orders / Fulfillment
   ============================================================ */
(function(){
  const STEPS = window.STEPS || ['Order Placed','Confirmed','Packed','Shipped','Out for Delivery','Delivered'];
  const TABS = [
    {id:'all',       label:'All',           status:null},
    {id:'placed',    label:'Placed',        status:0},
    {id:'confirmed', label:'Confirmed',     status:1},
    {id:'packed',    label:'Packed',        status:2},
    {id:'shipped',   label:'Shipped',       status:3},
    {id:'out',       label:'Out for Del.',  status:4},
    {id:'delivered', label:'Delivered',     status:5},
    {id:'cancelled', label:'Cancelled',     status:-1}
  ];
  let state = {
    tab: 'all',
    search: '',
    page: 1,
    per: 25,
    sort: 'date_desc'
  };
  const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';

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

  async function syncOrdersFromBackend(){
    try {
      const res = await fetch(`${API_BASE_URL}/orders`, {
        headers: getAuthHeaders(false)
      });
      if(res.ok){
        const data = await res.json();
        if(data.orders && Array.isArray(data.orders)){
          const statusMap = {
            'Order Placed': 0,
            'Confirmed': 1,
            'Packed': 2,
            'Shipped': 3,
            'Out for Delivery': 4,
            'Delivered': 5,
            'Cancelled': -1,
            'New Order': 0,
            'Processing': 1
          };
          data.orders.forEach(bo => {
            if(bo.orderId && window.STORE && STORE.orders){
              const sNum = statusMap[bo.status] !== undefined ? statusMap[bo.status] : 0;
              STORE.orders[bo.orderId] = Object.assign(STORE.orders[bo.orderId] || {}, {
                items: bo.products || [],
                total: bo.totalAmount,
                placedOn: bo.createdAt ? new Date(bo.createdAt).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'}) : 'Today',
                status: sNum,
                paymentStatus: bo.paymentStatus || 'Pending',
                razorpayPaymentId: bo.razorpayPaymentId || null,
                customer: {
                  name: bo.customerName,
                  phone: bo.customerPhone,
                  email: bo.customerEmail || '',
                  address: bo.deliveryAddress?.fullAddress || '',
                  pincode: bo.deliveryAddress?.pincode || '',
                  payMethod: bo.paymentMethod
                }
              });
            }
          });
          if(typeof saveStore === 'function') saveStore();
          if(typeof syncWindowGlobals === 'function') syncWindowGlobals();
          renderAdminOrdersTable();
        }
      }
    } catch(e){}
  }

  async function syncStatusToBackend(orderId, numericStatus){
    try {
      const statusRevMap = {
        0: 'Order Placed',
        1: 'Confirmed',
        2: 'Packed',
        3: 'Shipped',
        4: 'Out for Delivery',
        5: 'Delivered',
        '-1': 'Cancelled'
      };
      const statusText = statusRevMap[numericStatus] || 'Order Placed';
      await fetch(`${API_BASE_URL}/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PUT',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ status: statusText })
      });
    } catch(e){}
  }

  function $$(id){ return document.getElementById(id); }
  function money(n){ return '₹' + Math.round(n||0).toLocaleString('en-IN'); }
  const escHtml = window.escHtml || function(v){
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };
  function itemsCount(o){ return (o.items||[]).reduce((s,it)=>s+(it.qty||0),0); }
  function parseD(str){
    if(!str) return new Date(NaN);
    const d = new Date(str);
    if(!isNaN(d)) return d;
    const parts = String(str).replace(/,/g,'').split(/\s+/);
    const months = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
    const mon = months[(parts[1]||'').toLowerCase()] || 0;
    const dy = parseInt(parts[0]||'1')||1;
    const yr = parseInt(parts[2]||String(new Date().getFullYear()))||new Date().getFullYear();
    return new Date(yr, mon, dy);
  }
  function statusClass(s){
    if(s === -1) return 'cancelled';
    if(s === 5) return 'delivered';
    if(s >= 3) return 'shipping';
    if(s >= 1) return 'processing';
    return 'placed';
  }
  function statusLabel(s){
    if(s === -1) return 'Cancelled';
    return STEPS[s] || ('Step ' + s);
  }

  function filteredList(){
    const orders = Object.entries(window.STORE ? (STORE.orders||{}) : {})
      .map(([id, o]) => Object.assign({}, o, {id}));
    const q = state.search.trim().toLowerCase();
    return orders.filter(o => {
      const tabMeta = TABS.find(t => t.id === state.tab);
      if(tabMeta && tabMeta.status !== null && o.status !== tabMeta.status) return false;
      if(q){
        const custName = (o.customer && o.customer.name) || '';
        const hay = [o.id, custName].join(' ').toLowerCase();
        if(hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort((a,b)=>{
      const da = parseD(a.placedOn), db = parseD(b.placedOn);
      switch(state.sort){
        case 'total_asc':  return (a.total||0)-(b.total||0);
        case 'total_desc': return (b.total||0)-(a.total||0);
        case 'date_asc':   return da - db;
        case 'date_desc':
        default: return db - da;
      }
    });
  }

  function countByStatus(s){
    return Object.values(window.STORE ? (STORE.orders||{}) : {}).filter(o => o.status === s).length;
  }

  function renderAdminOrders(){
    const c = $$('admin-orders');
    if(!c) return;
    syncOrdersFromBackend();
    const tabCounts = {
      all: Object.keys(window.STORE ? (STORE.orders||{}) : {}).length,
      placed: countByStatus(0),
      confirmed: countByStatus(1),
      packed: countByStatus(2),
      shipped: countByStatus(3),
      out: countByStatus(4),
      delivered: countByStatus(5),
      cancelled: countByStatus(-1)
    };
    c.innerHTML = `
      <div class="admin-page-head">
        <div>
          <div class="admin-page-eyebrow">FULFILLMENT</div>
          <h2 class="admin-page-title">Orders</h2>
        </div>
        <div class="admin-head-actions">
          <button class="btn btn--outline" onclick="exportCsvOrders()"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export CSV</button>
        </div>
      </div>
      <div class="order-tabs">
        ${TABS.map(t => `<button class="order-tab ${state.tab===t.id?'active':''}" data-tab="${t.id}" onclick="window._oTab('${t.id}')">
          ${t.label}
          <span class="order-tab-count ${t.id==='cancelled'?'c':''}">${tabCounts[t.id]||0}</span>
        </button>`).join('')}
      </div>
      <div class="admin-toolbar">
        <div class="admin-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.2" y2="16.2"/></svg>
          <input placeholder="Search by Order ID or customer name…" value="${escHtml(state.search)}" oninput="window._oSearch(this.value)">
        </div>
        <select class="admin-select" onchange="window._oSort(this.value)">
          <option value="date_desc" ${state.sort==='date_desc'?'selected':''}>Newest First</option>
          <option value="date_asc" ${state.sort==='date_asc'?'selected':''}>Oldest First</option>
          <option value="total_desc" ${state.sort==='total_desc'?'selected':''}>Total: High → Low</option>
          <option value="total_asc" ${state.sort==='total_asc'?'selected':''}>Total: Low → High</option>
        </select>
      </div>
      <div id="adminOrdersTable"></div>
    `;
    renderAdminOrdersTable();
  }

  function renderAdminOrdersTable(){
    const wrap = $$('adminOrdersTable');
    if(!wrap) return;
    const list = filteredList();
    const total = list.length;
    const start = (state.page-1)*state.per;
    const pageList = list.slice(start, start+state.per);
    const rows = pageList.map(o => {
      const cust = o.customer || {};
      const payShort = (cust.payMethod || '—')
        .replace('Cash on Delivery','COD')
        .replace('Credit / Debit Card','Card');
      const paidTag = o.paymentStatus === 'Paid'
        ? ' <span style="color:var(--emerald);font-weight:700;">✓ Paid</span>'
        : '';
      const sc = statusClass(o.status);
      const canAdvance = (o.status >= 0 && o.status < 5);
      const encId = encodeURIComponent(o.id);
      return `<tr>
        <td class="mono strong">${escHtml(o.id)}</td>
        <td>
          <div class="ocust">${escHtml(cust.name || 'Guest')}</div>
          <div class="osub mono">${escHtml(cust.phone || '—')}</div>
        </td>
        <td>${escHtml(o.placedOn || '—')}</td>
        <td>${itemsCount(o)} item${itemsCount(o)===1?'':'s'}</td>
        <td class="strong">${money(o.total)}</td>
        <td><span class="mini-status mini-status-${sc}">${escHtml(statusLabel(o.status))}</span></td>
        <td class="mono small">${escHtml(payShort)}${paidTag}</td>
        <td class="row-actions">
          <button class="btn btn--small btn--outline" onclick="showOrderDetail(decodeURIComponent('${encId}'))">View</button>
          ${canAdvance ? `<button class="btn btn--small btn--gold" onclick="window._oAdvance(decodeURIComponent('${encId}'))">Advance</button>` : ''}
        </td>
      </tr>`;
    }).join('');
    wrap.innerHTML = `<div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr>
          <th>Order ID</th>
          <th>Customer</th>
          <th>Date</th>
          <th>Items</th>
          <th>Total</th>
          <th>Status</th>
          <th>Payment</th>
          <th style="width:200px;">Actions</th>
        </tr></thead>
        <tbody>
          ${rows || `<tr><td colspan="8"><div class="empty-state compact"><p>No orders in this view.</p></div></td></tr>`}
        </tbody>
      </table>
    </div>
    ${paginationHtml(total, 'window._oPage')}`;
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
        <select class="pg-per" onchange="window._oPer(this.value)">
          <option value="25" ${state.per===25?'selected':''}>25 / page</option>
          <option value="50" ${state.per===50?'selected':''}>50 / page</option>
          <option value="100" ${state.per===100?'selected':''}>100 / page</option>
        </select>
      </div>
    </div>`;
  }

  window._oTab = function(tab){ state.tab = tab; state.page = 1; renderAdminOrdersTable(); };
  window._oSearch = function(v){ state.search = v||''; state.page = 1; renderAdminOrdersTable(); };
  window._oSort = function(v){ state.sort = v||'date_desc'; renderAdminOrdersTable(); };
  window._oPage = function(n){ state.page = Number(n)||1; renderAdminOrdersTable(); };
  window._oPer  = function(v){ state.per = Number(v)||25; state.page=1; renderAdminOrdersTable(); };
  window._oAdvance = function(id){
    const o = (STORE.orders||{})[id];
    if(!o) return;
    if(o.status >= 0 && o.status < 5){
      const next = o.status + 1;
      try {
        setOrderStatus(id, next, 'Admin');
        syncStatusToBackend(id, next);
        toast && toast(`${id} → ${statusLabel(next)}`);
      } catch(e){}
    }
    renderAdminOrders();
    if(isOverviewActive() && typeof renderAdminOverview === 'function') renderAdminOverview();
  };

  function isOverviewActive(){
    const el = document.getElementById('admin-overview');
    return el && el.style.display !== 'none';
  }

  function showOrderDetail(orderId){
    const o = (STORE.orders||{})[orderId];
    if(!o){ toast && toast('Order not found.'); return; }
    const cust = o.customer || {};
    const currentS = o.status;
    const canCancel = currentS >= 0 && currentS <= 2;
    const canAdvance = currentS >= 0 && currentS < 5;
    const canMarkDelivered = currentS >= 0 && currentS <= 4;
    const itemsHtml = (o.items||[]).map(it => {
      return `<tr>
        <td>${escHtml(it.name)}</td>
        <td class="center">${Number(it.qty)||0}</td>
        <td class="right mono">${money(it.price)}</td>
        <td class="right strong mono">${money(it.price*it.qty)}</td>
      </tr>`;
    }).join('');
    const stepperHtml = renderStepper(currentS);
    const encId = encodeURIComponent(orderId);
    const html = `
      <div class="admin-modal-head">
        <div>
          <h3>Order <span class="mono">${escHtml(orderId)}</span></h3>
          <p class="admin-modal-sub">${escHtml(o.placedOn || '')} · <span class="mini-status mini-status-${statusClass(currentS)}">${escHtml(statusLabel(currentS))}</span></p>
        </div>
        <div class="order-totals-head">
          <div class="ot-main">${money(o.total)}</div>
          <div class="ot-sub">${itemsCount(o)} item${itemsCount(o)===1?'':'s'}</div>
        </div>
      </div>
      <div class="order-stepper-wrap">${stepperHtml}</div>
      <div class="admin-form-grid">
        <div>
          <h4 class="oh4">Line Items</h4>
          <div class="admin-table-wrap slim">
            <table class="admin-table">
              <thead><tr><th>Product</th><th style="width:80px;" class="center">Qty</th><th style="width:100px;" class="right">Unit</th><th style="width:110px;" class="right">Line Total</th></tr></thead>
              <tbody>${itemsHtml}</tbody>
            </table>
          </div>
          <div class="order-totals">
            <div class="ot-line"><span>Subtotal</span><span class="mono">${money((o.items||[]).reduce((s,it)=>s+it.price*it.qty,0))}</span></div>
            <div class="ot-line"><span>Shipping</span><span class="mono">${(o.total - (o.items||[]).reduce((s,it)=>s+it.price*it.qty,0))===0?'Free':money(o.total - (o.items||[]).reduce((s,it)=>s+it.price*it.qty,0))}</span></div>
            <div class="ot-line total"><span>Total</span><span class="mono strong">${money(o.total)}</span></div>
          </div>
        </div>
        <div>
          <h4 class="oh4">Customer & Shipping</h4>
          <div class="ship-block">
            <div class="ship-row"><label>Name</label><span>${escHtml(cust.name || '—')}</span></div>
            <div class="ship-row"><label>Phone</label><span class="mono">${escHtml(cust.phone || '—')}</span></div>
            <div class="ship-row"><label>Address</label><span>${escHtml(cust.address || '—')}</span></div>
            <div class="ship-row"><label>Pincode</label><span class="mono">${escHtml(cust.pincode || '—')}</span></div>
            <div class="ship-row"><label>Payment</label><span>${escHtml(cust.payMethod || '—')} (${escHtml(o.paymentStatus || 'Pending')})${o.razorpayPaymentId ? ` · <span class="mono small">${escHtml(o.razorpayPaymentId)}</span>` : ''}</span></div>
          </div>
          <h4 class="oh4 mt">Status Actions</h4>
          <div class="order-actions">
            <button class="btn btn--gold" ${canAdvance?'':'disabled'} onclick="window._detailAdvance(decodeURIComponent('${encId}'))">
              Advance → ${canAdvance ? escHtml(statusLabel(currentS+1)) : ''}
            </button>
            <button class="btn btn--dark" ${canMarkDelivered?'':'disabled'} onclick="window._detailDeliver(decodeURIComponent('${encId}'))">✓ Mark as Delivered</button>
            <button class="btn btn-outline-warn" ${canCancel?'':'disabled'} onclick="window._detailCancel(decodeURIComponent('${encId}'))">✕ Cancel Order</button>
          </div>
          <p class="ohint">
            ${currentS === -1 ? 'This order was cancelled — no further actions allowed.' :
              (canCancel ? 'Cancelling at this stage will restore stock.' :
               currentS >= 3 ? 'This order has already shipped — cannot cancel.' :
               'Advance the status as the order moves through fulfillment.')}
          </p>
        </div>
      </div>
    `;
    openAdminModalWide(html);
  }

  function renderStepper(s){
    const cancelled = s === -1;
    const steps = STEPS.map((label, i) => {
      const done = !cancelled && i <= s;
      const cur = !cancelled && i === s;
      return `<div class="stepper-col ${done?'done':''} ${cur?'current':''}">
        <span class="step-dot"></span>
        <span class="step-label">${label}</span>
      </div>`;
    }).join('');
    return `<div class="admin-stepper ${cancelled?'cancelled':''}">
      ${cancelled ? `<div class="cancelled-banner">This order has been cancelled.</div>` : ''}
      <div class="stepper-row">${steps}</div>
    </div>`;
  }

  window._detailAdvance = function(id){
    const o = (STORE.orders||{})[id]; if(!o) return;
    const next = o.status + 1;
    if(next > 5) return;
    try {
      setOrderStatus(id, next, 'Admin');
      syncStatusToBackend(id, next);
      toast && toast(`${id} → ${statusLabel(next)}`);
    } catch(e){}
    showOrderDetail(id); renderAdminOrders();
    if(isOverviewActive() && typeof renderAdminOverview === 'function') renderAdminOverview();
  };
  window._detailDeliver = function(id){
    const o = (STORE.orders||{})[id]; if(!o) return;
    if(o.status < 0 || o.status === 5) return;
    try {
      setOrderStatus(id, 5, 'Admin');
      syncStatusToBackend(id, 5);
      toast && toast(`${id} marked as delivered.`);
    } catch(e){}
    showOrderDetail(id); renderAdminOrders();
    if(isOverviewActive() && typeof renderAdminOverview === 'function') renderAdminOverview();
  };
  window._detailCancel = function(id){
    if(!confirm('Cancel this order? Stock will be restored for each line item.')) return;
    try {
      setOrderStatus(id, -1, 'Admin');
      syncStatusToBackend(id, -1);
      toast && toast(`${id} has been cancelled.`);
    } catch(e){}
    showOrderDetail(id); renderAdminOrders();
    if(isOverviewActive() && typeof renderAdminOverview === 'function') renderAdminOverview();
  };

  function exportCsvOrders(){
    const list = filteredList();
    const rows = [['Order ID','Date','Customer','Phone','Items','Total (₹)','Status','Payment','Address']];
    list.forEach(o => {
      const cust = o.customer || {};
      const items = (o.items||[]).map(it => `${it.name} x${it.qty}`).join('; ');
      rows.push([
        o.id, o.placedOn||'', cust.name||'', cust.phone||'', items,
        Math.round(o.total||0), statusLabel(o.status),
        cust.payMethod||'', ((cust.address||'')+' '+(cust.pincode||'')).trim()
      ]);
    });
    const csv = '\ufeff' + rows.map(r => r.map(c => `"${String(c||'').replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ajora-orders-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    toast && toast('CSV downloaded.');
  }
  window.exportCsvOrders = exportCsvOrders;

  Object.assign(window, { renderAdminOrders, showOrderDetail, syncOrderStatusToBackend: syncStatusToBackend });
})();
