/* ============================================================
   ADMIN DATA LAYER
   localStorage-backed mutable stores + mutators + demo seed
   ============================================================ */
(function(){
  const LS_KEYS = {
    products:'ajora_products',
    orders:'ajora_orders',
    users:'ajora_users',
    logs:'ajora_logs',
    session:'ajora_admin_session'
  };

  /* --- STATIC DEFAULT_PRODUCTS COMMENTED OUT — add products dynamically instead ---
  const DEFAULT_PRODUCTS = [
    {id:'p1', name:`The Aurelia Necklace Set`, cat:'necklaces', price:2499, badge:'Bestseller', jewel:'necklace', image:'images/1.png', anglesImage:'images/2.png', has3D:true, desc:'Handcrafted 22k gold-plated chain featuring radiant rose heart crystal pendant with matching floral bow bracelet.', stock:42},
    {id:'p2', name:`The Ishaani Choker`, cat:'necklaces', price:2199, badge:'New', jewel:'necklace', image:'images/2.png', desc:'Elegant choker design with intricate detailing and shimmering stones.', stock:28},
    {id:'p3', name:`The Meera Jhumka Earrings`, cat:'earrings', price:1299, badge:'Bestseller', jewel:'earrings', image:'images/3.png', desc:'Traditional jhumka earrings with hand-finished gold polish.', stock:18},
    {id:'p4', name:`The Nazia Chandbali Earrings`, cat:'earrings', price:1499, badge:null, jewel:'earrings', image:'images/4.png', desc:'Moon-shaped chandbali with sparkling crystal accents.', stock:3},
    {id:'p5', name:`Rani Kada, Set of 2`, cat:'bangles', price:1899, badge:'Trending', jewel:'bangle', image:'images/1.png', desc:'Regal kada bangles with gemstone detailing, sold as a pair.', stock:12},
    {id:'p6', name:`The Simran Kangan`, cat:'bangles', price:1599, badge:null, jewel:'bangle', image:'images/2.png', desc:'Delicate kangan bangle set with sparkling stone border.', stock:6},
    {id:'p7', name:`The Zara Solitaire Ring`, cat:'rings', price:999, badge:'New', jewel:'ring', image:'images/3.png', desc:'Signature solitaire brilliance in pure 2-micron gold polish.', stock:55},
    {id:'p8', name:`The Meher Floral Ring`, cat:'rings', price:1099, badge:null, jewel:'ring', image:'images/4.png', desc:'Floral motif ring with hand-set stone detailing.', stock:22},
    {id:'p9', name:`The Noor Tennis Bracelet`, cat:'bracelets', price:1399, badge:'Bestseller', jewel:'bracelet', image:'images/1.png', desc:'Classic tennis bracelet with continuous crystal line.', stock:2},
    {id:'p10', name:`The Alia Charm Bracelet`, cat:'bracelets', price:1199, badge:null, jewel:'bracelet', image:'images/2.png', desc:'Charm bracelet with gold-finished decorative pendants.', stock:34}
  ];
  --- END STATIC DEFAULT_PRODUCTS --- */
  const DEFAULT_PRODUCTS = []; // no static seed — add products dynamically

  const DEFAULT_ORDER_SAMPLE = { 'AJR-10293': { items:[{name:'Rani Kada, Set of 2', qty:1, price:1899, productId:'p5'},{name:'The Zara Solitaire Ring', qty:1, price:999, productId:'p7'}], total:2898, placedOn:'24 Aug 2026', status:4, mine:false, customer:{name:'Simran Kaur', phone:'+91 98765 43210', address:'Model Town, Ludhiana, Punjab', pincode:'141002', payMethod:'Cash on Delivery'} } };

  const DEMO_USERS = [
    {firstName:'Simran', lastName:'Kaur', email:'simran.kaur@example.in', mobile:'+91 98765 43210', joinedAt: daysAgoTs(45), addresses:['Model Town, Ludhiana, Punjab 141002'], newsletter:true},
    {firstName:'Priya', lastName:'Sharma', email:'priya.s@example.in', mobile:'+91 98111 22233', joinedAt: daysAgoTs(30), addresses:['Sector 22, Chandigarh 160022'], newsletter:true},
    {firstName:'Ananya', lastName:'Reddy', email:'ananya.r@example.in', mobile:'+91 99000 12345', joinedAt: daysAgoTs(22), addresses:['Koramangala, Bengaluru 560034'], newsletter:false},
    {firstName:'Meher', lastName:'Kohli', email:'meher.k@example.in', mobile:'+91 98123 45678', joinedAt: daysAgoTs(12), addresses:['Baner, Pune 411045'], newsletter:true},
    {firstName:'Riya', lastName:'Malhotra', email:'riya.m@example.in', mobile:'+91 99888 77665', joinedAt: daysAgoTs(6), addresses:['Civil Lines, Delhi 110054'], newsletter:true}
  ];

  const PRODUCT_BY_NAME = {}; // was: Object.fromEntries(DEFAULT_PRODUCTS.map(p=>[p.name, p]))

  function daysAgo(n){
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d;
  }
  function daysAgoTs(n){ return daysAgo(n).getTime(); }
  function formatDateENIN(d){
    return d.toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'});
  }
  function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

  function buildDemoOrders(){
    const orders = Object.assign({}, DEFAULT_ORDER_SAMPLE);
    const statusMix = [0,0,1,1,2,3,3,4,5,5,5,5,5,-1,0];
    const names = ['Aisha Khan','Harleen Sethi','Kavita Joshi','Neha Gupta','Tanya Brar','Jaspreet Bedi','Sana Iqbal','Ridhi Arora','Gurleen Kaur','Avni Bhatia','Harnoor Kaur','Amrita Singh','Ishita Verma','Noor Kanda','Zara Qureshi'];
    const cities = ['Ludhiana','Delhi','Mumbai','Pune','Bengaluru','Chandigarh','Amritsar','Jaipur','Hyderabad','Chennai','Kolkata','Surat','Ahmedabad','Nagpur','Indore'];
    const productCombos = [
      [['p1',1],['p9',1]],
      [['p3',2]],
      [['p5',1],['p7',1]],
      [['p2',1],['p8',1]],
      [['p4',1],['p6',1]],
      [['p10',1],['p9',1]],
      [['p1',1]],
      [['p3',1],['p7',1]],
      [['p5',2]],
      [['p2',1],['p4',1]]
    ];
    let idN = 10294;
    statusMix.forEach((status, i) => {
      const back = i + (i%3===0?1:0);
      const dateStr = formatDateENIN(daysAgo(back));
      const combo = pick(productCombos);
      const items = combo.map(([pid,qty]) => {
        const found = DEFAULT_PRODUCTS.find(x=>x.id===pid);
        const p = found ? (PRODUCT_BY_NAME[found.name] || found) : { name: 'Jewellery Item', price: 999 };
        return {name: p.name, qty, price: p.price, productId: pid};
      });
      const sub = items.reduce((s,it)=>s+it.price*it.qty,0);
      const ship = sub >= 999 ? 0 : 79;
      const id = 'AJR-'+idN++;
      const pay = pick(['Cash on Delivery','UPI','Credit / Debit Card','UPI','Cash on Delivery']);
      orders[id] = {
        items,
        total: sub+ship,
        placedOn: dateStr,
        status,
        mine: Math.random() < 0.4,
        customer:{
          name: names[i % names.length],
          phone: '+91 9'+(100000000+Math.floor(Math.random()*899999999)).toString().slice(0,9),
          address: pick(['Sector 15','Rajouri Garden','MG Road','Koregaon Park','HSR Layout','Sector 35','Ranjeet Avenue','C-Scheme','Banjara Hills','T Nagar']) + ', ' + cities[i % cities.length],
          pincode: (100000 + Math.floor(Math.random()*899999)).toString(),
          payMethod: pay
        }
      };
    });
    return orders;
  }

  function readLS(key, fallback){
    try {
      const raw = localStorage.getItem(key);
      if(!raw || raw === 'undefined') return fallback;
      return JSON.parse(raw);
    } catch(e){ return fallback; }
  }
  function writeLS(key, val){
    try { localStorage.setItem(key, JSON.stringify(val)); } catch(e){}
  }

  let saveTimer = null;
  function scheduleSave(){
    if(saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = null;
      writeLS(LS_KEYS.products, STORE.products);
      writeLS(LS_KEYS.orders, STORE.orders);
      writeLS(LS_KEYS.users, STORE.users);
      writeLS(LS_KEYS.logs, STORE.logs);
      writeLS(LS_KEYS.session, STORE.adminSession);
    }, 80);
  }
  function saveStore(/* storeKey optional */){ scheduleSave(); }

  function pruneLogs(limit){
    if(STORE.logs.length > limit){
      STORE.logs = STORE.logs.slice(-limit);
      saveStore();
    }
  }

  function currentAdminName(){
    return (STORE.adminSession && STORE.adminSession.name) || 'Admin';
  }

  function pushLog(entry){
    STORE.logs.push(Object.assign({}, entry, {
      timestamp: Date.now(),
      admin: currentAdminName()
    }));
    pruneLogs(500);
    saveStore();
    return STORE.logs[STORE.logs.length-1];
  }

  function addProduct(p){
    if(!p || typeof p.name !== 'string' || !p.name.trim()) throw new Error('Product name required');
    if(typeof p.price !== 'number' || p.price <= 0) throw new Error('Price must be > 0');
    if(typeof p.stock !== 'number' || p.stock < 0) p.stock = 0;
    const id = p.id || ('p' + (Date.now().toString(36)));
    const product = Object.assign({
      id,
      badge:null,
      jewel:'ring',
      image:'images/1.png',
      desc:'',
      has3D:false,
      anglesImage:null
    }, p, {stock: Math.max(0, Math.floor(p.stock||0)), price: Math.max(1, Math.round(p.price))});
    STORE.products.push(product);
    pushLog({action:'Product Created', target: product.name + ' ('+id+')', summary: `Added ₹${product.price} · ${product.cat} · stock ${product.stock}`});
    saveStore();
    syncWindowGlobals();
    return product;
  }
  function editProduct(id, patch){
    const i = STORE.products.findIndex(p=>p.id===id);
    if(i < 0) return null;
    const before = STORE.products[i];
    const after = Object.assign({}, before, patch || {});
    if(typeof after.stock === 'number') after.stock = Math.max(0, Math.floor(after.stock));
    if(typeof after.price === 'number') after.price = Math.max(1, Math.round(after.price));
    const diff = [];
    ['name','price','stock','cat','badge','image','desc'].forEach(k => {
      if(JSON.stringify(before[k]) !== JSON.stringify(after[k])) diff.push(k);
    });
    STORE.products[i] = after;
    pushLog({action:'Product Edited', target: after.name + ' ('+id+')', summary: diff.length ? 'Changed: ' + diff.join(', ') : 'No field changes recorded'});
    saveStore();
    syncWindowGlobals();
    return after;
  }
  function deleteProduct(id){
    const i = STORE.products.findIndex(p=>p.id===id);
    if(i < 0) return false;
    const rem = STORE.products.splice(i,1)[0];
    pushLog({action:'Product Deleted', target: rem.name + ' ('+id+')', summary: `Removed ₹${rem.price} · ${rem.cat}`});
    saveStore();
    syncWindowGlobals();
    return true;
  }
  function duplicateProduct(id){
    const src = STORE.products.find(p=>p.id===id);
    if(!src) return null;
    const copy = Object.assign({}, src, {
      id: 'p' + (Date.now().toString(36)),
      name: src.name + ' (Copy)',
      stock: 0
    });
    STORE.products.push(copy);
    pushLog({action:'Product Created', target: copy.name + ' ('+copy.id+')', summary: `Duplicated from ${id}`});
    saveStore();
    syncWindowGlobals();
    return copy;
  }
  function adjustStock(id, delta){
    const i = STORE.products.findIndex(p=>p.id===id);
    if(i < 0) return null;
    const before = STORE.products[i].stock;
    const after = Math.max(0, (STORE.products[i].stock||0) + delta);
    STORE.products[i].stock = after;
    if(delta !== 0){
      pushLog({action:'Stock Adjusted', target: STORE.products[i].name + ' ('+id+')', summary: `${before} → ${after} (${delta>=0?'+':''}${delta})`});
    }
    saveStore();
    syncWindowGlobals();
    return after;
  }
  function restockLowStock(){
    const low = STORE.products.filter(p => (p.stock||0) < 5);
    low.forEach(p => { p.stock = 25; });
    if(low.length){
      pushLog({action:'Stock Adjusted', target: `${low.length} products`, summary: 'Bulk restocked low-stock items to 25'});
    }
    saveStore();
    syncWindowGlobals();
    return low.length;
  }

  function setOrderStatus(orderId, newStatus, adminName){
    const order = STORE.orders[orderId];
    if(!order) return false;
    const oldStatus = order.status;
    if(oldStatus === newStatus) return true;
    if(newStatus === -1 && oldStatus > 2){
      return false;
    }
    if(oldStatus === 5 && newStatus !== -1) return false;
    if(newStatus === 5 && (oldStatus < 0 || oldStatus > 5)) return false;
    if(newStatus >= 0 && newStatus <= 5 && newStatus !== oldStatus + 1 && newStatus !== 5){
      if(!(newStatus === 5 && oldStatus <= 4)){
        // allow direct jump to Delivered via Mark as Delivered
      }
    }
    if(newStatus === -1 && oldStatus <= 2){
      (order.items||[]).forEach(it => {
        if(it.productId){
          const idx = STORE.products.findIndex(p=>p.id===it.productId);
          if(idx >= 0){ STORE.products[idx].stock = (STORE.products[idx].stock||0) + (it.qty||0); }
        }
      });
    }
    order.status = newStatus;
    const statusLabel = newStatus === -1 ? 'Cancelled' : (window.STEPS ? window.STEPS[newStatus]||('Step '+newStatus) : ('Step '+newStatus));
    const oldLabel = oldStatus === -1 ? 'Cancelled' : (window.STEPS ? window.STEPS[oldStatus]||('Step '+oldStatus) : ('Step '+oldStatus));
    pushLog({action:'Order Status Changed', target: orderId, summary: `${oldLabel} → ${statusLabel}`});
    saveStore();
    syncWindowGlobals();
    return true;
  }

  function registerUser(profile){
    if(!profile) return null;
    const exists = STORE.users.find(u => (u.email && profile.email && u.email.toLowerCase()===profile.email.toLowerCase()) || (u.mobile && profile.mobile && u.mobile===profile.mobile));
    const now = Date.now();
    if(exists){
      Object.assign(exists, profile, {updatedAt: now});
      return exists;
    }
    const user = Object.assign({joinedAt: now, addresses:[], newsletter:true}, profile, {updatedAt: now});
    STORE.users.push(user);
    saveStore();
    return user;
  }

  function seedAdminDemoData(force){
    const needsProducts = !STORE.products || STORE.products.length === 0 || force === 'products';
    const needsOrders = !STORE.orders || Object.keys(STORE.orders).length === 0 || force === 'orders';
    const needsUsers = !STORE.users || STORE.users.length === 0 || force === 'users';
    if(needsProducts){ STORE.products = JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)); }
    if(needsOrders){ STORE.orders = buildDemoOrders(); }
    if(needsUsers){ STORE.users = JSON.parse(JSON.stringify(DEMO_USERS)); }
    if(!STORE.logs) STORE.logs = [];
    if(!STORE.adminSession) STORE.adminSession = null;
    saveStore();
    syncWindowGlobals();
  }

  function initStore(){
    window.STORE = {
      products: readLS(LS_KEYS.products, null),
      orders: readLS(LS_KEYS.orders, null),
      users: readLS(LS_KEYS.users, null),
      logs: readLS(LS_KEYS.logs, []),
      adminSession: readLS(LS_KEYS.session, null)
    };
    const firstLoad = !STORE.products || !STORE.orders || !STORE.users;
    seedAdminDemoData();
    pruneLogs(500);
    syncWindowGlobals();
    return firstLoad;
  }

  function syncWindowGlobals(){
    if(typeof window !== 'undefined'){
      if(window.PRODUCTS && Array.isArray(STORE.products)){
        window.PRODUCTS.length = 0;
        STORE.products.forEach(p => window.PRODUCTS.push(p));
      }
      if(window.ORDERS && STORE.orders){
        Object.keys(window.ORDERS).forEach(k => delete window.ORDERS[k]);
        Object.assign(window.ORDERS, STORE.orders);
      }
    }
  }

  function resetAllDemoData(){
    Object.values(LS_KEYS).forEach(k => localStorage.removeItem(k));
  }

  // Helper: restore admin session from JWT token if present and valid
  function setAdminSessionFromToken(){
    try {
      const jwt = localStorage.getItem('ajora_admin_jwt');
      if (!jwt) return false;
      const payload = JSON.parse(atob(jwt.split('.')[1]));
      if (payload && payload.exp && payload.exp * 1000 > Date.now()) {
        STORE.adminSession = { loggedInAt: Date.now(), name: payload.name || 'Admin' };
        saveStore();
        return true;
      }
      // Token expired — clean up so stale data does not linger
      localStorage.removeItem('ajora_admin_jwt');
    } catch (e) {
      // Malformed token — clean up
      try { localStorage.removeItem('ajora_admin_jwt'); } catch(_){}
    }
    return false;
  }

  // Helper: clear JWT and admin session
  function clearAdminAuth(){
    localStorage.removeItem('ajora_admin_jwt');
    STORE.adminSession = null;
    saveStore();
  }

  function isAdminLoggedIn(){
    const jwt = localStorage.getItem('ajora_admin_jwt');
    if (jwt) {
      return setAdminSessionFromToken();
    }
    if (STORE.adminSession && STORE.adminSession.loggedInAt) {
      return true;
    }
    return false;
  }
  function adminLogin(name){
    STORE.adminSession = { loggedInAt: Date.now(), name: name || 'Admin' };
    pushLog({action:'Admin Logged In', target: STORE.adminSession.name, summary: 'Session started'});
    if(!localStorage.getItem('ajora_admin_jwt')){
      const localPayload = {
        id: 'admin_local_session',
        email: 'admin@ajoracollection.com',
        name: name || 'Admin',
        role: 'superadmin',
        exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60)
      };
      try {
        localStorage.setItem('ajora_admin_jwt', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' + btoa(JSON.stringify(localPayload)) + '.local');
      } catch(e){}
    }
    saveStore();
    return true;
  }
  function adminLogout(){
    const who = currentAdminName();
    pushLog({action:'Admin Logged Out', target: who, summary: 'Session ended'});
    clearAdminAuth();
    return true;
  }

  // expose
  Object.assign(window, {
    initStore,
    seedAdminDemoData,
    saveStore,
    pushLog,
    pruneLogs,
    addProduct,
    editProduct,
    deleteProduct,
    duplicateProduct,
    adjustStock,
    restockLowStock,
    setOrderStatus,
    registerUser,
    resetAllDemoData,
    isAdminLoggedIn,
    adminLogin,
    adminLogout,
    syncWindowGlobals,
    LS_KEYS
  });

  document.addEventListener('DOMContentLoaded', initStore);
})();
