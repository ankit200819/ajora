/* ============================================================
   ADMIN — Users
   ============================================================ */
(function(){
  let state = { search:'', page:1, per:25 };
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
  function fmtDate(ts){
    if(!ts) return '—';
    const d = new Date(ts);
    if(isNaN(d)) return '—';
    return d.toLocaleDateString('en-IN',{day:'2-digit', month:'short', year:'numeric'});
  }
  function fullName(u){ return [u.firstName||'', u.lastName||''].join(' ').trim() || (u.name||'') || (u.email||'').split('@')[0]; }

  function enriched(){
    const users = (window.STORE ? (STORE.users||[]) : []).slice();
    const orders = Object.entries(STORE ? (STORE.orders||{}) : {}).map(([id,o])=>Object.assign({},o,{id}));
    return users.map(u => {
      const email = u.email || '';
      const phone = u.mobile || u.phone || '';
      const matchOrders = orders.filter(o => {
        const c = o.customer || {};
        return (email && c.name && (c.name.toLowerCase().indexOf((fullName(u)).toLowerCase())>=0))
          || (phone && c.phone && normalisePhone(c.phone) === normalisePhone(phone))
          || (email && c.name && (c.name.toLowerCase().indexOf(email.split('@')[0].toLowerCase())>=0));
      });
      const totalSpent = matchOrders.filter(o=>o.status!==-1).reduce((s,o)=>s+(o.total||0),0);
      const lastOrder = matchOrders
        .filter(o => o.placedOn)
        .sort((a,b)=> parseD(b.placedOn) - parseD(a.placedOn))[0];
      return Object.assign({}, u, {
        ordersCount: matchOrders.length,
        totalSpent,
        lastOrderDate: lastOrder ? lastOrder.placedOn : null,
        orderIds: matchOrders.map(o => o.id)
      });
    });
  }
  function parseD(str){
    if(!str) return new Date(NaN);
    const d = new Date(str); if(!isNaN(d)) return d;
    const parts = String(str).replace(/,/g,'').split(/\s+/);
    const months = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
    return new Date(parseInt(parts[2]||String(new Date().getFullYear()))||0, months[(parts[1]||'').toLowerCase()]||0, parseInt(parts[0]||'1')||1);
  }
  function normalisePhone(p){ return String(p||'').replace(/\D/g,'').slice(-10); }

  function renderAdminUsers(){
    const c = $$('admin-users'); if(!c) return;
    c.innerHTML = `
      <div class="admin-page-head">
        <div>
          <div class="admin-page-eyebrow">CUSTOMERS</div>
          <h2 class="admin-page-title">Users</h2>
        </div>
      </div>
      <div class="admin-toolbar">
        <div class="admin-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.2" y2="16.2"/></svg>
          <input placeholder="Search by name, email, or mobile…" value="${escHtml(state.search)}" oninput="window._uSearch(this.value)">
        </div>
      </div>
      <div id="adminUsersTable"></div>
    `;
    renderUsersTable();
  }

  function renderUsersTable(){
    const wrap = $$('adminUsersTable'); if(!wrap) return;
    const q = state.search.trim().toLowerCase();
    let list = enriched();
    if(q){
      list = list.filter(u => {
        const hay = [fullName(u), u.email||'', u.mobile||u.phone||''].join(' ').toLowerCase();
        return hay.indexOf(q) >= 0;
      });
    }
    list.sort((a,b)=> (b.joinedAt||0) - (a.joinedAt||0));
    const total = list.length;
    const start = (state.page-1)*state.per;
    const pageList = list.slice(start, start+state.per);
    const rows = pageList.map(u => {
      const nm = fullName(u);
      const initial = (nm.charAt(0) || '?').toUpperCase();
      const userKey = encodeURIComponent(String(u.email||(u.mobile||u.joinedAt)||''));
      return `<tr>
        <td><div class="u-avatar" style="background:${window.avatarBg(u.email||u.id||nm)};">${escHtml(initial)}</div></td>
        <td>
          <div class="uname">${escHtml(nm)}</div>
          <div class="usub mono">${escHtml(u.email||'—')}</div>
        </td>
        <td class="mono small">${escHtml(u.mobile||u.phone||'—')}</td>
        <td>${escHtml(fmtDate(u.joinedAt))}</td>
        <td class="center">${u.ordersCount||0}</td>
        <td class="strong mono">${money(u.totalSpent||0)}</td>
        <td>${escHtml(u.lastOrderDate || '—')}</td>
        <td class="row-actions">
          <button class="btn btn--small btn--outline" onclick="showUserDetail(decodeURIComponent('${userKey}'))">View</button>
        </td>
      </tr>`;
    }).join('');
    wrap.innerHTML = `<div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr>
          <th style="width:56px;"></th>
          <th>Name</th>
          <th>Mobile</th>
          <th>Joined</th>
          <th class="center" style="width:80px;">Orders</th>
          <th style="width:120px;">Spent</th>
          <th>Last Order</th>
          <th style="width:100px;"></th>
        </tr></thead>
        <tbody>
          ${rows || `<tr><td colspan="8"><div class="empty-state compact"><p>No users yet. New sign-ups from the store will appear here.</p></div></td></tr>`}
        </tbody>
      </table>
    </div>
    ${paginationHtml(total, 'window._uPage')}`;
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
        <select class="pg-per" onchange="window._uPer(this.value)">
          <option value="25" ${state.per===25?'selected':''}>25 / page</option>
          <option value="50" ${state.per===50?'selected':''}>50 / page</option>
          <option value="100" ${state.per===100?'selected':''}>100 / page</option>
        </select>
      </div>
    </div>`;
  }

  window._uSearch = function(v){ state.search = v||''; state.page=1; renderUsersTable(); };
  window._uPage = function(n){ state.page = Number(n)||1; renderUsersTable(); };
  window._uPer = function(v){ state.per = Number(v)||25; state.page=1; renderUsersTable(); };

  function showUserDetail(key){
    const list = enriched();
    const u = list.find(x => [x.email, x.mobile||x.phone, String(x.joinedAt)].indexOf(key) >= 0) || list[0];
    if(!u){ toast && toast('User not found.'); return; }
    const nm = fullName(u);
    const addr = u.addresses && u.addresses.length ? u.addresses : ['(no saved addresses)'];
    const orders = (u.orderIds||[]).map(id => {
      const o = (STORE.orders||{})[id];
      if(!o) return null;
      const s = o.status;
      const STEPS = window.STEPS || [];
      const sLabel = s === -1 ? 'Cancelled' : (STEPS[s]||'Step '+s);
      const sCls = s === -1 ? 'cancelled' : (s === 5 ? 'delivered' : (s >= 3 ? 'shipping' : (s >= 1 ? 'processing' : 'placed')));
      const encId = encodeURIComponent(id);
      return `<tr>
        <td class="mono strong">${escHtml(id)}</td>
        <td>${escHtml(o.placedOn||'')}</td>
        <td class="mono">${money(o.total||0)}</td>
        <td><span class="mini-status mini-status-${sCls}">${escHtml(sLabel)}</span></td>
        <td><button class="btn btn--small btn--outline" onclick="closeAdminModal(); switchAdminTab('orders'); setTimeout(function(){ showOrderDetail(decodeURIComponent('${encId}'));},120);">Open →</button></td>
      </tr>`;
    }).filter(Boolean).join('');
    const html = `
      <div class="admin-modal-head">
        <div class="user-head-wrap">
          <div class="u-avatar big" style="background:${window.avatarBg(u.email||nm)};">${escHtml((nm.charAt(0)||'?').toUpperCase())}</div>
          <div>
            <h3>${escHtml(nm)}</h3>
            <p class="admin-modal-sub">${escHtml(u.email||'—')} · ${escHtml(u.mobile||u.phone||'—')} · joined ${escHtml(fmtDate(u.joinedAt))}</p>
          </div>
        </div>
        <div class="user-kpi-row">
          <div class="ukpi"><span>Orders</span><strong>${u.ordersCount||0}</strong></div>
          <div class="ukpi"><span>Spent</span><strong>${money(u.totalSpent||0)}</strong></div>
          <div class="ukpi"><span>Last</span><strong>${escHtml(u.lastOrderDate||'—')}</strong></div>
        </div>
      </div>
      <div class="admin-form-grid">
        <div>
          <h4 class="oh4">Addresses</h4>
          <div class="addr-list">
            ${addr.map((a,i)=>`<div class="addr-card"><span class="addr-no">${i+1}</span>${escHtml(a)}</div>`).join('')}
          </div>
          <h4 class="oh4 mt">Preferences</h4>
          <ul class="pref-list">
            <li>Newsletter: <strong>${u.newsletter ? 'Subscribed' : 'Unsubscribed'}</strong></li>
            <li>Account created: <strong>${fmtDate(u.joinedAt)}</strong></li>
          </ul>
        </div>
        <div>
          <h4 class="oh4">Order History</h4>
          <div class="admin-table-wrap slim">
            <table class="admin-table">
              <thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th><th></th></tr></thead>
              <tbody>
                ${orders || `<tr><td colspan="5"><div class="empty-state compact"><p>No orders yet.</p></div></td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    openAdminModalWide(html);
  }

  // simple deterministic avatar colour from string key
  window.avatarBg = function(key){
    const palette = ['#B8935A','#9A7540','#6E2A2A','#3F4B3B','#7A5A2E','#D9B884'];
    let h = 0; const s = String(key||'?');
    for(let i=0;i<s.length;i++){ h = ((h<<5)-h) + s.charCodeAt(i); h |= 0; }
    return palette[Math.abs(h) % palette.length];
  };

  Object.assign(window, { renderAdminUsers, showUserDetail });
})();
