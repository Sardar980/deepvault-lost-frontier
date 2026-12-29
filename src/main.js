import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
app.innerHTML = `
<div id="game">
  <header class="hud">
    <div class="brand">⛏ DEEPVAULT <small>LOST FRONTIER</small></div>
    <div class="stats"><span>DEPTH <b id="depth">12m</b></span><span>GOLD <b id="gold">0</b></span><span>HEALTH <b id="health">100</b></span><span>BOMBS <b id="bombs">6</b></span></div>
    <button id="pause">Ⅱ</button>
  </header>
  <div id="viewport">
    <div class="location">ABANDONED GOLD MINE <small>UNDERGROUND SECTOR 01</small></div>
    <div class="crosshair">＋</div>
    <div class="instructions">WASD / ARROWS TO MOVE · SPACE TO MINE</div>
    <div class="mobile-controls">
      <div class="pad"><button data-move="forward">▲</button><div><button data-move="left">◀</button><button data-move="back">▼</button><button data-move="right">▶</button></div></div>
      <div class="action-buttons"><button id="mine">⛏ MINE</button><button id="bomb">💣 BOMB</button></div>
    </div>
    <div id="message">YOUR EXPEDITION BEGINS</div>
  </div>
  <footer>CREATED BY SARDAR MOBEEN • MOBEEN DIGITAL SOLUTIONS</footer>
</div>`;

await import('./mission-engine.js');
await import('./audio-engine.js');

const $ = id => document.getElementById(id);
const viewport = $('viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090b0e);
scene.fog = new THREE.FogExp2(0x090b0e, .027);

const camera = new THREE.PerspectiveCamera(65, 1, .1, 180);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
viewport.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x8ca4bd,0x21170e,1.5));
const ceilingLight = new THREE.PointLight(0xffbd72,90,30);
ceilingLight.position.set(0,3,2);
scene.add(ceilingLight);
const fill = new THREE.PointLight(0x547b9b,24,22);
fill.position.set(0,1,-14);
scene.add(fill);

const rockMat = new THREE.MeshStandardMaterial({color:0x51483e,roughness:1});
const wallMat = new THREE.MeshStandardMaterial({color:0x302a25,roughness:1,side:THREE.BackSide});
const floorMat = new THREE.MeshStandardMaterial({color:0x3a3028,roughness:1});
const goldMat = new THREE.MeshStandardMaterial({color:0xdca83c,metalness:.65,roughness:.3,emissive:0x382000});
const coalMat = new THREE.MeshStandardMaterial({color:0x202328,roughness:.9});
const crystalMat = new THREE.MeshStandardMaterial({color:0x49c9dc,metalness:.5,roughness:.15,emissive:0x073b45});

const diamondMat=new THREE.MeshStandardMaterial({color:0xbcecff,metalness:.85,roughness:.08,emissive:0x244b66});
const emeraldMat=new THREE.MeshStandardMaterial({color:0x19c878,metalness:.55,roughness:.12,emissive:0x064d2b});
const tunnel = new THREE.Group();
let tunnelEnd = -48;
let sectorNumber = 1;
scene.add(tunnel);

// Natural curved tunnel shell, not block geometry.
const path = new THREE.CatmullRomCurve3([
 new THREE.Vector3(0,0,18),new THREE.Vector3(0,0,8),
 new THREE.Vector3(.3,0,-4),new THREE.Vector3(-.3,-.2,-17),
 new THREE.Vector3(0,-.4,-32),new THREE.Vector3(1,-.8,-48)
]);
const shell = new THREE.Mesh(new THREE.TubeGeometry(path,100,4.7,24,false),wallMat);
shell.receiveShadow = true;
tunnel.add(shell);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(9,100),floorMat);
floor.rotation.x=-Math.PI/2;
floor.position.set(0,-3.4,-13);
floor.receiveShadow=true;
tunnel.add(floor);

// Irregular rock formations and mineral deposits.
const deposits=[];
function rock(x,y,z,type='stone',scale=1){
 const geometry=new THREE.DodecahedronGeometry(1,2);
 const pos=geometry.attributes.position;
 for(let i=0;i<pos.count;i++){
  const v=new THREE.Vector3().fromBufferAttribute(pos,i);
  const n=1+Math.sin(v.x*13+z)*.10+Math.cos(v.y*17+x)*.08;
  v.multiplyScalar(n);pos.setXYZ(i,v.x,v.y,v.z);
 }
 geometry.computeVertexNormals();
 const material=type==='gold'?goldMat:type==='crystal'?crystalMat:type==='diamond'?diamondMat:type==='emerald'?emeraldMat:type==='coal'?coalMat:rockMat;
 const mesh=new THREE.Mesh(geometry,material);
 mesh.position.set(x,y,z);mesh.scale.set(scale*1.2,scale,scale);
 mesh.rotation.set(Math.random(),Math.random(),Math.random());
 mesh.castShadow=true;mesh.receiveShadow=true;
 mesh.userData={type,hits:type==='stone'?2:3};
 tunnel.add(mesh);deposits.push(mesh);
 if(type==='gold'){
  for(let i=0;i<4;i++){
   const shard=new THREE.Mesh(new THREE.OctahedronGeometry(.17),goldMat);
   shard.position.set((Math.random()-.5)*1.1,(Math.random()-.5)*.8,(Math.random()-.5)*.8);
   mesh.add(shard);
  }
 }
 return mesh;
}
for(let z=10;z>-48;z-=5){
 rock(-3.4,-1.5,z,Math.random()<.28?'gold':'stone',.8+Math.random()*.6);
 rock(3.5,-1.6,z-2,Math.random()<.08?'diamond':Math.random()<.12?'emerald':Math.random()<.20?'crystal':Math.random()<.4?'coal':'stone',.7+Math.random()*.7);
}
for(let i=0;i<18;i++) rock((Math.random()-.5)*7,-2.9,-Math.random()*48,'stone',.3+Math.random()*.4);
function extendTunnel(){
 const start=tunnelEnd;
 const end=start-60;
 const curve=new THREE.CatmullRomCurve3([
  new THREE.Vector3(1,-0.8,start+5),
  new THREE.Vector3(1,-0.8,start-15),
  new THREE.Vector3(1.3,-0.9,start-35),
  new THREE.Vector3(1,-1,end)
 ]);
 const shell=new THREE.Mesh(new THREE.TubeGeometry(curve,80,4.7,24,false),tunnelMat);
 shell.receiveShadow=true;
 tunnel.add(shell);
 const newFloor=new THREE.Mesh(new THREE.PlaneGeometry(9,64),floorMat);
 newFloor.rotation.x=-Math.PI/2;
 newFloor.position.set(1,-3.4,start-28);
 newFloor.receiveShadow=true;
 tunnel.add(newFloor);
 for(let z=start-5;z>end;z-=5){
  rock(-2.4,-1.5,z,Math.random()<.32?'gold':'stone',.8+Math.random()*.6);
  const r=Math.random();
  const type=r<.08?'diamond':r<.19?'emerald':r<.38?'crystal':r<.62?'coal':'stone';
  rock(3.1,-1.6,z-2,type,.7+Math.random()*.7);
 }
 for(let i=0;i<12;i++){
  rock((Math.random()-.5)*7,-2.9,end+Math.random()*60,'stone',.3+Math.random()*.4);
 }
 tunnelEnd=end;
 sectorNumber++;
 say('NEW SECTOR '+sectorNumber+' — '+Math.abs(end)+'m');
}

// Human miner: full articulated body, boots, clothing, helmet and pickaxe.
const miner=new THREE.Group();
scene.add(miner);
const skin=new THREE.MeshStandardMaterial({color:0xb77e57,roughness:.85});
const jacket=new THREE.MeshStandardMaterial({color:0x9b6331,roughness:.9});
const trousers=new THREE.MeshStandardMaterial({color:0x303b46,roughness:.95});
const bootMat=new THREE.MeshStandardMaterial({color:0x17191c,roughness:.9});
const helmetMat=new THREE.MeshStandardMaterial({color:0xe6b52e,metalness:.25,roughness:.45});
const metal=new THREE.MeshStandardMaterial({color:0x8d969d,metalness:.8,roughness:.3});

function capsule(parent,r,len,mat,x,y,z){
 const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,5,8),mat);
 m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}
function limb(parent,a,b,r,mat){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);
 const d=B.clone().sub(A);
 const m=new THREE.Mesh(new THREE.CylinderGeometry(r*.78,r,d.length(),10),mat);
 m.position.copy(A).add(B).multiplyScalar(.5);
 m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
 m.castShadow=true;parent.add(m);return m;
}
const body=new THREE.Group();miner.add(body);
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.72,6,12),jacket);
torso.position.y=1.55;torso.castShadow=true;body.add(torso);
const belt=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.13,12),bootMat);
belt.position.y=1.18;body.add(belt);
const head=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12),skin);
head.position.set(0,2.25,0);head.castShadow=true;body.add(head);
const helmet=new THREE.Mesh(new THREE.SphereGeometry(.31,16,10,0,Math.PI*2,0,Math.PI/2),helmetMat);
helmet.position.set(0,2.39,0);body.add(helmet);
const brim=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.055,20),helmetMat);
brim.position.set(0,2.36,0);body.add(brim);
const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.1,12),metal);
lamp.rotation.x=Math.PI/2;lamp.position.set(0,2.38,.28);body.add(lamp);
const headLamp=new THREE.SpotLight(0xffe4a3,85,27,.55,.5,1.4);
headLamp.position.set(0,2.4,.35);headLamp.target.position.set(0,1,-8);
body.add(headLamp,headLamp.target);

const leftArm=new THREE.Group(),rightArm=new THREE.Group();
leftArm.position.set(-.47,1.88,0);rightArm.position.set(.47,1.88,0);
body.add(leftArm,rightArm);
limb(leftArm,[0,0,0],[.02,-.48,.12],.14,jacket);
limb(rightArm,[0,0,0],[-.03,-.45,.15],.14,jacket);
capsule(leftArm,.105,.17,skin,.02,-.52,.12);
capsule(rightArm,.105,.17,skin,-.03,-.49,.15);

const legs=[];
for(const side of [-1,1]){
 const leg=new THREE.Group();leg.position.set(side*.23,1.05,0);body.add(leg);
 limb(leg,[0,0,0],[0,-.55,.02],.17,trousers);
 limb(leg,[0,-.55,.02],[0,-.91,.08],.14,trousers);
 const boot=new THREE.Mesh(new THREE.BoxGeometry(.3,.19,.43),bootMat);
 boot.position.set(0,-1.02,.16);boot.castShadow=true;leg.add(boot);
 legs.push(leg);
}
const backpack=new THREE.Mesh(new THREE.BoxGeometry(.62,.75,.3),bootMat);
backpack.position.set(0,1.6,-.36);body.add(backpack);
const pickaxe=new THREE.Group();rightArm.add(pickaxe);
const handle=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.95,9),new THREE.MeshStandardMaterial({color:0x714624}));
handle.rotation.z=-.5;handle.position.set(-.1,-.78,.15);pickaxe.add(handle);
const headPick=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.85,8),metal);
headPick.rotation.z=Math.PI/2;headPick.position.set(-.32,-.42,.15);pickaxe.add(headPick);
const tip=new THREE.Mesh(new THREE.ConeGeometry(.085,.35,8),metal);
tip.rotation.z=-Math.PI/2;tip.position.set(-.76,-.42,.15);pickaxe.add(tip);
miner.position.set(0,-2.35,9);

const keys={};
let moving=false,paused=false,health=100,gold=0,depth=12,swing=0,walk=0;
let bombs=6;
const activeBombs=new Set();
const message=$('message');
let msgTimer;
function say(s){
 message.textContent=s;message.classList.add('show');
 clearTimeout(msgTimer);msgTimer=setTimeout(()=>message.classList.remove('show'),1900);
}
function updateHUD(){
 $('gold').textContent=gold;$('health').textContent=health;$('depth').textContent=Math.max(0,Math.floor(depth))+'m';
 $('bombs').textContent=bombs;
}

window.addEventListener('deepvault:mission-reward',e=>{
 const reward=Math.max(0,Math.floor(Number(e.detail?.reward)||0));
 if(!reward)return;
 gold+=reward;
 say('EXPEDITION COMPLETE · BONUS +'+reward+' GOLD');
 updateHUD();
});
window.addEventListener('keydown',e=>{
 keys[e.code]=true;
 if(e.code==='Space'){e.preventDefault();mine();}
});
window.addEventListener('keyup',e=>keys[e.code]=false);

const moveNames={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD'};
document.querySelectorAll('[data-move]').forEach(btn=>{
 const code=moveNames[btn.dataset.move];
 btn.addEventListener('pointerdown',e=>{e.preventDefault();keys[code]=true;});
 for(const event of ['pointerup','pointercancel','pointerleave'])
  btn.addEventListener(event,()=>keys[code]=false);
});
$('mine').addEventListener('pointerdown',mine);
$('bomb').addEventListener('pointerdown',placeBomb);
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'▶':'Ⅱ';say(paused?'PAUSED':'EXPEDITION RESUMED');};

function oreValue(type){
 const base={gold:25,crystal:80,diamond:250,emerald:180,coal:8};
 const value=base[type]||0;
 const depthBonus=1+Math.floor(Math.max(0,depth)/100)*0.15;
 return Math.round(value*depthBonus);
}

function mine(){
 if(paused||swing>0)return;
 swing=.01;
 const target=deposits.filter(d=>d.parent===tunnel&&d.position.z<miner.position.z+1&&d.position.z>miner.position.z-5)
  .sort((a,b)=>a.position.distanceTo(miner.position)-b.position.distanceTo(miner.position))[0];
 if(!target){say('NO ROCK IN REACH · MOVE CLOSER');return;}
 target.userData.hits--;
 window.dispatchEvent(new CustomEvent('deepvault:dig',{detail:{kind:target.userData.type}}));
 target.scale.multiplyScalar(.91);
 target.rotation.x+=.17;target.rotation.z+=.12;
 const particles=new THREE.Group();tunnel.add(particles);
 for(let i=0;i<8;i++){
  const p=new THREE.Mesh(new THREE.DodecahedronGeometry(.07),rockMat);
  p.position.copy(target.position);
  p.userData.velocity=new THREE.Vector3((Math.random()-.5)*.16,Math.random()*.15,Math.random()*.12);
  particles.add(p);
 }
 setTimeout(()=>tunnel.remove(particles),700);
 if(target.userData.hits<=0){
  const type=target.userData.type;
  if(type!=='stone')window.dispatchEvent(new CustomEvent('deepvault:ore',{detail:{kind:type}}));
  if(type==='gold'){gold+=oreValue(type);say('GOLD ORE FOUND  +25');}
  else if(type==='crystal'){gold+=oreValue(type);say('RARE CRYSTAL FOUND  +80');}
  else if(type==='diamond'){gold+=oreValue(type);say('DIAMOND FOUND +250');}
  else if(type==='emerald'){gold+=oreValue(type);say('EMERALD FOUND +180');}
  else if(type==='coal'){gold+=oreValue(type);say('COAL COLLECTED  +8');}
  else say('ROCK CLEARED · TUNNEL OPENED');
  tunnel.remove(target);deposits.splice(deposits.indexOf(target),1);updateHUD();
 }else say('PICKAXE STRIKE · KEEP MINING');
}

function placeBomb(){
 if(paused)return;
 if(bombs<=0){say('NO EXPLOSIVES LEFT · RETURN TO SURFACE');return;}
 if(activeBombs.size>=2){say('ONLY TWO ACTIVE CHARGES ALLOWED');return;}
 bombs--;updateHUD();
 const charge=new THREE.Group();
 const shell=new THREE.Mesh(
  new THREE.SphereGeometry(.24,16,12),
  new THREE.MeshStandardMaterial({color:0x252a2c,metalness:.75,roughness:.35})
 );
 charge.add(shell);
 const cap=new THREE.Mesh(
  new THREE.CylinderGeometry(.09,.12,.12,12),
  new THREE.MeshStandardMaterial({color:0xb98a38,metalness:.6})
 );
 cap.position.y=.22;charge.add(cap);
 const fuse=new THREE.Mesh(
  new THREE.SphereGeometry(.055,8,8),
  new THREE.MeshBasicMaterial({color:0xff4b18})
 );
 fuse.position.y=.32;charge.add(fuse);
 charge.position.set(miner.position.x,miner.position.y-1.95,miner.position.z-1.1);
 scene.add(charge);activeBombs.add(charge);
 say('EXPLOSIVE PLANTED · MOVE AWAY!');
 const started=performance.now();
 const blink=setInterval(()=>{
  if(!activeBombs.has(charge)){clearInterval(blink);return;}
  fuse.material.color.setHex(Math.floor(performance.now()/120)%2?0xff2200:0xffcc33);
 },120);
 setTimeout(()=>{
  clearInterval(blink);
  if(!activeBombs.has(charge))return;
  const center=charge.position.clone();
  scene.remove(charge);activeBombs.delete(charge);
  const blast=new THREE.Group();scene.add(blast);
  const flash=new THREE.Mesh(
   new THREE.SphereGeometry(.5,20,16),
   new THREE.MeshBasicMaterial({color:0xff9b32,transparent:true,opacity:.85})
  );
  flash.position.copy(center);blast.add(flash);
  const ring=new THREE.Mesh(
   new THREE.TorusGeometry(1.5,.13,8,32),
   new THREE.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.9})
  );
  ring.position.copy(center);ring.rotation.x=Math.PI/2;blast.add(ring);
  for(let i=0;i<34;i++){
   const particle=new THREE.Mesh(
    new THREE.DodecahedronGeometry(.09+Math.random()*.13),
    new THREE.MeshStandardMaterial({color:[0x8a7762,0xb5a18a,0xffa33c][i%3]})
   );
   particle.position.copy(center);
   particle.userData.velocity=new THREE.Vector3((Math.random()-.5)*.34,Math.random()*.3,(Math.random()-.5)*.34);
   blast.add(particle);
  }
  const affected=deposits.filter(d=>d.parent===tunnel&&d.position.distanceTo(center)<5.2);
  let recovered=0;
  for(const target of affected){
   const type=target.userData.type;
   if(type!=='stone')window.dispatchEvent(new CustomEvent('deepvault:ore',{detail:{kind:type}}));
   if(type==='gold'){gold+=oreValue(type);recovered++;}
   else if(type==='crystal'){gold+=oreValue(type);recovered++;}
   else if(type==='diamond'){gold+=oreValue(type);recovered++;}
   else if(type==='emerald'){gold+=oreValue(type);recovered++;}
   else if(type==='coal'){gold+=oreValue(type);recovered++;}
   else recovered++;
   tunnel.remove(target);
   const index=deposits.indexOf(target);
   if(index>=0)deposits.splice(index,1);
  }
  const danger=miner.position.distanceTo(center);
  if(danger<2.5){
   health=Math.max(0,health-35);
   say('BLAST DAMAGE · HEALTH -35');
   if(health===0){paused=true;say('EXPEDITION FAILED · HEALTH DEPLETED');}
  }else{
   say(`BLAST COMPLETE · ${recovered} ROCKS CLEARED · ORE +${gold}`);
  }
  updateHUD();
  const born=performance.now();
  function animateBlast(){
   const t=(performance.now()-born)/750;
   if(t>=1){scene.remove(blast);return;}
   flash.scale.setScalar(1+t*7);flash.material.opacity=.85*(1-t);
   ring.scale.setScalar(1+t*2.4);ring.material.opacity=1-t;
   for(const p of blast.children.slice(2)){
    p.position.addScaledVector(p.userData.velocity,1);
    p.userData.velocity.y-=.012;
   }
   requestAnimationFrame(animateBlast);
  }
  animateBlast();
 },3000);
}

const clock=new THREE.Clock();
const desiredCamera=new THREE.Vector3();
function resize(){
 const w=viewport.clientWidth,h=viewport.clientHeight;
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
}
new ResizeObserver(resize).observe(viewport);resize();

function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04);
 if(!paused){
  let x=0,z=0;
  if(keys.KeyW||keys.ArrowUp)z-=1;
  if(keys.KeyS||keys.ArrowDown)z+=1;
  if(keys.KeyA||keys.ArrowLeft)x-=1;
  if(keys.KeyD||keys.ArrowRight)x+=1;
  moving=!!(x||z);
  if(moving){
   const len=Math.hypot(x,z);x/=len;z/=len;
   miner.position.x=THREE.MathUtils.clamp(miner.position.x+x*dt*3.1,-2.3,2.3);
   miner.position.z=THREE.MathUtils.clamp(miner.position.z+z*dt*3.1,tunnelEnd-5,14);
   body.rotation.y=THREE.MathUtils.damp(body.rotation.y,Math.atan2(x,-z),8,dt);
   walk+=dt*9;
   legs[0].rotation.x=Math.sin(walk)*.55;legs[1].rotation.x=-Math.sin(walk)*.55;
  }else{
   legs.forEach(l=>l.rotation.x=THREE.MathUtils.damp(l.rotation.x,0,8,dt));
  }
  if(swing>0){
   swing+=dt*5.5;
   rightArm.rotation.x=-Math.sin(Math.min(swing,Math.PI))*.95;
   pickaxe.rotation.x=-Math.sin(Math.min(swing,Math.PI))*1.15;
   if(swing>=Math.PI){swing=0;rightArm.rotation.x=0;pickaxe.rotation.x=0;}
  }
  if(miner.position.z<tunnelEnd+18)extendTunnel();
  depth=12+Math.max(0,9-miner.position.z)*2.4;
  desiredCamera.set(miner.position.x*.55,1.4,miner.position.z+6.8);
  camera.position.lerp(desiredCamera,1-Math.exp(-4*dt));
  camera.lookAt(miner.position.x,miner.position.y+1.1,miner.position.z-3.3);
  ceilingLight.position.set(miner.position.x,2.8,miner.position.z+1);
  headLamp.position.set(miner.position.x,miner.position.y+2.4,miner.position.z+.35);
  headLamp.target.position.set(miner.position.x,miner.position.y,miner.position.z-9);
  updateHUD();
 }
 renderer.render(scene,camera);
}
animate();
say('WASD TO WALK · SPACE TO DIG');
