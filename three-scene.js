/* ひるまち食堂 v0.9.0 — 小さな粘土の店先。Three.js は vendor/ に同梱しています。 */
import * as THREE from './vendor/three.module.js';

const canvas=document.querySelector('#three-map');
const fallback=document.querySelector('#map');
window.threeActive=false;
let renderer,scene,camera,root,townGroup,light,fill,clock;
const townIds=['greengrocer','fishmonger','flower','bath','wagashi','photo','book','lantern'];
let ready=false,raf=0,dragging=false,lastX=0,lastY=0,pinchStart=0,scale=1,offsetX=0,offsetY=0,lastTap=0,lastFrame=0,frameTotal=0,frameCount=0,autoFallback=false,qualityReduced=false;
const townOpenAt=new Map();
const pointers=new Map();
const actors=[];
const actorMap=new Map();
let actorSyncAt=-1;
const palette={ground:0xe8c993,wood:0x9a5d3b,woodDark:0x653b2d,cream:0xffe9b4,red:0xb94e38,indigo:0x28515b,green:0x68824e,skin:0xf1b899,ink:0x3c2c27,night:0x203f4a};
const mat=(color,rough=.9)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:0,flatShading:true});
const mats={ground:mat(palette.ground),wood:mat(palette.wood),woodDark:mat(palette.woodDark),cream:mat(palette.cream),red:mat(palette.red),indigo:mat(palette.indigo),green:mat(palette.green),skin:mat(palette.skin),ink:mat(palette.ink),white:mat(0xfff6d7)};
function box(w,h,d,m){return new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m)}
function cyl(r,h,m,segments=8){return new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),m)}
function sphere(r,m){return new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),m)}
function roundedPart(r,h,m){const g=new THREE.Group();const body=cyl(r,h-2*r,m);const a=sphere(r,m),b=sphere(r,m);a.position.y=(h/2-r);b.position.y=-(h/2-r);g.add(body,a,b);return g}
function shadow(mesh,receive=false){mesh.castShadow=true;mesh.receiveShadow=receive;return mesh}
function addBox(parent,w,h,d,m,x,y,z){const o=shadow(box(w,h,d,m));o.position.set(x,y,z);parent.add(o);return o}
function buildShop(){
  root=new THREE.Group();scene.add(root);
  const ground=addBox(root,13,.25,15,mats.ground,0,-.2,0);ground.receiveShadow=true;
  addBox(root,9,.22,6,mats.woodDark,0,.02,0);
  addBox(root,6,.8,1.5,mats.wood,0,.6,-.65);
  addBox(root,6,.18,1.7,mats.cream,0,1.05,-.65);
  addBox(root,6,.28,.18,mats.red,0,1.25,-1.52);
  const roof=shadow(new THREE.Mesh(new THREE.ConeGeometry(3.4,.55,4),mats.red),false);roof.rotation.y=Math.PI/4;roof.scale.set(1,.8,.55);roof.position.set(0,2.18,.25);root.add(roof);
  for(const x of [-2.4,-1.2,0,1.2,2.4])addBox(root,.48,.22,.2,mats.cream,x,1.27,-1.64);
  addBox(root,7,.18,.18,mats.woodDark,0,2.45,-.2);
  addBox(root,7,.14,.18,mats.woodDark,0,2.28,.15);
  addBox(root,7,.12,.18,mats.red,0,2.62,.15);
  addBox(root,.16,2.4,.16,mats.woodDark,-3.55,1.2,.1);addBox(root,.16,2.4,.16,mats.woodDark,3.55,1.2,.1);
  for(const x of [-3.1,3.1]){const lamp=shadow(sphere(.32,mats.red));lamp.position.set(x,1.75,-1.15);root.add(lamp)}
  for(const x of [-2.3,0,2.3]){const pot=shadow(cyl(.28,.45,mats.woodDark));pot.position.set(x,.36,1.6);root.add(pot);const tree=shadow(sphere(.65,mats.green));tree.position.set(x,.95,1.6);root.add(tree)}
  for(let i=0;i<4;i++){const t=shadow(cyl(.45,.12,mats.cream));t.position.set(-2+i*1.35,.25,1);root.add(t)}
  const sign=addBox(root,2.4,.72,.12,mats.cream,0,2.1,-1.6);sign.rotation.z=-.02;
}
function buildTown(){
  townGroup=new THREE.Group();townGroup.visible=false;scene.add(townGroup);
  addBox(townGroup,13,.22,9,mats.woodDark,0,-.15,0);
  for(let i=0;i<8;i++){
    const g=new THREE.Group();g.position.set((i%4-1.5)*2.6,0,Math.floor(i/4)*2.8-1.2);
    const facadeMat=mats.cream.clone(), roofMat=mats.red.clone(), lampMat=mats.cream.clone();
    addBox(g,2.2,.22,2,mats.woodDark,0,.1,0);addBox(g,1.8,1.4,.18,facadeMat,0,.85,-.8);addBox(g,2,.18,.2,roofMat,0,1.65,-.84);
    const lamp=shadow(sphere(.18,lampMat));lamp.position.set(0,1.25,-1);g.add(lamp);g.userData.index=i;g.userData.facadeMat=facadeMat;g.userData.roofMat=roofMat;g.userData.lampMat=lampMat;townGroup.add(g);
    if(i===0||i===1){for(let n=0;n<3;n++){const produce=shadow(sphere(.18,i===0?mats.green:mats.indigo));produce.position.set(-.55+n*.55,.35,-.98);g.add(produce);}}
    if(i===2){for(let n=0;n<3;n++){const stem=shadow(cyl(.035,.5,mats.green));stem.position.set(-.5+n*.5,.48,-.98);g.add(stem);const bloom=shadow(sphere(.14,mats.red));bloom.position.set(-.5+n*.5,.76,-.98);g.add(bloom);}}
    if(i===3){const chimney=shadow(cyl(.18,1,mats.woodDark));chimney.position.set(.55,1.9,-.25);g.add(chimney);}
    if(i===4){const sweets=shadow(cyl(.28,.12,mats.red));sweets.position.set(0,.38,-1);g.add(sweets);}
    if(i===5){const frame=shadow(box(.7,.55,.08,mats.woodDark));frame.position.set(0,.8,-.98);g.add(frame);}
    if(i===6){for(let n=0;n<3;n++)addBox(g,.55,.12,.38,mats.woodDark,-.5+n*.5,.35,-1);}
    if(i===7){const lantern=shadow(sphere(.22,mats.red));lantern.position.set(0,.85,-1);g.add(lantern);}
  }
}
function createActor(name,role,index,customer=false){
  const g=new THREE.Group();g.userData={name,role,customer,index};
  const body=shadow(roundedPart(.27,.72,customer?mats.cream:[mats.red,mats.indigo,mats.green,mats.wood][role]||mats.red));body.position.y=.78;g.add(body);
  const head=shadow(sphere(.38,mats.skin));head.position.y=1.38;g.add(head);
  const hair=shadow(sphere(.4,customer?mats.ink:[mats.ink,mats.woodDark,mats.ink,mats.woodDark][role]||mats.ink));hair.scale.set(1,.45,1);hair.position.y=1.65;g.add(hair);
  const left=shadow(roundedPart(.09,.48,mats.skin));left.position.set(-.36,.87,0);g.add(left);
  const right=shadow(roundedPart(.09,.48,mats.skin));right.position.set(.36,.87,0);g.add(right);
  for(const x of [-.14,.14]){const leg=shadow(roundedPart(.1,.48,mats.indigo));leg.position.set(x,.3,0);g.add(leg)}
  if(!customer){const hat=shadow(cyl(.26,.14,role===0?mats.cream:role===1?mats.red:mats.indigo));hat.position.y=1.78;g.add(hat)}
  if(role===0&&!customer){const bowl=shadow(cyl(.18,.07,mats.cream));bowl.rotation.x=Math.PI/2;bowl.position.set(0,.9,-.38);g.add(bowl)}
  const eyeL=shadow(sphere(.045,mats.ink));eyeL.position.set(-.12,1.43,-.35);g.add(eyeL);
  const eyeR=shadow(sphere(.045,mats.ink));eyeR.position.set(.12,1.43,-.35);g.add(eyeR);
  const cheekL=shadow(sphere(.055,mats.red));cheekL.position.set(-.2,1.28,-.34);g.add(cheekL);
  const cheekR=shadow(sphere(.055,mats.red));cheekR.position.set(.2,1.28,-.34);g.add(cheekR);
  const mouth=shadow(sphere(.045,mats.ink));mouth.scale.set(.8,.45,.35);mouth.position.set(0,1.28,-.39);g.add(mouth);
  g.scale.setScalar(customer?1.08:1.28);
  g.position.set((index%4-1.5)*1.25,.15,customer?1.2+(index%2)*.55:-1.35+(index%3)*.28);
  root.add(g);actors.push(g);return g;
}
function clearActors(){actors.splice(0).forEach(a=>root.remove(a));actorMap.clear();}
function seat3d(seat){return {x:(seat%4-1.5)*1.25,z:1.15+Math.floor(seat/4)*.62};}
function syncActors(view){
  const store=view.state?.stores?.[view.state.selected||0];
  if(!store)return;
  const desired=new Map(), visibleCap=qualityReduced?2:4;
  const staff=store?.staff||[];
  staff.forEach((entry,role)=>{for(let i=0;i<Math.min(entry.n||0,visibleCap);i++)desired.set('staff:'+role+':'+i,{name:['ムギ','ソラ','ハル','トラック','ナギ'][role]||'仲間',role,index:i,customer:false});});
  if(!desired.size)desired.set('staff:0:0',{name:'ハル',role:0,index:0,customer:false});
  const guestCap=qualityReduced?3:6;
  (store.queue||[]).slice(0,guestCap).forEach((guest,i)=>desired.set('guest:'+guest.id,{name:'お客さん '+(i+1),role:4,index:i,customer:true,guest}));
  for(const [key,data] of desired){
    let actor=actorMap.get(key);
    if(!actor){actor=createActor(data.name,data.role,data.index,data.customer);actorMap.set(key,actor);actor.userData.key=key;actor.userData.phase=(actorMap.size*1.77)%6.28;actor.userData.x=actor.position.x;actor.userData.z=actor.position.z;}
    actor.userData.guest=data.guest;actor.userData.role=data.role;actor.userData.customer=data.customer;
  }
  for(const [key,actor] of actorMap){if(!desired.has(key)){root.remove(actor);actorMap.delete(key);const i=actors.indexOf(actor);if(i>=0)actors.splice(i,1);}}
}
function actorDestination(actor,store){
  const u=actor.userData;
  if(u.customer){const g=u.guest;if(!g)return {x:0,z:1.2};if(g.stage==='enter'||g.stage==='waiting')return {x:-4.4,z:2.1};if(g.stage==='leave')return {x:4.4,z:2.1};return seat3d(g.seat||0);}
  const task=(store.tasks||[]).find(t=>t.role===u.role&&t.slot===u.index);
  if(!task)return {x:-.8+u.index*.5,z:-1.0};
  if(task.role===0)return {x:-2.25+u.index*.65,z:-.8};
  if(task.role===1){const g=store.queue.find(q=>q.id===task.id);return g?seat3d(g.seat||0):{x:-1.7,z:-.8};}
  if(task.role===2)return {x:2.1,z:-.8};
  if(task.role===3)return {x:-3.8,z:1.8};
  return {x:.3+u.index*.5,z:1.0};
}
function showActor(a){
  const box=document.querySelector('#actor-popover');if(!box)return;
  box.querySelector('b').textContent=a.userData.name;
  const role=a.userData.customer?'席でほっこり待ってるよ':['調理中やよ','できたてを運んでるよ','お会計でぺこり','仕入れに出てるよ'][a.userData.role]||'店先でひと休み';
  box.querySelector('span').textContent=role;box.hidden=false;clearTimeout(showActor.timer);showActor.timer=setTimeout(()=>box.hidden=true,1800);
}
function init(){
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'low-power'});}catch{fallback3d();return}
  const dpr=Math.min(devicePixelRatio||1,(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)?1.5:2);renderer.setPixelRatio(dpr);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-6,6,8,-8,.1,100);camera.position.set(7,8,9);camera.lookAt(0,0,0);
  clock=new THREE.Clock();light=new THREE.DirectionalLight(0xffe0ae,2.6);light.position.set(-5,9,5);light.castShadow=true;light.shadow.mapSize.set(512,512);scene.add(light);document.querySelector('.map-card')?.classList.add('three-ready');window.threeActive=true;
  fill=new THREE.HemisphereLight(0xfff0c8,0x5c6c58,1.25);scene.add(fill);buildShop();buildTown();window.threeSetTab=next=>{if(townGroup){townGroup.visible=next==='city';root.visible=next!=='city'}};window.__threeDebug=()=>({root:root.visible,town:townGroup.visible,children:townGroup.children.length,tab:window.__hirumachiView?.().tab});ready=true;canvas.hidden=false;fallback.hidden=true;resize();
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('dblclick',reset);
  window.addEventListener('resize',resize);setTimeout(()=>tick(),300);
}
function fallback3d(){canvas.hidden=true;fallback.hidden=false;window.threeActive=false;document.querySelector('.map-card')?.classList.remove('three-ready');}
function resize(){if(!renderer)return;const r=canvas.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);const halfH=8,halfW=halfH*Math.max(.35,r.width/Math.max(1,r.height));camera.left=-halfW*scale;camera.right=halfW*scale;camera.top=halfH*scale;camera.bottom=-halfH*scale;camera.updateProjectionMatrix()}
function reset(){scale=1;offsetX=offsetY=0;camera.position.set(7,8,9);camera.lookAt(0,0,0);resize()}
window.threeReset=reset;
function down(e){pointers.set(e.pointerId,[e.clientX,e.clientY]);dragging=true;lastX=e.clientX;lastY=e.clientY;if(pointers.size===2)pinchStart=Math.hypot(...[...pointers.values()][0].map((v,i)=>v-[...pointers.values()][1][i]));if(e.pointerId!==undefined)canvas.setPointerCapture(e.pointerId)}
function move(e){if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2){const pts=[...pointers.values()],d=Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1]);if(pinchStart){scale=THREE.MathUtils.clamp(scale*d/Math.max(1,pinchStart),.72,1.55);pinchStart=d;resize()}return}if(!dragging)return;offsetX+=(e.clientX-lastX)*.018*scale;offsetY-=(e.clientY-lastY)*.018*scale;lastX=e.clientX;lastY=e.clientY;root.position.x=offsetX;root.position.z=offsetY}
function up(e){const tap=pointers.size===1&&Math.abs(e.clientX-lastX)<4&&Math.abs(e.clientY-lastY)<4;pointers.delete(e.pointerId);pinchStart=0;dragging=false;if(tap)pick(e)}
function pick(e){const r=canvas.getBoundingClientRect(),mouse=new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),ray=new THREE.Raycaster();ray.setFromCamera(mouse,camera);const hit=ray.intersectObjects(actors,true)[0];if(hit){let o=hit.object;while(o&&!o.userData.name)o=o.parent;if(o)showActor(o)}}
function tick(){
  if(!ready)return;const view=window.__hirumachiView?.();
  if(!view||!view.started||document.hidden||view.state?.light){canvas.hidden=true;fallback.hidden=false;window.threeActive=false;raf=requestAnimationFrame(tick);return}
  if(autoFallback){fallback3d();raf=requestAnimationFrame(tick);return}
  window.threeActive=true;
  canvas.hidden=false;fallback.hidden=true;
  if(townGroup){townGroup.visible=view.tab==='city';root.visible=view.tab!=='city';townGroup.children.forEach((g,i)=>{if(!g.userData||g.userData.index===undefined)return;const open=!!view.state?.townShops?.includes?.(townIds[g.userData.index]);if(open&&!townOpenAt.has(g.userData.index))townOpenAt.set(g.userData.index,performance.now());const born=townOpenAt.get(g.userData.index)||0;const reveal=open?Math.min(1,(performance.now()-born)/650):1;g.scale.y=reveal;g.userData.facadeMat.color.setHex(open?0xffe0a0:0x6e5a50);g.userData.roofMat.color.setHex(open?0xbf4834:0x4a3b34);g.userData.lampMat.color.setHex(open?0xffe7aa:0x55483f)})}
  if((view.state?.elapsed||0)-actorSyncAt>.2){actorSyncAt=view.state?.elapsed||0;syncActors(view);}
  const dusk=view.light==='dusk',night=view.light==='night';scene.background=new THREE.Color(night?palette.night:dusk?0xc7835f:0xd8b978);light.color.setHex(night?0xffc887:dusk?0xffaa72:0xffe0ae);light.intensity=night?1.5:dusk?2:2.6;fill.intensity=night?.7:1.25;
  const t=clock.getElapsedTime(),store=view.state?.stores?.[view.state.selected||0];actors.forEach((a,i)=>{const phase=a.userData.phase||0;const dest=actorDestination(a,store);const dx=dest.x-a.userData.x,dz=dest.z-a.userData.z;const dist=Math.hypot(dx,dz);const moving=dist>.035;if(moving){const step=Math.min(dist,.035*(qualityReduced?.75:1));a.userData.x+=dx/dist*step;a.userData.z+=dz/dist*step;a.rotation.y=Math.atan2(dx,dz);}a.position.x=a.userData.x;a.position.z=a.userData.z;a.position.y=.15+Math.sin(t*2.2+phase)*(moving?.055:.025);const swing=moving?Math.sin(t*8+phase):Math.sin(t*2+phase)*.12;for(const part of a.children.slice(3,5))part.rotation.z=swing*(i%2?.42:-.42);for(const part of a.children.slice(5,7))part.rotation.z=swing*(i%2?.25:-.25);const blink=Math.sin(t*.7+phase)>.985;a.children[9].scale.y=blink?.12:1;a.children[10].scale.y=blink?.12:1;});
  renderer.render(scene,camera);
  const now=performance.now();if(lastFrame){frameTotal+=now-lastFrame;frameCount++;if(frameCount>=45){const avg=frameTotal/frameCount;if(avg>40&&!qualityReduced){qualityReduced=true;renderer.shadowMap.enabled=false;clearActors();}
    else if(avg>40&&qualityReduced){autoFallback=true;fallback3d();}
    frameTotal=0;frameCount=0}}lastFrame=now;
  if(autoFallback){raf=requestAnimationFrame(tick);return}
  raf=requestAnimationFrame(tick)
}
function wait(){if(window.__hirumachiView){init()}else setTimeout(wait,80)}
wait();
