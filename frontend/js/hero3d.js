let THREE = null;
let RoomEnvironment = null;

function goldMaterial(){
  return new THREE.MeshStandardMaterial({ color: 0xC9A467, metalness: 1, roughness: 0.28 });
}
function gemMaterial(){
  return new THREE.MeshPhysicalMaterial({
    color: 0xF6E6C8, metalness: 0, roughness: 0.02, transmission: 0.9,
    ior: 2.4, thickness: 0.6, clearcoat: 1, clearcoatRoughness: 0.05
  });
}

function buildRing(){
  const group = new THREE.Group();
  const gold = goldMaterial();
  const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.16, 48, 128), gold);
  band.rotation.x = Math.PI / 2;
  band.position.y = -0.55;
  group.add(band);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), gemMaterial());
  gem.scale.y = 1.15;
  gem.position.y = 0.42;
  group.add(gem);

  for(let i=0;i<4;i++){
    const a = (i/4) * Math.PI * 2;
    const prong = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 8), gold);
    prong.position.set(Math.cos(a)*0.32, 0.08, Math.sin(a)*0.32);
    prong.rotation.x = Math.PI;
    group.add(prong);
  }
  return group;
}

function buildNecklace(){
  const group = new THREE.Group();
  const gold = goldMaterial();

  const pts = [
    new THREE.Vector3(-1.7, 0.95, -0.1),
    new THREE.Vector3(-1.0, 0.15, 0.22),
    new THREE.Vector3(-0.4, -0.28, 0.34),
    new THREE.Vector3(0, -0.4, 0.36),
    new THREE.Vector3(0.4, -0.28, 0.34),
    new THREE.Vector3(1.0, 0.15, 0.22),
    new THREE.Vector3(1.7, 0.95, -0.1),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const chain = new THREE.Mesh(new THREE.TubeGeometry(curve, 84, 0.045, 8, false), gold);
  group.add(chain);

  const bail = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 12, 24), gold);
  bail.position.set(0, -0.42, 0.36);
  bail.rotation.x = Math.PI / 2;
  group.add(bail);

  const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), gemMaterial());
  pendant.scale.y = 1.7;
  pendant.position.set(0, -0.92, 0.36);
  group.add(pendant);

  [-0.85, 0.85].forEach(x=>{
    const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gemMaterial());
    g.position.set(x, 0.02, 0.29);
    group.add(g);
  });

  group.position.y += 0.15;
  return group;
}

function bindDrag(canvas, state){
  let dragging = false, lastX = 0;
  canvas.style.touchAction = 'pan-y';
  function down(e){ dragging = true; lastX = (e.touches ? e.touches[0].clientX : e.clientX); }
  function move(e){
    if(!dragging) return;
    const x = (e.touches ? e.touches[0].clientX : e.clientX);
    const dx = x - lastX; lastX = x;
    state.dragRot += dx * 0.012;
    if(e.cancelable) e.preventDefault();
  }
  function up(){ dragging = false; }
  canvas.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  canvas.addEventListener('touchstart', down, { passive: true });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', up);
}

function createSceneForCanvas(canvas, type){
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0.2, 4.4);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const key = new THREE.PointLight(0xE7CDA0, 3.4, 20); key.position.set(3, 4, 3); scene.add(key);
  const rim = new THREE.PointLight(0xB8935A, 2.6, 20); rim.position.set(-3, -2, -3); scene.add(rim);
  scene.add(new THREE.AmbientLight(0x332a1e, 0.6));

  const mesh = type === 'necklace' ? buildNecklace() : buildRing();
  scene.add(mesh);

  function resize(){
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if(w === 0 || h === 0) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  const state = { autoRot: 0, dragRot: 0 };
  bindDrag(canvas, state);

  return { renderer, scene, camera, mesh, state, resize };
}

window.__hero3D = { scrollProgress: 0 };
let hero3DControllers = [];
let hero3DInited = false;
let hero3DLoopRunning = false;

function loop(t){
  if(!hero3DControllers.length || !document.querySelector('.jewel-canvas')){
    hero3DLoopRunning = false;
    return;
  }
  hero3DControllers.forEach(c=>{
    c.state.autoRot += 0.0022;
    c.mesh.rotation.y = c.state.autoRot + (window.__hero3D.scrollProgress||0) * Math.PI * 3 + c.state.dragRot;
    c.mesh.rotation.z = Math.sin(t * 0.0004) * 0.04;
    c.renderer.render(c.scene, c.camera);
  });
  requestAnimationFrame(loop);
}

window.initHero3D = async function(){
  const canvases = document.querySelectorAll('.jewel-canvas');
  if(!canvases.length || hero3DInited) return;
  hero3DInited = true;
  try {
    if(!THREE){
      const [threeMod, envMod] = await Promise.all([
        import('three'),
        import('three/addons/environments/RoomEnvironment.js')
      ]);
      THREE = threeMod;
      RoomEnvironment = envMod.RoomEnvironment;
    }
  } catch(err){
    hero3DInited = false;
    canvases.forEach(canvas=>{
      if(window.jewel){ canvas.outerHTML = window.jewel(canvas.dataset.type); }
    });
    return;
  }

  canvases.forEach(canvas=>{
    try{
      const controller = createSceneForCanvas(canvas, canvas.dataset.type);
      controller.resize();
      hero3DControllers.push(controller);
    } catch(err){
      if(window.jewel){ canvas.outerHTML = window.jewel(canvas.dataset.type); }
    }
  });
  if(hero3DControllers.length > 0){
    window.addEventListener('resize', ()=>hero3DControllers.forEach(c=>c.resize()));
    if(!hero3DLoopRunning){
      hero3DLoopRunning = true;
      requestAnimationFrame(loop);
    }
  }
};

if(document.querySelector('.jewel-canvas')){
  window.initHero3D();
}
