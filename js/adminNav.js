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
    let token = localStorage.getItem('ajora_admin_jwt') || '';
    if(!token && ((window.STORE && window.STORE.adminSession) || (document.getElementById('adminLayout') && document.getElementById('adminLayout').style.display === 'grid'))){
      const localPayload = {
        id: 'admin_local_session',
        email: 'admin@ajoracollection.com',
        name: (window.STORE && window.STORE.adminSession && window.STORE.adminSession.name) || 'Store Owner',
        role: 'superadmin',
        exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60)
      };
      token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + btoa(JSON.stringify(localPayload)) + '.local';
      try { localStorage.setItem('ajora_admin_jwt', token); } catch(e){}
    }
    return token;
  }

  function getAdminAuthHeaders(isJson = true){
    const headers = {};
    if(isJson) headers['Content-Type'] = 'application/json';
    const token = getAdminToken();
    if(token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  }

  let admin2faCode = null;
  let admin2faTimerInterval = null;
  let pendingAdminData = null;

  async function handleAdminLoginSubmit(e){
    e.preventDefault();
    const input = document.getElementById('adminPassword');
    const pass = input ? input.value : '';

    if(!pass){
      toast && toast('Please enter password.');
      return;
    }

    pendingAdminData = null;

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
          pendingAdminData = data;
        }
      }
    } catch(apiErr){
      console.warn('Backend authentication offline, falling back to local verification:', apiErr);
    }

    if(pass !== ADMIN_PASS && !pendingAdminData){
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

    // Step 1 Passed -> Initiate Step 2 (2FA)
    initiateAdmin2fa();
  }

  function initiateAdmin2fa(){
    admin2faCode = String(Math.floor(100000 + Math.random() * 900000));
    
    const step1 = document.getElementById('adminStep1Wrap');
    const step2 = document.getElementById('admin2faWrap');
    const codeDisplay = document.getElementById('admin2faCodeDisplay');
    const errorEl = document.getElementById('adminOtpError');

    if(step1) step1.style.display = 'none';
    if(step2) step2.style.display = 'block';
    if(codeDisplay) codeDisplay.textContent = admin2faCode;
    if(errorEl) errorEl.style.display = 'none';

    // Clear digit inputs
    document.querySelectorAll('.admin-otp-digit').forEach(inp => { inp.value = ''; });
    setTimeout(() => {
      const first = document.querySelector('.admin-otp-digit[data-idx="0"]');
      if(first) first.focus();
    }, 150);

    startAdmin2faTimer();
    if(typeof toast === 'function') toast('🔑 Security Verification Code: ' + admin2faCode);
  }

  function startAdmin2faTimer(){
    let seconds = 30;
    const timerEl = document.getElementById('admin2faTimer');
    clearInterval(admin2faTimerInterval);

    if(timerEl) timerEl.textContent = `(${seconds}s)`;

    admin2faTimerInterval = setInterval(() => {
      seconds--;
      if(timerEl) timerEl.textContent = seconds > 0 ? `(${seconds}s)` : '';
      if(seconds <= 0){
        clearInterval(admin2faTimerInterval);
      }
    }, 1000);
  }

  function resendAdmin2fa(){
    admin2faCode = String(Math.floor(100000 + Math.random() * 900000));
    const codeDisplay = document.getElementById('admin2faCodeDisplay');
    if(codeDisplay) codeDisplay.textContent = admin2faCode;
    
    document.querySelectorAll('.admin-otp-digit').forEach(inp => { inp.value = ''; });
    const first = document.querySelector('.admin-otp-digit[data-idx="0"]');
    if(first) first.focus();

    startAdmin2faTimer();
    if(typeof toast === 'function') toast('🔑 New Security Code: ' + admin2faCode);
  }

  function backToAdminStep1(){
    clearInterval(admin2faTimerInterval);
    const step1 = document.getElementById('adminStep1Wrap');
    const step2 = document.getElementById('admin2faWrap');
    if(step2) step2.style.display = 'none';
    if(step1) step1.style.display = 'block';
    const input = document.getElementById('adminPassword');
    if(input){
      input.value = '';
      input.focus();
    }
  }

  function verifyAdmin2fa(){
    const digits = Array.from(document.querySelectorAll('.admin-otp-digit')).map(i => i.value).join('');
    const errorEl = document.getElementById('adminOtpError');

    if(digits.length < 6){
      if(errorEl){
        errorEl.textContent = 'Please enter the complete 6-digit verification code.';
        errorEl.style.display = 'block';
      }
      return;
    }

    if(digits !== admin2faCode){
      if(errorEl){
        errorEl.textContent = 'Invalid verification code. Please try again.';
        errorEl.style.display = 'block';
      }
      document.querySelectorAll('.admin-otp-digit').forEach(inp => {
        inp.classList.add('shake');
        setTimeout(() => inp.classList.remove('shake'), 450);
        inp.value = '';
      });
      const first = document.querySelector('.admin-otp-digit[data-idx="0"]');
      if(first) first.focus();
      return;
    }

    // 2FA Verified Successfully
    clearInterval(admin2faTimerInterval);
    if(pendingAdminData && pendingAdminData.token){
      localStorage.setItem('ajora_admin_jwt', pendingAdminData.token);
      if(pendingAdminData.admin && pendingAdminData.admin.name){
        try { adminLogin(pendingAdminData.admin.name); } catch(e){}
      }
    } else {
      const localPayload = {
        id: 'admin_local_session',
        email: 'admin@ajoracollection.com',
        name: 'Store Owner',
        role: 'superadmin',
        exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60)
      };
      const localToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + btoa(JSON.stringify(localPayload)) + '.local';
      try { localStorage.setItem('ajora_admin_jwt', localToken); } catch(e){}
      try { adminLogin('Store Owner'); } catch(e){}
    }

    unlockDashboard();
    if(typeof toast === 'function') toast('✓ Two-Step Verification Confirmed. Welcome Admin.');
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
    
    // Reset to step 1
    const step1 = document.getElementById('adminStep1Wrap');
    const step2 = document.getElementById('admin2faWrap');
    if(step1) step1.style.display = 'block';
    if(step2) step2.style.display = 'none';
    
    const input = document.getElementById('adminPassword');
    if(input) input.value = '';
    clearInterval(admin2faTimerInterval);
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
    verifyAdmin2fa,
    resendAdmin2fa,
    backToAdminStep1,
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

    // 2FA Digit Input Auto-Advance & Backspace
    document.querySelectorAll('.admin-otp-digit').forEach(input => {
      input.addEventListener('input', (e) => {
        const val = e.target.value.replace(/\D/g, '');
        e.target.value = val;
        const idx = parseInt(e.target.dataset.idx, 10);
        if(val && idx < 5){
          const next = document.querySelector(`.admin-otp-digit[data-idx="${idx + 1}"]`);
          if(next) next.focus();
        }
      });

      input.addEventListener('keydown', (e) => {
        const idx = parseInt(e.target.dataset.idx, 10);
        if(e.key === 'Backspace' && !e.target.value && idx > 0){
          const prev = document.querySelector(`.admin-otp-digit[data-idx="${idx - 1}"]`);
          if(prev){
            prev.focus();
            prev.value = '';
          }
        } else if(e.key === 'Enter'){
          e.preventDefault();
          verifyAdmin2fa();
        }
      });
    });

    // Keyboard shortcut for Staff/Admin Access: Ctrl + Alt + A
    document.addEventListener('keydown', (e) => {
      if(e.ctrlKey && e.altKey && (e.key === 'a' || e.key === 'A')){
        e.preventDefault();
        if(typeof navigate === 'function') navigate('admin');
        if(typeof toast === 'function') toast('🔒 Staff Access Portal Opened');
      }
    });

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
