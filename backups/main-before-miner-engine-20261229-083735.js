import * as THREE from 'three';
import './style.css';

const $ = (id) => document.getElementById(id);
document.querySelector('#app').innerHTML = `
<div id="game">
  <header class="topbar">
    <div class="brand"><div class="brand-icon">◆</div><div><b>DEEPVAULT</b><small>LOST FRONTIER</small></div></div>
    <div class="stats"><span>🪙 <b id="coins">250</b></span><span>💎 <b id="gems">0</b></span><span>⭐ <b id="level">1</b></span></div>
    <button id="pause" class="iconbtn">Ⅱ</button>
  </header>
  <main id="viewport">
    <div class="scene-title"><span>EXPEDITION 01</span><b>THE FORGOTTEN MINE</b><small id="depth">DEPTH 0 M</small></div>
    <div id="crosshair">＋</div>
    <div class="hint" id="hint">TAP A BLOCK TO DIG</div>
    <div class="bottom-hud">
      <div class="toolbox"><button class="tool selected" data-tool="pick">⛏️<small>PICKAXE</small></button><button class="tool" data-tool="drill">🔩<small>DRILL</small></button><button class="tool" data-tool="scan">📡<small>SCANNER</small></button></div>
      <div class="health"><span>HEALTH</span><div class="bar"><i id="healthbar"></i></div><b id="health">100</b></div>
    </div>
    <div class="toast" id="toast"></div>
  </main>
  <aside class="sidepanel">
    <div class="panel-heading">EXPEDITION LOG <span>● LIVE</span></div>
    <div class="mission"><small>ACTIVE OBJECTIVE</small><b id="mission">Unearth 5 treasures</b><div class="bar"><i id="missionbar"></i></div><small id="progress">0 / 5 DISCOVERED</small></div>
    <div class="panel-heading">DISCOVERIES</div>
    <div class="discoveries"><div>🪨 <span>Stone</span><b id="stone">0</b></div><div>🟡 <span>Gold</span><b id="gold">0</b></div><div>💎 <span>Diamonds</span><b id="diamond">0</b></div><div>🏺 <span>Relics</span><b id="relic">0</b></div></div>
    <div class="panel-heading">FIELD EQUIPMENT</div>
    <div class="upgrade"><div><b>⛏️ Reinforced Pickaxe</b><small>Dig faster and deeper</small></div><button id="upgrade">UPGRADE · 150</button></div>
    <button id="newmission" class="goldbtn">NEXT EXPEDITION</button>
    <div class="footer-note">CREATED BY SARDAR MOBEEN<br/>MOBEEN DIGITAL SOLUTIONS</div>
  </aside>
</div>`;

await import('./features.js');

const viewport = $('viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x11151b);
scene.fog = new THREE.FogExp2(0x11151b, 0.012);
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 500);
camera.position.set(13, 17, 22);
camera.lookAt(0, 0, 0);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
viewport.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9ab5d0, 0x322315, 2));
const sun = new THREE.DirectionalLight(0xffd39a, 3.2);
sun.position.set(-8, 18, 12);
sun.castShadow = true;
scene.add(sun);
const warm = new THREE.PointLight(0xffa83d, 30, 30);
warm.position.set(0, 5, 0);
scene.add(warm);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(200,200), new THREE.MeshStandardMaterial({color:0x25211c, roughness:1}));
ground.rotation.x = -Math.PI/2;
ground.position.y = -7.8;
scene.add(ground);

const grid = new THREE.Group();
scene.add(grid);
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const blocks = [];
const rewards = ['stone','stone','stone','gold','gold','diamond','relic','bomb','stone','gold'];
const materials = {
 stone: new THREE.MeshStandardMaterial({color:0x77746d, roughness:1}),
 dirt: new THREE.MeshStandardMaterial({color:0x72513a, roughness:1}),
 gold: new THREE.MeshStandardMaterial({color:0xd5a32c, metalness:.65, roughness:.3, emissive:0x382000}),
 diamond: new THREE.MeshStandardMaterial({color:0x41d9e9, metalness:.5, roughness:.15, emissive:0x073c4b}),
 relic: new THREE.MeshStandardMaterial({color:0xb88a4c, metalness:.7, roughness:.3}),
 bomb: new THREE.MeshStandardMaterial({color:0x28282a, roughness:.45}),
};
const counts = {stone:0,gold:0,diamond:0,relic:0};
let coins=250, gems=0, health=100, level=1, xp=0, dug=0, treasures=0, power=1, tool='pick', depth=0, missionGoal=5, paused=false;
let toastTimer;
function toast(message) {
 const el=$('toast'); el.textContent=message; el.classList.add('show');
 clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2100);
}
window.deepvaultToast = toast;
function updateUI(){
 $('coins').textContent=coins; $('gems').textContent=gems; $('level').textContent=level;
 $('health').textContent=health; $('healthbar').style.width=health+'%';
 $('depth').textContent=`DEPTH ${depth*3} M`;
 for(const k in counts) $(k).textContent=counts[k];
 $('progress').textContent=`${treasures} / ${missionGoal} DISCOVERED`;
 $('missionbar').style.width=Math.min(100,treasures/missionGoal*100)+'%';
}
function addBlock(x,z,y,kind){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(1.92,1.92,1.92),materials[kind==='stone'?'stone':'dirt']);
 mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true;
 mesh.userData={x,z,y,kind};
 grid.add(mesh); blocks.push(mesh);
}
function createLayer(){
 grid.clear(); blocks.length=0;
 for(let x=-6;x<=6;x++) for(let z=-6;z<=6;z++){
   const roll=Math.random();
   let kind=roll<.11?'gold':roll<.145?'diamond':roll<.17?'relic':roll<.19?'bomb':'stone';
   if(Math.abs(x)<=1 && Math.abs(z)<=1) kind='stone';
   addBlock(x*2,z*2,0,kind);
 }
 depth++;
 $('depth').textContent=`DEPTH ${depth*3} M`;
}
createLayer();

const pick = new THREE.Mesh(new THREE.ConeGeometry(.32,.9,6),new THREE.MeshStandardMaterial({color:0xc69b4f,metalness:.8,roughness:.25}));
pick.rotation.z=Math.PI/2; pick.position.set(0,1.2,8); scene.add(pick);

function dig(mesh){
 if(paused || !mesh || !grid.children.includes(mesh)) return;
 const {kind}=mesh.userData;
 window.dispatchEvent(new CustomEvent('deepvault:dig',{detail:{kind}}));
 grid.remove(mesh); blocks.splice(blocks.indexOf(mesh),1);
 dug++; xp+=10; counts[kind] = (counts[kind]||0)+1;
 if(kind==='gold'){coins+=65; treasures++; toast('GOLD DISCOVERED  +65 COINS');}
 else if(kind==='diamond'){gems++; coins+=120; treasures++; toast('RARE DIAMOND FOUND!');}
 else if(kind==='relic'){coins+=200; treasures++; toast('ANCIENT RELIC RECOVERED!');}
 else if(kind==='bomb'){
   health=Math.max(0,health-25); toast('⚠ HIDDEN MINE! -25 HEALTH');
   if(health===0){health=100; coins=Math.max(0,coins-100); toast('EXPEDITION FAILED · RESPAWNED');}
 } else {coins+=2; }
 if(tool==='drill') coins=Math.max(0,coins-1);
 if(xp>=level*100){xp=0;level++;coins+=100;toast('LEVEL UP! +100 COINS');}
 if(treasures>=missionGoal) toast('MISSION COMPLETE! REWARD +300 COINS');
 if(blocks.length===0){createLayer();toast('NEW UNDERGROUND LAYER DISCOVERED');}
 updateUI();
}
renderer.domElement.addEventListener('pointerdown',e=>{
 const rect=renderer.domElement.getBoundingClientRect();
 pointer.x=((e.clientX-rect.left)/rect.width)*2-1;
 pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;
 raycaster.setFromCamera(pointer,camera);
 const hits=raycaster.intersectObjects(blocks,false);
 if(hits.length) dig(hits[0].object);
});
document.querySelectorAll('.tool').forEach(btn=>btn.addEventListener('click',()=>{
 document.querySelectorAll('.tool').forEach(b=>b.classList.remove('selected'));
 btn.classList.add('selected'); tool=btn.dataset.tool;
 toast(tool==='scan'?'SCANNER: LOOK FOR RARE TREASURES':tool.toUpperCase()+' EQUIPPED');
 if(tool==='scan'){
  blocks.forEach(b=>{if(['gold','diamond','relic'].includes(b.userData.kind)) b.material=materials[b.userData.kind];});
 }
}));
$('upgrade').addEventListener('click',()=>{
 if(coins<150){toast('NOT ENOUGH COINS');return;}
 coins-=150;power++;$('upgrade').textContent=`UPGRADED · LV ${power}`;toast('PICKAXE UPGRADED');updateUI();
});
$('newmission').addEventListener('click',()=>{
 missionGoal+=5;treasures=0;
 $('mission').textContent=`Recover ${missionGoal} treasures`;
 coins+=300;toast('NEW EXPEDITION UNLOCKED · +300 COINS');updateUI();
});
$('pause').addEventListener('click',()=>{paused=!paused;$('pause').textContent=paused?'▶':'Ⅱ';toast(paused?'EXPEDITION PAUSED':'EXPEDITION RESUMED');});

let dragging=false,lastX=0,lastY=0,rotation=0;
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;});
window.addEventListener('pointerup',()=>dragging=false);
window.addEventListener('pointermove',e=>{
 if(!dragging || e.buttons!==1)return;
 const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
 rotation+=dx*.004;
 camera.position.x=Math.sin(rotation)*25;
 camera.position.z=Math.cos(rotation)*25;
 camera.position.y=Math.max(9,Math.min(24,camera.position.y-dy*.04));
 camera.lookAt(0,0,0);
});
function resize(){
 const w=viewport.clientWidth,h=viewport.clientHeight;
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
}
new ResizeObserver(resize).observe(viewport);resize();
function animate(){
 requestAnimationFrame(animate);
 if(!paused){pick.rotation.x+=.003;warm.intensity=28+Math.sin(Date.now()*.001)*3;}
 renderer.render(scene,camera);
}
animate();updateUI();
toast('WELCOME EXPLORER · START DIGGING');
