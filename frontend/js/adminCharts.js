/* ============================================================
   ADMIN OVERVIEW — KPI cards + pure SVG charts
   ============================================================ */
(function(){
  let chartResizeTimer = null;
  let overviewVisible = false;
  let cachedKPIs = null;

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

  function validOrders(){
    return Object.values(window.STORE ? (STORE.orders||{}) : {}).filter(o => typeof o === 'object' && o.status !== -1);
  }
  function allOrders(){
    return Object.entries(window.STORE ? (STORE.orders||{}) : {}).map(([id,o])=> Object.assign({}, o, {id}));
  }

  function sumLineItems(order){ return (order.items||[]).reduce((s,it)=>s+it.qty||0, 0); }

  function computeKPIs(){
    const vs = validOrders();
    const now = new Date();
    const days7ago = new Date(now.getTime() - 7*24*3600*1000);
    const days14ago = new Date(now.getTime() - 14*24*3600*1000);
    function parseDate(str){
      if(!str) return new Date(NaN);
      const d = new Date(str);
      if(isNaN(d.getTime())){
        const parts = String(str).replace(/,/g,'').split(/\s+/);
        const months = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
        const mon = months[(parts[1]||'').toLowerCase()] || 0;
        const dy = parseInt(parts[0]||'1')||1;
        const yr = parseInt(parts[2]||String(now.getFullYear()))||now.getFullYear();
        return new Date(yr, mon, dy);
      }
      return d;
    }
    const recent = vs.filter(o => parseDate(o.placedOn) >= days7ago);
    const prior = vs.filter(o => { const d = parseDate(o.placedOn); return d >= days14ago && d < days7ago; });
    const totalRev = vs.reduce((s,o)=>s+(o.total||0), 0);
    const ordersCount = vs.length;
    const avgOV = ordersCount ? (totalRev/ordersCount) : 0;
    const units = vs.reduce((s,o)=>s+sumLineItems(o),0);
    function agg(rows){
      return {
        rev: rows.reduce((s,o)=>s+(o.total||0),0),
        n: rows.length,
        aov: rows.length ? (rows.reduce((s,o)=>s+(o.total||0),0)/rows.length) : 0,
        units: rows.reduce((s,o)=>s+sumLineItems(o),0)
      };
    }
    const r = agg(recent), p = agg(prior);
    function pct(a,b){
      if(!b) return a ? 100 : 0;
      return Math.round(((a-b)/b)*100);
    }
    return {
      totalRev, ordersCount, avgOV, units,
      revDelta: pct(r.rev, p.rev),
      nDelta: pct(r.n, p.n),
      aovDelta: pct(r.aov, p.aov),
      unitsDelta: pct(r.units, p.units),
      parseDate
    };
  }

  function kpiCard(label, main, delta, sub, icon){
    const up = delta >= 0;
    const color = up ? 'var(--emerald)' : 'var(--garnet)';
    const arrow = up ? '▲' : '▼';
    return `<div class="kpi-card">
      <div class="kpi-icon">${icon||'◈'}</div>
      <div class="kpi-label">${label}</div>
      <div class="kpi-main">${main}</div>
      <div class="kpi-foot">
        <span class="kpi-delta" style="color:${color}">${arrow} ${Math.abs(delta)}%</span>
        <span class="kpi-sub">${sub||''}</span>
      </div>
    </div>`;
  }

  function lowStockPanel(){
    const prods = (window.STORE ? (STORE.products||[]) : []).slice();
    const low = prods.filter(p => (p.stock||0) < 5).sort((a,b)=>(a.stock||0)-(b.stock||0));
    const out = prods.filter(p => (p.stock||0) === 0);
    const rows = low.map(p => {
      const visual = p.image ? `<img src="${escHtml(p.image)}" alt="">` : `<span class="jewel-svg-wrap">${(typeof jewel === 'function' ? jewel(p.jewel) : '')}</span>`;
      const outOfStock = (p.stock||0) === 0;
      const encPid = encodeURIComponent(p.id);
      return `<div class="lowstock-row">
        <div class="lowstock-thumb">${visual}</div>
        <div class="lowstock-info">
          <div class="lowstock-name">${escHtml(p.name)}</div>
          <div class="lowstock-cat">${escHtml(capitalizeFirst(p.cat))} · ${money(p.price)}</div>
        </div>
        <div class="lowstock-count">
          <span class="stock-badge stock-${outOfStock?'out':'low'}">${Number(p.stock)||0} left</span>
        </div>
        <button class="btn btn--gold btn--small" onclick="window._restockOne(decodeURIComponent('${encPid}'))">Restock</button>
      </div>`;
    }).join('');
    const empty = !low.length ? `<div class="empty-state compact"><p>✓ All products are well-stocked right now.</p></div>` : '';
    const outCallout = out.length ? `<div class="out-callout">⚠ ${out.length} product${out.length>1?'s':''} completely out of stock.</div>` : '';
    return `${outCallout}<div class="lowstock-rows">${rows}</div>${empty}`;
  }

  function capitalizeFirst(s){ return (s||'').charAt(0).toUpperCase() + (s||'').slice(1); }

  function recentOrdersPanel(parseDateFn){
    const all = allOrders().sort((a,b)=>{
      const da = parseDateFn(a.placedOn) || new Date(0);
      const db = parseDateFn(b.placedOn) || new Date(0);
      return db - da;
    }).slice(0, 8);
    const STEPS = window.STEPS || [];
    return `<div class="admin-mini-table-wrap">
      <table class="admin-mini-table">
        <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th></th></tr></thead>
        <tbody>
          ${all.map(o => {
            const s = o.status;
            const sLabel = s === -1 ? 'Cancelled' : (STEPS[s] || '');
            const sCls = s === -1 ? 'cancelled' : (s === 5 ? 'delivered' : (s >= 3 ? 'shipping' : (s >= 1 ? 'processing' : 'placed')));
            const cust = (o.customer && o.customer.name) || '—';
            const encOid = encodeURIComponent(o.id);
            return `<tr>
              <td class="mono">${escHtml(o.id)}</td>
              <td>${escHtml(cust)}</td>
              <td>${money(o.total)}</td>
              <td><span class="mini-status mini-status-${sCls}">${escHtml(sLabel)}</span></td>
              <td><button class="btn btn--small btn--outline" onclick="window._advanceFromOverview(decodeURIComponent('${encOid}'))">${s === 5 || s === -1 ? 'View' : 'Advance'}</button></td>
            </tr>`;
          }).join('') || `<tr><td colspan="5"><div class="empty-state compact"><p>No orders yet.</p></div></td></tr>`}
        </tbody>
      </table>
    </div>`;
  }

  const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';

  async function syncDashboardStats(){
    try {
      const headers = (typeof window.getAdminAuthHeaders === 'function')
        ? window.getAdminAuthHeaders()
        : { 'Authorization': 'Bearer ' + (localStorage.getItem('ajora_admin_jwt')||'') };

      const res = await fetch(`${API_BASE_URL}/admin/products/dashboard/stats`, { headers });
      if(res.ok){
        const data = await res.json();
        if(data.stats){
          const s = data.stats;
          const kpiGrid = document.querySelector('#admin-overview .kpi-grid');
          if(kpiGrid && s.products && s.orders){
            kpiGrid.innerHTML = `
              ${kpiCard('Total Revenue', money(s.orders.totalRevenue), 12, 'Live MongoDB', '₹')}
              ${kpiCard('Total Orders', (s.orders.total||0).toString(), 0, `${s.orders.pending||0} Pending`, '🛍')}
              ${kpiCard('Total Products', (s.products.total||0).toString(), 0, `${s.products.active||0} Active`, '💎')}
              ${kpiCard('Out of Stock', (s.products.outOfStock||0).toString(), 0, `${s.products.lowStock||0} Low Stock`, '⚠')}
            `;
          }
        }
      }
    } catch(e){}
  }

  function renderAdminOverview(){
    const container = $$('admin-overview');
    if(!container) return;
    overviewVisible = true;
    cachedKPIs = computeKPIs();
    const k = cachedKPIs;
    container.innerHTML = `
      <div class="admin-page-head">
        <div>
          <div class="admin-page-eyebrow">OVERVIEW</div>
          <h2 class="admin-page-title">Dashboard</h2>
        </div>
        <div class="admin-page-meta">
          <span>${new Date().toLocaleDateString('en-IN', {weekday:'long', day:'numeric', month:'long', year:'numeric'})}</span>
        </div>
      </div>
      <div class="kpi-grid">
        ${kpiCard('Total Revenue', money(k.totalRev), k.revDelta, 'vs previous 7 days', '₹')}
        ${kpiCard('Orders Count', k.ordersCount.toLocaleString('en-IN'), k.nDelta, 'vs previous 7 days', '🛍')}
        ${kpiCard('Avg Order Value', money(k.avgOV), k.aovDelta, 'vs previous 7 days', '💎')}
        ${kpiCard('Products Sold', k.units.toLocaleString('en-IN'), k.unitsDelta, 'units in last 7 days', '📦')}
      </div>
      <div class="chart-grid">
        <div class="admin-chart-card span-2">
          <div class="admin-chart-head"><h4>Daily Revenue (last 30 days)</h4><span class="chart-chip">Line · ₹</span></div>
          <div class="admin-chart-body" id="chartRevenueLine"></div>
        </div>
        <div class="admin-chart-card">
          <div class="admin-chart-head"><h4>Orders by Status</h4><span class="chart-chip">Donut</span></div>
          <div class="admin-chart-body" id="chartStatusDonut"></div>
        </div>
        <div class="admin-chart-card">
          <div class="admin-chart-head"><h4>Top 5 Products</h4><span class="chart-chip">Bar · Revenue</span></div>
          <div class="admin-chart-body" id="chartTopProducts"></div>
        </div>
        <div class="admin-chart-card span-2">
          <div class="admin-chart-head"><h4>Revenue per Category</h4><span class="chart-chip">Bar · ₹</span></div>
          <div class="admin-chart-body" id="chartCategoryBar"></div>
        </div>
      </div>
      <div class="overview-bottom">
        <div class="admin-chart-card">
          <div class="admin-chart-head"><h4>⚠ Low Stock Alerts</h4><button class="btn btn--small btn--gold" onclick="window._restockAllLow()">Restock All Low</button></div>
          <div class="admin-chart-body padded">${lowStockPanel()}</div>
        </div>
        <div class="admin-chart-card">
          <div class="admin-chart-head"><h4>Recent Orders</h4><button class="btn btn--small btn--outline" onclick="switchAdminTab('orders')">View all →</button></div>
          <div class="admin-chart-body padded">${recentOrdersPanel(k.parseDate)}</div>
        </div>
      </div>
    `;
    // render charts
    renderRevenueLineChart($$('chartRevenueLine'), 30, k.parseDate);
    renderStatusDonut($$('chartStatusDonut'));
    renderTopProductsBar($$('chartTopProducts'), 5);
    renderCategoryBar($$('chartCategoryBar'), k.parseDate);
    syncDashboardStats();
  }

  /* ---------- Chart: Revenue Line ---------- */
  function renderRevenueLineChart(container, days, parseD){
    if(!container) return;
    const W = container.clientWidth || 600;
    const H = 260;
    const padL = 48, padR = 20, padT = 16, padB = 36;
    const daysN = days || 30;
    const buckets = new Array(daysN).fill(0);
    const today = new Date(); today.setHours(0,0,0,0);
    const start = new Date(today.getTime() - (daysN-1)*24*3600*1000);
    const labels = new Array(daysN).fill('');
    for(let i=0;i<daysN;i++){
      const d = new Date(start.getTime() + i*24*3600*1000);
      labels[i] = d.getDate() + ' ' + d.toLocaleString('en-IN',{month:'short'});
    }
    validOrders().forEach(o => {
      const d = parseD(o.placedOn);
      if(isNaN(d)) return;
      const day0 = new Date(d); day0.setHours(0,0,0,0);
      const diff = Math.round((day0 - start)/(24*3600*1000));
      if(diff >= 0 && diff < daysN){
        buckets[diff] += (o.total||0);
      }
    });
    const maxV = Math.max(1, ...buckets);
    const niceMax = niceCeil(maxV);
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const xStep = innerW / (daysN - 1 || 1);
    const pts = buckets.map((v,i) => {
      const x = padL + i * xStep;
      const y = padT + innerH - (v / niceMax) * innerH;
      return [x,y,v,i];
    });
    const lineD = pts.map((p,i)=>(i===0?'M':'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const areaD = lineD + ' L' + (padL + innerW).toFixed(1) + ' ' + (padT+innerH).toFixed(1) + ' L' + padL.toFixed(1) + ' ' + (padT+innerH).toFixed(1) + ' Z';
    const yTicks = 4;
    let yTickHtml = '';
    for(let t = 0; t <= yTicks; t++){
      const v = Math.round((niceMax/yTicks)*t);
      const y = padT + innerH - (v/niceMax)*innerH;
      yTickHtml += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${(padL+innerW).toFixed(1)}" y2="${y.toFixed(1)}" class="grid-line"/>
        <text x="${padL-8}" y="${(y+4).toFixed(1)}" class="tick-text" text-anchor="end">${formatAxisRupee(v)}</text>`;
    }
    const xLabelEvery = Math.ceil(daysN/6);
    let xLabels = '';
    for(let i=0;i<daysN;i+=xLabelEvery){
      const x = padL + i * xStep;
      xLabels += `<text x="${x.toFixed(1)}" y="${(padT+innerH+22).toFixed(1)}" class="tick-text" text-anchor="middle">${labels[i]}</text>`;
    }
    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="${H}">
        <defs>
          <linearGradient id="revArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stop-color="#B8935A" stop-opacity=".45"/>
            <stop offset="100%" stop-color="#B8935A" stop-opacity="0"/>
          </linearGradient>
        </defs>
        ${yTickHtml}
        <path d="${areaD}" fill="url(#revArea)"/>
        <path d="${lineD}" fill="none" stroke="#B8935A" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
        ${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="#FBF8F3" stroke="#B8935A" stroke-width="2" class="rev-dot" data-idx="${p[3]}" data-v="${p[2]}" data-lab="${labels[p[3]]}"/>`).join('')}
        ${xLabels}
      </svg>
      <div class="chart-tooltip" id="revTip" style="display:none;"></div>
    `;
    const tip = container.querySelector('#revTip');
    container.querySelectorAll('.rev-dot').forEach(dot => {
      dot.addEventListener('mouseenter', (e) => {
        const v = parseInt(dot.dataset.v)||0;
        tip.textContent = (dot.dataset.lab||'') + ' · ' + money(v);
        tip.style.display = 'block';
        const r = dot.getBoundingClientRect();
        const cr = container.getBoundingClientRect();
        tip.style.left = (r.left - cr.left + r.width/2 - tip.offsetWidth/2) + 'px';
        tip.style.top = (r.top - cr.top - tip.offsetHeight - 8) + 'px';
      });
      dot.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
    });
  }
  function formatAxisRupee(v){
    if(v >= 100000) return '₹' + (v/100000).toFixed(1) + 'L';
    if(v >= 1000) return '₹' + Math.round(v/1000) + 'K';
    return '₹' + v;
  }
  function niceCeil(x){
    if(!x) return 1;
    const pow = Math.pow(10, Math.floor(Math.log10(x)));
    const norm = x/pow;
    const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
    return nice * pow;
  }

  /* ---------- Chart: Status Donut ---------- */
  function renderStatusDonut(container){
    if(!container) return;
    const STEPS = window.STEPS || [];
    const all = allOrders();
    const counts = {"-1":0,0:0,1:0,2:0,3:0,4:0,5:0};
    all.forEach(o => { counts[o.status] = (counts[o.status]||0) + 1; });
    const total = Math.max(1, all.length);
    const segments = [
      {s:-1, label:'Cancelled', color:'#6E2A2A'},
      {s:0,  label:STEPS[0]||'Placed',           color:'#8C7A64'},
      {s:1,  label:STEPS[1]||'Confirmed',        color:'#9A7540'},
      {s:2,  label:STEPS[2]||'Packed',           color:'#B8935A'},
      {s:3,  label:STEPS[3]||'Shipped',          color:'#D9B884'},
      {s:4,  label:STEPS[4]||'Out for Delivery', color:'#EAD5A8'},
      {s:5,  label:STEPS[5]||'Delivered',        color:'#3F4B3B'},
    ];
    const W = container.clientWidth || 340;
    const H = 260;
    const donutW = Math.min(W, H) - 40;
    const cx = donutW/2 + 10;
    const cy = H/2;
    const R = donutW/2 - 4;
    const r = R * 0.62;
    let angle = -Math.PI/2;
    let paths = '';
    const TWOPI = Math.PI*2;
    segments.forEach(seg => {
      const c = counts[seg.s] || 0;
      if(c <= 0) return;
      const frac = c/total;
      const sweep = frac * TWOPI;
      const a0 = angle, a1 = angle + sweep;
      const large = sweep > Math.PI ? 1 : 0;
      const x0 = cx + R*Math.cos(a0), y0 = cy + R*Math.sin(a0);
      const x1 = cx + R*Math.cos(a1), y1 = cy + R*Math.sin(a1);
      const xi0 = cx + r*Math.cos(a0), yi0 = cy + r*Math.sin(a0);
      const xi1 = cx + r*Math.cos(a1), yi1 = cy + r*Math.sin(a1);
      const d = `M ${x0} ${y0} A ${R} ${R} 0 ${large} 1 ${x1} ${y1} L ${xi1} ${yi1} A ${r} ${r} 0 ${large} 0 ${xi0} ${yi0} Z`;
      paths += `<path d="${d}" fill="${seg.color}" stroke="#FBF8F3" stroke-width="1.5"/>`;
      angle = a1;
    });
    const legendW = W - donutW - 30;
    let legend = `<ul class="donut-legend" style="left:${donutW+20}px;top:20px;width:${Math.max(120,legendW)}px">
      ${segments.map(seg => `<li><span class="leg-swatch" style="background:${seg.color}"></span><span>${seg.label}</span><span class="leg-count">${counts[seg.s]||0}</span></li>`).join('')}
    </ul>`;
    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}">
        ${paths}
        <text x="${cx}" y="${cy-6}" class="donut-num" text-anchor="middle">${total}</text>
        <text x="${cx}" y="${cy+14}" class="donut-lab" text-anchor="middle">Total Orders</text>
      </svg>
      ${legend}
    `;
  }

  /* ---------- Chart: Top Products (bar, horizontal) ---------- */
  function renderTopProductsBar(container, n){
    if(!container) return;
    const agg = {};
    validOrders().forEach(o => {
      (o.items||[]).forEach(it => {
        const key = it.productId || it.name;
        if(!agg[key]) agg[key] = {name: it.name, qty: 0, rev: 0};
        agg[key].qty += it.qty||0;
        agg[key].rev += (it.price||0)*(it.qty||0);
      });
    });
    const list = Object.values(agg).sort((a,b)=>b.rev-a.rev).slice(0, n||5);
    while(list.length < 5){ list.push({name:`(no sales)`, qty:0, rev:0}); }
    const W = container.clientWidth || 340;
    const rowH = 40;
    const H = list.length*rowH + 40;
    const padL = 12, padR = 100, padT = 20, padB = 16;
    const maxR = Math.max(1, ...list.map(x=>x.rev));
    const innerW = W - padL - padR;
    let bars = '';
    list.forEach((it,i) => {
      const y = padT + i*rowH + 6;
      const w = (it.rev/maxR) * innerW;
      const h = rowH - 14;
      const rawName = String(it.name || '');
      const shortName = rawName.length > 34 ? rawName.slice(0,34)+'…' : rawName;
      bars += `<rect x="${padL}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="2" class="hbar"/>
        <text x="${padL+8}" y="${y+h/2+4}" class="hbar-label" text-anchor="start">${escHtml(shortName)} <tspan class="hbar-qty">× ${Number(it.qty)||0}</tspan></text>
        <text x="${W-12}" y="${y+h/2+4}" class="hbar-val" text-anchor="end">${money(it.rev)}</text>`;
    });
    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}">
        <defs>
          <linearGradient id="hbarGrad" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stop-color="#7A5A2E"/>
            <stop offset="100%" stop-color="#D9B884"/>
          </linearGradient>
        </defs>
        <style>
          .hbar{fill:url(#hbarGrad);opacity:.92;}
          .hbar-label{fill:#1A1410;font-size:12px;font-family:Manrope,sans-serif;font-weight:600;}
          .hbar-qty{fill:#8C7A64;font-size:11px;font-weight:500;}
          .hbar-val{fill:#7A5A2E;font-size:12px;font-family:Manrope,sans-serif;font-weight:700;}
        </style>
        ${bars}
      </svg>
    `;
  }

  /* ---------- Chart: Category revenue (vertical bars) ---------- */
  function renderCategoryBar(container, parseD){
    if(!container) return;
    const cats = window.CATEGORIES || [];
    const byId = Object.fromEntries(cats.map(c=>[c.id, {...c, rev:0, units:0}]));
    validOrders().forEach(o => {
      (o.items||[]).forEach(it => {
        const p = (window.STORE ? (STORE.products||[]).find(pp => pp.id === it.productId) : null);
        const cid = p ? p.cat : (it.name ? guessCatFromName(it.name) : null);
        if(cid && byId[cid]){
          byId[cid].rev += (it.price||0)*(it.qty||0);
          byId[cid].units += (it.qty||0);
        }
      });
    });
    const arr = cats.map(c => byId[c.id] || {id:c.id, name:c.name, rev:0, units:0});
    const W = container.clientWidth || 600;
    const H = 260;
    const padL = 46, padR = 20, padT = 16, padB = 50;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const maxV = Math.max(1, ...arr.map(a=>a.rev));
    const nm = niceCeil(maxV);
    const bw = (innerW / arr.length) * 0.56;
    const step = innerW / arr.length;
    let bars = '';
    arr.forEach((c,i) => {
      const cx = padL + step*i + step/2;
      const h = (c.rev/nm)*innerH;
      const y = padT + innerH - h;
      bars += `<g class="cbar" data-v="${c.rev}" data-name="${c.name}" data-units="${c.units}">
        <rect x="${(cx-bw/2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="2"/>
        <text x="${cx}" y="${(padT+innerH+24).toFixed(1)}" text-anchor="middle" class="cat-lab">${c.name}</text>
        <text x="${cx}" y="${(y-6).toFixed(1)}" text-anchor="middle" class="cat-val">${formatAxisRupee(c.rev)}</text>
      </g>`;
    });
    let yTicks = '';
    for(let t=0;t<=4;t++){
      const v = Math.round((nm/4)*t);
      const y = padT + innerH - (v/nm)*innerH;
      yTicks += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${(padL+innerW).toFixed(1)}" y2="${y.toFixed(1)}" class="grid-line"/>
        <text x="${padL-6}" y="${(y+4).toFixed(1)}" class="tick-text" text-anchor="end">${formatAxisRupee(v)}</text>`;
    }
    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}">
        <defs>
          <linearGradient id="cbarGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stop-color="#D9B884"/>
            <stop offset="100%" stop-color="#9A7540"/>
          </linearGradient>
        </defs>
        <style>
          .cbar rect{fill:url(#cbarGrad);stroke:#1A1410;stroke-width:.6;}
          .cbar:hover rect{fill:#EAD5A8;cursor:pointer;}
          .cat-lab{fill:#1A1410;font-size:12px;font-family:Manrope,sans-serif;font-weight:600;}
          .cat-val{fill:#7A5A2E;font-size:11px;font-family:Manrope,sans-serif;font-weight:700;}
        </style>
        ${yTicks}
        ${bars}
      </svg>
      <div class="chart-tooltip" id="catTip" style="display:none;"></div>
    `;
    const tip = container.querySelector('#catTip');
    container.querySelectorAll('.cbar').forEach(g => {
      g.addEventListener('mouseenter', () => {
        tip.textContent = `${g.dataset.name} · ${money(parseInt(g.dataset.v)||0)} · ${g.dataset.units||0} units`;
        tip.style.display = 'block';
        const r = g.getBoundingClientRect();
        const cr = container.getBoundingClientRect();
        tip.style.left = (r.left - cr.left + r.width/2 - tip.offsetWidth/2) + 'px';
        tip.style.top = (r.top - cr.top - tip.offsetHeight - 6) + 'px';
      });
      g.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
    });
  }
  function guessCatFromName(name){
    const n = (name||'').toLowerCase();
    if(/necklace|choker|har|set/.test(n)) return 'necklaces';
    if(/earring|jhumka|chandbali|stud/.test(n)) return 'earrings';
    if(/bangle|kada|kangan/.test(n)) return 'bangles';
    if(/ring|solitaire|floral/.test(n)) return 'rings';
    if(/bracelet|tennis|charm/.test(n)) return 'bracelets';
    return null;
  }

  /* ---------- Overview action helpers ---------- */
  window._restockAllLow = async function(){
    if(typeof window._restockAllProd === 'function'){
      await window._restockAllProd();
      if(overviewVisible) renderAdminOverview();
      return;
    }
    const n = typeof restockLowStock === 'function' ? restockLowStock() : 0;
    if(n > 0 && typeof toast === 'function') toast(`Restocked ${n} low-stock products → 25.`);
    if(overviewVisible) renderAdminOverview();
  };
  window._restockOne = async function(pid){
    try { editProduct(pid, {stock: 25, status: 'Active'}); } catch(e){}
    try {
      const headers = (typeof window.getAdminAuthHeaders === 'function')
        ? window.getAdminAuthHeaders(true)
        : { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (localStorage.getItem('ajora_admin_jwt')||'') };
      await fetch(`${API_BASE_URL}/admin/products/${encodeURIComponent(pid)}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ stock: 25, status: 'Active' })
      });
    } catch(e){}
    if(overviewVisible) renderAdminOverview();
    if(typeof toast === 'function') toast('Product restocked → 25.');
  };
  window._advanceFromOverview = function(oid){
    try {
      const o = (STORE.orders||{})[oid];
      if(!o) return;
      if(o.status >= 0 && o.status < 5){
        const next = o.status + 1;
        setOrderStatus(oid, next, 'Admin');
        if(typeof window.syncOrderStatusToBackend === 'function'){
          window.syncOrderStatusToBackend(oid, next);
        }
        if(typeof toast === 'function') toast(`${oid} status advanced.`);
      } else {
        if(typeof switchAdminTab === 'function') switchAdminTab('orders');
      }
    } catch(e){}
    if(overviewVisible) renderAdminOverview();
  };

  /* ---------- Re-render charts on resize ---------- */
  function redrawAllCharts(){
    if(!overviewVisible) return;
    const k = cachedKPIs || computeKPIs();
    cachedKPIs = k;
    const c1 = $$('chartRevenueLine'), c2=$$('chartStatusDonut'), c3=$$('chartTopProducts'), c4=$$('chartCategoryBar');
    if(c1) c1.innerHTML = '';
    if(c2) c2.innerHTML = '';
    if(c3) c3.innerHTML = '';
    if(c4) c4.innerHTML = '';
    renderRevenueLineChart($$('chartRevenueLine'), 30, k.parseDate);
    renderStatusDonut($$('chartStatusDonut'));
    renderTopProductsBar($$('chartTopProducts'), 5);
    renderCategoryBar($$('chartCategoryBar'), k.parseDate);
  }

  Object.assign(window, {
    renderAdminOverview,
    renderRevenueLineChart,
    renderStatusDonut,
    renderTopProductsBar,
    renderCategoryBar
  });

  window.addEventListener('resize', () => {
    if(chartResizeTimer) clearTimeout(chartResizeTimer);
    chartResizeTimer = setTimeout(redrawAllCharts, 180);
  });
})();
