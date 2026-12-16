'use strict';

const TUNING = Object.freeze({
  saveEvery: 4000, offlineHours: 8, priceGrowth: 1.135, step: .25,
  cookOwner: 1, carryOwner: .85, cashOwner: .65, eat: 2.9, delivery: 5,
  maxPeople: 36, maxStaff: 8, maxEquipment: 12, maxQueue: 6,
  maxParticles: 54, quietParticles: 18, maxDpr: 2, daySeconds: 105,
  starThreshold: 18000000, starGrowth: 2.3, starIncome: .75, starCapital: 330, starSpeed: .18
});
const ROLES = [
  { name:'調理担当', icon:'👩‍🍳', cost:1050, unlock:0, task:'コンロで料理を作る', color:'#a6513d' },
  { name:'配膳担当', icon:'🧑‍🦱', cost:210, unlock:390, task:'できた料理を席に運ぶ', color:'#c8844d' },
  { name:'会計担当', icon:'👩🏻', cost:360, unlock:640, task:'食後のお客さんから受け取る', color:'#52776f' },
  { name:'仕入れ担当', icon:'🧑🏾', cost:580, unlock:920, task:'在庫が減ったら搬入する', color:'#8678a0' },
  { name:'掃除担当', icon:'👨🏻', cost:870, unlock:1300, task:'テーブルを整えて評判を上げる', color:'#638256' }
];
const EQUIPMENT = [
  {name:'コンロ',icon:'🔥',cost:72,unlock:45,desc:'調理速度と同時調理枠を増やす'},
  {name:'調理台',icon:'🔪',cost:150,unlock:95,desc:'調理と配膳を早める'},
  {name:'冷蔵庫',icon:'🧊',cost:260,unlock:170,desc:'食材の保管枠が増える'},
  {name:'テーブル',icon:'🪑',cost:300,unlock:210,desc:'お客さんの座る席を増やす'},
  {name:'レジ',icon:'🧾',cost:560,unlock:340,desc:'会計の速度を上げる'},
  {name:'看板',icon:'🏮',cost:850,unlock:520,desc:'評判と来店の頻度を上げる'},
  {name:'観葉植物',icon:'🪴',cost:1200,unlock:800,desc:'客単価を上げて店を彩る'}
];
const FOOD = [
  {name:'おにぎり',icon:'🍙',price:18,time:2.35,ingredient:0,units:1,cost:0,unlock:0},
  {name:'焼きそば',icon:'🍜',price:32,time:3,ingredient:1,units:1,cost:125,unlock:85},
  {name:'カレー',icon:'🍛',price:68,time:3.65,ingredient:2,units:1,cost:620,unlock:450},
  {name:'ラーメン',icon:'🍲',price:150,time:4.2,ingredient:1,units:2,cost:2100,unlock:1580},
  {name:'お寿司',icon:'🍣',price:410,time:5,ingredient:3,units:1,cost:8400,unlock:6300},
  {name:'ステーキ',icon:'🥩',price:1080,time:5.7,ingredient:4,units:1,cost:34000,unlock:25500},
  {name:'海鮮御膳',icon:'🍱',price:2900,time:6.3,ingredient:3,units:2,cost:145000,unlock:108000},
  {name:'街のフルコース',icon:'🍽️',price:9200,time:7.2,ingredient:4,units:3,cost:670000,unlock:500000},
  {name:'星の晩餐',icon:'🌟',price:36000,time:8.7,ingredient:4,units:4,cost:3400000,unlock:2400000}
];
const STOCK = [['お米','🌾'],['麺','🥢'],['野菜','🥕'],['魚','🐟'],['お肉','🥩']];
const GRADES = [
  ['屋台',0,0],['小さな食堂',380,290],['人気店',4400,3100],['大型レストラン',57000,41500],['旗艦店',820000,580000]
];
const AREAS = [
  {name:'はじまり横丁',type:'住宅街',fav:[0,2],cost:0,unlock:0,color:'#b85642',point:[113,179]},
  {name:'青葉通り',type:'学生街',fav:[1,3],cost:6800,unlock:4300,color:'#6d846c',point:[288,157]},
  {name:'すずらん広場',type:'オフィス街',fav:[2,5],cost:37000,unlock:25500,color:'#638892',point:[125,63]},
  {name:'みなと坂',type:'観光地',fav:[4,6],cost:185000,unlock:135000,color:'#9a6c91',point:[317,68]},
  {name:'星見大通り',type:'劇場街',fav:[7,8],cost:1200000,unlock:850000,color:'#ac794c',point:[226,255]}
];
const NAMES = ['こはる','はると','あおい','ゆい','そうた','ひなた','つむぎ','れん','みお','なぎ','りつ','すず','りん','ゆず'];
const FACES = ['👩🏻','🧑🏽','👨🏻','👩🏾','🧑🏻','👨🏽','👩🏼','🧑🏿','👨🏼','👩🏽'];
const KEY='hirumachi-kitchen-v1', LIMIT=1e100;
const $=id=>document.getElementById(id);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const num=(n,hi=LIMIT)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,0,hi):0;
const whole=(n,hi)=>Math.floor(num(n,hi));
const iconPaths={
  settings:'<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 3 1 3 1 1 4-2 2v3l-1 3-4 2-2-1-3 1-4-2-1-3-2-2 1-4 3-1Z"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M9 9h6m-3-2v10m-3-4h6"/>',
  focus:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="2"/>',
  flag:'<path d="M5 22V3m0 1c5-5 9 4 15 0v11c-6 4-10-5-15 0"/>',
  flame:'<path d="M12 2c1 5-3 6-3 10-2 0-2-2-3-3-5 7 0 13 6 13 7 0 11-8 4-14 1 4-1 4-1 4 0-5-2-8-3-10Z"/>',
  tray:'<path d="M3 18h18M5 15a7 7 0 0 1 14 0H5Zm7-7V5m-2 0h4"/>',
  store:'<path d="M4 10v11h16V10M3 5h18l1 5c0 2-4 3-5 0-1 3-4 3-5 0-1 3-4 3-5 0-1 3-5 2-5 0l1-5Z"/><path d="M10 21v-6h4v6"/>',
  person:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2M8 15l4 4 4-4"/>',
  tools:'<path d="M5 21l14-14M15 3l1 4 3 2 3-1m-8 7 5 6 2-2-5-6M3 3l6 6m-5 3-2-6 4-4 6 2"/>',
  book:'<path d="M12 21V6C8 3 5 3 2 4v15c4-1 7 0 10 2Zm0 0V6c4-3 7-3 10-2v15c-4-1-7 0-10 2Z"/>',
  city:'<path d="M3 21V9l6-4 6 4v12M15 21V7l6-4v18H3m4-8h4m-4 4h4m7-5v2m0 3v2"/>',
  chart:'<path d="M3 3v18h19M7 16l4-5 4 2 5-7m-4 0h4v4"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>'
};
const svg=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconPaths[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(n=>{n.innerHTML=svg(n.dataset.icon);});
document.querySelectorAll('[data-tab-icon]').forEach(n=>n.insertAdjacentHTML('afterbegin',svg(n.dataset.tabIcon)));
function format(n) {
  if(n<1000) return n<10 ? String(Math.round(n*10)/10) : Math.floor(n).toLocaleString('en-US');
  const scale=Math.floor(Math.log10(n)/3);
  return scale<=5?(n/1000**scale).toFixed(1)+['','K','M','B','T','Qa'][scale]:n.toExponential(1);
}
function newStore(id) {
  return {id,grade:0,manager:false,staff:ROLES.map(()=>({n:0,speed:1,quality:1})),equipment:EQUIPMENT.map((_,i)=>i===0?1:0),
    menu:0,stock:STOCK.map((_,i)=>i===0?18:0),ranks:STOCK.map(()=>1),sales:0,served:0,clean:0,
    queue:[],tasks:[],arrival:.7,delivery:0,serial:0};
}
function fresh(stars=0) {
  return {v:1,money:stars*TUNING.starCapital,total:0,lifetime:0,orders:0,stars,rounds:0,menu:FOOD.map((_,i)=>i===0),
    mastery:FOOD.map(()=>0),medals:[],stores:[newStore(0)],elapsed:0,stamp:Date.now(),pending:{money:0,time:0,orders:0,dish:0},
    recent:[],peak:0,mute:false,quiet:matchMedia('(prefers-reduced-motion: reduce)').matches,selected:0};
}
const STAGES=['waiting','enter','order','cooking','ready','carrying','eat','bill','paying','leave'];
function normalize(raw) {
  if(!raw || raw.v!==1 || !Array.isArray(raw.stores) || !raw.stores.length) throw Error('save');
  const out=fresh();
  for(const key of ['money','total','lifetime','orders','stars','rounds','elapsed','peak']) out[key]=num(raw[key],key==='stars'?1e9:LIMIT);
  out.stars=Math.floor(out.stars);
  out.rounds=whole(out.rounds,1000);
  out.stamp=Math.min(Date.now(),num(raw.stamp,Date.now())||Date.now());
  out.mute=raw.mute===true; out.quiet=raw.quiet===true;
  out.recent=Array.isArray(raw.recent)?raw.recent.slice(-90).filter(Array.isArray).map(r=>[num(r[0]),num(r[1])]):[];
  out.menu=FOOD.map((_,i)=>i===0||raw.menu?.[i]===true);
  out.mastery=FOOD.map((_,i)=>num(raw.mastery?.[i]));
  out.stores=raw.stores.slice(0,AREAS.length).map((saved,id)=>{
    if(!saved||typeof saved!=='object') throw Error('store');
    const store=newStore(id);
    store.grade=whole(saved.grade,GRADES.length-1); store.manager=saved.manager===true;
    store.staff=ROLES.map((_,i)=>{const r=saved.staff?.[i];return {n:whole(r?.n,TUNING.maxStaff),speed:Math.max(1,whole(r?.speed,15)),quality:Math.max(1,whole(r?.quality,15))};});
    store.equipment=EQUIPMENT.map((_,i)=>Math.max(i===0?1:0,whole(saved.equipment?.[i],TUNING.maxEquipment)));
    store.menu=whole(saved.menu,FOOD.length-1);
    if(!out.menu[store.menu]) store.menu=0;
    store.stock=STOCK.map((_,i)=>whole(saved.stock?.[i],capacity(store)));
    store.ranks=STOCK.map((_,i)=>Math.max(1,whole(saved.ranks?.[i],15)));
    for(const k of ['sales','served','clean','arrival','delivery','serial']) store[k]=num(saved[k],['arrival','delivery'].includes(k)?30:LIMIT);
    store.queue=Array.isArray(saved.queue)?saved.queue.slice(0,24).filter(t=>t&&STAGES.includes(t.stage)).map(t=>({
      id:whole(t.id,1e14),dish:whole(t.dish,FOOD.length-1),stage:t.stage,time:num(t.time,60),seat:whole(t.seat,23),price:num(t.price)
    })): [];
    store.tasks=Array.isArray(saved.tasks)?saved.tasks.slice(0,48).filter(t=>t&&Number.isInteger(t.role)&&t.role>=0&&t.role<5).map(t=>({
      role:t.role,slot:whole(t.slot,8),owner:t.owner===true,id:whole(t.id,1e14),rem:num(t.rem,60),duration:Math.max(.1,num(t.duration,60)),ingredient:whole(t.ingredient,4)
    })): [];
    const stageFor=['cooking','carrying','paying'];
    for(const t of store.queue) {
      const role=stageFor.indexOf(t.stage);
      if(role>=0&&!store.tasks.some(j=>j.id===t.id&&j.role===role)) t.stage=['order','ready','bill'][role];
    }
    return store;
  });
  out.selected=whole(raw.selected,out.stores.length-1);
  const pend=raw.pending || {};
  out.pending={money:num(pend.money),time:num(pend.time,TUNING.offlineHours*3600),orders:num(pend.orders),dish:whole(pend.dish,FOOD.length-1)};
  out.medals=Array.isArray(raw.medals)?[...new Set(raw.medals.filter(a=>Number.isInteger(a)&&a>=0&&a<25))]:[];
  return out;
}
let state=fresh(), storageOK=true;
try{const saved=localStorage.getItem(KEY);if(saved) state=normalize(JSON.parse(saved));}catch{storageOK=false;}
let tab='shop', visual=new Map(), currentRate=0, toastTimer, audio, running=0, wall=state.stamp, last=performance.now(), accumulator=0, uiAt=-Infinity, savedAt=last, displayed=state.money;
let dirty=true, screenFlash=0, zoomBurst=0, particles=[], coins=[], slow=0, simSilent=false, offlineTally=null, births=new Map();
const W=440,H=358;
const selected=()=>state.stores[state.selected];
const localStaff=store=>store.staff.reduce((n,r)=>n+r.n,0);
function capacity(store) { return 24+store.grade*9+store.equipment[2]*18; }
const seats=store=>Math.min(22,2+store.equipment[3]*2+store.grade*2);
const mult=()=>1+state.stars*TUNING.starIncome;
const speedBonus=()=>1+state.stars*TUNING.starSpeed;
const masteryLevel=i=>1+Math.floor(Math.log1p(state.mastery[i]/7)/Math.log(2));
const priceUp=(base,n)=>Math.ceil(base*TUNING.priceGrowth**n);
const rep=store=>Math.min(99,Math.floor(Math.sqrt(store.served)*2.2)+store.grade*7+store.equipment[5]*3+store.equipment[6]*2+
  store.staff.reduce((n,r)=>n+(r.n?(r.speed+r.quality-2)*.55:0),0)+Math.min(12,store.clean)+Math.min(12,masteryLevel(store.menu)-1));
const favorite=(store,id)=>AREAS[store.id].fav.includes(id);
function salePrice(store,id) {
  const food=FOOD[id];
  const quality=store.staff.reduce((n,r)=>n+(r.n?(r.quality-1)*.055:0),0);
  return Math.round(food.price*(1+(masteryLevel(id)-1)*.14)*(1+(store.ranks[food.ingredient]-1)*.15)*
    (1+rep(store)*.012+quality)*(1.22**store.grade)*(favorite(store,id)?1.18:1)*mult());
}
function save() {
  state.stamp=wall;
  try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;}catch{storageOK=false;}
}
function notify(message) {
  const toast=$('toast');toast.textContent=message;toast.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2450);
}
function sound(kind) {
  if(state.mute||simSilent) return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio) return;
  try{
    audio ||= new Audio();
    if(audio.state==='suspended') audio.resume().catch(()=>{});
    const notes=kind==='coin'?[659,988]:kind==='level'?[440,554,659,880]:kind==='cook'?[392,523]:[523,659];
    notes.forEach((f,i)=>{
      const t=audio.currentTime+i*.058, osc=audio.createOscillator(), amp=audio.createGain();
      osc.frequency.value=f;osc.type='sine';
      amp.gain.setValueAtTime(.001,t);amp.gain.exponentialRampToValueAtTime(.09,t+.014);
      amp.gain.exponentialRampToValueAtTime(.001,t+.20);
      osc.connect(amp).connect(audio.destination);osc.start(t);osc.stop(t+.22);
    });
  }catch{/* Audio is optional. */}
}
function credit(value, live=true) {
  if(!(value>0)) return;
  state.money=Math.min(LIMIT,state.money+value); state.total=Math.min(LIMIT,state.total+value);state.lifetime=Math.min(LIMIT,state.lifetime+value);
  if(!live) return;
  const bucket=Math.floor(state.elapsed);
  const end=state.recent.at(-1);
  if(end?.[0]===bucket) end[1]+=value;
  else state.recent.push([bucket,value]);
  while(state.recent.length&&state.recent[0][0]<bucket-65) state.recent.shift();
}
function payGuest(store,t) {
  const value=t.price||salePrice(store,t.dish);
  store.sales+=value;store.served++;state.orders++;state.mastery[t.dish]++;
  if(offlineTally){offlineTally.money+=value;offlineTally.orders++;offlineTally.dishes[t.dish]++;}
  else {credit(value);if(store===selected()) sound('coin');}
  t.stage='leave';t.time=1.25;
  dirty=true;
}
function roleCapacity(store,index) {
  return Math.max(store.staff[index].n,store.manager?1:0);
}
function taskTime(store,role,dish,owner) {
  const member=store.staff[role], speed=(owner?1:1+(member.speed-1)*.19)*speedBonus();
  const eq=store.equipment;
  if(role===0) return Math.max(.36,FOOD[dish].time/(speed*(1+eq[0]*.15+eq[1]*.12)));
  if(role===1) return Math.max(.33,TUNING.carryOwner/(speed*(1+eq[1]*.13)));
  if(role===2) return Math.max(.29,TUNING.cashOwner/(speed*(1+eq[4]*.18)));
  if(role===3) return Math.max(.9,TUNING.delivery/speed);
  return Math.max(.45,2.4/speed);
}
function jobTarget(store,role) {
  if(role===0) {
    if(store.tasks.filter(t=>t.role===0).length>=store.equipment[0]+store.equipment[1]) return null;
    return store.queue.find(t=>t.stage==='order'&&store.stock[FOOD[t.dish].ingredient]>=FOOD[t.dish].units);
  }
  return store.queue.find(t=>t.stage===(role===1?'ready':'bill'));
}
function lowStock(store) {
  const ids=[FOOD[store.menu].ingredient];
  for(const t of store.queue) if(t.stage==='order'&&!ids.includes(FOOD[t.dish].ingredient)) ids.push(FOOD[t.dish].ingredient);
  return ids.find(i=>store.stock[i]<Math.ceil(capacity(store)*.45)&&!store.tasks.some(t=>t.role===3&&t.ingredient===i));
}
function startTask(store,role,slot,owner=false,manualIngredient) {
  if(owner && store.tasks.some(t=>t.owner)) return false;
  const target=role<=2?jobTarget(store,role):null;
  const ingredient=role===3?(manualIngredient??lowStock(store)):0;
  if(role<=2 && !target) return false;
  if(role===3 && (ingredient===undefined || store.delivery>0 || store.stock[ingredient]>=capacity(store) || store.tasks.some(t=>t.role===3&&t.ingredient===ingredient))) return false;
  if(role===4 && (store.clean>=11 || !store.served)) return false;
  if(role===0) store.stock[FOOD[target.dish].ingredient]-=FOOD[target.dish].units;
  if(target) target.stage=['cooking','carrying','paying'][role];
  const duration=taskTime(store,role,target?.dish||0,owner);
  store.tasks.push({role,slot,owner,id:target?.id||0,rem:duration,duration,ingredient});
  if(owner){sound(role===0?'cook':'buy');dirty=true;}
  return true;
}
function finishTask(store,task) {
  if(task.role===3) {
    const count=Math.ceil(capacity(store)*(.76+(task.owner?0:store.staff[3].quality*.055)));
    const i=task.ingredient;store.stock[i]=Math.min(capacity(store),store.stock[i]+count);
    store.delivery=.75;dirty=true;if(task.owner&&!simSilent) save();return;
  }
  if(task.role===4) {store.clean=Math.min(12,store.clean+3+store.staff[4].quality*.3);return;}
  const t=store.queue.find(guest=>guest.id===task.id);
  if(!t) return;
  if(task.role===0){t.stage='ready';t.price=salePrice(store,t.dish);}
  if(task.role===1){
    t.stage='eat';t.time=TUNING.eat/(1+store.grade*.085);
    if(!simSilent&&store===selected()&&tab!=='city') {
      const [x,y]=seatPosition(store,t.seat);
      floatCoin(x,y,t.price);sound('buy');
    }
  }
  if(task.role===2) payGuest(store,t);
  if(task.owner&&!simSilent) save();
  dirty=true;
}
function advanceQueue(store) {
  const occupied=new Set(store.queue.filter(t=>t.stage!=='leave'&&t.stage!=='waiting').map(t=>t.seat));
  for(const guest of store.queue) {
    if(guest.stage!=='waiting') continue;
    let seat=0;
    while(occupied.has(seat)) seat++;
    if(seat>=seats(store)) break;
    occupied.add(seat);
    guest.stage='enter';guest.time=1.15;guest.seat=seat;
  }
}
function stepStore(store,dt) {
  store.delivery=Math.max(0,store.delivery-dt);
  store.clean=Math.max(0,store.clean-dt*.032);
  store.arrival-=dt;
  if(store.arrival<=0){
    const waiting=store.queue.filter(t=>t.stage==='waiting').length;
    if(waiting<TUNING.maxQueue){
      store.queue.push({id:++store.serial,dish:store.menu,seat:0,stage:'waiting',time:0,price:0});
      store.arrival=Math.max(.55,4.9/(speedBonus()*(1+rep(store)*.018+store.grade*.14+store.equipment[5]*.19)));
    }else store.arrival=.5;
  }
  if(store.queue.some(t=>t.stage==='waiting')) advanceQueue(store);
  for(let i=store.queue.length-1;i>=0;i--) {
    const t=store.queue[i];
    if(t.stage!=='enter'&&t.stage!=='eat'&&t.stage!=='leave') continue;
    t.time-=dt;
    if(t.time>0) continue;
    if(t.stage==='leave') store.queue.splice(i,1);
    else t.stage=t.stage==='enter'?'order':'bill';
  }
  for(let i=store.tasks.length-1;i>=0;i--) {
    const job=store.tasks[i];job.rem-=dt;
    if(job.rem<=0){store.tasks.splice(i,1);finishTask(store,job);}
  }
  for(let role=0;role<ROLES.length;role++){
    const count=roleCapacity(store,role);
    if(!count) continue;
    for(let slot=0;slot<count;slot++){
      if(!store.tasks.some(t=>t.role===role&&!t.owner&&t.slot===slot)&&!startTask(store,role,slot)) break;
    }
  }
}
function stepGame(dt) {
  state.elapsed+=dt;
  for(const store of state.stores) stepStore(store,dt);
}
function sync(now=performance.now()) {
  if(now<last) return;
  accumulator+=(now-last)/1000;
  last=now;
  wall=Math.max(wall,Date.now());
  if(accumulator>6) {
    accrueAway(accumulator);
    accumulator=0;
    return;
  }
  while(accumulator>=TUNING.step){stepGame(TUNING.step);accumulator-=TUNING.step;}
}
function accrueAway(seconds) {
  const elapsed=clamp(seconds,0,TUNING.offlineHours*3600);
  if(elapsed<=0) return;
  const start=state.elapsed;
  const old=state.pending;
  offlineTally={money:0,orders:0,dishes:FOOD.map(()=>0)};simSilent=true;
  const count=Math.floor(elapsed/TUNING.step);
  for(let i=0;i<count;i++) stepGame(TUNING.step);
  simSilent=false;
  const settled=offlineTally;offlineTally=null;
  if(elapsed<12 && old.money===0){
    credit(settled.money);
    return;
  }
  if(settled.money>0) {
    const best=settled.dishes.reduce((at,x,i)=>x>settled.dishes[at]?i:at,0);
    old.money+=settled.money;old.orders+=settled.orders;old.time=Math.min(TUNING.offlineHours*3600,old.time+state.elapsed-start);
    old.dish=best;
  }
}

const canvas=$('map'), ctx=canvas.getContext('2d',{alpha:false});
const camera={x:0,y:0,scale:1};
const pointers=new Map();
let pinch=null, mapMoved=false;
const hash=n=>{const x=Math.sin(n*79.247+13.63)*43758.5453;return x-Math.floor(x);};
function rr(x,y,w,h,r,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,Math.min(w,h)/2));ctx.fill();
}
function oval(x,y,rx,ry,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
}
function path(color,width,points) {
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++) ctx.lineTo(...points[i]);
  ctx.stroke();
}
function text(content,x,y,size,color='#3e3a2c',weight=750,align='center') {
  ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(content,x,y);
}
function glint(x,y,r,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.19,y-r*.19,x+r,y);
  ctx.quadraticCurveTo(x+r*.19,y+r*.19,x,y+r);ctx.quadraticCurveTo(x-r*.19,y+r*.19,x-r,y);
  ctx.quadraticCurveTo(x-r*.19,y-r*.19,x,y-r);ctx.fill();
}
function foliage(x,y,size,tint,time=0) {
  const sway=Math.sin(time*1.2+x)*size*.035;
  oval(x+size*.15,y+size*.35,size*.86,size*.51,'#465d3840');
  oval(x,y,size*.91,size*.69,tint);
  oval(x-size*.27+sway,y-size*.25,size*.59,size*.51,'#76905c');
  oval(x+size*.12+sway,y-size*.34,size*.57,size*.5,'#9aa874');
  oval(x+size*.4,y+size*.02,size*.42,size*.37,'#849d66');
  oval(x-size*.16,y-size*.32,size*.24,size*.13,'#b4b57e');
}
const bricked=Array.from({length:60},(_,i)=>[hash(i*3)*W,hash(i*3+1)*H,6+hash(i*3+2)*13]);
function pavement(time) {
  ctx.fillStyle='#e4d2af';ctx.fillRect(0,0,W,H);
  rr(0,0,W,76,0,'#a3aa76');
  rr(0,54,W,23,0,'#b4b080');
  rr(-1,70,W+2,32,9,'#e9d9b5');
  const slabs=['#ecd7b3','#e9d5b0','#f0ddbd','#e0c9a2'];
  for(let row=0;row<7;row++) for(let col=0;col<11;col++) rr(col*43+(row%2)*21-16,76+row*29,40,26,4,slabs[(col*3+row)%4]);
  for(const [x,y,w] of bricked) if(y>94&&y<265) rr(x,y,w,1,1,'#c8af8a60');
  rr(0,266,W,16,0,'#b39c77');
  rr(0,266,W,9,0,'#f6e9c8');
  rr(0,279,W,52,0,'#978d7b');
  rr(0,282,W,2,0,'#c5b798');
  rr(0,326,W,5,0,'#807667');
  for(let i=-1;i<12;i++) rr(i*43,304,20,2,1,'#d8c7a6');
  rr(0,331,W,27,0,'#e0cca5');
  for(let i=0;i<6;i++) rr(361,283+i*7,28,3,1,'#e8dbc0');
  for(const [x,y,r] of [[12,74,21],[52,57,16],[96,53,12],[363,54,18],[416,70,26],[26,229,14],[409,230,19],[431,252,13]]) foliage(x,y,r,'#657a54',time);
  // Neighbouring awnings and flower beds sit outside the player's stall.
  rr(-14,102,60,45,7,'#9d7659');rr(-18,91,62,45,7,'#c69165');
  for(let i=0;i<4;i++) rr(-14+i*15,106,9,24,2,'#e2bb7e');
  rr(395,102,65,42,6,'#8a7063');rr(395,92,55,39,6,'#a39775');
  for(let i=0;i<4;i++) rr(397+i*12,103,7,23,2,'#d8cba5');
  for(const x of [54,386]){
    rr(x-10,231,21,12,4,'#965f4b');rr(x-9,230,18,4,2,'#c88767');
    for(let i=0;i<4;i++){oval(x-7+i*5,230,2.7,5,'#6d8c59');oval(x-6+i*4,225+(i%2)*2,2.1,2.1,i%2?'#e9ab78':'#f8d392');}
    lamp(x+(x<200?-8:7),213);
  }
  rr(49,256,28,5,2,'#967254');rr(54,261,4,7,1,'#775b46');rr(71,261,4,7,1,'#775b46');
  rr(393,268,29,5,2,'#b08864');rr(396,273,4,7,1,'#806e56');rr(415,273,4,7,1,'#806e56');
}
function lamp(x,y) {
  rr(x-1.5,y,3,15,1,'#554c40');rr(x-5,y-6,10,8,3,'#775541');rr(x-3.5,y-5,7,5,2,'#f3c583');
}
function seatPosition(store,index) {
  if(!store.grade&&!store.equipment[3]&&index<2) return [179+82*index,207];
  const cols=store.grade>=3?7:store.grade>=1?6:5;
  return [102+(index%cols)*(236/(cols-1)),196+Math.floor(index/cols)*17];
}
const kitchenX=i=>124+i%8*28;
const seatColors=['#c18759','#b67755','#c59362'];
function fixture(i,x,y,scale=1) {
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  const colors=['#7f7365','#9b6d53','#76968f','#98694e','#617e73','#a95f47','#8a5e4b'];
  oval(0,6,13,5,'#573d3135');
  if(i===6){rr(-7,-1,14,11,3,colors[i]);oval(0,-4,9,9,'#637f50');oval(-4,-8,5,6,'#789a59');oval(4,-9,5,6,'#a1ab62');}
  else{
    rr(-13,-10,26,20,4,colors[i]);rr(-12,-12,24,15,4,i===0?'#a49c87':i===2?'#b4c4a5':i===3?'#c18d61':'#d8b28a');
    if(i===0){oval(-6,-4,4,4,'#564e48');oval(5,-4,4,4,'#564e48');oval(-6,-4,1.6,1.6,'#e4ae6c');oval(5,-4,1.6,1.6,'#e79562');}
    if(i===1){rr(-8,-8,12,9,2,'#b67a56');path('#faf0d7',1.5,[[1,-6],[8,-2]]);}
    if(i===2){path('#728b80',1,[[-11,-5],[11,-5]]);rr(6,-9,3,5,1,'#f7e7b9');}
    if(i===3) {oval(0,-4,4,3,'#f7e4b9');oval(1,-4,1.1,1.1,'#a45b3c');}
    if(i===4){rr(-6,-9,12,8,2,'#6e8a70');rr(-3,-7,6,3,1,'#bed4ae');}
    if(i===5) {rr(-8,-9,16,10,2,'#905240');path('#f7c98a',1.3,[[-5,-5],[5,-5]]);}
  }
  ctx.restore();
}
function awning(left,top,width,tint,grade) {
  rr(left-4,top+9,width+8,35,8,'#59403045');
  rr(left,top,width,33,8,tint);
  ctx.save();ctx.beginPath();ctx.roundRect(left,top,width,33,8);ctx.clip();
  const stripes=Math.round(width/17);
  for(let i=0;i<stripes;i++){
    const x=left+i*width/stripes;
    if(i%2===0) rr(x,top,width/stripes,33,0,'#f4d4a6');
    rr(x,top+25,width/stripes+1,9,4,i%2===0?'#e4b987':grade>2?'#804936':'#9a4b3b');
  }
  rr(left,top+1,width,3,1,'#fff3c65c');ctx.restore();
}
function floorPlan(store,time) {
  const g=store.grade, tint=AREAS[store.id].color;
  const left=g?76-g*4:109, width=g?288+g*8:222, top=g?83-g*3:91, bottom=g?259:183;
  if(g){
    rr(left+4,top+8,width,bottom-top+3,13,'#5846353c');
    rr(left,top,width,bottom-top,12,'#846952');
    rr(left+8,top+9,width-16,bottom-top-17,8,g>2?'#ead1a4':'#e8c394');
    for(let y=top+18;y<bottom-9;y+=14) path('#a273502c',1,[[left+9,y],[left+width-9,y]]);
    for(let i=1;i<=g;i++){
      const wy=top+45+i*18;
      rr(left+3,wy,8,14,3,'#f4d18d');rr(left+width-11,wy,8,14,3,'#f4d18d');
    }
    rr(left+8,top+39,width-16,45,5,'#b6ae87');
    rr(left+12,top+43,width-24,36,4,'#d5c5a0');
    rr(left+width/2-22,bottom-14,44,14,2,'#9b5c4b');
    if(g>=3){
      rr(left+10,top-17,width-20,24,5,'#af8462');
      for(let j=0;j<9;j++) rr(left+23+j*(width-43)/9,top-12,11,10,2,'#f3d699');
    }
    if(g===4){
      rr(left+58,top-35,width-116,20,5,'#805b56');
      for(let j=0;j<7;j++) rr(left+73+j*(width-116)/7,top-31,13,9,2,'#f8ddb3');
      rr(204,top-45,32,14,5,'#a95a48');text('★',220,top-38,13,'#ffe4a4');
    }
  } else {
    rr(115,133,210,57,10,'#795e4c42');
    rr(109,127,222,57,9,'#815f4a');
    rr(115,130,209,40,6,'#cc9f71');
    rr(112,171,216,10,3,'#aa7656');
    rr(131,194,178,32,11,'#b2755454');
    rr(134,194,172,28,10,'#dfb784');
    path('#f1cd98',1,[[147,216],[294,216]]);
  }
  awning(left,top,width,tint,g);
  rr(179,top+5,82,21,5,'#fff0cb');
  text(g?GRADES[g][0]:'ひるまち屋台',220,top+15,11,'#654631',850);
  rr(left+12,top+36,6,bottom-top-38,2,'#815441');
  rr(left+width-18,top+36,6,bottom-top-38,2,'#815441');
  const place=(id,i,x,y,scale)=>fixture(id,x,y,scale*birthScale(store.id+':e'+id+'-'+i,time));
  for(let i=0;i<Math.min(store.equipment[0],12);i++) place(0,i,kitchenX(i),145+Math.floor(i/8)*14,.65);
  for(let i=0;i<Math.min(store.equipment[1],12);i++) place(1,i,145+i%9*19,162+Math.floor(i/9)*9,.56);
  for(let i=0;i<Math.min(store.equipment[2],12);i++) place(2,i,297-i%6*15,134+Math.floor(i/6)*13,.55);
  for(let i=0;i<Math.min(store.equipment[4],12);i++) place(4,i,303-i%6*16,170+Math.floor(i/6)*10,.55);
  for(let i=0;i<Math.min(store.equipment[5],12);i++) place(5,i,75+(i%2)*290,173+Math.floor(i/2)*12,.55);
  for(let i=0;i<Math.min(store.equipment[6],12);i++) place(6,i,81+i%9*34,246+Math.floor(i/9)*9,.55);
  for(let i=0;i<seats(store);i++){
    const [x,y]=seatPosition(store,i);
    oval(x,y+8,10,4,'#62493230');
    oval(x,y+5,7,5,seatColors[i%3]);
    if(g||i>=2) fixture(3,x,y-7,.57);
  }
  for(let i=0;i<Math.min(store.equipment[3],12);i++){
    const [x,y]=seatPosition(store,(i*2)%seats(store));place(3,i,x+10,y-10,.4);
  }
  text(FOOD[store.menu].icon,278,148,14);
  rr(295,153,18,13,3,'#6d8b68');rr(300,156,8,3,1,'#d4dcc0');
  const active=store.tasks.filter(j=>j.role===0).length;
  for(let i=0;i<2+active*2&&i<18;i++){
    const p=(time*.54+i*.29)%1, x=kitchenX(i%Math.max(1,Math.min(8,store.equipment[0])))+Math.sin(p*5+i)*6;
    ctx.globalAlpha=(1-p)*.46;oval(x,142-p*21,2+p*4,1.7+p*2.6,'#fff6dc');
  }
  ctx.globalAlpha=1;
}
function person(x,y,time,seed,color,worker,job,rank=1,scale=1,moving=false) {
  const skin=['#f2c4a0','#dd9d72','#aa714f','#ecc0a1','#be7d58'][seed%5];
  const hair=['#47382e','#714a36','#494643','#a36c4b'][seed%4], step=moving?Math.sin(time*13+seed)*1.7:0;
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  if(slow>42){
    oval(0,5,6.8,3,'#4e3d2e35');
    oval(0,1+step*.45,5.6,5,color);
    oval(0,-6,5,5,skin);
    if(worker&&(job===0||rank>2)) rr(-4,-12,8,4,2,'#fff0cd');
    if(job===1) oval(4,3,4.5,2.25,'#f8e5bd');
    ctx.restore();
    return;
  }
  oval(0,6,7,3,'#4e3d2e35');
  oval(-2.5,5+step,2,2.8,'#51443b');oval(2.5,5-step,2,2.8,'#51443b');
  rr(-5.5,-3,11,9,4,color);
  if(worker&&rank>1) rr(-3.4,-1.5,6.8,6,2,'#f5dcab');
  oval(-5.2,step*.6,2.1,2.1,skin);oval(5.1,-step*.6,2.1,2.1,skin);
  oval(0,-6.8,5.6,5.9,hair);oval(0,-5.5,4.6,4.5,skin);
  oval(-1.6,-5.5,.53,.62,'#4a3830');oval(1.6,-5.5,.53,.62,'#4a3830');
  if(worker&&(job===0||rank>2)){
    rr(-4.2,-12,8.4,3,1,'#fff0cd');oval(-2,-13.3,3,2.2,'#fff0cd');oval(1.9,-13.5,3.4,2.5,'#fff4df');
  }
  if(job===1){oval(4,2,5,2.9,'#f8e5bd');oval(4,1.6,2.5,1.5,'#b87952');}
  if(job===3){rr(2,0,7,5,1,'#d2a56e');path('#996c40',.6,[[5,0],[5,5]]);}
  if(job===4) path('#d3ac73',1,[[-5,5],[4,-3]]);
  ctx.restore();
}
function pose(id,x,y,dt) {
  const previous=visual.get(id);
  if(!previous){const p={x,y,moving:false};visual.set(id,p);return p;}
  const d=Math.hypot(x-previous.x,y-previous.y);
  const speed=clamp(dt*(d>80?4.5:6),0,1);
  previous.x+=(x-previous.x)*speed;previous.y+=(y-previous.y)*speed;previous.moving=d>3;
  return previous;
}
function workerSpot(store,role,slot,job,owner,time) {
  if(job){
    if(role===0) return [kitchenX(slot)+3,155];
    if(role===1){const guest=store.queue.find(t=>t.id===job.id);if(guest){const [x,y]=seatPosition(store,guest.seat);return [x+8,y-9];}}
    if(role===2) return [302,181];
    if(role===3) return [347,235];
    return [114+Math.sin(time*1.7+slot)*20,230];
  }
  if(owner) return [210,153];
  return [121+role*38+slot%3*9+Math.sin(time*.72+slot)*8,164+Math.floor(slot/3)*11+role%2*17];
}
function birthScale(key,time) {
  if(state.quiet) return 1;
  const born=births.get(key);
  if(born===undefined) return 1;
  const t=clamp((time*1000-born)/600,0,1);
  if(t>=1) births.delete(key);
  return Math.max(.1,1-(1-t)**3*Math.cos(t*11));
}
function drawActors(store,time,dt) {
  const roster=[], active=new Set();
  function add(id,x,y,seed,color,worker,job,rank,guest=null){
    const key=store.id+':'+id;
    const p=pose(key,x,y,dt);active.add(key);
    roster.push({p,seed,color,worker,job,rank,key,guest});
  }
  const owner=store.tasks.find(t=>t.owner), ownerRole=owner?.role??-1;
  add('owner',...workerSpot(store,ownerRole,0,owner,true,time),3,'#a64d39',true,ownerRole,2);
  const guestCount=Math.min(18,store.queue.length);
  let workers=1;
  // Divide the display budget across roles so each hired specialty remains visible.
  for(let slot=0;slot<TUNING.maxStaff;slot++){
    for(let r=0;r<ROLES.length;r++){
      if(slot>=roleCapacity(store,r)||workers>=TUNING.maxPeople-guestCount) continue;
      const job=store.tasks.find(t=>!t.owner&&t.role===r&&t.slot===slot);
      const [x,y]=workerSpot(store,r,slot,job,false,time);
      add('r'+r+'-'+slot,x,y,5+r*13+slot,ROLES[r].color,true,job?r:-1,Math.max(store.staff[r].speed,store.staff[r].quality));
      workers++;
    }
  }
  store.queue.slice(0,guestCount).forEach(guest=>{
    const [sx,sy]=seatPosition(store,guest.seat);
    let x=sx,y=sy;
    if(guest.stage==='waiting'){
      const rank=store.queue.filter(t=>t.stage==='waiting'&&t.id<guest.id).length;
      x=220+rank*18;y=257;
    }
    if(guest.stage==='enter'){const f=clamp(1-guest.time/1.15,0,1);x=218+(sx-218)*f;y=268+(sy-268)*f;}
    if(guest.stage==='leave'){const f=clamp(1-guest.time/1.25,0,1);x=sx+(394-sx)*f;y=sy+(264-sy)*f;}
    const palette=['#7d956f','#cf9678','#6c8d95','#bc785e','#af8c9e','#d3a65d'];
    add('g'+guest.id,x,y,guest.id,palette[guest.id%palette.length],false,-1,1,guest);
  });
  roster.sort((a,b)=>a.p.y-b.p.y);
  for(const a of roster){
    const {p,seed,color,worker,job,rank,key,guest}=a;
    person(p.x,p.y,time,seed,color,worker,job,rank,birthScale(key,time),p.moving);
    if(guest&&['order','eat','bill'].includes(guest.stage)){
      const y=p.y-20+Math.sin(time*3+seed)*1.1;
      rr(p.x-8,y-6,16,12,5,'#fff6dc');text(guest.stage==='order'?'!':guest.stage==='eat'?FOOD[guest.dish].icon:'¥',p.x,y,9,'#9a5d3e');
    }
  }
  for(const key of visual.keys()) if(!active.has(key)) visual.delete(key);
  const unloading=store.tasks.find(t=>t.role===3);
  if(unloading) {
    const f=1-unloading.rem/unloading.duration, x=f<.32?W+48-(f/.32)*112:f>.82?376-((f-.82)/.18)*420:376;
    truck(x,301,time);
  }
}
function truck(x,y,time) {
  rr(x-22,y-7,52,22,5,'#63554255');rr(x-24,y-13,37,24,4,'#e8be7b');rr(x-21,y-11,30,7,2,'#f1d191');
  rr(x+11,y-8,16,19,4,'#a46149');rr(x+16,y-5,8,6,2,'#c1d1bc');
  oval(x-15,y+11,4,4,'#5d5146');oval(x+18,y+11,4,4,'#5d5146');
  text('★',x-6,y+2+Math.sin(time*4)*.5,10,'#a66b46');
}
function tinyShop(area,store,time) {
  const [x,y]=area.point, open=!!store;
  rr(x-53,y-26,106,68,14,'#c7b18b');
  rr(x-51,y-28,102,65,12,'#ead9b0');
  foliage(x-42,y+20,9,'#647750',time);
  foliage(x+43,y+18,9,'#647750',time);
  if(!open){
    rr(x-33,y-9,66,27,5,'#a99b77');path('#cfc098',2,[[x-27,y+11],[x+24,y-4]]);
    text('準備地',x,y+5,10,'#fff2ce');
  }else{
    const w=65+store.grade*4,h=20+store.grade*4;
    rr(x-w/2,y-11,w,h,5,'#9e785c');rr(x-w/2+4,y-8,w-8,h-3,4,'#e6b980');
    awning(x-w/2,y-21,w,area.color,store.grade);
    rr(x-7,y+7,14,11,2,'#684f43');rr(x-23,y+5,9,8,2,'#ffe2a0');rr(x+15,y+5,9,8,2,'#ffe2a0');
    for(let j=0;j<Math.min(5,1+store.queue.length);j++){
      const dx=Math.sin(time*1.4+j*2.7)*24;
      person(x+dx,y+24+j%2*4,time,j+area.cost%6,ROLES[j].color,false,-1,1,.5,true);
    }
  }
  const label=open?area.name:'未開店';
  rr(x-45,y+40,90,25,6,open?'#fff3d7ed':'#e6d8b6');text(label,x,y+47,9,'#6b513d');
  text(open?'+'+format(storeRate(store))+' / 秒':area.type,x,y+58,8,open?'#3a674b':'#745d49');
}
function drawCity(time) {
  ctx.fillStyle='#a8aa78';ctx.fillRect(0,0,W,H);
  rr(12,0,45,H,12,'#91a275');rr(390,0,55,H,12,'#829482');
  for(let i=0;i<20;i++){const x=18+hash(i*5)*403,y=20+hash(i*7+1)*325;foliage(x,y,9+hash(i)*8,'#697f57',time);}
  for(const y of [117,239]){
    rr(0,y-16,W,40,7,'#ede0bd');rr(0,y-11,W,31,5,'#a39a83');
    for(let x=8;x<430;x+=25) rr(x,y+4,12,2,1,'#e3d1aa');
  }
  rr(196,0,37,H,6,'#e3d3b3');rr(201,0,27,H,5,'#a39a83');
  for(let y=0;y<H;y+=23) rr(213,y,2,8,1,'#e3d1aa');
  path('#b3c6a0',11,[[379,0],[393,76],[382,162],[410,242],[403,358]]);
  path('#9cb6a0',5,[[379,0],[393,76],[382,162],[410,242],[403,358]]);
  AREAS.forEach((area,i)=>tinyShop(area,state.stores[i],time));
  for(let i=0;i<4;i++){const x=(time*22+i*121)%470-15,y=i%2?251:114;rr(x,y,19,10,4,['#c38260','#748a78','#c9a973','#a56857'][i]);rr(x+6,y+2,8,4,2,'#ebddbc');}
}
function celebrate(origin,large=false,flash=true) {
  if(flash){screenFlash=large?.55:.25;zoomBurst=large?.85:.40;}
  const cap=state.quiet||slow>42?TUNING.quietParticles:TUNING.maxParticles;
  const [x,y]=origin||[220,160], count=large?cap:Math.min(18,cap);
  for(let i=0;i<count;i++){
    if(particles.length>=cap) particles.shift();
    particles.push({x,y,vx:(hash(i*3+performance.now())-.5)*(large?270:110),vy:-45-hash(i*7+19)*135,life:.35+hash(i*4+15)*.7,color:['#fde7a1','#e39a76','#b9c894','#f6d0a2','#eebfbb'][i%5]});
  }
}
function floatCoin(x,y,value) {
  if(coins.length>=12) coins.shift();
  coins.push({x,y,value,t:0});celebrate([x,y],false,false);
}
function drawEffects(dt) {
  for(const p of particles){
    p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=190*dt;
    if(p.life<=0) continue;
    ctx.globalAlpha=Math.min(1,p.life*2);
    oval(p.x,p.y,2.3,1.6,p.color);
  }
  particles=particles.filter(p=>p.life>0);ctx.globalAlpha=1;
  for(const item of coins){
    item.t+=dt;
    if(item.t>=.95) continue;
    ctx.globalAlpha=clamp((.95-item.t)*3,0,1);
    const y=item.y-17-item.t*38;
    rr(item.x-29,y-9,58,17,8,'#fff3c9');text('+'+format(item.value),item.x,y,11,'#8c5e2f',900);
  }
  coins=coins.filter(p=>p.t<.95);ctx.globalAlpha=1;
}
function renderMap(now,dt) {
  const time=now/1000;
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.fillStyle='#d8c5a0';ctx.fillRect(0,0,W,H);
  const pulse=state.quiet?0:Math.sin(Math.PI*zoomBurst/.85)*.023;
  ctx.save();ctx.translate(W/2+camera.x,H/2+camera.y);ctx.scale(camera.scale+pulse,camera.scale+pulse);ctx.translate(-W/2,-H/2);
  if(tab==='city') drawCity(time);
  else {pavement(time);floorPlan(selected(),time);drawActors(selected(),time,dt);}
  const cycle=(state.elapsed/TUNING.daySeconds)%1;
  const dark=clamp((Math.sin((cycle-.41)*2*Math.PI)+.1)*.43,0,.46);
  if(dark>.02){
    ctx.globalAlpha=dark;ctx.fillStyle='#282b52';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    const lights=tab==='city'?state.stores.map(s=>AREAS[s.id].point):[[48,210],[391,210],[118,173],[325,173],[220,114]];
    for(const [x,y] of lights){
      const glow=ctx.createRadialGradient(x,y,0,x,y,30);glow.addColorStop(0,'#ffd99599');glow.addColorStop(1,'#ffd99500');
      ctx.globalAlpha=dark*1.8;oval(x,y,30,26,glow);ctx.globalAlpha=1;
    }
  }
  for(let i=0;i<(state.quiet?3:Math.round(10-slow/20));i++){
    const seed=hash(i*10+2), x=(hash(i*7)*W+time*(4+seed*3))%W, y=69+(hash(i*12)*192-time*(i%3+1)+10000)%192;
    ctx.globalAlpha=.18+(1+Math.sin(time*2+i))*.22;glint(x,y,2+seed*2,'#fff0b5');
  }
  ctx.globalAlpha=1;drawEffects(dt);ctx.restore();
  screenFlash=Math.max(0,screenFlash-dt);zoomBurst=Math.max(0,zoomBurst-dt);
  $('map-flash').style.opacity=String(screenFlash*(state.quiet?.14:.55));
}
function resizeMap(){
  const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,TUNING.maxDpr);
  canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
}
function resetMap(){camera.x=0;camera.y=0;camera.scale=1;}
function mapPoint(event){
  const rect=canvas.getBoundingClientRect();
  return [(event.clientX-rect.left)*W/rect.width,(event.clientY-rect.top)*H/rect.height];
}
function constrainMap(){
  camera.x=clamp(camera.x,-W*.48*camera.scale,W*.48*camera.scale);
  camera.y=clamp(camera.y,-H*.48*camera.scale,H*.48*camera.scale);
}
canvas.addEventListener('pointerdown',event=>{
  canvas.setPointerCapture(event.pointerId);pointers.set(event.pointerId,mapPoint(event));
  if(pointers.size===1) mapMoved=false;
  if(pointers.size===2){pinch=[...pointers.values()];mapMoved=true;}
});
canvas.addEventListener('pointermove',event=>{
  if(!pointers.has(event.pointerId)) return;
  const p=mapPoint(event), old=pointers.get(event.pointerId);pointers.set(event.pointerId,p);
  if(pointers.size===2&&pinch){
    const next=[...pointers.values()], dist=pair=>Math.hypot(pair[0][0]-pair[1][0],pair[0][1]-pair[1][1]);
    const previousScale=camera.scale, oldMid=[(pinch[0][0]+pinch[1][0])/2,(pinch[0][1]+pinch[1][1])/2];
    camera.scale=clamp(camera.scale*dist(next)/Math.max(1,dist(pinch)),.74,2.5);
    camera.x=(next[0][0]+next[1][0])/2-W/2-(oldMid[0]-W/2-camera.x)*camera.scale/previousScale;
    camera.y=(next[0][1]+next[1][1])/2-H/2-(oldMid[1]-H/2-camera.y)*camera.scale/previousScale;
    pinch=next;
  }else if(pointers.size===1){
    camera.x+=p[0]-old[0];camera.y+=p[1]-old[1];mapMoved ||= Math.hypot(p[0]-old[0],p[1]-old[1])>2;
  }
  constrainMap();
});
function endPointer(event) {
  if(event.type==='pointerup'&&pointers.size===1&&!mapMoved&&tab==='city'){
    const point=mapPoint(event).map((v,i)=>(v-(i?H:W)/2-(i?camera.y:camera.x))/camera.scale+(i?H:W)/2);
    const store=state.stores.find(s=>{const p=AREAS[s.id].point;return Math.abs(p[0]-point[0])<43&&Math.abs(p[1]-point[1])<32;});
    if(store) chooseStore(store.id);
  }
  pointers.delete(event.pointerId);pinch=null;
}
canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);
$('map-reset').addEventListener('click',resetMap);

function storeRate(store) {
  const r=ROLES.map((_,i)=>roleCapacity(store,i));
  if(!r[0]||!r[1]||!r[2]) return 0;
  const food=FOOD[store.menu];
  if(!store.stock[food.ingredient]&&!r[3]) return 0;
  const customers=Math.min(
    Math.min(r[0],store.equipment[0]+store.equipment[1])/taskTime(store,0,store.menu,false),
    r[1]/taskTime(store,1,store.menu,false),r[2]/taskTime(store,2,store.menu,false),
    (1+rep(store)*.018+store.grade*.14+store.equipment[5]*.19)*speedBonus()/4.9,
    seats(store)/(TUNING.eat+taskTime(store,0,store.menu,false)+3)
  );
  return salePrice(store,store.menu)*customers;
}
function incomeWindow() {
  const lastSecond=Math.floor(state.elapsed);
  let recent=0, prior=0;
  for(const [t,amount] of state.recent) {
    if(t>lastSecond-20) recent+=amount;
    else if(t>lastSecond-40) prior+=amount;
  }
  currentRate=recent/Math.min(20,Math.max(1,state.elapsed));
  state.peak=Math.max(state.peak,currentRate);
  $('rate').textContent='+'+format(currentRate);
  const change=prior?Math.round((recent/prior-1)*100):0;
  put($('comparison'),prior?'前回比 '+(change===0?'±':change>0?'+':'-')+format(Math.abs(change))+'%':recent?'前回比 新規':'前回比 ±0%');
}
const staffTotal=()=>state.stores.reduce((sum,s)=>sum+localStaff(s),0);
const maxGrade=()=>Math.max(...state.stores.map(s=>s.grade));
const equipmentTotal=()=>state.stores.reduce((sum,s)=>sum+s.equipment.reduce((n,v)=>n+v,0),0);
const starGate=()=>TUNING.starThreshold*TUNING.starGrowth**Math.min(state.rounds,80);
const starReward=()=>state.total>=starGate()?1+Math.floor(Math.log2(state.total/starGate())):0;
const managerPrice=id=>Math.ceil(2350*5.2**id);
const goals=[
  ['最初の一皿を売る',1,()=>state.orders],['調理担当を雇う',1,()=>state.stores[0].staff[0].n],
  ['小さな食堂に改装する',1,maxGrade],['従業員を3人に増やす',3,staffTotal],
  ['ラーメンを解放する',1,()=>Number(state.menu[3])],['人気店に改装する',2,maxGrade],
  ['2号店を開く',2,()=>state.stores.length],['店長を迎える',1,()=>state.stores.some(s=>s.manager)?1:0],
  ['大型レストランに改装する',3,maxGrade],['海鮮御膳を解放する',1,()=>Number(state.menu[6])],
  ['3号店を開く',3,()=>state.stores.length],['旗艦店に改装する',4,maxGrade],
  ['街の全エリアに出店する',AREAS.length,()=>state.stores.length],
  ['暖簾分けに向けて売り上げる',()=>starGate(),()=>state.total]
];
const medals=[
  ['小さな開店','料理を1食販売',()=>state.orders>=1],['常連さん','料理を10食販売',()=>state.orders>=10],
  ['町の食卓','料理を50食販売',()=>state.orders>=50],['今日も満席','料理を250食販売',()=>state.orders>=250],
  ['一日千秋','料理を1,000食販売',()=>state.orders>=1000],['はじめての給料日','従業員を1人雇う',()=>staffTotal()>=1],
  ['三人寄れば','従業員を3人雇う',()=>staffTotal()>=3],['にぎやかな厨房','従業員を10人雇う',()=>staffTotal()>=10],
  ['街の雇用主','従業員を25人雇う',()=>staffTotal()>=25],['包丁とまな板','設備を合計3個にする',()=>equipmentTotal()>=3],
  ['十二の工夫','設備を合計12個にする',()=>equipmentTotal()>=12],['もう一品','メニューを3品解放',()=>state.menu.filter(Boolean).length>=3],
  ['お品書き完成','メニューを全品解放',()=>state.menu.every(Boolean)],['おにぎり名人','おにぎりの熟練度を5にする',()=>masteryLevel(0)>=5],
  ['評判の店','評判50に到達',()=>state.stores.some(s=>rep(s)>=50)],['ひるまちの名店','評判90に到達',()=>state.stores.some(s=>rep(s)>=90)],
  ['壁と屋根','小さな食堂に改装',()=>maxGrade()>=1],['街のランドマーク','旗艦店に改装',()=>maxGrade()>=4],
  ['のれんがふたつ','2号店を開店',()=>state.stores.length>=2],['街角のチェーン','全エリアに出店',()=>state.stores.length===AREAS.length],
  ['頼れる店長','店長を雇う',()=>state.stores.some(s=>s.manager)],['初めての大入り','累計売上1K',()=>state.lifetime>=1000],
  ['百万の味','累計売上1M',()=>state.lifetime>=1000000],['星のはじまり','暖簾分けで星を獲得',()=>state.stars>=1],
  ['星座の食堂','星を5個集める',()=>state.stars>=5]
];
const medalReward=i=>Math.round(5*1.44**i);
function checkAchievements() {
  const earned=[];
  medals.forEach(([name,,check],i)=>{
    if(state.medals.includes(i)||!check()) return;
    state.medals.push(i);state.money=Math.min(LIMIT,state.money+medalReward(i));earned.push(name+' +'+format(medalReward(i)));
  });
  if(earned.length){notify('実績達成 · '+earned.join(' ／ '));celebrate(null,earned.length>1);sound('level');}
  return earned.length;
}
let previousGoal='', initialized=false;
function renderGoal() {
  const goal=goals.find(([,target,get])=>get()<(typeof target==='function'?target():target))||
    ['暖簾分けで星を集める',1,()=>Number(starReward()>0)];
  const [label,target,get]=goal, max=typeof target==='function'?target():target;
  if(previousGoal&&previousGoal!==label&&initialized&&!$('toast').classList.contains('show')){
    celebrate(null,true);notify('目標達成 · '+previousGoal);
  }
  previousGoal=label;
  $('goal-name').textContent=label;
  $('goal-progress').value=clamp(get()/max,0,1);
  $('goal-count').textContent=format(Math.min(get(),max))+' / '+format(max);
}
function mutate(cost,change,origin,large=false,message) {
  if(cost>state.money) return false;
  state.money-=cost;change();
  celebrate(origin,large);sound(large?'level':'buy');if(message) notify(message);
  checkAchievements();save();dirty=true;renderUI();
  return true;
}
function allowedStaff(store,i) {
  return state.total>=ROLES[i].unlock && (i===0||store.staff[0].n>0||store.manager||state.stores[0].staff[0].n>0);
}
function hire(i) {
  const store=selected(), staff=store.staff[i];
  if(!allowedStaff(store,i)||staff.n>=TUNING.maxStaff) return;
  const at=staff.n;
  mutate(priceUp(ROLES[i].cost*(1+store.id*.36),at),()=>{
    staff.n++;births.set(store.id+':r'+i+'-'+at,performance.now());
  },workerSpot(store,i,at,null,false,0));
}
function train(i,kind) {
  const store=selected(), member=store.staff[i];
  if(!member.n||member[kind]>=15) return;
  mutate(priceUp(ROLES[i].cost*(kind==='quality'?.72:.61)*(1+store.id*.36),member[kind]-1),()=>{member[kind]++;},[210,175]);
}
function equip(i) {
  const store=selected(), n=store.equipment[i];
  if(state.total<EQUIPMENT[i].unlock||n>=TUNING.maxEquipment) return;
  mutate(priceUp(EQUIPMENT[i].cost*(1+store.id*.3),Math.max(0,n-(i===0?1:0))),()=>{
    store.equipment[i]++;births.set(store.id+':e'+i+'-'+n,performance.now());
  },[155+i*20,162]);
}
function improve() {
  const store=selected(), next=GRADES[store.grade+1];
  if(!next||store.sales<next[2]) return;
  mutate(Math.ceil(next[1]*(1+store.id*.24)),()=>{store.grade++;},null,true,'改装完了 · '+next[0]);
}
function buyDish(i) {
  if(state.menu[i]||state.total<FOOD[i].unlock) return;
  mutate(FOOD[i].cost,()=>{state.menu[i]=true;},[275,146],true,'新メニュー · '+FOOD[i].name);
}
function chooseDish(i) {
  if(!state.menu[i]) return;
  const store=selected();store.menu=i;
  notify('おすすめ · '+FOOD[i].name);sound('buy');dirty=true;save();renderUI();
}
function rank(i) {
  const store=selected(), level=store.ranks[i];
  if(level>=15||!ingredientOpen(i)) return;
  mutate(rankPrice(i,level),()=>{store.ranks[i]++;},[278,149]);
}
const rankPrice=(i,level)=>priceUp(90*(1+i*1.9),level-1);
const ingredientOpen=i=>FOOD.some((f,k)=>state.menu[k]&&f.ingredient===i);
function supply(i) {
  const store=selected();
  if(!ingredientOpen(i)||!startTask(store,3,0,true,i)) return;
  notify(STOCK[i][0]+'を搬入しています');save();renderUI();
}
function openStore(i) {
  if(i!==state.stores.length||state.total<AREAS[i].unlock) return;
  mutate(AREAS[i].cost,()=>{
    const store=newStore(i), favoriteDish=AREAS[i].fav.find(id=>state.menu[id]);
    if(favoriteDish!==undefined){
      store.menu=favoriteDish;store.stock[FOOD[favoriteDish].ingredient]=18;
    }
    state.stores.push(store);
  },AREAS[i].point,true,AREAS[i].name+'に開店！');
}
function hireManager(i) {
  const store=state.stores[i];
  if(!store||store.manager||state.total<2200) return;
  mutate(managerPrice(i),()=>{store.manager=true;},AREAS[i].point,true,store.id===0?'本店の自動運営を開始':'支店の自動運営を開始');
}
function chooseStore(i) {
  if(!state.stores[i]) return;
  state.selected=i;showTab('shop');save();
}
function manualJob(role) {
  const store=selected();
  if(role===1 && jobTarget(store,2)) role=2;
  if(startTask(store,role,0,true)){save();renderUI();}
}
function createRow(parent,title,icon,extra='') {
  const node=document.createElement('article');node.className='row '+extra;
  const tile=document.createElement('span');tile.className='tile-icon';tile.textContent=icon;tile.setAttribute('aria-hidden','true');
  const main=document.createElement('div');main.className='main';
  const name=document.createElement('strong');name.textContent=title;
  const detail=document.createElement('small');
  main.append(name,detail);node.append(tile,main);parent.append(node);
  return {node,name,detail};
}
function put(el,value){if(el.textContent!==value) el.textContent=value;}
function buttons(parent){
  const group=document.createElement('div');group.className='button-group';parent.append(group);return group;
}
function action(parent,fn,repeat=false) {
  const node=document.createElement('button');node.className='buy';parent.append(node);
  if(repeat){
    let timer, interval, repeating=false,pointer=null;
    const stop=()=>{clearTimeout(timer);clearInterval(interval);};
    node.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary) return;
      repeating=false;pointer=e.pointerId;stop();
      timer=setTimeout(()=>{repeating=true;fn();interval=setInterval(fn,150);},385);
    });
    node.addEventListener('pointerleave',stop);node.addEventListener('pointercancel',stop);
    window.addEventListener('pointerup',e=>{if(e.pointerId===pointer) stop();});window.addEventListener('blur',stop);
    node.addEventListener('click',e=>{if(!repeating||e.detail===0) fn();repeating=false;});
    node.addEventListener('contextmenu',e=>e.preventDefault());
  } else node.addEventListener('click',fn);
  return node;
}
function buttonState(button,label,ready,accessible=label) {
  put(button,label);button.setAttribute('aria-disabled',String(!ready));
  button.classList.toggle('ready',ready);button.setAttribute('aria-label',accessible);
}
const staffUI=ROLES.map((r,i)=>{
  const row=createRow($('staff-list'),r.name,r.icon,'staff-card'), group=buttons(row.node);
  return {...row,hire:action(group,()=>hire(i),true),speed:action(group,()=>train(i,'speed'),true),quality:action(group,()=>train(i,'quality'),true)};
});
const gradeUI=createRow($('equipment-list'),'店舗改装','🏠');
gradeUI.buy=action(gradeUI.node,improve);
const equipUI=EQUIPMENT.map((e,i)=>{
  const row=createRow($('equipment-list'),e.name,e.icon);return {...row,buy:action(row.node,()=>equip(i),true)};
});
const foodUI=FOOD.map((dish,i)=>{
  const row=createRow($('food-list'),dish.name,dish.icon,'food-card');
  const group=buttons(row.node);return {...row,buy:action(group,()=>buyDish(i)),use:action(group,()=>chooseDish(i))};
});
const stockUI=STOCK.map(([name,icon],i)=>{
  const row=createRow($('stock-list'),name,icon), group=buttons(row.node);
  return {...row,buy:action(group,()=>supply(i)),rank:action(group,()=>rank(i),true)};
});
const branchUI=AREAS.map((area,i)=>{
  const row=createRow($('branch-list'),area.name,'📍','food-card'),group=buttons(row.node);
  return {...row,buy:action(group,()=>openStore(i)),visit:action(group,()=>chooseStore(i)),manager:action(group,()=>hireManager(i))};
});
const prestigeUI=createRow($('prestige'),'暖簾分け','⭐','food-card');
const prestigeButton=action(buttons(prestigeUI.node),()=>{
  const reward=starReward();if(!reward) return;
  $('prestige-summary').textContent='星を '+format(reward)+' 個受け取ります。店舗・雇用・今周回の売上は初期状態に戻り、累計記録・実績・星は引き継ぎます。星ごとに初期資金、基本価格、回転速度が育ちます。';
  $('prestige-dialog').showModal();
});
const supplyUI=createRow($('shop-lines'),'食材の搬入','🚚');
const quickSupply=action(supplyUI.node,()=>{
  const s=selected(), ingredient=lowStock(s)??FOOD[s.menu].ingredient;
  supply(ingredient);
});
const shopsUI=createRow($('shop-lines'),'営業の様子','🏮');
const recordUI=medals.map(([name,desc],i)=>{
  const row=createRow($('achievements'),name,'🏅');
  put(row.detail,desc+' · 報酬 '+format(medalReward(i)));
  const status=document.createElement('span');status.className='earned';row.node.append(status);
  return {...row,status};
});
function renderUI() {
  const store=selected(), menu=FOOD[store.menu], cash=state.money;
  const owner=store.tasks.find(t=>t.owner);
  renderGoal();incomeWindow();
  put($('map-name'),tab==='city'?'ひるまち全域':AREAS[store.id].name);
  const night=Math.sin(((state.elapsed/TUNING.daySeconds)%1-.41)*2*Math.PI)>.38;
  put($('clock'),night?'☾ 夜':'☀ 昼');
  put($('map-caption'),tab==='city'?state.stores.length+' 店舗が営業中':GRADES[store.grade][0]+' · '+AREAS[store.id].type);
  put($('map-detail'),tab==='city'?'⭐ '+format(state.stars):menu.icon+' '+menu.name);
  if(tab==='shop'){
    const pending=store.queue.find(t=>t.stage==='order'), candidate=jobTarget(store,0);
    const listed=FOOD[(candidate||pending)?.dish??store.menu];
    const bill=jobTarget(store,2), ready=jobTarget(store,1);
    put($('stock-summary'),STOCK[menu.ingredient][0]+' '+store.stock[menu.ingredient]+' / '+capacity(store));
    put($('cook-label'),owner?.role===0?'調理中…':'調理する');
    put($('cook-detail'),owner?.role===0?FOOD[store.queue.find(t=>t.id===owner.id)?.dish||0].name+' · '+Math.max(1,Math.ceil(owner.rem))+'秒':candidate?listed.name+' · 約'+Math.ceil(taskTime(store,0,candidate.dish,true))+'秒':pending&&store.stock[listed.ingredient]<listed.units?'食材の搬入を待つ':'注文を待つ');
    put($('serve-label'),owner?.role===2?'会計中…':bill?'お会計':owner?.role===1?'配膳中…':'料理を運ぶ');
    put($('serve-detail'),owner&&(owner.role===1||owner.role===2)?'店主が対応中':bill?'コイン '+format(bill.price):ready?FOOD[ready.dish].name+'が完成':store.queue.some(t=>t.stage==='eat')?'お食事中':'できあがりを待つ');
    $('cook').disabled=!!owner||!candidate;
    $('serve').disabled=!!owner||!(bill||ready);
    const refill=lowStock(store)??menu.ingredient;
    put(supplyUI.detail,store.tasks.some(t=>t.role===3)?'トラックで搬入中':STOCK[refill][0]+' · '+store.stock[refill]+' / '+capacity(store)+' · 仕入れ無料');
    buttonState(quickSupply,'仕入れる',!owner&&store.stock[refill]<capacity(store));
    put(shopsUI.detail,'評判 '+rep(store)+' / 99 · '+store.queue.filter(t=>t.stage!=='leave').length+' 組が来店中 · '+format(store.served)+' 食販売');
    put(shopsUI.name,store.manager?'店長が自動運営中':'営業の様子');
  }
  if(tab==='staff'){
    staffUI.forEach((row,i)=>{
      const member=store.staff[i], cost=priceUp(ROLES[i].cost*(1+store.id*.36),member.n);
      const names=Array.from({length:member.n},(_,j)=>FACES[(j+i*2)%FACES.length]+NAMES[(i*3+j+store.id)%NAMES.length]).join('、');
      put(row.detail,member.n?member.n+' 人 · 速度 Lv.'+member.speed+' · 品質 Lv.'+member.quality+' · '+names:ROLES[i].task);
      const unlocked=allowedStaff(store,i);
      buttonState(row.hire,member.n>=TUNING.maxStaff?'定員':unlocked?'雇用 '+format(cost):'累計 '+format(ROLES[i].unlock),unlocked&&cash>=cost&&member.n<TUNING.maxStaff,ROLES[i].name+'を雇用 '+format(cost));
      for(const [kind,label] of [['speed','速度'],['quality','品質']]){
        const fee=priceUp(ROLES[i].cost*(kind==='quality'?.72:.61)*(1+store.id*.36),member[kind]-1);
        buttonState(row[kind],member[kind]>=15?label+' 最大':label+' '+format(fee),!!member.n&&member[kind]<15&&cash>=fee);
      }
    });
  }
  if(tab==='equipment'){
    const next=GRADES[store.grade+1], fee=next?Math.ceil(next[1]*(1+store.id*.24)):0;
    put(gradeUI.detail,next?GRADES[store.grade][0]+' → '+next[0]+' · この店の売上 '+format(store.sales)+' / '+format(next[2]):'旗艦店まで改装済み');
    buttonState(gradeUI.buy,next?'改装 '+format(fee):'改装済み',!!next&&cash>=fee&&store.sales>=next[2]);
    equipUI.forEach((row,i)=>{
      const e=EQUIPMENT[i], n=store.equipment[i], cost=priceUp(e.cost*(1+store.id*.3),Math.max(0,n-(i===0?1:0))), open=state.total>=e.unlock;
      put(row.detail,(open?e.desc+' · '+n+' 台':'累計 '+format(e.unlock)+' で解放'));
      buttonState(row.buy,n>=TUNING.maxEquipment?'上限':open?'増設 '+format(cost):'解放前',open&&cash>=cost&&n<TUNING.maxEquipment);
    });
  }
  if(tab==='menu'){
    put($('capacity'),'各 '+capacity(store)+' 個まで');
    foodUI.forEach((row,i)=>{
      const f=FOOD[i], owned=state.menu[i], unlocked=state.total>=f.unlock;
      put(row.detail,format(salePrice(store,i))+' コイン · 約'+Math.ceil(taskTime(store,0,i,true))+'秒 · '+STOCK[f.ingredient][0]+' ×'+f.units+' · 熟練度 '+masteryLevel(i)+(favorite(store,i)?' · この街で人気':''));
      row.buy.hidden=owned;row.use.hidden=!owned;
      buttonState(row.buy,unlocked?'解放 '+format(f.cost):'累計 '+format(f.unlock),unlocked&&cash>=f.cost);
      buttonState(row.use,store.menu===i?'提供中':'この店で出す',store.menu!==i);
    });
    stockUI.forEach((row,i)=>{
      const n=store.stock[i], r=store.ranks[i], cost=rankPrice(i,r), open=ingredientOpen(i);
      put(row.detail,open?n+' / '+capacity(store)+' 個 · ランク '+r:'対応メニューを解放すると仕入れ可能');
      buttonState(row.buy,'仕入れ',open&&!owner&&n<capacity(store)&&!store.tasks.some(t=>t.role===3&&t.ingredient===i));
      buttonState(row.rank,r>=15?'最大':'ランク '+format(cost),open&&r<15&&cash>=cost);
    });
  }
  if(tab==='city'){
    branchUI.forEach((row,i)=>{
      const branch=state.stores[i], area=AREAS[i];
      put(row.detail,area.type+' · 人気 '+area.fav.map(j=>FOOD[j].name).join('・')+(branch?' · 売上 '+format(branch.sales):''));
      row.buy.hidden=!!branch;row.visit.hidden=!branch;row.manager.hidden=!branch;
      const open=i===state.stores.length&&state.total>=area.unlock;
      buttonState(row.buy,open?'開店 '+format(area.cost):'累計 '+format(area.unlock),open&&cash>=area.cost);
      buttonState(row.visit,'店を見る',!!branch);
      buttonState(row.manager,branch?.manager?'店長あり':'店長 '+format(managerPrice(i)),!!branch&&!branch.manager&&cash>=managerPrice(i)&&state.total>=2200);
    });
    put(prestigeUI.detail,'⭐ '+format(state.stars)+' 個 · 初期資金 +'+format(state.stars*TUNING.starCapital)+' · 基本価格 +'+format(state.stars*TUNING.starIncome*100)+'% · 今周回 '+format(state.total)+' / '+format(starGate()));
    const reward=starReward();buttonState(prestigeButton,reward?'暖簾分け · 星 +'+format(reward):'暖簾分けを準備中',!!reward);
  }
  if(tab==='records'){
    put($('achievement-count'),'実績 '+state.medals.length+' / '+medals.length);
    put($('record-summary'),'累計売上 '+format(state.lifetime)+' コイン · 累計 '+format(state.orders)+' 食 · 最高 '+format(state.peak)+' / 秒 · 暖簾分け '+format(state.rounds)+' 回');
    $('record-summary').className='info-card';
    recordUI.forEach((row,i)=>{const won=state.medals.includes(i);row.node.classList.toggle('locked',!won);put(row.status,won?'達成':'未達成');});
  }
}
function showTab(next) {
  const changed=tab!==next;tab=next;
  if(changed){resetMap();visual.clear();coins=[];window.scrollTo(0,0);}
  document.querySelectorAll('.panel').forEach(panel=>{panel.hidden=panel.id!==tab;});
  document.querySelectorAll('.tabs button').forEach(button=>{
    if(button.dataset.tab===tab) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  renderUI();dirty=true;
}
document.querySelectorAll('.tabs button').forEach(button=>button.addEventListener('click',()=>showTab(button.dataset.tab)));
$('cook').addEventListener('click',()=>manualJob(0));
$('serve').addEventListener('click',()=>manualJob(1));

function settingsUI() {
  put($('effects'),'演出 · '+(state.quiet?'ひかえめ':'ふつう'));
  put($('sound'),'効果音 · '+(state.mute?'オフ':'オン'));
  put($('save-status'),storageOK?'このブラウザに自動保存します。':'このブラウザでは自動保存できません。書き出しを使えます。');
}
$('settings-open').addEventListener('click',()=>{settingsUI();$('settings').showModal();});
$('effects').addEventListener('click',()=>{state.quiet=!state.quiet;save();settingsUI();});
$('sound').addEventListener('click',()=>{state.mute=!state.mute;sound('buy');save();settingsUI();});
$('export').addEventListener('click',()=>{
  sync();save();
  const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='hirumachi-save.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('import').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file) return;
  try {
    if(file.size>300000) throw Error('size');
    const imported=normalize(JSON.parse(await file.text()));
    stop();state=imported;wall=state.stamp;displayed=state.money;accumulator=0;
    previousGoal='';visual.clear();births.clear();coins=[];particles=[];
    $('settings').close();resume();showTab('shop');notify('保存を読み込みました');
  }catch{put($('save-status'),'この保存ファイルは読み込めませんでした。');}
  e.target.value='';
});
$('prestige-confirm').addEventListener('click',()=>{
  const reward=starReward();if(!reward) return;
  const old=state;
  state=fresh(Math.min(1e9,old.stars+reward));
  for(const key of ['rounds','lifetime','orders','medals','peak','mute','quiet']) state[key]=old[key];
  state.rounds++;displayed=state.money;previousGoal='';visual.clear();births.clear();coins=[];particles=[];
  $('prestige-dialog').close();showTab('shop');
  checkAchievements();save();celebrate(null,true);sound('level');notify('新しい開店 · 星 +'+format(reward));
});
function welcome() {
  if(!state.pending.money||document.hidden) return;
  if(document.querySelector('dialog[open]')&&!$('welcome').open) return;
  const {money,time,orders,dish}=state.pending;
  const mins=Math.floor(time/60), hours=Math.floor(mins/60);
  const label=hours?hours+' 時間 '+mins%60+' 分':mins?mins+' 分':Math.floor(time)+' 秒';
  put($('away-summary'),label+' の営業で '+format(orders)+' 食を販売しました。');
  put($('away-coins'),'+'+format(money)+' コイン');
  put($('away-event'),FOOD[dish].icon+' 留守中は '+FOOD[dish].name+' が人気でした。');
  if(!$('welcome').open) $('welcome').showModal();
}
for(const id of ['settings','prestige-dialog']) $(id).addEventListener('close',welcome);
$('welcome').addEventListener('cancel',e=>e.preventDefault());
$('claim').addEventListener('click',()=>{
  const amount=state.pending.money;if(!amount) return;
  state.pending={money:0,time:0,orders:0,dish:0};
  credit(amount,false);
  $('welcome').close();checkAchievements();save();renderUI();celebrate(null,true);sound('level');
});
function loop(now) {
  if(document.hidden){running=0;return;}
  const previous=last;
  sync(now);
  const dt=Math.min(.05,(now-previous)/1000);
  if(now-previous>23) slow=Math.min(100,slow+2);
  else slow=Math.max(0,slow-1);
  if(dirty||now-uiAt>=240){
    checkAchievements();renderUI();welcome();uiAt=now;dirty=false;
  }
  if(now-savedAt>=TUNING.saveEvery){save();savedAt=now;}
  displayed+=(state.money-displayed)*Math.min(1,dt*14);
  if(Math.abs(state.money-displayed)<.75) displayed=state.money;
  put($('money'),format(displayed));renderMap(now,Math.max(0,dt));
  running=requestAnimationFrame(loop);
}
function stop() {
  if(running){sync();cancelAnimationFrame(running);running=0;}
  save();
}
function resume() {
  if(document.hidden||running) return;
  const now=Date.now();
  accrueAway(Math.max(0,(now-wall)/1000));
  wall=Math.max(now,wall);last=performance.now();uiAt=-Infinity;
  if(!state.pending.money) checkAchievements();
  save();renderUI();welcome();
  running=requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange',()=>document.hidden?stop():resume());
window.addEventListener('pagehide',stop);
window.addEventListener('pageshow',e=>{if(e.persisted) resume();});
new ResizeObserver(resizeMap).observe(canvas);
resizeMap();renderUI();resume();initialized=true;
