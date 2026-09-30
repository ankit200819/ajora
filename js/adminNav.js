/* ============================================================
   ADMIN NAV / LOGIN / TABS / SIDEBAR & JWT AUTH
   ============================================================ */
(function(){
  const ADMIN_PASS = 'admin123';
  const API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000/api';
  let currentAdminTab = 'overview';
  let logoPressTimer = null;
  let logoPressStart = 0;
  let longPressFired = false;

  function getAdminToken(){
    return localStorage.getItem('ajora_admin_jwt') || '';
  }

  function getAdminAuthHeaders(isJson = true){
    const headers = {};
    if(isJson) headers['Content-Type'] = 'application/json';
    const token = getAdminToken();
    if(token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  }

  async function handleAdminLoginSubmit(e){
    e.preventDefault();
    const input = document.getElementById('adminPassword');
    const pass = input ? input.value : '';

    if(!pass){
      toast && toast('Please enter password.');
      return;
    }

    // Try backend JWT authentication
    try {
      const res = await fetch(`${API_BASE_URL}/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@ajoracollection.com', password: pass })
      });

      if(res.ok){
        const data = await res.json();
        if(data.token){
          localStorage.setItem('ajora_admin_jwt', data.token);
          if(data.admin && data.admin.name){
            try { adminLogin(data.admin.name); } catch(e){}
          }
        }
      }
    } catch(apiErr){
      console.warn('Backend authentication offline, falling back to local verification:', apiErr);
    }

    if(pass !== ADMIN_PASS && !getAdminToken()){
      if(input){
        input.style.borderColor = 'var(--garnet)';
        input.classList.add('shake');
        setTimeout(()=>{ input.classList.remove('shake'); }, 450);
        input.value = '';
        input.focus();
      }
      if(typeof toast === 'function') toast('Incorrect admin password.');
      return;
    }

    try { adminLogin('Store Owner'); } catch(e){}
    unlockDashboard();
    if(typeof toast === 'function') toast('Welcome to the Admin Dashboard.');
  }

  function unlockDashboard(){
    document.getElementById('adminLoginWrap').style.display = 'none';
    document.getElementById('adminLayout').style.display = 'grid';
    const who = (window.STORE && window.STORE.adminSession && window.STORE.adminSession.name) || 'Admin';
    const whoEl = document.getElementById('adminWhoName');
    if(whoEl) whoEl.textContent = who;
    renderCurrentTab();
  }

  function lockDashboard(){
    document.getElementById('adminLoginWrap').style.display = 'flex';
    document.getElementById('adminLayout').style.display = 'none';
    const input = document.getElementById('adminPassword');
    if(input) input.value = '';
  }

  function handleAdminLogout(){
    try { adminLogout(); } catch(e){}
    lockDashboard();
    if(typeof navigate === 'function') setTimeout(()=>navigate('home'), 200);
    if(typeof toast === 'function') toast('Signed out of admin.');
  }

  function switchAdminTab(tab){
    const allowed = ['overview','products','orders','users','logs'];
    if(allowed.indexOf(tab) < 0) return;
    currentAdminTab = tab;
    document.querySelectorAll('.admin-nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.adminTab === tab);
    });
    document.querySelectorAll('.admin-view').forEach(v => { v.style.display = 'none'; });
    const target = document.getElementById('admin-' + tab);
    if(target) target.style.display = 'block';
    renderCurrentTab();
    closeAdminSidebarMobile();
  }

  function renderCurrentTab(){
    try {
      if(currentAdminTab === 'overview' && typeof renderAdminOverview === 'function') renderAdminOverview();
      if(currentAdminTab === 'products' && typeof renderAdminProducts === 'function') renderAdminProducts();
      if(currentAdminTab === 'orders'   && typeof renderAdminOrders   === 'function') renderAdminOrders();
      if(currentAdminTab === 'users'    && typeof renderAdminUsers    === 'function') renderAdminUsers();
      if(currentAdminTab === 'logs'     && typeof renderAdminLogs     === 'function') renderAdminLogs();
    } catch(err){
      console.error(err);
    }
  }

  function toggleAdminSidebar(){
    const sb = document.getElementById('adminSidebar');
    const bd = document.getElementById('adminSidebarBackdrop');
    sb.classList.toggle('mobile-open');
    if(bd) bd.classList.toggle('mobile-open');
  }
  function closeAdminSidebarMobile(){
    const sb = document.getElementById('adminSidebar');
    const bd = document.getElementById('adminSidebarBackdrop');
    if(sb) sb.classList.remove('mobile-open');
    if(bd) bd.classList.remove('mobile-open');
  }

  function openAdminGate(){
    if(typeof navigate !== 'function') return;
    navigate('admin');
    const loggedIn = (typeof isAdminLoggedIn === 'function') ? isAdminLoggedIn() : false;
    if(loggedIn){ unlockDashboard(); } else { lockDashboard(); }
  }

  function handleLogoPressStart(){
    longPressFired = false;
    logoPressStartTime = Date.now();
    logoPressTimer = setTimeout(() => {
      longPressFired = true;
      if(typeof navigate !== 'function') return;
      const alreadyAdmin = document.querySelector('.page[data-page="admin"]') && document.querySelector('.page[data-page="admin"]').classList.contains('active');
      if(alreadyAdmin && (typeof isAdminLoggedIn === 'function' && isAdminLoggedIn())){
        if(confirm('Reset all Ajora demo data? This will erase products, orders, users, and logs.')){
          try { resetAllDemoData(); } catch(e){}
          location.reload();
        }
      } else {
        openAdminGate();
        if(typeof toast === 'function') toast('Admin gate opened.');
      }
    }, 1200);
  }
  function logoPressEnd(){
    if(logoPressTimer){ clearTimeout(logoPressTimer); logoPressTimer = null; }
    if(longPressFired){ event && event.preventDefault && event.preventDefault(); }
  }

  function openAdminModalWide(html){
    const m = document.getElementById('adminModal');
    const c = document.getElementById('adminModalContent');
    if(!m || !c) return;
    m.classList.add('wide');
    c.innerHTML = html || '';
    m.classList.add('open');
  }
  function openAdminModal(html){
    const m = document.getElementById('adminModal');
    const c = document.getElementById('adminModalContent');
    if(!m || !c) return;
    m.classList.remove('wide');
    c.innerHTML = html || '';
    m.classList.add('open');
  }
  function closeAdminModal(e){
    const m = document.getElementById('adminModal');
    if(!m) return;
    if(e && e.target && e.target.closest && e.target.closest('.admin-modal-card') && e.type === 'click') return;
    m.classList.remove('open');
    setTimeout(()=>{
      const c = document.getElementById('adminModalContent');
      if(c) c.innerHTML = '';
    }, 200);
  }

  function attachLogoLongPress(){
    const logos = document.querySelectorAll('.logo');
    logos.forEach(l => {
      if(l.dataset.adminPressBound) return;
      l.dataset.adminPressBound = '1';
      const startEvt = ('ontouchstart' in window) ? 'touchstart' : 'mousedown';
      const endEvt = ('ontouchend' in window) ? 'touchend' : 'mouseup';
      l.addEventListener(startEvt, handleLogoPressStart);
      l.addEventListener(endEvt, logoPressEnd);
      l.addEventListener('mouseleave', logoPressEnd);
    });
  }

  function maybeAutoOpenAdmin(){
    try {
      // Check if URL has ?admin=1 flag
      if(window.location.search.indexOf('admin=1') >= 0){
        setTimeout(openAdminGate, 250);
        return;
      }

      // Check if a valid JWT token exists (survives page refresh)
      const jwt = localStorage.getItem('ajora_admin_jwt');
      if(jwt && jwt.length > 10){
        try {
          const payload = JSON.parse(atob(jwt.split('.')[1]));
          if(payload && payload.exp && payload.exp * 1000 > Date.now()){
            // Valid token — restore the admin session and navigate to admin page immediately
            if(typeof navigate === 'function') navigate('admin');
            unlockDashboard();
            return;
          } else {
            // Token expired — clean up
            localStorage.removeItem('ajora_admin_jwt');
          }
        } catch(jwtErr){
          localStorage.removeItem('ajora_admin_jwt');
        }
      }

      // Fallback: check in-memory session
      if(typeof isAdminLoggedIn === 'function' && isAdminLoggedIn()){
        const aEl = document.querySelector('.page[data-page="admin"]');
        if(aEl && aEl.classList.contains('active')) unlockDashboard();
      }
    } catch(e){}
  }

  Object.assign(window, {
    handleAdminLoginSubmit,
    handleAdminLogout,
    unlockDashboard,
    lockDashboard,
    getAdminToken,
    getAdminAuthHeaders,
    switchAdminTab,
    renderCurrentAdminTab: renderCurrentTab,
    toggleAdminSidebar,
    closeAdminSidebarMobile,
    openAdminGate,
    openAdminModal,
    openAdminModalWide,
    closeAdminModal
  });

  document.addEventListener('DOMContentLoaded', () => {
    attachLogoLongPress();
    maybeAutoOpenAdmin();
    // Patch navigate() to auto-unlock/admin-gate when routing to admin
    const origNavigate = window.navigate;
    if(typeof origNavigate === 'function'){
      window.navigate = function(pageId, param){
        const result = origNavigate(pageId, param);
        if(pageId === 'admin'){
          const loggedIn = (typeof isAdminLoggedIn === 'function') ? isAdminLoggedIn() : false;
          if(loggedIn){ unlockDashboard(); } else { lockDashboard(); }
        }
        return result;
      };
    }
  });
})();
