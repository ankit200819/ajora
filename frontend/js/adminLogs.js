/* ============================================================
   ADMIN — Activity Logs
   ============================================================ */
(function(){
  const ACTIONS = [
    'All',
    'Product Created',
    'Product Edited',
    'Product Deleted',
    'Stock Adjusted',
    'Order Status Changed',
    'Admin Logged In',
    'Admin Logged Out'
  ];
  let state = {
    range: 'all',   // today / 7 / 30 / all
    action: 'All',
  };
  function $$(id){ return document.getElementById(id); }
  const escHtml = window.escHtml || function(v){
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };
  function iconFor(action){
    const a = action || '';
    if(/created/i.test(a)) return '＋';
    if(/edited/i.test(a))  return '✎';
    if(/deleted/i.test(a)) return '✕';
    if(/stock/i.test(a))   return '↻';
    if(/status/i.test(a))  return '⇢';
    if(/logged in/i.test(a)) return '↙';
    if(/logged out/i.test(a)) return '↗';
    return '•';
  }
  function colourFor(action){
    const a = action || '';
    if(/deleted/i.test(a)) return 'garnet';
    if(/cancel|logged out/i.test(a)) return 'garnet';
    if(/created/i.test(a)) return 'emerald';
    if(/deliver|logged in/i.test(a)) return 'emerald';
    if(/stock/i.test(a)) return 'gold';
    if(/edited|status/i.test(a)) return 'gold-dark';
    return 'stone';
  }
  function fmt(ts){
    const d = new Date(ts||0);
    if(isNaN(d)) return '—';
    return d.toLocaleString('en-IN', {
      day:'2-digit', month:'short', year:'numeric',
      hour:'2-digit', minute:'2-digit'
    });
  }

  function renderAdminLogs(){
    const c = $$('admin-logs'); if(!c) return;
    c.innerHTML = `
      <div class="admin-page-head">
        <div>
          <div class="admin-page-eyebrow">AUDIT</div>
          <h2 class="admin-page-title">Activity Logs</h2>
        </div>
        <div class="admin-page-meta mono" id="logCountMeta"></div>
      </div>
      <div class="admin-toolbar">
        <div class="range-tabs">
          ${['today','7','30','all'].map(r => {
            const label = r==='today' ? 'Today' : r==='7' ? 'Last 7 days' : r==='30' ? 'Last 30 days' : 'All time';
            return `<button class="rtab ${state.range===r?'active':''}" onclick="window._lRange('${r}')">${label}</button>`;
          }).join('')}
        </div>
        <select class="admin-select" onchange="window._lAction(this.value)">
          ${ACTIONS.map(a => `<option value="${a}" ${state.action===a?'selected':''}>${a==='All'?'All Actions':a}</option>`).join('')}
        </select>
      </div>
      <div id="adminLogsTable"></div>
    `;
    renderLogsTable();
  }

  function renderLogsTable(){
    const wrap = $$('adminLogsTable'); if(!wrap) return;
    const logs = (window.STORE ? (STORE.logs||[]) : []).slice();
    pruneLogs && pruneLogs(500);
    const now = new Date();
    const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const d7  = today0 - 7*24*3600*1000;
    const d30 = today0 - 30*24*3600*1000;
    let list = logs.slice().reverse();
    list = list.filter(l => {
      if(state.action !== 'All' && l.action !== state.action) return false;
      const t = l.timestamp || 0;
      switch(state.range){
        case 'today': return t >= today0;
        case '7':     return t >= d7;
        case '30':    return t >= d30;
        default:      return true;
      }
    });
    const cap = Math.min(list.length, 200);
    const shown = list.slice(0, cap);
    const meta = $$('logCountMeta');
    if(meta){
      meta.textContent = `Showing ${shown.length}${list.length>shown.length?' of '+list.length:''} entries`;
    }
    const rows = shown.map(l => {
      const col = colourFor(l.action);
      return `<tr>
        <td class="log-ts mono small">${escHtml(fmt(l.timestamp))}</td>
        <td class="log-admin">
          <span class="log-dot">${escHtml((l.admin||'A').charAt(0).toUpperCase())}</span>
          <span>${escHtml(l.admin||'—')}</span>
        </td>
        <td>
          <span class="log-chip ${col}">
            <span class="log-chip-icon">${iconFor(l.action)}</span>
            ${escHtml(l.action||'—')}
          </span>
        </td>
        <td class="mono small">${escHtml(l.target||'—')}</td>
        <td>${escHtml(l.summary||'')}</td>
      </tr>`;
    }).join('');
    wrap.innerHTML = `<div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr>
          <th style="width:180px;">Timestamp</th>
          <th style="width:150px;">Admin</th>
          <th style="width:200px;">Action</th>
          <th>Target</th>
          <th>Summary</th>
        </tr></thead>
        <tbody>
          ${rows || `<tr><td colspan="5"><div class="empty-state compact"><p>No activity to show. Perform an action (e.g. add a product) and it'll appear here.</p></div></td></tr>`}
        </tbody>
      </table>
    </div>
    ${list.length > cap ? `<p class="logs-cap-note">${cap} most recent entries shown. Older entries are kept up to 500 total.</p>` : ''}`;
  }

  window._lRange  = function(r){ state.range = r||'all'; renderLogsTable(); };
  window._lAction = function(a){ state.action = a||'All'; renderLogsTable(); };

  Object.assign(window, { renderAdminLogs });
})();
