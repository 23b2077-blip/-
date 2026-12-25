'use strict';

const TUNING = Object.freeze({
  saveEvery: 4000, offlineHours: 8, priceGrowth: 1.16, step: .25,
  cookOwner: 1, carryOwner: .85, cashOwner: .65, eat: 2.9, delivery: 5,
  maxPeople: 36, maxStaff: 8, maxEquipment: Infinity, maxQueue: 6,
  maxParticles: 54, quietParticles: 18, maxDpr: 2, daySeconds: 105, flagshipMs: 2400,
  starThreshold: 18000000, starGrowth: 2.3, starIncome: .75, starCapital: 330, starSpeed: .18
});
// A target uses a named metric. Stable ids keep completed objectives across updates.
const CAMPAIGN = {
  baseMinutes: 1, extraMinutes: .25, minRate: 2,
  cooking: 2, popularity: 1.5, revenue: 2, veterans: 3,
  specialty: 1.8, parade: 1.8, starKitchen: 2, national: 3,
  regionalBonus: .18, queueBonus: 5, defaultVolume: .35
};
// Chapter targets are cumulative sales counts. Changing a target also updates its label.
const PACE = {
  regulars:100, crowd:270, neighbors:600, fans:1080,
  thousands:2180, chain:3420, secondFans:4610,
  regionalStep:455, checkpoints:4, checkpointSeconds:15
};
const LOTTERY = {
  perMedal:1, perChapter:3, rareChance:.10, guarantee:10, drawMs:1030,
  categories:['worker','relic','decor'], firstMilestone:1000, milestoneStep:10
};
const UPGRADES=[
  {id:'equip',name:'設備の段階',chapter:4,desc:'設備の段階ごとに保管・席・調理の力が伸びる',base:25000,effect:'設備'},
  {id:'quality',name:'高級料理の研究',chapter:4,desc:'料理の単価を上げる',base:40000,effect:'高級'},
  {id:'speed',name:'早出しの研究',chapter:4,desc:'料理と配膳の時間を短くする',base:45000,effect:'早い'},
  {id:'portion',name:'大盛り研究',chapter:5,desc:'一度に届ける量を増やす',base:90000,effect:'大盛り'},
  {id:'training',name:'従業員の修業',chapter:5,desc:'速度・同時作業・特技を伸ばす',base:110000,effect:'修業'},
  {id:'prosperity',name:'大繁盛の呼び込み',chapter:5,desc:'客の一部が何倍も払う',base:180000,effect:'大繁盛'},
  {id:'store',name:'店の格',chapter:6,desc:'この店だけの売上倍率を伸ばす',base:250000,effect:'店格'},
  {id:'idle',name:'節約と放置',chapter:6,desc:'留守中の収入と券を増やす',base:320000,effect:'放置'},
  {id:'star',name:'星の技',chapter:7,desc:'暖簾分けの星をさらに活かす',base:500000,effect:'星'}
];
// Three permanent choices per chapter. The id also names the multiplier used by the simulation.
const RELICS = [
  ['luck','福の神','全店の単価',15],
  ['cook','匠の包丁','調理速度',20],
  ['line','行列ちょうちん','来店ペース',20],

  ['home','元祖の味','本店の単価',20],
  ['carry','銀のベル','配膳速度',30],
  ['xp','修業手帳','獲得経験値',50],

  ['favorite','地元の愛','地域の人気料理の単価',30],
  ['buzz','口コミ','販売数による評判',35],
  ['stock','朝市直送','仕入れ速度',40],

  ['branch','商店街の縁','支店の単価',30],
  ['cash','達人のそろばん','会計速度',35],
  ['clean','お掃除名人','掃除速度',50],

  ['premium','銀食器','寿司以上の料理の単価',22],
  ['staff','特製まかない','自動作業速度',15],
  ['bonus','ご祝儀袋','小目標の報酬',50],

  ['tower','金の看板','大型店・旗艦店の単価',35],
  ['eat','食後のお茶','食事のペース',25],
  ['night','月見うさぎ','夜の単価',65],

  ['stars','星降る夜','星がある間の単価',25],
  ['supply','大入りかご','一度の搬入量',35],
  ['coach','名人の教え','従業員の経験値',75],

  ['manager','店長の鍵','店長のいる店の単価',28],
  ['order','特急便','来店ペース',30],
  ['chef','黄金のコンロ','調理速度',35],

  ['nation','全国の絆','全国展開後の単価',40],
  ['master','料理王の冠','全作業速度',25],
  ['festival','お祭りの笛','来店ペース',50]
].map(([id,name,stat,pct])=>({id,name,stat,pct}));
const RELIC_BY_ID=Object.fromEntries(RELICS.map(r=>[r.id,r]));
const DECOR = [
  ['sakura','桜の花飾り'], ['bamboo','願いの笹'], ['cat','招き猫'],
  ['sunflower','ひまわり鉢'], ['fish','こいのぼり'], ['chimes','夏の風鈴']
].map(([id,name])=>({id,name}));
const orderGoal=id=>[id,'通算'+PACE[id].toLocaleString('ja-JP')+'食を届けよう','orders',PACE[id]];

const REGIONS = [
  { name: '北海道・東北', count: 7, meals: PACE.secondFans+1*PACE.regionalStep, cost: 5000000 },
  { name: '関東・中部', count: 16, meals: PACE.secondFans+2*PACE.regionalStep, cost: 15000000 },
  { name: '近畿・中国', count: 12, meals: PACE.secondFans+3*PACE.regionalStep, cost: 45000000 },
  { name: '四国・九州・沖縄', count: 12, meals: PACE.secondFans+4*PACE.regionalStep, cost: 120000000 }
];
// Optional investments to suggest during longer sales targets, in order of meals sold.
const SALES_TIPS = [
  [62, 'hire', 4], [85, 'equipment', 6],
  [155, 'equipment', 2], [230, 'equipment', 5],
  [380, 'equipment', 4], [520, 'equipment', 6, 2],
  [800, 'equipment', 2, 2], [980, 'equipment', 5, 2],
  [1450, 'equipment', 3, 2], [1750, 'equipment', 6, 3],
  [2460, 'equipment', 2, 3], [3000, 'equipment', 4, 2],
  [PACE.chain+100, 'grade', 1], [PACE.chain+280, 'grade', 2], [PACE.chain+500, 'grade', 3], [PACE.chain+750, 'grade', 4]
];
const CHAPTERS = [
  {
    title: 'はじめての屋台', power: 'おまかせ配膳',
    detail: 'どの店にも助っ人が来たで。配膳はお任せや。',
    goals: [
      ['rice', 'おにぎりを3つ売ろう', 'rice', 3],
      ['firstSales', '累計売上240をめざそう', 'lifetime', 240],
      ['chef', '調理担当を雇おう', 'cooks', 1]
    ]
  },
  {
    title: 'ちいさな食堂', power: '調理速度2倍',
    detail: 'みんな、半分の時間で作れるようになったよ。',
    goals: [
      ['team', '従業員を3人にしよう', 'team', 3],
      ['secondDish', 'メニューを2品にしよう', 'dishes', 2],
      ['fixtures', '設備を2つ買おう', 'fixtures', 2],
      ['diner', '小さな食堂に改装しよう', 'grade', 1],
      orderGoal('regulars')
    ]
  },
  {
    title: '人気店への道', power: '来店ペース1.5倍',
    detail: '評判を聞きつけたお客さんが、今までの1.5倍のペースで来てくれるよ。',
    goals: [
      ['local', '評判を42にしよう', 'rep', 42],
      ['fourDishes', 'メニューを4品にしよう', 'dishes', 4],
      ['popular', '人気店に改装しよう', 'grade', 2],
      ['perSecond', '毎秒売上55を記録しよう', 'peak', 55],
      orderGoal('crowd')
    ]
  },
  {
    title: 'のれんがふたつ', power: '全店の売上2倍',
    detail: '屋台も支店も、全メニューの販売価格が2倍になるよ。',
    goals: [
      ['branch', '2号店を開こう', 'stores', 2],
      ['leaders', '店長を2人迎えよう', 'managers', 2],
      ['sushi', 'メニューを5品にしよう', 'dishes', 5],
      orderGoal('neighbors')
    ]
  },
  {
    title: '街の名物食堂', power: 'ベテランの技',
    detail: '全従業員が金色のベテランに。仕事の速さが3倍になるよ。',
    goals: [
      ['third', '3号店を開こう', 'stores', 3],
      ['trio', '3店舗を店長に任せよう', 'managers', 3],
      ['steak', 'メニューを6品にしよう', 'dishes', 6],
      ['restaurant', '大型店に改装しよう', 'grade', 3],
      orderGoal('fans')
    ]
  },
  {
    title: 'あこがれの旗艦店', power: '名物料理の極意',
    detail: 'こだわりの味で全料理の単価がさらに1.8倍に！',
    goals: [
      ['fourth', '4号店を開こう', 'stores', 4],
      ['fourManagers', '4店舗を店長に任せよう', 'managers', 4],
      ['feast', 'メニューを7品にしよう', 'dishes', 7],
      orderGoal('thousands'),
      ['flagship', '旗艦店に改装しよう', 'grade', 4]
    ]
  },
  {
    title: 'ひるまちの暖簾分け', power: '行列のできる店',
    detail: '来店ペースがさらに1.8倍。開店時から本店に店長がついてくれるよ。',
    goals: [
      ['allStores', '全5エリアに出店しよう', 'stores', 5],
      ['allManagers', '全店を店長に任せよう', 'managers', 5],
      ['allDishes', '全9品をそろえよう', 'dishes', 9],
      orderGoal('chain'),
      ['star', '暖簾分けをしよう', 'rounds', 1]
    ]
  },
  {
    title: '二代目の挑戦', power: '星つきの厨房',
    detail: '全店の料理単価がさらに2倍に。全国にも店を出せるで。',
    goals: [
      ['recipeBook', '再び全9品を揃えよう', 'rebuiltDishes', 9],
      ['rebuilt', '再び5店舗に広げよう', 'rebuiltStores', 5],
      ['recruited', '新しい5店を自動化しよう', 'rebuiltManagers', 5],
      orderGoal('secondFans')
    ]
  },
  {
    title: '全国の食卓へ', power: '全国ブランド',
    detail: '全国のファンから愛される一皿に。これからの売上はさらに3倍！',
    goals: [
      ['north', '北海道・東北へ出店しよう', 'regions', 1],
      ['central', '関東・中部へ出店しよう', 'regions', 2],
      ['west', '近畿・中国へ出店しよう', 'regions', 3],
      ['south', '四国・九州・沖縄へ出店しよう', 'regions', 4]
    ]
  }
];
const allGoals = CHAPTERS.flatMap(chapter => chapter.goals);
const TOWN_SHOPS=[
  {id:'greengrocer',name:'八百屋',mark:'八',chapter:2,cost:1800,thanks:12,dish:2,help:'食材ランクを育ててくれる',reason:'仕入れが続かず、店を閉めていたんや。',trigger:'ハルの野菜たっぷりカレー'},
  {id:'fishmonger',name:'魚屋',mark:'魚',chapter:3,cost:4200,thanks:20,dish:4,help:'魚の仕入れを助けてくれる',reason:'海の便りが減って、寂しくなってな。',trigger:'ソラのお寿司'},
  {id:'flower',name:'花屋',mark:'花',chapter:4,cost:9000,thanks:30,dish:0,help:'評判の伸びを助けてくれる',reason:'飾る人がおらんようになってしもた。',trigger:'おひさんのおにぎり'},
  {id:'bath',name:'銭湯',mark:'湯',chapter:5,cost:18000,thanks:42,dish:5,help:'夜のお客さんを増やしてくれる',reason:'煙突の火を、もう一度見たくてな。',trigger:'ムギのステーキ'},
  {id:'wagashi',name:'和菓子屋',mark:'菓',chapter:6,cost:36000,thanks:56,dish:6,help:'料理の単価を助けてくれる',reason:'甘いものを待つ声が聞こえんくなった。',trigger:'海鮮御膳のおすそわけ'},
  {id:'photo',name:'写真館',mark:'写',chapter:7,cost:80000,thanks:72,dish:7,help:'放置中の収入を助けてくれる',reason:'記念日を写す場所がなくなったんや。',trigger:'街のフルコース'},
  {id:'book',name:'本屋',mark:'本',chapter:8,cost:160000,thanks:90,dish:3,help:'修業の経験値を助けてくれる',reason:'読む人が減って、棚が眠っていた。',trigger:'ラーメンと昔話'},
  {id:'lantern',name:'提灯屋',mark:'灯',chapter:9,cost:320000,thanks:110,dish:8,help:'大繁盛の確率を助けてくれる',reason:'灯りをともす祭りがなくなっていた。',trigger:'星の晩餐を一緒に'},
];

const CAREER = {
  thresholds:[0,6,18,42,85,160,280,450,700,1000],
  xpPerTask:[1,1,1,8,15], rareStart:4, rareSpeed:4, perLevel:1,
  skillSpeed:5, coordinatorSpeed:3, coordinatorXP:1.25, synergyPrice:5,
  skills:['火加減の匠','接客上手','そろばん名人','目利き','磨き上手','段取り上手'],
  pairs:[[0,3],[1,2],[4,5]]
};
const ROLES = [
  { name:'調理担当', cost:1050, unlock:0, task:'コンロで料理を作る', color:'#a6513d' },
  { name:'配膳担当', cost:210, unlock:390, task:'できた料理を席に運ぶ', color:'#c8844d' },
  { name:'会計担当', cost:360, unlock:640, task:'食後のお客さんから受け取る', color:'#52776f' },
  { name:'仕入れ担当', cost:580, unlock:920, task:'在庫が減ったら搬入する', color:'#8678a0' },
  { name:'掃除担当', cost:870, unlock:1300, task:'テーブルを整えて評判を上げる', color:'#638256' }
];
const EQUIPMENT = [
  {name:'コンロ',cost:72,unlock:45,desc:'調理速度と同時調理枠を増やす'},
  {name:'調理台',cost:150,unlock:95,desc:'調理と配膳を早める'},
  {name:'冷蔵庫',cost:260,unlock:170,desc:'食材の保管枠が増える'},
  {name:'テーブル',cost:300,unlock:210,desc:'お客さんの座る席を増やす'},
  {name:'レジ',cost:560,unlock:340,desc:'会計の速度を上げる'},
  {name:'看板',cost:850,unlock:520,desc:'評判と来店の頻度を上げる'},
  {name:'観葉植物',cost:1200,unlock:800,desc:'客単価を上げて店を彩る'}
];
const FOOD = [
  {name:'おにぎり',price:18,time:2.35,ingredient:0,units:1,cost:0,unlock:0},
  {name:'焼きそば',price:32,time:3,ingredient:1,units:1,cost:125,unlock:85},
  {name:'カレー',price:68,time:3.65,ingredient:2,units:1,cost:620,unlock:450},
  {name:'ラーメン',price:150,time:4.2,ingredient:1,units:2,cost:2100,unlock:1580},
  {name:'お寿司',price:410,time:5,ingredient:3,units:1,cost:8400,unlock:6300},
  {name:'ステーキ',price:1080,time:5.7,ingredient:4,units:1,cost:34000,unlock:25500},
  {name:'海鮮御膳',price:2900,time:6.3,ingredient:3,units:2,cost:145000,unlock:108000},
  {name:'街のフルコース',price:9200,time:7.2,ingredient:4,units:3,cost:670000,unlock:500000},
  {name:'星の晩餐',price:36000,time:8.7,ingredient:4,units:4,cost:3400000,unlock:2400000}
];
const STOCK = [['お米'],['麺'],['野菜'],['魚'],['お肉']];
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
const KEY='hirumachi-kitchen-v1', LIMIT=1e100;
const FEATURE_UNLOCK={staff:1,equipment:1,menu:2,city:3,collection:5,records:6,rivals:6,regulars:6,prestige:6};
const FEATURE_LABEL={staff:'ほな、人を雇ってみよか',equipment:'置き場所を増やしてみよか',menu:'新しい品書き、考えてみよか',city:'隣町にも届けてみよか',collection:'商店街の福引、回してみよか',records:'帳場の記録も見ていこか'};
function featureLevel(){return Math.min(CHAPTERS.length,Math.max(state?.journey?.claimed||0,(state?.journey?.done?.length||0)>0?1:0));}
function featureOpen(id){
  if(id==='menu' && typeof activeGoal==='function' && activeGoal()?.[2]==='dishes')return true;
  return featureLevel()>=(FEATURE_UNLOCK[id]||99);
}
const $=id=>document.getElementById(id);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const num=(n,hi=LIMIT)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,0,hi):0;
const whole=(n,hi)=>Math.floor(num(n,hi));
const iconPaths={
  ticket:'<path fill="#fbc155" stroke="#953d23" d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4Z"/><path d="M16 7v10" stroke-dasharray="1 3"/><path fill="#b64b21" d="m9 9 3 3-3 3-3-3Z"/>',
  star:'<path fill="#ffc445" stroke="#a4481e" d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
  relic:'<path fill="#fbd780" d="M2 9 7 3h10l5 6-10 12Z"/><path d="M2 9h20M12 21 8 9l4-6 4 6-4 12" fill="#ea8650"/>',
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
  const suffix=['','K','M','B','T','Qa'];
  if(scale<=5)return (n/1000**scale).toFixed(1)+suffix[scale];
  let x=scale-6,name='';
  do{name=String.fromCharCode(97+(x%26))+name;x=Math.floor(x/26)-1}while(x>=0);
  return (n/1000**scale).toFixed(1)+name;
}
function workerProfile(role,slot,saved) {
  return {
    xp:num(saved?.xp,CAREER.thresholds.at(-1)),
    skill:slot%2?5:role, rare:saved?.rare===true
  };
}
function readTeam(r,role) {
  const n=whole(r?.n,TUNING.maxStaff);
  return {
    n,speed:Math.max(1,whole(r?.speed,1e9)),quality:Math.max(1,whole(r?.quality,1e9)),
    turn:whole(r?.turn,Math.max(0,n-1)),
    people:Array.from({length:n},(_,i)=>workerProfile(role,i,r?.people?.[i]))
  };
}
function newCollection(){
  return {tickets:0,claimed:[],relics:{},decorations:{},fragments:{},pity:0,draws:0};
}
function readCollection(raw,chapters,medals){
  const c=newCollection();
  if(!raw){
    c.tickets=chapters*LOTTERY.perChapter+medals*LOTTERY.perMedal;
    return c;
  }
  c.tickets=whole(raw.tickets,1e6);
  c.draws=whole(raw.draws,1e8);
  c.pity=whole(raw.pity,LOTTERY.guarantee-1);
  c.claimed=CHAPTERS.map((_,i)=>i).filter(i=>i<chapters && Array.isArray(raw.claimed) && raw.claimed.includes(i));
  for(const [key,catalog] of [['relics',RELICS],['decorations',DECOR]]){
    for(const id of Object.keys(raw[key]||{})){
      const count=whole(raw[key][id],1e4);
      if(count && catalog.some(item=>item.id===id)) c[key][id]=count;
    }
  }
  for(const id of Object.keys(raw.fragments||{})) c.fragments[id]=whole(raw.fragments[id],1e9);
  return c;
}
// Duplicate copies have diminishing returns, including copies from the lottery.
function percentFor(item,n){
  return Math.round(item.pct*Math.sqrt(n));
}
function factor(id){
  const n=state.collection.relics[id];
  return n?1+percentFor(RELIC_BY_ID[id],n)/100:1;
}
function relicPrice(store,id){
  let bonus=factor(store.id?'branch':'home');
  if(store.grade>=3) bonus*=factor('tower');
  if(store.manager) bonus*=factor('manager');
  if(id>=4) bonus*=factor('premium');
  if(state.stars) bonus*=factor('stars');
  if(state.journey.regions) bonus*=factor('nation');
  if(isNight()) bonus*=factor('night');
  return bonus*factor('luck');
}
function isNight(){
  return Math.sin(((state.elapsed/TUNING.daySeconds)%1-.41)*2*Math.PI)>.38;
}
const ROLE_RELIC=['cook','carry','cash','stock','clean'];
function taskBonus(role,owner){
  return factor(ROLE_RELIC[role])*factor('master')*(role===0?factor('chef'):1)*(owner?1:factor('staff'));
}
function pickRelic(index,item){
  const c=state.collection;
  if(!item || c.claimed.includes(index) || Math.floor(RELICS.indexOf(item)/3)!==index) return false;
  c.claimed.push(index);
  c.relics[item.id]=(c.relics[item.id]||0)+1;
  return true;
}
const jewel=sprite(svg('relic').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" ').replace('currentColor','#712911'));
function drawCollection(time){
  const inventory=state.collection, bob=state.quiet?0:Math.sin(time*2)*1.6;
  let i=0;
  for(const id in inventory.decorations){
    const item=DECOR.find(d=>d.id===id);
    const x=i%2?415:25, y=89+Math.floor(i/2)*53+bob;
    path('#94522e',2,[[x,y+6],[x,y+17]]);
    oval(x,y+16,12,3,'#59382452');
    rr(x-9,y+9,18,7,3,'#ab5437');
    rr(x-11,y+6,22,4,2,'#f8bd70');
    if(id==='cat'){
      oval(x,y,10,9,'#fff6db');oval(x-6,y-8,3,5,'#fff6db');oval(x+6,y-8,3,5,'#fff6db');
      path('#784332',1.4,[[x-6,y],[x-4,y-2],[x-2,y]]);path('#784332',1.4,[[x+2,y],[x+4,y-2],[x+6,y]]);
      rr(x-7,y+5,14,3,1,'#ae4836');oval(x,y+6,2,2,'#ebbc4c');
    }else if(id==='fish'){
      path('#604331',2,[[x-7,y+7],[x-7,y-14]]);oval(x,y-7,9,5,'#ae4b40');oval(x-4,y-8,2,2,'#fff7db');
      path('#ae4b40',3,[[x+10,y-11],[x+7,y-7],[x+10,y-4]]);
    }else if(id==='chimes'){
      path('#6c4734',1,[[x,y-14],[x,y+8]]);oval(x,y-6,7,6,'#92b4ac');rr(x-2,y,5,8,1,'#fbd68c');
    }else{
      path('#516746',2,[[x,y+8],[x,y-13]]);oval(x-5,y+1,6,3,'#748e57');oval(x+4,y-4,5,3,'#627744');
      if(id!=='bamboo'){
        for(let j=0;j<5;j++)oval(x+6*Math.sin(j*1.26),y-8+6*Math.cos(j*1.26),4,4,id==='sakura'?'#f5bdaf':'#eac04a');
        oval(x,y-8,4,4,id==='sakura'?'#cf7f73':'#835133');
      }
    }
    if(inventory.decorations[id]>1) glint(x+10,y-11,4,'#fff388');
    i++;
  }
  if(time*1000<flagshipUntil) return; // Keep the grand opening ribbon legible.
  // Show the five newest distinct charms at the front of the shop.
  const keys=Object.keys(inventory.relics);
  for(let i=0;i<Math.min(5,keys.length);i++){
    const item=RELIC_BY_ID[keys[keys.length-1-i]], x=29+i*27, y=286+bob*(i%2?1:-1);
    oval(x,y+2,13,13,'#885229');
    oval(x,y,13,13,'#ebb657');
    oval(x,y,10.5,10.5,'#fff4d6');
    if(jewel.naturalWidth)ctx.drawImage(jewel,x-8,y-8,16,16);
    oval(x,y+8,3,2,['#b83212','#347743','#34479c'][RELICS.indexOf(item)%3]);
    if(!state.quiet) glint(x+8,y-8,2+Math.sin(time*4+i)*1.8,'#fffbd3');
  }
}
function checkMilestone(previous,total){
  if(total<LOTTERY.firstMilestone || document.hidden || simSilent) return;
  let milestone=LOTTERY.firstMilestone;
  while(milestone<=total/LOTTERY.milestoneStep) milestone*=LOTTERY.milestoneStep;
  if(previous>=milestone || state.ticketMilestone>=milestone) return;
  state.ticketMilestone=milestone;
  state.collection.tickets++;
  sound('milestone');
  const badge=$('milestone');
  put(badge,'累計売上 '+format(milestone)+' 突破！');
  if(!state.quiet) $('gold-flash').animate([{opacity:0},{opacity:.62,offset:.15},{opacity:0}],{duration:430});
  badge.animate([{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.82},{opacity:0}],{duration:1700});
  notify('大入り祝い · まかない券 +1');save();
}

function newStore(id) {
  return {id,grade:0,manager:false,staff:ROLES.map((_,i)=>readTeam(null,i)),equipment:EQUIPMENT.map((_,i)=>i===0?1:0),
    menu:0,stock:STOCK.map((_,i)=>i===0?18:0),ranks:STOCK.map(()=>1),sales:0,served:0,clean:0,
    queue:[],tasks:[],arrival:.7,delivery:0,serial:0};
}
function fresh(stars=0) {
  return {v:1,paws:0,streetVolume:CAMPAIGN.defaultVolume,book:[],ambience:false,haptic:true,light:false,collection:newCollection(),volume:CAMPAIGN.defaultVolume,upgrades:{},ticketMilestone:0,thanks:0,townShops:[],townTalk:{},prologueSeen:false,festival:false,festivalReady:false,festivalMenu:[],journey:{claimed:0,done:[],regions:0,tutorial:0,ending:false,featureSeen:0,deferUntil:0,eventAt:0,goalOpen:false,rewards:[]},money:stars*TUNING.starCapital,total:0,lifetime:0,orders:0,stars,rounds:0,menu:FOOD.map((_,i)=>i===0),
    mastery:FOOD.map(()=>0),medals:[],stores:[newStore(0)],elapsed:0,stamp:Date.now(),pending:{money:0,time:0,orders:0,dish:0},
    recent:[],peak:0,mute:false,quiet:matchMedia('(prefers-reduced-motion: reduce)').matches,selected:0};
}
const STAGES=['waiting','enter','order','cooking','ready','carrying','eat','bill','paying','leave'];
function normalize(raw) {
  if(!raw || raw.v!==1 || !Array.isArray(raw.stores) || !raw.stores.length) throw Error('save');
  const out=fresh();
  for(const key of ['money','total','lifetime','orders','stars','rounds','elapsed','peak']) out[key]=num(raw[key],key==='stars'?1e9:LIMIT);
  // 旧版の全体ミュートを引き継ぎ、移行時に環境音が急に鳴らないようにする。
  out.streetVolume=typeof raw.streetVolume==='number'?num(raw.streetVolume,1):raw.mute?0:out.volume;
  out.paws=whole(raw.paws,99999);
  out.ambience=raw.ambience===true;
  if(Array.isArray(raw.book)) out.book=raw.book.slice(-60).filter(r=>Array.isArray(r)&&typeof r[0]==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r[0])).map(([d,v])=>[d,num(v)]);
  out.stars=Math.floor(out.stars);
  out.ticketMilestone=num(raw.ticketMilestone, LIMIT);
  out.thanks=num(raw.thanks, LIMIT);
  out.townShops=Array.isArray(raw.townShops)?raw.townShops.filter(id=>TOWN_SHOPS.some(s=>s.id===id)):[ ];
  out.townTalk=raw.townTalk&&typeof raw.townTalk==='object'?Object.fromEntries(TOWN_SHOPS.map(s=>[s.id,Math.max(0,Math.min(3,whole(raw.townTalk[s.id])))])) : {};
  out.prologueSeen=raw.prologueSeen===true;
  out.festival=raw.festival===true;
  out.festivalReady=raw.festivalReady===true;
  out.festivalMenu=Array.isArray(raw.festivalMenu)?raw.festivalMenu.filter(i=>Number.isInteger(i)&&i>=0&&i<FOOD.length).slice(0,3):[];
  if(!raw.townShops&&out.orders)out.thanks=Math.max(out.thanks,Math.floor(out.orders*.35));
  out.upgrades=raw.upgrades&&typeof raw.upgrades==='object'?Object.fromEntries(UPGRADES.map(u=>[u.id,whole(raw.upgrades[u.id],1e9)])):{};
  out.rounds=whole(out.rounds,1000);
  out.stamp=Math.min(Date.now(),num(raw.stamp,Date.now())||Date.now());
  if(typeof raw.volume==='number') out.volume=num(raw.volume,1);
  out.haptic=raw.haptic!==false;out.light=raw.light===true;out.mute=raw.mute===true; out.quiet=raw.quiet===true;
  out.recent=Array.isArray(raw.recent)?raw.recent.slice(-90).filter(Array.isArray).map(r=>[num(r[0]),num(r[1])]):[];
  out.menu=FOOD.map((_,i)=>i===0||raw.menu?.[i]===true);
  out.mastery=FOOD.map((_,i)=>num(raw.mastery?.[i]));
  out.stores=raw.stores.slice(0,AREAS.length).map((saved,id)=>{
    if(!saved||typeof saved!=='object') throw Error('store');
    const store=newStore(id);
    store.grade=whole(saved.grade,GRADES.length-1); store.manager=saved.manager===true;
    store.staff=ROLES.map((_,i)=>readTeam(saved.staff?.[i],i));
    store.equipment=EQUIPMENT.map((_,i)=>Math.max(i===0?1:0,whole(saved.equipment?.[i],TUNING.maxEquipment)));
    store.menu=whole(saved.menu,FOOD.length-1);
    if(!out.menu[store.menu]) store.menu=0;
    store.stock=STOCK.map((_,i)=>whole(saved.stock?.[i],capacity(store)));
    store.ranks=STOCK.map((_,i)=>Math.max(1,whole(saved.ranks?.[i],1e9)));
    for(const k of ['sales','served','clean','arrival','delivery','serial']) store[k]=num(saved[k],['arrival','delivery'].includes(k)?30:LIMIT);
    store.queue=Array.isArray(saved.queue)?saved.queue.slice(0,64).filter(t=>t&&STAGES.includes(t.stage)).map(t=>({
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
  const journey=out.journey;
  if(raw.journey){
    journey.claimed=whole(raw.journey.claimed,CHAPTERS.length);
    journey.regions=whole(raw.journey.regions,REGIONS.length);
    journey.tutorial=whole(raw.journey.tutorial,3);
    journey.ending=raw.journey.ending===true;
    journey.featureSeen=whole(raw.journey.featureSeen,CHAPTERS.length);
    journey.deferUntil=num(raw.journey.deferUntil,0);
    journey.eventAt=num(raw.journey.eventAt,0);
    journey.goalOpen=raw.journey.goalOpen===true;
    journey.rewards=Array.isArray(raw.journey.rewards)?raw.journey.rewards.filter(r=>r&&['goal','chapter'].includes(r.kind)&&Number.isFinite(r.amount)&&r.amount>0).map(r=>({kind:r.kind,amount:num(r.amount),chapter:whole(r.chapter,CHAPTERS.length),labels:Array.isArray(r.labels)?r.labels.slice(0,5):[]})):[];
    if(raw.journey.lastBonus) journey.lastBonus=num(raw.journey.lastBonus);
    if(journey.claimed>=7) out.stores[0].manager=true;
    const ids=new Set(Array.isArray(raw.journey.done)?raw.journey.done:[]);
    for(const chapter of CHAPTERS.slice(0,journey.claimed)) {
      for(const [id] of chapter.goals) ids.add(id);
    }
    journey.done=allGoals.map(g=>g[0]).filter(id=>ids.has(id));
    if(raw.journey.featureSeen===undefined) journey.featureSeen=Math.max(journey.claimed,journey.done.length?1:0);
  }else{
    journey.legacy=true;
  }
  out.collection=readCollection(raw.collection,journey.claimed,out.medals.length);
  return out;
}
let started=false,hasSave=false;
let state=fresh(), storageOK=true;
window.__hirumachiView=()=>({state,started,tab,light:typeof dayPart==='function'?dayPart():'day'});
try{const saved=localStorage.getItem(KEY);if(saved){state=normalize(JSON.parse(saved));hasSave=true;}}catch{storageOK=false;}
let tab='shop', visual=new Map(), currentRate=0, toastTimer, audio, running=0, wall=state.stamp, last=performance.now(), accumulator=0, uiAt=-Infinity, savedAt=last, displayed=state.money;
let dirty=true, screenFlash=0, zoomBurst=0, particles=[], coins=[], slow=0, simSilent=false, offlineTally=null, births=new Map();
const W=440,H=358;
const selected=()=>state.stores[state.selected];
const localStaff=store=>store.staff.reduce((n,r)=>n+r.n,0);
function capacity(store) { const level=state?.upgrades?.equip||0; return Math.round((24+store.grade*9+store.equipment[2]*18)*(1+level*.04)*stageBoost(level)); }
const seats=store=>Math.min(22,2+store.equipment[3]*2+store.grade*2);
const powerLevel=()=>state.journey.claimed;
function mult() {
  const level=powerLevel();
  return (1+state.stars*TUNING.starIncome) *
    (level>=4?CAMPAIGN.revenue:1) * (level>=6?CAMPAIGN.specialty:1) *
    (level>=8?CAMPAIGN.starKitchen:1) * (level>=9?CAMPAIGN.national:1) *
    (1+state.journey.regions*CAMPAIGN.regionalBonus);
}
const speedBonus=()=>1+state.stars*TUNING.starSpeed;
const masteryLevel=i=>1+Math.floor(Math.log1p(state.mastery[i]/7)/Math.log(2));
const priceUp=(base,n)=>Math.ceil(base*TUNING.priceGrowth**n);
const upgradeLevel=id=>state.upgrades?.[id]||0;
const upgradePrice=u=>Math.ceil(u.base*(1+powerLevel()*.18)*10**Math.max(0,powerLevel()-3)*1.165**upgradeLevel(u.id));
const upgradeMultiplier=(id,step)=>1+upgradeLevel(id)*step;
function stageBoost(n){return [10,25,50,100].reduce((v,mark)=>v*(n>=mark?2:1),1);}
const rep=store=>Math.min(99,Math.floor(Math.sqrt(store.served)*2.2*factor("buzz"))+store.grade*7+store.equipment[5]*3+store.equipment[6]*2+
  store.staff.reduce((n,r)=>n+(r.n?(r.speed+r.quality-2)*.55:0),0)+Math.min(12,store.clean)+Math.min(12,masteryLevel(store.menu)-1));
const favorite=(store,id)=>AREAS[store.id].fav.includes(id);
const workerName=(store,role,slot)=>NAMES[(role*3+slot+store.id)%NAMES.length];
function workerLevel(person) {
  let level=1;
  while(level<CAREER.thresholds.length && person.xp>=CAREER.thresholds[level]) level++;
  return level;
}
function workerSpeed(person){
  if(!person) return 0;
  const speed=person.skill===5?CAREER.coordinatorSpeed:CAREER.skillSpeed;
  return speed+(workerLevel(person)-1)*CAREER.perLevel+(person.rare?CAREER.rareSpeed:0);
}
// The first hire in each role is a specialist, the second a coordinator.
function hasSkill(store,skill){
  return skill===5?store.staff.some(team=>team.n>=2):store.staff[skill].n>0;
}
function hasPair(store,pair){
  return hasSkill(store,pair[0])&&hasSkill(store,pair[1]);
}
function synergyBonus(store){
  let bonus=0;
  for(const pair of CAREER.pairs) if(hasPair(store,pair)) bonus+=CAREER.synergyPrice;
  return bonus;
}
function salePrice(store,id) {
  const food=FOOD[id];
  const quality=store.staff.reduce((n,r)=>n+(r.n?(r.quality-1)*.055:0),0);
  const prosperity=upgradeLevel('prosperity')&&Math.random()<Math.min(.45,upgradeLevel('prosperity')*.006)?1+upgradeLevel('prosperity')*.08:1;
  return Math.round(food.price*(1+synergyBonus(store)/100)*(1+(masteryLevel(id)-1)*.14)*(1+(store.ranks[food.ingredient]-1)*.15)*
    (1+rep(store)*.012+quality)*(1.22**store.grade)*(favorite(store,id)?1.18*factor("favorite"):1)*mult()*relicPrice(store,id)*prosperity*upgradeMultiplier('quality',.065)*upgradeMultiplier('store',.035)*stageBoost(upgradeLevel('equip')));
}
function save() {
  if(!started)return;
  state.stamp=wall;
  try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;}catch{storageOK=false;}
}
function notify(message) {
  const toast=$('toast');toast.textContent=message;toast.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2450);
}
const lastCue = new Map();
let masterGain, streetGain, saleCombo = 0, fanfareUntil = 0;

function syncVolume() {
  if (!masterGain) return;
  syncStreet();
  streetGain.gain.cancelScheduledValues(audio.currentTime);
  streetGain.gain.setTargetAtTime(street?state.streetVolume:0,audio.currentTime,.03);
  const volume = state.mute || document.hidden ? 0 : state.volume;
  masterGain.gain.setTargetAtTime(volume, audio.currentTime, .009);
}
function unlockAudio() {
  if (simSilent || document.hidden) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!audio || audio.state === 'closed') {
      audio = new Audio();
      masterGain = audio.createGain();
      streetGain=audio.createGain();
      streetGain.connect(audio.destination);
      streetGain.gain.value=0;
      masterGain.gain.value = state.mute?0:state.volume;
      masterGain.connect(audio.destination);
      syncVolume();
      lastCue.clear();
      fanfareUntil = 0;
    }
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch { /* Devices without an available audio output can still play. */ }
}
// iOS may first allow playback on touchend, even after a pointerdown.
for (const event of ['pointerdown','touchend','keydown']) {
  window.addEventListener(event, unlockAudio, {capture:true, passive:true});
}
document.addEventListener('visibilitychange',()=>{
  if(!audio)return;
  syncVolume();
  if(document.hidden)audio.suspend().catch(()=>{});
  else unlockAudio();
});

// 打撃音の共鳴。周波数、余韻、各振動モードの比率。
const materials={
  block:[405,.14,[1,1.83,3.26]], clack:[857,.13,[1,2.49,4.14]],
  bowl:[528,.21,[1,1.58,3.8]], drum:[118,.51,[1,1.59,2.14,2.65]],
  bell:[1019,.84,[1,1.48,2.63,4.21]], glass:[1721,1.54,[1,1.36,2.7]],
  pluck:[369,.52,[1,2.014,3.06,4.12,5.27]]
};
function strike(type,start,level,scale=1,bus=masterGain){
  const [base,tail,partials]=materials[type];
  const modes=state.light?partials.slice(0,2):partials;
  modes.forEach((ratio,i)=>{
    const source=audio.createOscillator(), gain=audio.createGain();
    const f=base*scale*ratio,end=start+tail/(1+.34*i);
    source.frequency.setValueAtTime(f*(type==='drum'?1.65:1.035),start);
    source.frequency.exponentialRampToValueAtTime(f,start+(type==='drum'?.083:.012));
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level/(1+i*1.4),start+.002);
    gain.gain.exponentialRampToValueAtTime(.00001,end);
    source.connect(gain).connect(bus);source.start(start);source.stop(end+.01);
  });
}
function sound(kind){
  if(state.mute||!state.volume||simSilent||document.hidden||!masterGain||audio.state!=='running')return;
  const now=audio.currentTime,gap=now-(lastCue.get(kind)??-Infinity);
  if(gap<.095)return;
  lastCue.set(kind,now);
  if(street){
    streetGain.gain.cancelScheduledValues(now);
    streetGain.gain.setTargetAtTime(state.streetVolume*.42,now,.025);
    streetGain.gain.setTargetAtTime(state.streetVolume,now+.2,.12);
  }
  if(kind==='door'){
    // 戸車のがたつきと、框の当たる音。
    for(const t of [0,.047,.113,.142,.24])strike('block',now+t,.029,.49+t*.21);
    strike('clack',now+.31,.041,.63);
    return;
  }
  if(['chapter','flagship','ending'].includes(kind)){
    fanfareUntil=now+.8;strike('drum',now,.17);strike('bell',now+.14,.056);
    strike('glass',now+.19,.023);return;
  }
  if(kind==='goal'){strike('clack',now,.086);strike('clack',now+.035,.047,.94);return;}
  if(kind==='roll'){for(const offset of [0,.08,.16,.26,.41])strike('block',now+offset,.039,.7+offset);return;}
  if(kind==='coin')saleCombo=gap<=4.5?Math.min(10,saleCombo+1):0;
  const material={tap:'bowl',cook:'block',buy:'block',serve:'block',coin:'bell',reveal:'bell',jackpot:'bell',milestone:'glass',progress:'bowl',unlock:'pluck',level:'pluck',done:'bowl',power:'pluck'}[kind];
  if(!material)return;
  const loud=['buy','reveal','jackpot','power','unlock'].includes(kind);
  strike(material,now,now<fanfareUntil?.012:loud?.074:.03,kind==='coin'?1+saleCombo*.022:kind==='buy'?.78:1);
  if(kind==='jackpot')strike('glass',now+.055,.035);
}
// Two gently varying bands of filtered noise, no recorded voices.
let street;
function syncStreet(){
  const enabled=state.ambience&&state.streetVolume&&!document.hidden;
  if(street&&(!enabled||street.context!==audio)){
    street.stop();street.disconnect();street=null;
  }
  if(!enabled||street||!masterGain)return;
  const bed=audio.createBuffer(1,16000*7,16000),samples=bed.getChannelData(0);
  for(let i=0;i<samples.length;i++){
    const t=i/samples.length*Math.PI*2;
    samples[i]=(Math.random()-.5)*(.16+.04*Math.sin(t*3)+.025*Math.cos(t*17));
  }
  street=audio.createBufferSource();street.buffer=bed;street.loop=true;
  for(const freq of [420,873]){
    const band=audio.createBiquadFilter();band.type='bandpass';band.Q.value=3;band.frequency.value=freq;
    street.connect(band).connect(streetGain);
  }
  street.start();
}
setInterval(()=>{if(street&&audio.state==='running'&&!document.hidden&&!state.light)strike('glass',audio.currentTime,.012,1,streetGain);},16700);
function credit(value, live=true) {
  if(!(value>0)) return;
  state.money=Math.min(LIMIT,state.money+value); state.total=Math.min(LIMIT,state.total+value);state.lifetime=Math.min(LIMIT,state.lifetime+value);
  const now=new Date(),day=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  if(state.book.at(-1)?.[0]!==day) state.book.push([day,0]);
  if(state.book.length>60)state.book.shift();
  state.book.at(-1)[1]+=value;
  checkMilestone(state.lifetime-value,state.lifetime);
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
  const gratitude=1+(TOWN_SHOPS.some(s=>state.townShops.includes(s.id)&&s.dish===t.dish)?3:0);
  state.thanks=Math.min(LIMIT,state.thanks+gratitude);
  if(offlineTally){offlineTally.money+=value;offlineTally.orders++;offlineTally.dishes[t.dish]++;}
  else {
    credit(value);
    if(store===selected()) sound('coin');
    checkSalesReward();
  }
  t.stage='leave';t.time=1.25;
  dirty=true;
}
function roleCapacity(store,index) {
  return Math.max(store.staff[index].n,store.manager || (index===1 && powerLevel()>=1) ? 1 : 0);
}
function taskTime(store,role,dish,owner,slot=0) {
  const member=store.staff[role];
  const teamSpeed=owner?1:(1+(member.speed-1)*.19)*(powerLevel()>=5?CAMPAIGN.veterans:1)*
    (1+workerSpeed(member.people?.[slot])/100);
  const speed=teamSpeed*taskBonus(role,owner)*speedBonus()*(role===0 && powerLevel()>=2?CAMPAIGN.cooking:1)*upgradeMultiplier('speed',.035)*upgradeMultiplier('training',.018);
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
  if(role===0 && !simSilent && store===selected()) dishSound(target.dish,false);
  if(role===0) store.stock[FOOD[target.dish].ingredient]-=FOOD[target.dish].units;
  if(target) target.stage=['cooking','carrying','paying'][role];
  const duration=taskTime(store,role,target?.dish||0,owner,slot);
  store.tasks.push({role,slot,owner,id:target?.id||0,rem:duration,duration,ingredient});
  if(owner){
    if(role<=2) state.journey.tutorial=Math.max(state.journey.tutorial,role+1);
    sound(role===0?'cook':'tap');dirty=true;
  }
  return true;
}
function earnExperience(store,{role,slot}){
  const worker=store.staff[role].people?.[slot];
  const max=CAREER.thresholds.at(-1);
  if(!worker || worker.xp>=max) return;
  const level=workerLevel(worker);
  const points=CAREER.xpPerTask[role]*(worker.skill===5?CAREER.coordinatorXP:1);
  worker.xp=Math.min(max,worker.xp+points*factor('xp')*factor('coach'));
  if(workerLevel(worker)===level || simSilent || selected()!==store) return;
  dirty=true;
  births.set(store.id+':r'+role+'-'+slot,performance.now());
  if(!document.querySelector('dialog[open]:not(#prologue)') && tab!=='city'){
    notify('まいど、'+workerName(store,role,slot)+' が Lv.'+workerLevel(worker)+' に成長！');
    celebrate(workerSpot(store,role,slot,null,false,0),false,false,8);
    sound('level');
  }
}
function finishTask(store,task) {
  if(!task.owner) earnExperience(store,task);
  if(task.role===3) {
    const count=Math.ceil(capacity(store)*factor('supply')*(.76+(task.owner?0:store.staff[3].quality*.055))*upgradeMultiplier('portion',.06));
    const i=task.ingredient;store.stock[i]=Math.min(capacity(store),store.stock[i]+count);
    store.delivery=.75;dirty=true;if(task.owner&&!simSilent) save();return;
  }
  if(task.role===4) {store.clean=Math.min(12,store.clean+3+store.staff[4].quality*.3);return;}
  const t=store.queue.find(guest=>guest.id===task.id);
  if(!t) return;
  if(task.role===0){
    t.stage='ready';if(!simSilent)finishedAt.set(t,performance.now());t.price=salePrice(store,t.dish);
    if(!simSilent && store===selected()) sound('done');
    if(task.owner&&!roleCapacity(store,1)) startTask(store,1,0,true);
  }
  if(task.role===1){
    t.stage='eat';t.time=TUNING.eat/(factor('eat')*(1+store.grade*.085));
    if(!simSilent&&store===selected()&&tab!=='city') {
      const [x,y]=seatPosition(store,t.seat);
      floatCoin(x,y,t.price);sound('serve');dishSound(t.dish,true);
    }
    if(task.owner&&!roleCapacity(store,2)) startTask(store,2,0,true);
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
function arrivalInterval(store) {
  const base=1+rep(store)*.018+store.grade*.14+store.equipment[5]*.19;
  const traffic=(powerLevel()>=3?CAMPAIGN.popularity:1)*(powerLevel()>=7?CAMPAIGN.parade:1);
  return Math.max(TUNING.step,4.9/(speedBonus()*base*traffic*factor('line')*factor('order')*factor('festival')*upgradeMultiplier('prosperity',.012)));
}
function stepStore(store,dt) {
  store.delivery=Math.max(0,store.delivery-dt);
  store.clean=Math.max(0,store.clean-dt*.032);
  store.arrival-=dt;
  if(store.arrival<=0){
    const waiting=store.queue.filter(t=>t.stage==='waiting').length;
    if(waiting<TUNING.maxQueue+(powerLevel()>=7?CAMPAIGN.queueBonus:0)){
      store.queue.push({id:++store.serial,dish:store.menu,seat:0,stage:'waiting',time:0,price:0});
      store.arrival=arrivalInterval(store);
    }else store.arrival=.5;
  }
  if(store.queue.some(t=>t.stage==='waiting')) advanceQueue(store);
  for(let i=store.queue.length-1;i>=0;i--) {
    const t=store.queue[i];
    if(t.stage!=='enter'&&t.stage!=='eat'&&t.stage!=='leave') continue;
    t.time-=dt;
    if(t.time>0) continue;
    if(t.stage==='leave') store.queue.splice(i,1);
    else {
      t.stage=t.stage==='enter'?'order':'bill';
      if(t.stage==='bill'&&!roleCapacity(store,2)&&!store.tasks.some(job=>job.owner))startTask(store,2,0,true);
    }
  }
  for(let i=store.tasks.length-1;i>=0;i--) {
    const job=store.tasks[i];job.rem-=dt;
    if(job.rem<=0){store.tasks.splice(i,1);finishTask(store,job);}
  }
  for(let role=0;role<ROLES.length;role++){
    const count=roleCapacity(store,role);
    if(!count) continue;
    const team=store.staff[role],first=team.turn||0;
    for(let i=0;i<count;i++){
      const slot=(first+i)%count;
      if(store.tasks.some(t=>t.role===role&&!t.owner&&t.slot===slot)) continue;
      if(!startTask(store,role,slot)) break;
      team.turn=(slot+1)%count;
    }
  }
  const missing=lowStock(store);
  if(missing!==undefined && !roleCapacity(store,3) && !store.tasks.some(job=>job.owner) && !store.tasks.some(job=>job.role===3)){
    startTask(store,3,0,true,missing);
  }
}
function stepGame(dt) {
  state.elapsed+=dt;
  state.thanks=Math.min(LIMIT,state.thanks+dt*.018);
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
  ctx.fillStyle='#e9cba4';ctx.fillRect(0,0,W,H);
  rr(0,0,W,76,0,'#a9bc85');
  rr(0,54,W,23,0,'#89a066');
  rr(-1,70,W+2,32,9,'#e7c8a2');
  // Narrow lanes, tiled eaves and an alley of blooming cherry trees frame the counter.
  for(let j=0;j<5;j++){
    const x=j*98-24, y=12+(j%3)*5;
    rr(x,y,92,34,4,'#d6ab81');
    for(let k=0;k<5;k++) rr(x+10+k*16,y+15,9,15,1,'#79594d');
    rr(x-3,y-17,98,30,5,j%2?'#8e645a':'#526967');
    for(let k=0;k<11;k++) rr(x+1+k*8.5,y-16,6,28,3,j%2?'#b67a64':'#738783');
  }
  rr(0,54,W,3,1,'#865f47');
  rr(0,66,W,3,1,'#956a4d');
  for(let x=15;x<W;x+=32) rr(x,49,5,21,2,'#b78b60');
  for(const x of [11,86,352,428]){
    const y=51+Math.sin(x)*7, sway=state.quiet?0:Math.sin(time+x)*1.4;
    oval(x,y+26,30,8,'#59382928');
    rr(x-3,y-15,6,41,2,'#76503a');
    oval(x,y,33,19,'#c67770');
    oval(x-11+sway,y-7,26,19,'#ee9c90');
    oval(x+10+sway,y-12,22,19,'#f5b6a8');
    oval(x-9+sway,y-21,19,14,'#ffd6bc');
    for(let i=0;i<7;i++) oval(x+sway+Math.cos(i*3.8)*20,y+Math.sin(i)*14-8,2,1.7,'#ffe1c8');
  }
  const slabs=['#f5ddb4','#efd4a9','#f8e2bd','#f0cfaa'];
  for(let row=0;row<7;row++) for(let col=0;col<11;col++) rr(col*43+(row%2)*21-16,76+row*29,40,26,4,slabs[(col*3+row)%4]);
  for(const [x,y,w] of bricked) if(y>94&&y<265) rr(x,y,w,1,1,'#c8af8a60');
  rr(0,266,W,16,0,'#b39c77');
  rr(0,266,W,9,0,'#f6e9c8');
  rr(0,279,W,52,0,'#88857b');
  rr(0,282,W,2,0,'#d8c5a4');
  rr(0,326,W,5,0,'#726c5c');
  for(let i=-1;i<12;i++) rr(i*43,304,20,2,1,'#d8c7a6');
  rr(0,331,W,27,0,'#e0cca5');
  for(let i=0;i<6;i++) rr(361,283+i*7,28,3,1,'#e8dbc0');
  for(const [x,y,r] of [[12,74,21],[52,57,16],[96,53,12],[363,54,18],[416,70,26],[26,229,14],[409,230,19],[431,252,13]]) foliage(x,y,r,'#657a54',time);
  // Neighbouring awnings and flower beds sit outside the player's stall.
  rr(-14,102,60,45,7,'#9d7659');rr(-18,91,62,45,7,'#c69165');
  for(let i=0;i<4;i++) rr(-14+i*15,106,9,24,2,'#e2bb7e');
  rr(395,102,65,42,6,'#8a7063');rr(395,92,55,39,6,'#a39775');
  for(let i=0;i<4;i++) rr(397+i*12,103,7,23,2,'#d8cba5');
  for(const x of [0,397]){
    rr(x,141,41,28,3,'#785440');
    for(let i=0;i<4;i++) rr(x+3+i*10,144,7,18,1,'#ecb77f');
    rr(x-2,136,46,6,3,'#5b4d40');
    for(let i=0;i<3;i++) rr(x+i*14,140,13,13,3,x?'#556e73':'#738764');
    foliage(x+18,182,18,'#648954',time);
  }
  for(const x of [54,386]){
    rr(x-10,231,21,12,4,'#965f4b');rr(x-9,230,18,4,2,'#c88767');
    for(let i=0;i<4;i++){oval(x-7+i*5,230,2.7,5,'#6d8c59');oval(x-6+i*4,225+(i%2)*2,2.1,2.1,i%2?'#e9ab78':'#f8d392');}
    lamp(x+(x<200?-8:7),213);
  }
  rr(49,256,28,5,2,'#967254');rr(54,261,4,7,1,'#775b46');rr(71,261,4,7,1,'#775b46');
  rr(393,268,29,5,2,'#b08864');rr(396,273,4,7,1,'#806e56');rr(415,273,4,7,1,'#806e56');
  if(!state.quiet&&!reducedLoad()){
    for(let i=0;i<8;i++){
      const p=(time*.07+hash(i+40))%1;
      const x=(i%2?360:0)+hash(i)*73+Math.sin(p*13+i)*17;
      oval(x,23+p*240,2.8,1.5,'#ffb9ae');
    }
  }
}
function lamp(x,y) {
  rr(x-1.5,y,3,15,1,'#554c40');rr(x-5,y-6,10,8,3,'#775541');rr(x-3.5,y-5,7,5,2,'#f3c583');
}
function seatPosition(store,index) {
  if(!store.grade&&!store.equipment[3]&&index<2) return [179+82*index,207];
  const count=seats(store);
  const cols=Math.min(count,store.grade>=3?7:6);
  const rows=Math.ceil(count/cols);
  const spread=store.grade?216:189;
  const y=rows===1?222:rows===2?209:197;
  return [220-spread/2+(index%cols)*spread/(cols-1),y+Math.floor(index/cols)*(rows===2?25:17)];
}
const kitchenX=i=>147+i%8*23;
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
  const height=width<100?19:34;
  rr(left-3,top+6,width+6,height+4,7,'#57302251');
  rr(left-2,top-3,width+4,height+4,9,'#77442f');
  rr(left,top,width,height,8,tint);
  ctx.save();ctx.beginPath();ctx.roundRect(left,top,width,height,8);ctx.clip();
  const stripes=Math.max(5,2*Math.round(width/40)+1);
  for(let i=0;i<stripes;i++){
    const x=left+i*width/stripes, stripe=width/stripes;
    if(i%2) rr(x,top,stripe,height,0,grade>=2?'#ffdc95':'#ffe4b7');
    rr(x,top+height-10,stripe+.5,10,4,i%2?'#e9b27a':'#843e36');
    rr(x+1,top+height-11,stripe-2,8,4,i%2?'#f7c589':tint);
  }
  rr(left,top+1,width,4,1,'#fff3c65c');ctx.restore();
}
function lantern(x,y,time,gold) {
  const sway=state.quiet?0:Math.sin(time*1.6+x)*1.3;
  path('#644436',1.4,[[x,y-17],[x+sway,y]]);
  x+=sway;
  rr(x-4,y-11,8,21,2,'#5a372d');
  rr(x-7,y-9,14,17,6,gold?'#ca761a':'#963726');
  rr(x-6,y-9,12,15,5,gold?'#ffbd3c':'#ef6039');
  rr(x-4,y-7,3,11,1,'#fff5c481');
  for(let i=0;i<3;i++) rr(x-6,y-5+i*4,12,1,.5,'#873a2744');
  rr(x-1,y+10,2,4,1,'#c26637');
}
let flagshipUntil=0;
const flagshipOpenings=new WeakMap();
function flagshipFacade(store,time) {
  const age=time-(flagshipOpenings.get(store)??-Infinity);
  const opening=state.quiet?1:clamp(age/.75,0,1);
  const teal='#20524d', lacquer='#7c2f2b', brass='#e3a640', ivory='#ffecab';
  // The upper floors unfold from the counter when a flagship opens.
  ctx.save();
  ctx.translate(220,105);
  ctx.scale(1,1-(1-opening)**3*Math.cos(opening*9));
  ctx.translate(-220,-105);
  for(const [width,y,count] of [[300,44,14],[194,23,8]]){
    const left=220-width/2;
    rr(left,y,width,31,6,teal);
    rr(left+4,y+2,width-8,27,4,'#af5841');
    const gap=(width-10)/count;
    for(let i=0;i<count;i++){
      const x=left+5+gap*(i+.5);
      rr(x-8,y+3,16,22,7,'#70392a');
      rr(x-6,y+5,12,17,5,i%3?ivory:'#ffc45e');
      rr(x-6,y+11,12,1,0,'#bd773d');
      rr(x-.5,y+5,1,17,0,'#bd773d');
    }
    rr(left-4,y-4,width+8,8,4,teal);
    rr(left-4,y,width+8,2,1,brass);
  }
  // Round pavilion and the original steaming bowl crest.
  rr(185,7,70,77,34,'#193f40');
  rr(189,10,62,70,31,brass);
  rr(192,13,56,67,28,teal);
  oval(220,40,22,22,ivory);
  oval(220,40,19,19,'#bb4831');
  ctx.fillStyle='#fff4cd';ctx.beginPath();ctx.arc(220,40,13,0,Math.PI);ctx.fill();
  rr(214,52,12,3,1.5,'#fff4cd');
  for(const x of [214,220,226]) path(ivory,2,[[x,36],[x+1.5,33],[x-1,29]]);
  rr(53,69,334,36,9,teal);
  rr(51,67,338,5,2,brass);
  rr(53,96,334,6,2,brass);
  rr(53,98,334,2,1,ivory);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=220+side*(85+i*22);
      rr(x-10,73,20,22,4,i%2?'#266158':'#2c7567');
      glint(x,84,4,ivory);
    }
  }
  rr(142,62,156,42,9,'#512d25');
  rr(144,61,152,39,8,brass);
  rr(147,64,146,33,6,lacquer);
  const national=powerLevel()>=9;
  text(national?'全国ひるまち旗艦店':'ひるまち旗艦店',220,81,national?14:15,ivory,900);
  for(const x of [156,284]) glint(x,80,4,ivory);
  ctx.restore();
  // Gold-capped pillars, lanterns and a velvet path at the entrance.
  for(const edge of [61,361]){
    rr(edge,103,18,152,4,lacquer);
    rr(edge+4,108,4,132,2,'#ba4937');
    for(const y of [105,119,234,243]) rr(edge-1,y,20,5,2,brass);
    for(let j=0;j<4;j++) lantern(edge===61?70+24*j:370-24*j,114,time+j,j%2===0);
  }
  rr(181,249,78,24,2,brass);
  rr(184,249,72,27,2,lacquer);
  rr(190,249,60,27,1,'#c14b37');
  for(const x of [174,266]){
    rr(x-2,248,4,17,2,'#936330');
    oval(x,247,5,5,brass);
    oval(x-1.5,245,2,2,ivory);
  }
}
function flagshipLights(store,time,dark) {
  const age=time-(flagshipOpenings.get(store)??-Infinity);
  const opening=age>=0 && age<2.8;
  for(let i=0;i<18;i++){
    const x=220+(i%2?1:-1)*(78+Math.floor(i/2)*11);
    const pulse=state.quiet?1:.72+.28*Math.sin(time*4+i);
    oval(x,69,1.8*pulse,1.8*pulse,'#fff6b2');
  }
  if(dark>.02){
    ctx.globalAlpha=dark;
    for(const x of [120,220,320]){
      oval(x,66,43,43,'#ffdf8766');oval(x,66,24,24,'#ffdf8799');
    }
    ctx.globalAlpha=1;
  }
  if(!opening) return;
  if(!state.quiet && !reducedLoad()){
    for(const [x,y,delay,color] of [[74,78,.2,'#fff8b2'],[364,67,.43,'#ffc2a1'],[172,60,1.05,'#fff8b2'],[286,44,1.4,'#fff3c4']]){
      const t=age-delay;
      if(t<0||t>1) continue;
      ctx.globalAlpha=1-t*t;
      for(let i=0;i<14;i++){
        const angle=i*Math.PI/7, r=(1-(1-t)**3)*(i%2?42:60);
        oval(x+r*Math.cos(angle),y+r*Math.sin(angle)+24*t*t,2,4,color);
      }
    }
  }
  ctx.save();
  ctx.globalAlpha=state.quiet?1:clamp((2.8-age)*3,0,1);
  ctx.translate(220,294);
  const scale=state.quiet?1:1-Math.exp(-age*7)*Math.cos(age*13);
  ctx.scale(scale,scale);
  rr(-143,-17,286,39,10,'#602717');
  rr(-143,-20,286,39,10,'#ffcc64');
  rr(-140,-17,280,33,8,'#963525');
  text('旗艦店 グランドオープン！',0,1,18,'#fff5ca',900);
  for(const x of [-123,123]) glint(x,0,8,'#ffdc7b');
  ctx.restore();
}
function shopDecor(store,left,top,width,time) {
  const grade=store.grade, power=powerLevel(), tint=AREAS[store.id].color;
  const trim=power>=4?'#ffcc5a':'#f6ce9c';
  rr(168,top+2,104,25,6,'#6a3725');
  rr(170,top+3,100,21,5,trim);
  rr(172,top+5,96,17,4,'#fff1d3');
  const shopName=power>=9?'全国ひるまち':grade?GRADES[grade][0]:'ひるまち屋台';
  text(shopName,220,top+14,12,'#723825',900);
  if(power>=4){
    glint(180,top+13,4,'#d88e1c');
    glint(260,top+13,4,'#d88e1c');
  }
  for(const side of [-1,1]){
    const edge=side<0?left:left+width;
    const flagX=edge+side*7;
    lantern(edge-side*12,top+49,time,power>=4);
    if(grade>=1){
      const y=top+5;
      const wave=state.quiet?0:Math.sin(time*2+edge)*2;
      rr(flagX-1,y-13,3,57,1,'#805642');
      oval(flagX+.5,y-13,3,3,trim);
      rr(flagX-8+wave,y-6,17,36,2,grade>=3?'#3a6c5b':tint);
      text('食',flagX+wave,y+5,11,'#fff1d3');
      text('堂',flagX+wave,y+18,11,'#fff1d3');
    }
    if(grade>=2){
      const signX=edge-side*31;
      rr(signX-9,top-12,18,12,3,'#6a4732');
      for(let j=0;j<3;j++) oval(signX+(j-1)*5,top-11,4,4,['#d45449','#ffc45a','#e88566'][j]);
      for(let i=0;i<grade;i++) lantern(edge-side*(35+21*i),top+42,time+i,true);
    }
    if(grade>=3){
      for(let j=0;j<4;j++){
        const light=edge-side*(14+j*18);
        oval(light,top-1,2,2,Math.sin(time*2+j)>.2?'#fff8d6':'#ffcc67');
      }
    }
  }
  if(!grade){
    // Blackboard and fold-out legs remain visible above the pavement.
    path('#744a34',3,[[89,220],[93,188],[101,220]]);
    rr(80,188,27,29,3,'#8e5937');
    rr(82,190,23,24,2,'#365d4f');
    plate(store.menu,93,199,22);
    rr(87,208,13,1.8,1,'#f7deb1');
    rr(343,200,22,14,3,'#a0643c');
    for(let i=0;i<3;i++) oval(348+i*6,200,4,4,['#ef924e','#94ac6b','#eb6c51'][i]);
    rr(343,203,22,3,1,'#d8985a');
  }
  if(power>=6){
    for(let j=0;j<5;j++) glint(196+j*12,top+30,3,'#fff1ad');
  }
  if(power>=8){
    rr(202,top-14,36,15,5,'#904833');
    text('★★★',220,top-6,10,'#ffde6d');
  }
}
function floorPlan(store,time) {
  const g=store.grade, tint=AREAS[store.id].color;
  const left=g?76-g*4:97, width=g?288+g*8:246, top=g?83-g*3:85, bottom=g?259:184;
  if(g){
    rr(left+4,top+8,width,bottom-top+3,13,'#5846353c');
    rr(left,top,width,bottom-top,12,g===4?'#305852':'#846952');
    rr(left+8,top+9,width-16,bottom-top-17,8,g===4?'#ffebbf':g===3?'#ead1a4':'#e8c394');
    for(let y=top+18;y<bottom-9;y+=14) path('#a273502c',1,[[left+9,y],[left+width-9,y]]);
    for(let i=1;i<=g;i++){
      const wy=top+45+i*18;
      rr(left+3,wy,8,14,3,'#f4d18d');rr(left+width-11,wy,8,14,3,'#f4d18d');
    }
    rr(left+8,top+39,width-16,45,5,'#b6ae87');
    rr(left+12,top+43,width-24,36,4,'#d5c5a0');
    rr(left+width/2-22,bottom-14,44,14,2,'#9b5c4b');
    if(g===3){
      rr(left+10,top-17,width-20,24,5,'#af8462');
      for(let j=0;j<9;j++) rr(left+23+j*(width-43)/9,top-12,11,10,2,'#f3d699');
    }
  } else {
    rr(104,126,235,68,12,'#75463047');
    rr(101,117,238,67,8,'#7d4733');
    rr(106,119,228,49,4,'#dc985f');
    for(let i=0;i<4;i++) rr(108,120+i*11,224,9,1,'#eeb277');
    rr(101,163,238,19,5,'#924c30');
    rr(102,163,236,12,4,'#fac487');
    rr(105,164,230,2,1,'#ffdfaa');
    for(const x of [114,326]) oval(x,185,8,8,'#613e32');
    rr(133,197,174,30,11,'#b2755454');
    rr(134,194,172,28,10,'#d89563');
    rr(134,194,172,24,10,'#f1c48a');
    path('#ffdda1',1,[[147,216],[294,216]]);
    for(let i=0;i<3;i++){
      rr(199+i*8,158,6,9,2,['#ad4637','#896747','#719260'][i]);
      rr(200+i*8,156,4,3,1,'#fff2cc');
    }
  }
  if(g===4) flagshipFacade(store,time);
  else{
    awning(left,top,width,tint,g);
    rr(left+12,top+36,6,bottom-top-38,2,'#815441');
    rr(left+width-18,top+36,6,bottom-top-38,2,'#815441');
    shopDecor(store,left,top,width,time);
  }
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
  const ready=store.queue.find(t=>t.stage==='ready');
  const plateX=ready?257:278, plateY=ready?168:148;
  oval(plateX,plateY+3,12,5,'#935a3e');
  oval(plateX,plateY+1,12,5,'#fff6d8');
  if(!ready)plate(store.menu,plateX,plateY-3,25);
  if(ready) glint(plateX+11,plateY-9,4,'#fff8b7');
  rr(295,153,18,13,3,'#6d8b68');rr(300,156,8,3,1,'#d4dcc0');
  const active=store.tasks.filter(j=>j.role===0).length;
  const boosted=powerLevel()>=2, stoves=Math.min(8,store.equipment[0]);
  for(let i=0;i<Math.min(stoves,Math.max(1,active));i++){
    const x=kitchenX(i);
    rr(x-10,135,20,3,1,'#67443b');
    rr(x-7,131,14,9,4,'#706e66');
    oval(x,132,7,3.5,'#f7e4b7');
    oval(x,132,5,2.3,i<active?'#f5a249':'#e0b87f');
    if(i<active){
      const angle=state.quiet?0:Math.sin(time*(boosted?12:6)+i)*4;
      path('#824c31',1.7,[[x+angle,132],[x+angle+4,124]]);
      oval(x,141,4,1.5,'#fc8a47');
    }
  }
  const wisps=state.quiet||reducedLoad()?2:Math.min(20,2+active*3+(boosted?4:0));
  for(let i=0;i<wisps;i++){
    const p=(time*(boosted?.93:.54)+i*.29)%1;
    const x=kitchenX(i%stoves)+Math.sin(p*5+i)*6;
    ctx.globalAlpha=(1-p)*.71;
    oval(x,132-p*23,2+p*4,1.7+p*2.6,'#fffae9');
    if(boosted&&i%2) glint(x+6,130-p*17,2+p,'#ffe879');
  }
  ctx.globalAlpha=1;
}
function person(x,y,time,seed,color,worker,job,rank=1,scale=1,moving=false,level=0) {
  const skin=['#f2c4a0','#dd9d72','#aa714f','#ecc0a1','#be7d58'][seed%5];
  const hair=['#47382e','#714a36','#494643','#a36c4b'][seed%4];
  const veteran=worker&&seed!==3&&powerLevel()>=5;
  const cook=worker&&(job===0||seed===3||seed===5);
  const energy=veteran?1.8:cook&&powerLevel()>=2?1.35:1;
  const step=moving&&!state.quiet?Math.sin(time*13*energy+seed)*1.7:0;
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  if(veteran){
    oval(0,4,9,4,'#ffde6a');
    if(!state.quiet&&!reducedLoad()) glint(Math.sin(time*4+seed)*9,-8+Math.cos(time*4+seed)*7,3,'#fff3b2');
  }
  if(reducedLoad()){
    oval(0,5,6.8,3,'#4e3d2e35');
    oval(0,1+step*.45,5.6,5,color);
    oval(0,-6,5,5,skin);
    if(cook||worker&&rank>2||level>=3) rr(-4,-12,8,4,2,level>=5?'#ffe079':'#fff0cd');
    if(level>=2) rr(-3,-1,6,5,1,level>=5?'#ffcb37':'#fff2d5');
    if(job===1) oval(4,3,4.5,2.25,'#f8e5bd');
    ctx.restore();
    return;
  }
  oval(0,6,7,3,'#4e3d2e35');
  ctx.translate(0,state.quiet?0:Math.sin(seed+time*3)*.45-Math.abs(step)*.36);
  oval(-2.5,5+step,2,2.8,'#51443b');oval(2.5,5-step,2,2.8,'#51443b');
  rr(-5.5,-3,11,9,4,color);
  if(worker&&(rank>1||level>=2)) rr(-3.4,-1.5,6.8,6,2,veteran?'#ffc84d':'#fff2d5');
  if(worker) rr(-3.5,-1,7,1.4,.7,veteran?'#e98533':'#ba422d');
  if(worker){
    rr(-3,1,6,4,1,['#184b57','#bf4834','#658451'][seed%3]);
    if(seed%2)oval(-4,-12,3,3,hair);
    else rr(4,-4,3,5,1,'#ffe7aa');
  }
  const stir=job===0&&!state.quiet?Math.sin(time*8*energy)*2:0;
  oval(-5.2,step*.6,2.1,2.1,skin);oval(5.1,-step*.6+stir,2.1,2.1,skin);
  oval(0,-6.8,5.6,5.9,hair);oval(0,-5.5,4.6,4.5,skin);
  oval(-2,-9.4,3.5,1.6,hair);
  oval(-1.6,-5.5,.53,.62,'#4a3830');oval(1.6,-5.5,.53,.62,'#4a3830');
  oval(-3,-4.3,1,.54,'#ef886c');oval(3,-4.3,1,.54,'#ef886c');
  if(cook||worker&&rank>2||level>=3){
    rr(-4.5,-13,9,4,1,'#fff0cd');
    oval(-3,-14,3,2.7,'#fff4df');oval(2.9,-14,3.3,2.7,'#fff4df');oval(0,-15.2,3.5,3,'#fffdf0');
    if(level>=3) rr(-4.5,-11,9,1.6,.6,level>=5?'#ecab26':color);
  }
  if(level>=5){
    rr(-5,0,5.5,3.8,1,'#955920');rr(-4.5,.5,4.5,2.5,.8,'#ffdb54');
    if(!state.quiet) glint(-4,.3,1.8+Math.sin(time*3+seed),'#fffbe1');
  }
  if(job===1){
    oval(5,2,5,2.9,'#f8e5bd');oval(5,1.6,2.5,1.5,'#b87952');
    if(powerLevel()>=1) glint(9,-2,2.6,'#fff7ae');
  }
  if(job===2){oval(5,0,3,3,'#dd8e29');oval(5,-.4,2,2,'#ffdf6d');}
  if(job===3){rr(2,0,7,5,1,'#d2a56e');path('#996c40',.6,[[5,0],[5,5]]);}
  if(job===4) path('#d3ac73',1,[[-5,5],[4,-3]]);
  ctx.restore();
}
function pose(id,x,y,dt,pace) {
  const previous=visual.get(id);
  if(!previous){const p={x,y,moving:false};visual.set(id,p);return p;}
  const d=Math.hypot(x-previous.x,y-previous.y);
  const speed=clamp(dt*(d>80?4.5:6)*pace,0,1);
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
// One vector illustration per recipe, shared by the menu and the moving plates.
function foodArt(id){
  const oval=(x,y,a,b,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'"/>';
  const shape=(d,c,stroke='none',w=2)=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const rice='#fffdf0', leaf='#448239', gold='#ffc541', red='#e84827';
  const plate=oval(80,78,69,26,'#cf9a70')+oval(80,73,71,27,rice)+oval(80,72,65,23,'#66969b')+oval(80,71,63,22,'#ffedcd');
  const greens=(x,y)=>repeat(5,i=>oval(x+i*6,y+Math.sin(i*2)*4,7,6,i%2?leaf:'#7eb942'));
  const egg=(x,y)=>oval(x,y,15,11,rice)+oval(x,y,9,7,gold)+oval(x-3,y-2,4,2,'#fff9b4');
  const sesame=repeat(17,i=>oval(54+i*17%51,45+i*13%24,1.8,1,i%3?'#e3ba78':'#503124'));
  const tuna=(x,y,c)=>'<g transform="translate('+x+' '+y+') rotate(-12)">'+
    oval(0,4,21,13,'#edd1a5')+oval(0,0,21,13,rice)+shape('M-24 2Q-22-21 5-18Q24-17 24-2Q6-8-24 2',c)+
    shape('M-14-10l7 6m2-11 8 7m2-8 7 7','none','#ffc096',3)+oval(-9,-12,6,1.6,rice)+'</g>';
  const steak=shape('M33 70Q28 45 61 41L93 37Q125 47 106 71Q80 91 44 83Z','#702f1a')+
    shape('M33 62Q34 41 67 37Q112 23 111 57Q99 78 54 76Q32 76 33 62','#c26b36','#9c421c',3)+
    repeat(5,i=>shape('M'+(41+i*13)+' '+(54-i*3)+'l14 17','none','#682916',3))+
    shape('M62 49l15-5 10 6-15 7Z','#ffe184',rice)+oval(51,49,6,2,'#ffbc82');
  let dish=plate;
  if(id===0) dish+=greens(104,72)+shape('M33 72Q29 63 61 25Q77 8 91 24Q131 67 116 79Q78 95 37 81Z','#deb988')+
    shape('M34 67Q37 55 63 24Q77 8 92 25Q122 60 116 71Q80 86 38 75Z',rice,'#f1d4a8')+sesame+
    shape('M57 59Q75 55 93 58L95 84Q76 89 55 84Z','#213e32')+shape('M62 63l-1 14m5-10-1 14','none','#4e6652')+oval(77,30,9,6,red)+oval(74,28,4,2,'#ffbe90');
  if(id===1||id===3){
    if(id===3) dish=shape('M13 54Q22 106 80 106Q136 106 147 54','#bd3f21')+shape('M22 75Q80 108 138 75','none',gold,4)+oval(80,54,68,28,rice)+oval(80,54,62,23,'#b2561d');
    dish+=oval(78,61,55,22,id===3?'#d78723':'#853918')+
      repeat(14,i=>shape('M'+(32+i%4*4)+' '+(48+i*2)+'q15 -17 32 -4t32 -2t29 0','none',i%2?(id===3?'#ffda70':'#fba044'):'#ae511b',3))+
      greens(78,42)+sesame;
    dish+=id===3?egg(49,48)+oval(111,59,17,11,'#bd6c41')+oval(111,59,11,7,'#ffd496')+oval(111,59,6,4,'#c87548'):shape('M101 64l13-11m-6 14 14-8m-14-6 9 17','none','#ed3650',4)+greens(36,61);
  }
  if(id===2) dish+=oval(80,69,57,19,'#934217')+oval(57,56,32,22,rice)+repeat(8,i=>oval(51+i*11%70,62+i*7%19,7,5,[gold,'#ec7423','#bd6227'][i%3]))+egg(97,52)+greens(68,47);
  if(id===4) dish+=greens(48,50)+tuna(105,50,'#fd8431')+tuna(48,70,'#d93629')+tuna(96,77,'#fa7530')+oval(128,74,7,5,leaf);
  if(id===5||id===7) dish+=greens(101,52)+steak+oval(124,66,9,9,red)+oval(121,62,3,2,rice)+repeat(4,i=>oval(94+i*6,80-i%2*4,6,5,gold));
  if(id===6||id===8) dish=shape('M18 54Q24 108 80 106Q137 106 142 54','#492523','#c05322',4)+oval(80,57,63,27,gold)+oval(80,55,60,25,rice)+greens(47,36)+tuna(50,54,red)+tuna(98,44,'#ff7822')+tuna(81,66,'#c82e32')+repeat(15,i=>oval(99+i*11%31,54+i*7%17,4,4,i%2?red:'#ff9433'));
  if(id>=7) dish+=shape('M52 38 44 15 65 26 79 6 94 25 114 14 105 38Z',gold,'#ba6c16')+oval(80,27,6,6,red)+repeat(7,i=>shape('M'+(25+i*19)+' '+(27+i*19%55)+'v10m-5-5h10','none','#fff498',3));
  return '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="232" viewBox="0 0 160 116">'+oval(80,87,67,21,'#76361730')+dish+'</svg>';
}
function sprite(markup){
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup);
  return img;
}
// ひるまち商店街の版画。顔や道具を重ね、描画用の画像は一度だけ作る。
const cast=['ハル','ひなた','ソラ','ムギ'];
const voices=['あったかいうちに、どうぞ','にゃふ','今日も、おひさんの席あいてる？','うちの焼きたても負けへんよ'];
const sunBowl=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" aria-hidden="true">
 <path d="M11 41Q14 12 40 13Q65 13 69 42" fill="#bf4834"/>
 <path d="M4 42Q42 40 76 42Q71 67 40 68Q11 67 4 42M28 67h24v6H28" fill="#184b57"/>
 <path d="M34 37c-12-10 9-13-1-24M47 35c-9-7 7-10 0-19M12 48q29 4 56-1" stroke="#fffae9" stroke-linecap="round" stroke-width="4" fill="none"/>
 <path d="M7 31l-5-2M16 17l-4-5M40 7V2M62 16l5-6M73 29l5-2" stroke="#bf4834" stroke-width="4" stroke-linecap="round"/></svg>`;
const lettering=`<svg viewBox="0 0 328 64" role="img" aria-label="ひるまち食堂" fill="none" stroke="currentColor" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round">
 <path d="M5 20Q12 21 20 15C-5 58 49 70 39 13Q41 22 49 28"/>
 <path d="M65 14L88 11 60 37C82 19 106 31 95 46C86 58 64 54 69 45Q75 37 85 52"/>
 <path d="M114 17L149 15M117 29L147 27M132 7L134 44C135 59 110 53 117 43Q126 36 151 49"/>
 <path d="M164 20L198 16M179 7L171 37C201 18 219 55 179 53"/>
 <path stroke-width="4.4" d="M212 21Q224 17 237 5Q246 13 261 19M236 15V21M222 53L223 22 251 21 250 38H223M223 30H250M215 56L235 51M236 38Q242 50 260 54M246 46L256 39"/>
 <path stroke-width="4.6" d="M276 8L280 13M294 5V16M312 8L307 14M270 25L271 17 318 16 319 24M281 24L307 23 306 34 282 35ZM294 35V54M277 44L312 43M270 55L321 54"/></svg>`;
$('brand').innerHTML=sunBowl+lettering;
function character(id,mood=0,pose='rest'){
  const ink='#482e27',red='#bf4834',blue='#184b57',white='#fffae9',leaf='#658451';
  const cat=id===1,skin=cat?white:['#ffd1a0','', '#edac76','#ffce98'][id];
  const eyes=['M34 47v3M66 47v3','M29 49q5-9 10 0m22 0q5-9 10 0','M30 41l7-3m26 0 6 3','M29 48q5 5 10 0m22 0q5 5 10 0'];
  const mouths=['M45 55q5 5 10 0','M43 54q7 14 14 0Z','M46 57a4 5 0 1 0 8 0a4 5 0 1 0-8 0','M47 56h6'];
  const hat=[
    `<path fill="${ink}" d="M36 18C19 0 64 -5 59 16Q90 15 84 50L72 40Q46 42 36 30Q32 40 16 46Q11 15 36 18"/><path fill="${red}" d="M15 38Q21 9 54 15Q76 15 84 36Q56 16 15 38M77 25Q92 3 96 16L83 29L95 37Q88 42 77 31"/><path stroke="${white}" d="M35 23l1 1m9-3 1 1m9-2 1 1"/>`,
    `<path fill="${red}" stroke="none" d="M18 39L22 10 39 26 63 24Q58 35 45 34L39 44 30 37ZM66 23L80 10 82 38Z"/><path fill="none" d="M17 39L21 10 39 23M65 22L80 9 83 39M11 49l12 2m-13 7 13-3m54-4 13-3m-13 7 12 3"/>`,
    `<path fill="${ink}" d="M16 48Q23 47 31 32L38 39 44 32 55 39 60 32 83 45Q78 5 38 15Q15 21 16 48"/><path fill="${leaf}" d="M16 32Q21 8 49 9Q76 9 81 32L92 35Q78 41 16 32"/><path fill="none" d="M48 7v4m-11 44h1m-5 2h1m29-3h1m4 2h1"/>`,
    `<path fill="${white}" d="M23 33L20 26C-1 9 29 4 34 11Q48-6 62 10Q87 4 85 20L77 34Z"/><path d="M24 26L76 27M41 25L39 20M59 26L61 19M44 48h12"/><g fill="none"><circle cx="34" cy="48" r="10"/><circle cx="66" cy="48" r="10"/></g>`
  ];
  const hands={
    rest:'<path fill="#fff6d4" d="M38 75h23l-2 14H40Z"/><path d="M39 80h21" stroke="#658451"/>',
    cook:'<path fill="#ffe7aa" d="M38 86L16 69C-5 72 1 46 13 53Q23 58 20 65L41 81Z"/><path fill="#bf4834" d="M47 82h41Q83 98 57 94Z"/>',
    serve:'<path stroke-width="5" d="M36 91L96 86"/><path fill="#fffae9" d="M48 74Q60 56 81 70L85 76Z"/><path fill="#bf4834" d="M44 73L87 71Q83 92 55 87Z"/>'
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 106" width="200" height="212" aria-hidden="true">
  <g stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.8">
  ${cat?'<path fill="none" stroke-width="12" d="M64 92Q96 97 93 66"/><path fill="none" stroke="#bf4834" stroke-width="7" d="M64 92Q96 97 93 66"/>':'<path stroke-width="9" d="M36 93v7M64 93v7"/>'}
  <path fill="${[blue,white,leaf,red][id]}" d="M22 93Q21 53 51 56Q80 55 78 93Q48 101 22 93Z"/>
  <path fill="${id===2?red:leaf}" d="${id===2?'M26 68L72 94 76 84 32 62Z':'M26 63L75 61 67 70 47 73 30 69Z'}"/>
  <circle cx="49" cy="73" r="5" fill="#ffe7aa"/>
  <path fill="${skin}" d="M16 43C15 12 78 6 84 43Q91 67 51 67Q9 68 16 43Z"/>
  <g fill="#e27f60" stroke="none"><ellipse cx="27" cy="55" rx="6" ry="3"/><ellipse cx="73" cy="54" rx="6" ry="3"/></g>
  <path d="${eyes[mood]}" stroke-width="4" fill="none"/>${mood===2?'<circle cx="34" cy="48" r="4"/><circle cx="66" cy="48" r="4"/>':''}
  <path fill="${mood===1?red:'none'}" d="${cat&&mood===0?'M43 55q4 5 7-1 3 6 7 1M48 52h4':mouths[mood]}"/>
  <g transform="translate(.7 -.6)">${hat[id]}</g>${id===0?hands[pose]:''}
  <g fill="${skin}"><ellipse cx="${cat?35:30}" cy="${cat?95:82}" rx="9" ry="6"/><ellipse cx="${cat?64:70}" cy="${cat?95:81}" rx="9" ry="6"/></g>
  </g></svg>`;
}
// Pre-render each small figure once, including the variants used when zoomed.
function figure(markup){
  const img=sprite(markup),tile=document.createElement('canvas');
  tile.width=140;tile.height=148;
  img.onload=()=>{tile.getContext('2d').drawImage(img,0,0,140,148);};
  return tile;
}
const portraits=cast.map((_,id)=>[0,1,2,3].map(m=>figure(character(id,m))));
const kitchenHands=[figure(character(0,0,'cook')),figure(character(0,1,'serve'))];
function dayPart(){
  const t=state.elapsed/TUNING.daySeconds%1;
  return isNight()?'night':t>.33&&t<.48?'dusk':'day';
}
let catX=95,catY=254,petUntil=0;
function drawCat(time){
  const pat=time<petUntil;
  if(!pat){
    catX=state.quiet?95:127+63*Math.sin(time*.39);
    catY=state.quiet?254:261+7*Math.cos(time*.78)+1.8*Math.sin(time*10);
  }
  const frame=portraits[1][pat?1:isNight()?3:0];

  oval(catX,catY+16,17,4,'#482e2744');
  ctx.drawImage(frame,catX-20,catY-22,40,42);
  if(pat)text('にゃふ',catX,catY-23,13,'#742a1e');
}
function petCat(){
  const time=performance.now()/1000;
  if(time<petUntil)return;
  petUntil=time+1.7;
  sound('tap');
  if(Math.random()<.32){
    state.paws=Math.min(99999,state.paws+1);
    notify('ひなたの肉球印、帳場にぺたり。計'+state.paws+'個');
    save();
  }else notify('ひなた「にゃふ。ごろごろ…」');
}
function roomSketch(room){
  const details={
    shop:'<path d="M6 31h71M22 31Q21 8 41 7Q63 9 65 31M42 2v5M15 14l-6-5M68 15l7-7"/>',
    staff:'<path d="M3 34h82M9 15h21l-3 18H12ZM31 19q14 4-1 9M15 11q-4-4 0-8M52 33V7h27v26M66 7v26M52 20h27"/>',
    equipment:'<path d="M4 3H82M18 3v15a7 7 0 1 0 1 0M41 3v11h-6v16h13V14h-7M66 3v11a9 9 0 1 0 1 0"/>',
    menu:'<path d="M4 33h80M8 20h31q-12 25-31 0M46 25h31q-8 16-31 0M46 18h31l-3 7M52 4v6m12-6v6M4 15h33"/>',
    city:'<path d="M3 32V20L22 6l20 14v12M42 19L59 4l23 17v12M2 21l80-1M12 26h6m9 0h6m19 0h6m9 0h6"/>',
    records:'<path d="M5 6h55v26H5ZM5 17h55M18 6v26M32 6v26M46 6v26M69 33l9-28 4 3-10 26Z"/><path stroke-width="6" d="M17 12h2m11 10h3m11-10h3M17 24h2m26 3h3"/>'
  };
  return '<svg viewBox="0 0 88 38" aria-hidden="true" stroke="currentColor" fill="none" stroke-linecap="round" stroke-width="2.4">'+details[room]+'</svg>';
}
for(const panel of document.querySelectorAll('.panel'))panel.querySelector('h2').insertAdjacentHTML('afterend',roomSketch(panel.id));

const plates=FOOD.map((_,i)=>sprite(foodArt(i)));
const smile=sprite('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="40" viewBox="0 0 24 20"><ellipse cx="12" cy="10" rx="11" ry="9" fill="#ffd39c"/><path d="M5 9q2-4 4-.6m6 0q2-4 4 .5M8 12q4 6 8-.5" fill="none" stroke-linecap="round" stroke="#633e2d" stroke-width="1.6"/><g fill="#ff9371"><circle cx="5" cy="13" r="2"/><circle cx="19" cy="13" r="2"/></g></svg>');
function plate(i,x,y,w){
  const img=plates[i];
  if(img.naturalWidth) ctx.drawImage(img,x-w/2,y-w*.36,w,w*.72);
}
const finishedAt=new WeakMap();
function mealScene(store,time){
  const calm=state.quiet||reducedLoad();
  let count=0;
  for(const g of store.queue){
    if(!['cooking','carrying','eat','ready'].includes(g.stage)) continue;
    if(++count>(calm?4:10)) break;
    const task=store.tasks.find(t=>t.id===g.id);
    const p=task?clamp(1-task.rem/task.duration,0,1):1;
    const [sx,sy]=seatPosition(store,g.seat);
    if(g.stage==='cooking'){
      const x=kitchenX((task?.slot||0)%8), y=128;
      oval(x,y,16,7,'#46342b');oval(x,y-1,13,5,p>.6?'#bd5e26':'#ffd27d');
      for(let j=0;j<4;j++){
        const lift=calm?2:Math.abs(Math.sin(time*(5+g.dish)+j))*12;
        if([1,3].includes(g.dish))path('#ffe287',2,[[x+j*2,y],[x+j*2-3,y-lift],[x+j*2+1,y-lift-5]]);
        else oval(x+j*6-9,y-lift,3,2,['#fff1cb','#e86530','#74a231','#edbe51'][(j+g.dish)%4]);
      }
      continue;
    }
    const eating=g.stage==='eat', delivery=g.stage==='carrying';
    const q=delivery&&!calm?p*p*(3-2*p):0;
    const x=eating?sx:257+(sx-257)*q, y=eating?sy-26:152+(sy-178)*q-12*Math.sin(q*Math.PI);
    const bites=eating&&!calm?Math.max(.38,Math.ceil(g.time*1.2)/4):1;
    const age=time*1000-(finishedAt.get(g)??-Infinity);
    if(eating){
      rr(x-21,y-6,6,13,3,'#fff5dc');path('#819590',1,[[x-21,y-3],[x-15,y-3]]);
      rr(x+12,y+4,10,3,1,'#5a7968');
      for(const dx of [14,17])path('#75432c',1.6,[[x+dx,y+9],[x+dx+2,y-10]]);
    }
    plate(g.dish,x,y,(eating?32:42)*bites*(!calm&&age<320?1+.28*Math.sin(age/102):1));
    if(!eating)glint(x+15,y-11,calm?3:4+2*Math.sin(time*10),'#fff29a');
    if(!calm)for(let i=0;i<2;i++){
      const t=(time*1.2+i*.5)%1;
      ctx.globalAlpha=(1-t)*.88;oval(x-6+i*10+Math.sin(t*6)*3,y-9-t*18,2+t,4,'white');
    }
    ctx.globalAlpha=1;
    if(eating&&smile.naturalWidth){
      const w=calm?14:16+2*Math.sin(g.time*10);
      ctx.drawImage(smile,sx-w/2,sy-14,w,13);
      if(!calm) text('♥',x+14,y-7,14,'#dc302b');
    }
  }
}
let lastSizzle=-10;
function dishSound(id,serve){
  if(!audio||!masterGain||state.mute||simSilent||document.hidden||state.quiet||audio.state!=='running') return;
  const now=audio.currentTime;
  if(serve){strike('bowl',now,.019,.84+id*.043);return;}
  if(now-lastSizzle<.3)return;
  lastSizzle=now;
  const seconds=[.14,.42,.36,.45,.16,.53,.2,.48,.28][id];
  const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*seconds),audio.sampleRate);
  const noise=buffer.getChannelData(0);
  for(let i=0;i<noise.length;i++){
    const t=i/noise.length;
    noise[i]=(Math.random()-.5)*.102*(1-t)*Math.pow(Math.abs(Math.sin(t*(6+id))),[0,4,6].includes(id)?9:1);
  }
  const src=audio.createBufferSource(), filter=audio.createBiquadFilter();
  filter.type='bandpass';filter.frequency.value=[1200,4100,390,590,2600,5100,3200,3700,1800][id];
  src.buffer=buffer;src.connect(filter);filter.connect(masterGain);src.start();
}

function drawActors(store,time,dt) {
  const roster=[], active=new Set();
  function add(id,x,y,seed,color,worker,job,rank,guest=null,level=0){
    const key=store.id+':'+id;
    const pace=worker?(powerLevel()>=5&&id!=='owner'?2:1)+Math.min(rank-1,8)*.09:1;
    const p=pose(key,x,y,dt,pace);active.add(key);
    roster.push({p,seed,color,worker,job,rank,key,guest,level});
  }
  const owner=store.tasks.find(t=>t.owner), ownerRole=owner?.role??-1;
  add('owner',...workerSpot(store,ownerRole,0,owner,true,time),3,'#a64d39',true,ownerRole,2);
  const guestCount=Math.min(powerLevel()>=7?22:18,store.queue.length);
  let workers=1;
  // Divide the display budget across roles so each hired specialty remains visible.
  for(let slot=0;slot<TUNING.maxStaff;slot++){
    for(let r=0;r<ROLES.length;r++){
      if(slot>=roleCapacity(store,r)||workers>=TUNING.maxPeople-guestCount) continue;
      const job=store.tasks.find(t=>!t.owner&&t.role===r&&t.slot===slot);
      const [x,y]=workerSpot(store,r,slot,job,false,time);
      const team=store.staff[r], member=team.people?.[slot];
      add('r'+r+'-'+slot,x,y,5+r*13+slot,ROLES[r].color,true,job?r:-1,
        Math.max(team.speed,team.quality),null,member?workerLevel(member):0);
      workers++;
    }
  }
  let waiting=0;
  // Keep the line visible even when a full dining room exhausts the sprite budget.
  const guestList=store.queue.length>guestCount
    ?store.queue.filter(t=>t.stage==='waiting').concat(store.queue.filter(t=>t.stage!=='waiting'))
    :store.queue;
  guestList.slice(0,guestCount).forEach(guest=>{
    const [sx,sy]=seatPosition(store,guest.seat);
    let x=sx,y=sy;
    if(guest.stage==='waiting'){
      x=214+(waiting<=7?waiting:14-waiting)*19;
      y=waiting<=7?258:276;
      waiting++;
    }
    if(guest.stage==='enter'){const f=clamp(1-guest.time/1.15,0,1);x=218+(sx-218)*f;y=268+(sy-268)*f;}
    if(guest.stage==='leave'){const f=clamp(1-guest.time/1.25,0,1);x=sx+(394-sx)*f;y=sy+(264-sy)*f;}
    const palette=['#7d956f','#cf9678','#6c8d95','#bc785e','#af8c9e','#d3a65d'];
    add('g'+guest.id,x,y,guest.id,palette[guest.id%palette.length],false,-1,1,guest);
  });
  roster.sort((a,b)=>a.p.y-b.p.y);
  const actorScale=roster.length<=5?1.46:roster.length<=10?1.24:1;
  for(const a of roster){
    const {p,seed,color,worker,job,rank,key,guest}=a;
    const lead=worker&&seed===3;
    const familiar=guest&&guest.id%6<2;
    const portrait=lead?(kitchenHands[job]||portraits[0][isNight()&&!p.moving?3:job===2?1:0]):
      familiar?portraits[2+guest.id%6][guest.stage==='eat'?1:guest.stage==='order'?2:isNight()?3:0]:null;
    if(portrait){
      const size=actorScale*(lead?32:23);
      const bob=state.quiet?0:Math.sin(time*(p.moving||job===0?11:3))*(p.moving?2:1);
      oval(p.x,p.y+6,size*.38,3,'#482e2740');
      ctx.drawImage(portrait,p.x-size/2,p.y+8-size+bob,size,size);
    }else person(p.x,p.y,time,seed,color,worker,job,rank,actorScale*birthScale(key,time),p.moving,a.level);
    if(guest&&['order','bill'].includes(guest.stage)){
      const y=p.y-21*actorScale+(state.quiet?0:Math.sin(time*3+seed)*1.1);
      ctx.save();ctx.translate(p.x,y);ctx.scale(actorScale,actorScale);
      const badge=guest.stage==='order'?'#b2462d':guest.stage==='bill'?'#2d6c50':'#fff6dc';
      rr(-9,-6,18,14,6,'#65392438');
      rr(-9,-7,18,14,6,badge);
      rr(-2,5,4,4,2,badge);
      text(guest.stage==='order'?'!':'¥',0,0,10,'#fff6dc',900);
      ctx.restore();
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
    if(store.grade>=2){
      rr(x-w/2+6,y-30,w-12,13,4,'#745348');
      for(let j=0;j<5;j++) rr(x-22+10*j,y-27,6,5,1,'#ffdf85');
    }
    rr(x-w/2,y-11,w,h,5,'#9e785c');rr(x-w/2+4,y-8,w-8,h-3,4,'#e6b980');
    if(store.grade===4){
      rr(x-43,y-23,86,23,5,'#edb347');
      rr(x-42,y-21,84,18,4,'#20524d');
      rr(x-13,y-36,26,33,12,'#ffdf85');
      oval(x,y-23,10,10,'#b5412e');
      text('★',x,y-23,13,'#fff0b9');
      for(const side of [-1,1]) for(let i=0;i<3;i++) glint(x+side*(18+9*i),y-12,3,'#ffeb9c');
    }else{
      awning(x-w/2,y-21,w,area.color,store.grade);
      if(powerLevel()>=9){
        oval(x,y-13,10,10,'#cb812c');
        text('★',x,y-13,13,'#ffe89a');
      }
    }
    rr(x-7,y+7,14,11,2,'#684f43');rr(x-23,y+5,9,8,2,'#ffe2a0');rr(x+15,y+5,9,8,2,'#ffe2a0');
    for(let j=0;j<Math.min(5,1+store.queue.length);j++){
      const dx=Math.sin(time*1.4+j*2.7)*24;
      person(x+dx,y+24+j%2*4,time,j+area.cost%6,ROLES[j].color,false,-1,1,.5,true);
    }
  }
  const label=open?area.name:'準備中';
  rr(x-45,y+40,90,25,6,open?'#fff3d7ed':'#e6d8b6');text(label,x,y+47,9,'#6b513d');
  text(open?'+'+format(storeRate(store))+' / 秒':area.type,x,y+58,8,open?'#3a674b':'#745d49');
}
function drawCity(time) {
  ctx.fillStyle='#a8aa78';ctx.fillRect(0,0,W,H);
  rr(12,0,45,H,12,'#91a275');rr(390,0,55,H,12,'#829482');
  for(let i=0;i<20;i++){const x=18+hash(i*5)*403,y=20+hash(i*7+1)*325;foliage(x,y,9+hash(i)*8,'#697f57',time);}
  for(const y of [117,239]){
    const road=[[0,y],[93,y+7],[218,y+3],[302,y+8],[W,y+2]];path('#f1dfb8',40,road);path('#ab9a81',29,road);
    for(let x=8;x<430;x+=25) rr(x,y+4,12,2,1,'#e3d1aa');
  }
  rr(196,0,37,H,6,'#e3d3b3');rr(201,0,27,H,5,'#a39a83');
  for(let y=0;y<H;y+=23) rr(213,y,2,8,1,'#e3d1aa');
  path('#b3c6a0',11,[[379,0],[393,76],[382,162],[410,242],[403,358]]);
  path('#9cb6a0',5,[[379,0],[393,76],[382,162],[410,242],[403,358]]);
  AREAS.forEach((area,i)=>{tinyShop(area,state.stores[i],time);if(state.stores[i]) lantern(area.point[0]+47,area.point[1]-18,time,true);});
  for(let i=0;i<4;i++){const x=(time*22+i*121)%470-15,y=i%2?251:114;rr(x,y,19,10,4,['#c38260','#748a78','#c9a973','#a56857'][i]);rr(x+6,y+2,8,4,2,'#ebddbc');}
}
function celebrate(origin,large=false,flash=true,countOverride) {
  if(flash){screenFlash=large?.28:.12;zoomBurst=large?.85:.40;}
  const cap=state.quiet||reducedLoad()?TUNING.quietParticles:TUNING.maxParticles;
  const [x,y]=origin||[220,160], count=large?Math.min(20,cap):Math.min(countOverride??8,cap);
  for(let i=0;i<count;i++){
    if(particles.length>=cap) particles.shift();
    particles.push({x,y,vx:(hash(i*3+performance.now())-.5)*(large?270:110),vy:-45-hash(i*7+19)*135,life:.35+hash(i*4+15)*.7,color:['#fde7a1','#e39a76','#b9c894','#f6d0a2','#eebfbb'][i%5]});
  }
}
function floatCoin(x,y,value) {
  const tier=Math.min(4,Math.floor(Math.log10(Math.max(value/10,currentRate,1))));
  const maxPops=state.quiet||reducedLoad()?3:8;
  while(coins.length>=maxPops) coins.shift();
  coins.push({x,y,value,t:0,tier});
  if(!state.quiet) celebrate([x,y],false,false,4+tier*5);
}
function goldCoin(x,y,r,rotation) {
  const w=r*(.5+.5*Math.abs(Math.cos(rotation)));
  oval(x,y+1,w,r,'#a15b17');
  oval(x,y,w,r,'#ffdc62');
  oval(x,y,w*.69,r*.68,'#f8ac21');
  rr(x-w*.19,y-r*.51,w*.39,r,.4,'#ffeb98');
}
function drawCoinPop(item) {
  const {t,tier,x,y,value}=item;
  const short=state.quiet||reducedLoad();
  const p=t/.95;
  const size=short?12:12+tier*1.6;
  const width=34+format(value).length*size*.69;
  const ease=short?1:Math.min(1,p*9)+Math.sin(Math.min(1,p*4)*Math.PI)*.15;
  const lift=short?12:46;
  ctx.save();
  ctx.globalAlpha=clamp((1-p)*4,0,1);
  ctx.translate(x,y-22-p*lift);
  ctx.scale(ease,ease);
  if(!short){
    for(let i=0;i<tier*2;i++){
      const offset=16+i*5;
      const h=43+i%3*9;
      const side=i%2===0?1:-1;
      goldCoin(side*(8+p*offset),lift*p-4*h*p*(1-p),4+tier*.35,p*9+i);
    }
  }
  const h=size+10;
  rr(-width/2-1,-h/2,width+2,h+2,h/2,'#7f451c');
  rr(-width/2,-h/2,width,h,h/2,tier>=2?'#ffdb72':'#fff3c9');
  goldCoin(11-width/2,-1,size*.47,0);
  text('+'+format(value),8,0,size,'#783c19',900);
  if(!short&&tier>0) glint(width/2-4,-h/2+1,4+tier,'#fff4bc');
  ctx.restore();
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
    if(item.t<.95) drawCoinPop(item);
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
  else {pavement(time);floorPlan(selected(),time);drawActors(selected(),time,dt);mealScene(selected(),time);drawCat(time);}
  const cycle=(state.elapsed/TUNING.daySeconds)%1;
  const dark=clamp((Math.sin((cycle-.41)*2*Math.PI)+.1)*.38,0,.39);
  if(dark>.02){
    ctx.globalAlpha=dark;ctx.fillStyle='#143946';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    const grade=selected().grade;
    const x=grade?88-grade*4:109, y=grade?132-grade*3:134;
    const lights=tab==='city'?state.stores.map(s=>AREAS[s.id].point):[[48,210],[391,210],[x,y],[W-x,y],[220,y-36]];
    for(const [x,y] of lights){
      ctx.globalAlpha=dark;oval(x,y,29,26,'#ffdc8455');oval(x,y,17,16,'#ffd77188');oval(x,y,5,7,'#fff3a8');ctx.globalAlpha=1;
    }
  }
  const dusk=Math.max(0,1-Math.abs(cycle-.41)*9);
  if(dusk){ctx.fillStyle='rgba(201,83,35,'+dusk*.23+')';ctx.fillRect(0,0,W,H);}
  if(dark>.18){
    oval(322,40,12,12,'#fff3c2');oval(318,37,10,10,'#626552');
  }else if(!reducedLoad()){
    for(let i=0;i<14;i++)oval(hash(i+79)*W,hash(i+34)*H+(state.quiet?0:Math.sin(time+i)*4),18,6,'#ffefad24');
  }
  if(tab!=='city' && selected().grade===4) flagshipLights(selected(),time,dark);
  const power=powerLevel();
  const glitter=state.quiet?3:reducedLoad()?6:6+2*power;
  for(let i=0;i<glitter;i++){
    const seed=hash(i*10+2), x=(hash(i*7)*W+time*(4+seed*3))%W;
    const y=258-(hash(i*12)*192+time*(i%3+1))%208;
    ctx.globalAlpha=.18+(1+Math.sin(time*2+i))*.25;
    oval(x,y,1+seed,1+seed,'#fff4ca');
  }
  ctx.globalAlpha=1;
  if(tab!=='city') drawCollection(time);
  drawEffects(dt);ctx.restore();
  screenFlash=Math.max(0,screenFlash-dt);zoomBurst=Math.max(0,zoomBurst-dt);
  $('map-flash').style.opacity=String(screenFlash*(state.quiet?.14:.55));
}
function resizeMap(){
  const r=canvas.getBoundingClientRect(),dpr=state.light?1:Math.min(devicePixelRatio||1,TUNING.maxDpr);
  canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
}
function resetMap(){canvas.style.touchAction='pan-y';camera.x=0;camera.y=0;camera.scale=1;window.threeReset?.();}
function mapPoint(event){
  const rect=canvas.getBoundingClientRect();
  return [(event.clientX-rect.left)*W/rect.width,(event.clientY-rect.top)*H/rect.height];
}
function constrainMap(){
  camera.x=clamp(camera.x,-W*.48*camera.scale,W*.48*camera.scale);
  camera.y=clamp(camera.y,-H*.48*camera.scale,H*.48*camera.scale);
}
let actorPopoverTimer=0;
function showActorPopover(){
  const box=$('actor-popover'),owner=selected().tasks.find(t=>t.owner);
  put(box.querySelector('b'),owner?['ムギさん','ソラさん','ハルさん','トラックさん'][owner.role]||'店の仲間':'お客さん');
  put(box.querySelector('span'),owner?['焼きたてをこしらえてるよ','できたてを運んでるよ','お代を受け取ってるよ','食材を届けてるよ'][owner.role]||'今日もええ仕事してるよ':'ほっこり、いただきます');
  box.hidden=false;clearTimeout(actorPopoverTimer);actorPopoverTimer=setTimeout(()=>box.hidden=true,1800);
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
  canvas.style.touchAction=camera.scale===1?'pan-y':'none';
  constrainMap();
});
function endPointer(event) {
  if(event.type==='pointerup'&&pointers.size===1&&!mapMoved){
    const point=mapPoint(event).map((v,i)=>(v-(i?H:W)/2-(i?camera.y:camera.x))/camera.scale+(i?H:W)/2);
    if(tab==='shop'&&Math.hypot(point[0]-catX,point[1]-catY)<Math.max(38,26*W/canvas.clientWidth)/camera.scale)petCat();
    else if(tab==='shop') showActorPopover();
    const store=tab==='city'&&state.stores.find(s=>{const p=AREAS[s.id].point;return Math.abs(p[0]-point[0])<43&&Math.abs(p[1]-point[1])<32;});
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
    1/arrivalInterval(store),
    seats(store)/(TUNING.eat/factor('eat')+taskTime(store,0,store.menu,false)+3)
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
const medals=[
  ['小さな開店','料理を1食販売',()=>state.orders>=1],['常連さん','料理を10食販売',()=>state.orders>=10],
  ['町の食卓','料理を50食販売',()=>state.orders>=50],['今日も満席','料理を250食販売',()=>state.orders>=250],
  ['一日千秋','料理を1,000食販売',()=>state.orders>=1000],['はじめての給料日','従業員を1人雇う',()=>staffTotal()>=1],
  ['三人寄れば','従業員を3人雇う',()=>staffTotal()>=3],['にぎやかな厨房','従業員を10人雇う',()=>staffTotal()>=10],
  ['街の雇用主','従業員を25人雇う',()=>staffTotal()>=25],['包丁とまな板','設備を合計3個にする',()=>equipmentTotal()>=3],
  ['十二の工夫','設備を合計12個にする',()=>equipmentTotal()>=12],['もう一品','メニューを3品追加',()=>state.menu.filter(Boolean).length>=3],
  ['お品書き完成','メニューを全品追加',()=>state.menu.every(Boolean)],['おにぎり名人','おにぎりの熟練度を5にする',()=>masteryLevel(0)>=5],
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
  if(earned.length){
    const tickets=earned.length*LOTTERY.perMedal;
    state.collection.tickets+=tickets;
    notify('ありがとう！ まかない券 +'+tickets+' · '+earned.join(' ／ '));
    celebrate(null,earned.length>1);
    sound('level');
  }
  return earned.length;
}
function metric(type) {
  switch(type) {
    case 'rice': return state.mastery[0];
    case 'lifetime': return state.lifetime;
    case 'cooks': return state.stores.reduce((sum,s)=>sum+s.staff[0].n,0);
    case 'team': return staffTotal();
    case 'fixtures': return equipmentTotal()-state.stores.length;
    case 'grade': return maxGrade();
    case 'rep': return Math.max(...state.stores.map(rep));
    case 'peak': return state.peak;
    case 'orders': return state.orders;
    case 'rounds': return state.rounds;
    case 'regions': return state.journey.regions;
    case 'rebuiltStores': case 'rebuiltManagers': case 'rebuiltDishes':
      return state.rounds ? metric(type.slice(7).toLowerCase()) : 0;
    case 'stores': return state.stores.length;
    case 'managers': return state.stores.filter(s=>s.manager).length;
    case 'dishes': return state.menu.filter(Boolean).length;
    default: throw Error('Unknown goal metric: '+type);
  }
}
const completed = goal => state.journey.done.includes(goal[0]);
const exactCount = n => Math.floor(n).toLocaleString('ja-JP');
const currentChapter = () => CHAPTERS[powerLevel()];
const activeGoal = () => currentChapter()?.goals.find(goal=>!completed(goal));
function migrateJourney() {
  const journey=state.journey;
  if(!journey.legacy) return;
  // Earlier rounds only persisted all-time stats and medals. A rebirth proves
  // the first campaign was completed, even though it cleared the old shops.
  const medalMinima = {cooks:[5,1],team:[6,3],grade:[16,1],stores:[18,2],rep:[14,50]};
  for(const [index,chapter] of CHAPTERS.entries()) {
    for(const [id,,type,amount] of chapter.goals) {
      const medal=medalMinima[type];
      const inferred=medal && state.medals.includes(medal[0]) && amount<=medal[1];
      if((index<7 && state.rounds>0) || inferred || metric(type)>=amount) journey.done.push(id);
    }
  }
  while(currentChapter()?.goals.every(completed)) journey.claimed++;
  if(state.orders || state.lifetime) journey.tutorial=3;
  if(journey.claimed>=7) state.stores[0].manager=true;
  state.collection=readCollection(null,journey.claimed,state.medals.length);
  delete journey.legacy;
}

const track=CHAPTERS.map(()=>{
  const segment=document.createElement('span'), fill=document.createElement('i');
  segment.append(fill);
  $('chapter-track').append(segment);
  return fill;
});
let lastGoalId, lastProgress=0, guide, highlighted, bannerTimer, powerAnimation;
function clearGuide() {
  lastGoalId=null;
  highlighted?.classList.remove('guide');
  guide=highlighted=null;
  powerAnimation=null;
  $('power-boost').hidden=true;
  $('goal-banner').hidden=true;
  document.body.classList.toggle('quiet',state.quiet);
}
function bump(el) {
  if(state.quiet || !el.animate) return;
  el.animate([{transform:'scale(1)'},{transform:'scale(1.13)',color:'#b44c24'},{transform:'scale(1)'}],
    {duration:410,easing:'ease-out'});
}
function shower(large=false) {
  const host=$('festivities');
  const win=document.querySelector('#chapter-win[open],#ending[open]');
  (win||document.body).append(host);
  host.replaceChildren();
  if(!host.animate) return;
  const amount=state.quiet||reducedLoad()?2:large?15:8;
  for(let i=0;i<amount;i++){
    const part=document.createElement('i');
    part.style.left=(1+Math.random()*96)+'%';
    if(i%4===0){
      part.className='gold';
      part.textContent='福';
    }else part.style.background=['#eca799','#e8b1a8','#f6d8c6','#d89284','#e7b4ab'][i%5];
    host.append(part);
    const drift=(Math.random()-.5)*170;
    const fall=part.animate([
      {transform:'translateY(0)',opacity:0},
      {opacity:1,offset:.1},
      {transform:'translate('+drift+'px,108dvh) rotate('+Math.round(200+Math.random()*590)+'deg)',opacity:0}
    ],{delay:(large?240:0)+Math.random()*350,duration:state.quiet?720:1150+Math.random()*700});
    fall.onfinish=()=>part.remove();
  }
}
function banner(title,line='') {
  const box=$('goal-banner');
  box.textContent=title;
  if(line){
    const note=document.createElement('small');
    note.textContent=line;box.append(note);
  }
  box.hidden=false;
  $('toast').classList.remove('show');
  if(!state.quiet) box.animate([{opacity:0,top:'-20px'},{opacity:1,top:'15px'}],{duration:230});
  clearTimeout(bannerTimer);
  bannerTimer=setTimeout(()=>{box.hidden=true;},2400);
}
function bonusMinutes(){
  return CAMPAIGN.baseMinutes+CAMPAIGN.extraMinutes*powerLevel();
}
let selectedRelic=null, retroRelic=null, album='draw', rolling=false, lastPrize=null;
const missingChoice=()=>CHAPTERS.findIndex((_,i)=>i<powerLevel()&&!state.collection.claimed.includes(i));
function updateCollectionButton(){
  const count=state.collection.tickets;
  put($('ticket-badge'),format(count));
  const missing=missingChoice()>=0;
  $('collection-open').classList.toggle('unclaimed',missing);
  if($('collection').open) put($('ticket-count'),count+' 枚');
}
function itemEffect(item,n){
  return item.stat+' +'+percentFor(item,n)+'%';
}
function charm(item){
  const art=[
    '<path fill="#ab4332" d="M5 36Q-1 19 11 7Q24-3 38 8Q49 18 43 37Q23 49 5 36Z"/><ellipse cx="24" cy="18" rx="15" ry="11" fill="#fce7bf"/><path d="M13 15l7 2m8 0 7-3M16 20h2m12 0h2M18 32l6 6 6-6"/>',
    '<path fill="#fff2cf" d="M8 42Q1 34 7 20L8 5L19 11L29 10L40 4L41 22Q49 40 38 43Z"/><path d="M11 28Q23 35 37 27" stroke="#a63725" stroke-width="5"/><path d="M11 20q4-6 8 0m8 0q4-6 8 0M20 23q3 5 6 0"/><circle fill="#dbad4e" cx="24" cy="34" r="5"/>',
    '<path d="M6 42L8 17L16 9H32L40 16L41 43Z" fill="#365669"/><path d="M23 12C-3 -3 22 -2 24 10C35 -8 47 6 23 12Z" fill="#d8ac54"/><text x="14" y="35" fill="#fff4cf" stroke="none" font-size="20">福</text>'
  ];
  return '<svg viewBox="0 0 48 48" stroke="#553621" stroke-width="2.2" fill="none" stroke-linecap="round">'+art[RELICS.indexOf(item)%3]+'</svg>';
}
function choiceButtons(box,index,confirm,choose){
  box.replaceChildren();
  confirm.disabled=true;
  for(const item of RELICS.slice(index*3,index*3+3)){
    const n=state.collection.relics[item.id]||0;
    const button=document.createElement('button'), title=document.createElement('b');
    const icon=document.createElement('span'), amount=document.createElement('small');
    icon.innerHTML=charm(item);title.textContent=item.name;
    const effect=document.createElement('em');
    amount.textContent=item.stat;
    effect.textContent=(n?'+'+percentFor(item,n)+' → ':'')+'+'+percentFor(item,n+1)+'%';
    amount.append(effect);
    button.setAttribute('aria-pressed','false');
    button.append(icon,title,amount);
    button.addEventListener('click',()=>{
      for(const sibling of box.children) sibling.setAttribute('aria-pressed',String(button===sibling));
      confirm.disabled=false;
      choose(item);
    });
    box.append(button);
  }
}
function prepareChoices(index){
  selectedRelic=null;
  choiceButtons($('relic-options'),index,$('take-power'),item=>selectedRelic=item);
  put($('take-power'),'新しい力とまかない券 '+LOTTERY.perChapter+' 枚を受け取る');
}
function renderAlbum(next){
  album=next;
  const isDraw=next==='draw', relics=next==='relics';
  document.querySelectorAll('[data-album]').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.album===album));
    button.classList.toggle('unclaimed',button.dataset.album==='relics' && missingChoice()>=0);
  });
  $('album-content').scrollTop=0;
  $('draw-panel').hidden=!isDraw;
  $('owned-panel').hidden=isDraw;
  if(isDraw){renderLottery();return;}
  const index=missingChoice();
  $('retro').hidden=!relics||index<0;
  if(!$('retro').hidden){
    retroRelic=null;
    put($('retro-title'),'第'+(index+1)+'章のお礼を1つ選ぼう');
    choiceButtons($('retro-options'),index,$('retro-claim'),item=>retroRelic=item);
  }
  const bag=state.collection[next], catalog=relics?RELICS:DECOR;
  put($('owned-summary'),(relics?'手持ちの縁起物':'店の装飾')+'　'+Object.keys(bag).length+' / '+catalog.length+' 種');
  const list=$('owned-list');
  list.replaceChildren();
  if(!Object.keys(bag).length) {
    const msg=document.createElement('p');
    msg.textContent=relics?'章を終えるか、福引で手に入るよ。どのお店にも福が来るで。':'福引で当たると、お店の前に飾っとくね。';
    list.append(msg);
  }
  for(const item of catalog){
    const n=bag[item.id];
    if(!n) continue;
    const row=createRow(list,item.name);
    if(relics) row.node.firstChild.innerHTML=charm(item);
    put(row.detail,relics?itemEffect(item,n):'全店に設置済み'+(n>1?' · きらめき付き':''));
    const rank=document.createElement('b');
    rank.textContent='×'+n;
    row.node.append(rank);
  }
}
$('retro-claim').addEventListener('click',()=>{
  const index=missingChoice();
  if(index<0 || !pickRelic(index,retroRelic)) return;
  save();sound('power');renderUI();renderAlbum('relics');
  bump($('owned-summary'));
});
$('collection-open').addEventListener('click',()=>{
  renderAlbum(missingChoice()>=0?'relics':'draw');
  $('collection').showModal();
});
for(const button of document.querySelectorAll('[data-album]')){
  button.addEventListener('click',()=>renderAlbum(button.dataset.album));
}
function clearLottery(){
  lastPrize=null;
  rolling=false;
  $('lottery-stage').classList.remove('revealing');
}
function renderLottery(){
  const c=state.collection;
  put($('ticket-count'),c.tickets+' 枚');
  const prize=lastPrize;
  $('lottery-stage').classList.toggle('opened',!!prize);
  $('lottery-stage').classList.toggle('rare',!!prize?.rare);
  if(prize?.kind==='縁起物') $('prize-icon').innerHTML=charm(RELIC_BY_ID[prize.id]);
  else put($('prize-icon'),prize?.kind?.[0]||'');
  put($('prize-tag'),prize?(prize.rare?'大当たり！':'当たり！')+' · '+prize.kind:'ひるまち商店街');
  put($('prize-name'),prize?.title||'ひるまちの福だま');
  put($('prize-detail'),prize?.note||'仲間、縁起物、飾り。何が出るかな？');
  const available=c.tickets>0;
  $('wheel').disabled=$('roll').disabled=rolling||!available;
  $('roll-ten').disabled=rolling||c.tickets<10;
  put($('roll'),rolling?'からから…':available?'まかない券 1 枚で回す':'章や実績で券がもらえるよ');
  put($('pity-label'),'大当たりまで最長あと '+(LOTTERY.guarantee-c.pity)+' 回　·　通算 '+c.draws+' 回');
  const track=$('pity-track');
  if(!track.childElementCount) for(let i=0;i<LOTTERY.guarantee;i++) track.append(document.createElement('i'));
  Array.from(track.children).forEach((el,i)=>el.classList.toggle('filled',i<c.pity));
  const fragments=Object.values(c.fragments||{}).reduce((a,b)=>a+b,0);
  put($('draw-rules'),'ひと章ごとに'+LOTTERY.perChapter+'枚、実績で'+LOTTERY.perMedal+'枚、販売節目でも券が届くよ。重複はかけら '+fragments+' 個にして、同じ品を育てます。大当たりは'+LOTTERY.guarantee+'回以内に必ず登場。');
}
const drawOne=list=>list[Math.floor(Math.random()*list.length)];
function drawPrize(){
  const c=state.collection;
  const rare=c.pity+1>=LOTTERY.guarantee || Math.random()<LOTTERY.rareChance;
  const category=drawOne(LOTTERY.categories);
  const amount=rare?2:1;
  let prize;
  if(category==='worker'){
    const i=Math.floor(Math.random()*ROLES.length);
    prize={kind:'従業員',title:ROLES[i].name,note:awardWorker(selected(),i,rare)};
  }else{
    const relic=category==='relic';
    const item=drawOne(relic?RELICS:DECOR);
    const bag=relic?c.relics:c.decorations;
    const previous=bag[item.id]||0;
    const n=bag[item.id]=previous+amount;
    if(previous)c.fragments[item.id]=(c.fragments[item.id]||0)+amount;
    prize={kind:relic?'縁起物':'装飾',id:item.id,title:item.name+' ×'+amount,
      note:relic?itemEffect(item,n):'全店に飾りました'+(n>1?' · きらめき付き':'')};
  }
  c.tickets--;c.draws++;c.pity=rare?0:c.pity+1;
  return {...prize,rare};
}
$('wheel').onclick=()=>$('roll').click();
$('roll').addEventListener('click',()=>{
  if(rolling || !$('collection').open || !state.collection.tickets) return;
  rolling=true;
  const prize=lastPrize=drawPrize();
  // Save the cost, pity counter and reward together, before starting the reveal.
  checkAchievements();save();renderUI();renderLottery();
  const stage=$('lottery-stage');
  stage.classList.remove('revealing');
  void stage.offsetWidth;
  stage.classList.add('revealing');
  sound('roll');
  setTimeout(()=>{
    if(lastPrize===prize && $('collection').open && album==='draw') sound(prize.rare?'jackpot':'reveal');
  },state.quiet?20:570);
  setTimeout(()=>{
    if(lastPrize!==prize) return;
    rolling=false;stage.classList.remove('revealing');renderLottery();
  },state.quiet?250:LOTTERY.drawMs);
});
$('roll-ten').addEventListener('click',()=>{
  if(rolling||!$('collection').open||state.collection.tickets<10)return;
  rolling=true;const prizes=[];for(let i=0;i<10;i++)prizes.push(drawPrize());
  lastPrize=prizes.at(-1);checkAchievements();save();renderUI();renderLottery();sound(prizes.some(p=>p.rare)?'jackpot':'roll');
  setTimeout(()=>{rolling=false;renderLottery();notify('10連の福引、ありがとう！ '+prizes.filter(p=>p.rare).length+'個の大当たり');},state.quiet?250:420);
});

// Only the sale that crosses a checkpoint can pay it. Total meals never reset.
function checkSalesReward(){
  const goal=activeGoal();
  if(!goal || goal[2]!=='orders') return;
  const start=CHAPTERS[powerLevel()-1]?.goals.find(g=>g[2]==='orders')?.[3] || 0;
  const range=goal[3]-start, sold=state.orders-start;
  if(sold<=0 || sold>=range) return;
  if(Math.floor(sold*PACE.checkpoints/range)===Math.floor((sold-1)*PACE.checkpoints/range)) return;
  const coins=Math.round(Math.max(CAMPAIGN.minRate,currentRate||projectedRate())*PACE.checkpointSeconds*factor('bonus'));
  state.money=Math.min(LIMIT,state.money+coins);
  if(!document.querySelector('dialog[open]:not(#prologue)')){
    banner('ありがとう！ 通算'+exactCount(state.orders)+'食！　+'+format(coins)+' コイン','あと'+exactCount(goal[3]-state.orders)+'食でひと区切り');
    shower();sound('goal');
  }
}
function completeGoals() {
  if(deferredReward||performance.now()<flagshipUntil) return;
  const chapter=currentChapter();
  if(!chapter || state.pending.money || document.hidden || simSilent || document.querySelector('dialog[open]:not(#prologue)')) return;
  state.journey.rewards ||= [];
  const won=[];
  let goal=activeGoal();
  while(goal && metric(goal[2])>=goal[3]){
    won.push(goal[1]);state.journey.done.push(goal[0]);goal=activeGoal();
  }
  const minutes=bonusMinutes();
  if(won.length){
    const basis=Math.max(CAMPAIGN.minRate,currentRate||projectedRate());
    const payment=won.length*Math.round(basis*60*minutes*factor('bonus'));
    state.journey.rewards.push({kind:'goal',amount:payment,labels:won});
    save();
    sound('goal');
    bump($('goal-tab'));
  }
  if(!goal && !state.journey.rewards.some(r=>r.kind==='chapter'&&r.chapter===powerLevel())) {
    const payment=Math.max(0,won.length?state.journey.rewards.at(-1).amount:(state.journey.lastBonus||0));
    state.journey.lastBonus=payment;
    state.journey.rewards.push({kind:'chapter',amount:payment,chapter:powerLevel(),labels:[chapter.title]});
    save();sound('chapter');bump($('goal-tab'));
  }
}
function projectedRate(){
  return state.stores.reduce((sum,store)=>{
    const auto=storeRate(store);
    if(auto) return sum+auto;
    const active=FOOD[store.menu];
    const cycle=[0,1,2].reduce((seconds,role)=>seconds+taskTime(store,role,store.menu,!roleCapacity(store,role)),0);
    const supply=roleCapacity(store,3)?0:TUNING.delivery*active.units/capacity(store);
    const manual=store.stock[active.ingredient]>=active.units||roleCapacity(store,3);
    return sum+(manual?salePrice(store,store.menu)/Math.max(arrivalInterval(store),cycle+supply+(TUNING.eat/factor('eat')+1.15)/seats(store)):0);
  },0);
}
function comparePower(before,after,unit,title) {
  const start=performance.now();
  powerAnimation={before,after,start,unit,title,final:state.journey.ending};
  const box=$('power-boost');
  box.hidden=state.journey.ending;
  put(box.firstElementChild,title);
  if(!box.hidden && !state.quiet) {
    box.animate([{scale:'.85',opacity:0},{scale:'1.05',opacity:1},{scale:'1'}],{duration:370});
  }
  drawPower(start);
  bump($('power-rate'));
  bump($('rate'));
}
function drawPower(now) {
  if(!powerAnimation) return;
  const {before,after,start,unit,title,final}=powerAnimation;
  const t=state.quiet?1:clamp((now-start)/930,0,1);
  const amount=before+(after-before)*(1-(1-t)**3);
  const change=format(before)+unit+' → '+format(amount)+unit;
  if(final) put($('ending-rate'),title+'　'+change);
  else put($('power-boost').lastElementChild,change);
  if(now-start>=2600){
    $('power-boost').hidden=true;
    powerAnimation=null;
  }
}
function claimPower() {
  const chapter=currentChapter();
  if(!chapter || activeGoal() || !$('chapter-win').open) return;
  const chapterReward=(state.journey.rewards||[]).find(r=>r.kind==='chapter'&&r.chapter===powerLevel());
  const before=projectedRate();
  const cookTime=taskTime(selected(),0,selected().menu,false);
  const traffic=60/arrivalInterval(selected());
  if(!pickRelic(powerLevel(),selectedRelic)) return;
  if(chapterReward){
    state.journey.rewards=state.journey.rewards.filter(r=>r!==chapterReward);
    credit(chapterReward.amount,true);
  }
  state.collection.tickets+=LOTTERY.perChapter;
  state.journey.claimed++;
  delete state.journey.lastBonus;
  const level=powerLevel();
  if(level===7) state.stores[0].manager=true;
  for(const store of state.stores){
    store.arrival=Math.min(store.arrival,arrivalInterval(store));
    for(const job of store.tasks){
      const dish=store.queue.find(t=>t.id===job.id)?.dish??store.menu;
      const duration=taskTime(store,job.role,dish,job.owner,job.slot);
      job.rem*=duration/job.duration;
      job.duration=duration;
    }
  }
  if(level===CHAPTERS.length) state.journey.ending=true;
  save();
  $('chapter-win').close();document.body.append($('festivities'));
  $('goal-banner').hidden=true;
  showTab('shop');
  window.scrollTo(0,0);
  sound('power');celebrate(null,true);
  births.set(selected().id+':r1-0',performance.now());
  const after=projectedRate();
  if(level===2 || level===5){
    comparePower(cookTime,taskTime(selected(),0,selected().menu,false),'秒','調理時間');
  }else if(level===3 || level===7){
    comparePower(traffic,60/arrivalInterval(selected()),'組','毎分の来店');
  }else if(level===1){
    comparePower(0,state.stores.length,'店','自動配膳');
  }else{
    comparePower(before,after,'/秒','予想売上');
  }
  if(state.journey.ending) showEnding();
}
function showEnding() {
  if(!state.journey.ending || state.festival || document.hidden || state.pending.money || document.querySelector('dialog[open]:not(#prologue)')) return;
  put($('ending-score'),'通算 '+format(state.orders)+' 食 · '+format(state.lifetime)+' コイン');
  put($('ending-rate'),'全国からお客さんが来るようになったで。次は商店街で、長い食卓を囲もう');
  $('ending').showModal();
  shower(true);
  sound('ending');
}
$('ending').addEventListener('close',()=>{
  state.journey.ending=false;
  document.body.append($('festivities'));
  save();
});
$('chapter-win').addEventListener('cancel',e=>e.preventDefault());
$('take-power').addEventListener('click',claimPower);

function roadMap() {
  const list=$('road-list');
  list.replaceChildren();
  CHAPTERS.forEach((chapter,index)=>{
    const active=index===powerLevel(), finished=index<powerLevel();
    const section=document.createElement('section');
    section.className='chapter'+(active?' current':'');
    const header=document.createElement('h3'), phase=document.createElement('span');
    header.textContent='第'+(index+1)+'章　'+chapter.title;
    phase.textContent=finished?'花まる':active?'いまここ':index===powerLevel()+1?'次の章':'この先';
    header.append(phase);
    const goals=document.createElement('ul');
    for(const goal of chapter.goals){
      const [,name,type,value]=goal;
      const li=document.createElement('li'), count=document.createElement('b');
      const done=completed(goal);
      const current=activeGoal()===goal;
      li.className=done?'complete':current?'active':'';
      li.textContent=(done?'✓ ':current?'▶ ':'○ ')+name;
      count.textContent=done?'花まる':exactCount(Math.min(metric(type),value))+' / '+exactCount(value);
      li.append(count);goals.append(li);
    }
    const bonus=document.createElement('p');
    bonus.className='bonus';bonus.textContent=(finished?'受取済':'章のお礼')+'　'+chapter.power;
    section.append(header,goals,bonus);list.append(section);
  });
}
$('goals-open').addEventListener('click',()=>{
  roadMap();$('chapters').showModal();
  const current=$('road-list').querySelector('.current');
  $('road-list').scrollTop=current?current.offsetTop-$('road-list').offsetTop:0;
});
$('return-goal').addEventListener('click',()=>{$('chapters').close();focusGuide();});
$('goal-action').addEventListener('click',()=>{
  if(deferredReward){deferredReward='';welcome();renderUI();return;}
  if(currentChapter())focusGuide();else $('goals-open').click();
});

const nationalButton=document.createElement('button');
nationalButton.className='buy';
const regionIntro=document.createElement('h3'), regionInfo=document.createElement('p'), territories=document.createElement('div');
territories.className='territories';
$('network').className='info-card';
$('network').append(regionIntro,territories,regionInfo,nationalButton);
for(const region of REGIONS){
  const badge=document.createElement('span');
  badge.textContent=region.name;
  territories.append(badge);
}
function renderNetwork() {
  $('network').hidden=powerLevel()<8;
  if($('network').hidden) return;
  const count=state.journey.regions;
  const prefectures=REGIONS.slice(0,count).reduce((sum,r)=>sum+r.count,0);
  put(regionIntro,'全国展開　'+prefectures+' / 47 都道府県');
  Array.from(territories.children).forEach((badge,i)=>badge.classList.toggle('opened',i<count));
  const area=REGIONS[count];
  nationalButton.hidden=!area;
  if(!area){
    put(regionInfo,'全国制覇！　全店の地域ボーナス +'+Math.round(CAMPAIGN.regionalBonus*count*100)+'%');
    return;
  }
  put(regionInfo,area.name+' · 必要な販売数 '+exactCount(state.orders)+' / '+exactCount(area.meals)+' 食 · 全店の単価ボーナス +'+Math.round(CAMPAIGN.regionalBonus*100)+'%');
  buttonState(nationalButton,price('出店する',area.cost),state.orders>=area.meals && state.money>=area.cost);
}
function townUnlocked(shop){return powerLevel()+1>=shop.chapter;}
function townBenefit(shop){
  const map={greengrocer:'equip',fishmonger:'portion',flower:'quality',bath:'prosperity',wagashi:'quality',photo:'idle',book:'training',lantern:'prosperity'};
  return map[shop.id];
}
function talkTown(id){
  const shop=TOWN_SHOPS.find(s=>s.id===id);if(!shop)return;
  const stage=state.townTalk[id]||0;
  if(stage===1&&state.mastery[shop.dish]<1){notify(shop.name+'の人は「'+shop.trigger+'を一皿、食べてみたいなぁ」');return;}
  const lines=[shop.reason,'「'+shop.trigger+'を思い出す味やね。もう一度、店を開けてみよか」','「ありがとう。商店街の灯り、うちらも守るで」'];
  notify(shop.name+'の人：'+lines[Math.min(stage,2)]);
  state.townTalk[id]=Math.min(3,stage+1);save();renderTown();
}
function reviveTown(id){
  const shop=TOWN_SHOPS.find(s=>s.id===id);if(!shop||state.townShops.includes(id)||!townUnlocked(shop))return;
  if((state.townTalk[id]||0)<3){notify('まずは店の人の話を、もう少し聞いてみよか');return;}
  if(state.money<shop.cost||state.thanks<shop.thanks){notify('もう少しだけ、ありがとうを集めよか');return;}
  state.money-=shop.cost;state.thanks-=shop.thanks;state.townShops.push(id);
  const benefit=townBenefit(shop);if(benefit)state.upgrades[benefit]=(state.upgrades[benefit]||0)+1;
  notify(shop.name+'に、灯りが戻ったで');sound('unlock');if($('town-dialog').open)$('town-dialog').close();save();renderUI();renderTown();
}
function renderTown(){
  const heart=$('town-heart');if(!heart)return;
  const open=state.townShops.length;
  put(heart,'おひさん祭りまで あと'+(TOWN_SHOPS.length-open)+'軒　·　ありがとう '+format(state.thanks));
  const list=$('town-list');if(!list)return;list.replaceChildren();
  const available=TOWN_SHOPS.filter(s=>townUnlocked(s)&&!state.townShops.includes(s.id)).slice(0,3);
  const cards=[...TOWN_SHOPS.filter(s=>state.townShops.includes(s.id)),...available];
  cards.forEach(shop=>{const node=document.createElement('article');node.className='town-note '+(state.townShops.includes(shop.id)?'opened':'');const done=state.townShops.includes(shop.id),talk=state.townTalk[shop.id]||0;node.innerHTML='<h3></h3><p></p><small></small><button class="control secondary talk-town"></button><button class="control secondary revive-town"></button>';put(node.querySelector('h3'),shop.mark+' '+shop.name+(done?' · 開店中':''));put(node.querySelector('p'),done?'灯りがともり、'+shop.help+'。':shop.reason+' '+shop.trigger+'を届けたら、もう一度開ける気になるかもしれへん。<br>話の進み具合：'+talk+' / 3');put(node.querySelector('small'),done?'町の助け：'+shop.help:'必要：'+format(shop.cost)+'コイン · ありがとう '+format(shop.thanks));const talkButton=node.querySelector('.talk-town');talkButton.textContent=done?'話を聞く':'店の人と話す';talkButton.onclick=()=>talkTown(shop.id);const button=node.querySelector('.revive-town');button.hidden=done;button.textContent=talk>=3?'この店を起こす':'話を聞いてから';button.disabled=talk<3;button.onclick=()=>reviveTown(shop.id);list.append(node)});
  if(!cards.length)put(list,'次の章で、また新しいシャッターを見に行こか。');
  $('town-open').textContent=open===TOWN_SHOPS.length?'おひさん祭りの準備を見る':'商店街の店を訪ねる';
}
function maybeFestival(){
  if(state.festival||powerLevel()<CHAPTERS.length||state.townShops.length<TOWN_SHOPS.length)return;
  if(!state.festivalReady){state.festivalReady=true;save();renderGoalTab();}
}
function openFestival(){
  if(!state.festivalReady||state.festival||powerLevel()<CHAPTERS.length||state.townShops.length<TOWN_SHOPS.length||$('festival-dialog').open)return;
  put($('festival-copy'),'八軒の灯りがそろったで。これまでの料理から三品選んで、町じゅうの人と長い食卓を囲もか。');
  const box=$('festival-menu');box.replaceChildren();const picks=FOOD.map((food,i)=>({food,i})).filter(x=>state.menu[x.i]);state.festivalMenu=picks.slice(0,3).map(x=>x.i);picks.forEach(({food,i},index)=>{const b=document.createElement('button');b.className='festival-choice'+(index<3?' selected':'');b.textContent=food.name+'　·　'+(index<3?'おすすめ':'祭りの一皿');b.onclick=()=>{if(b.classList.contains('selected')){b.classList.remove('selected');state.festivalMenu=state.festivalMenu.filter(x=>x!==i)}else if(state.festivalMenu.length<3){b.classList.add('selected');state.festivalMenu.push(i)}else notify('三品まで選べるんやで');save()};box.append(b)});$('festival-dialog').showModal();
}
let festivalSceneStep=0;
const festivalSceneLines=['通りいっぱいに長い食卓をのばしたで。','八百屋さんも、猫のひなたも、ゆっくり歩いて席についた。','選んだ三品を、みんなで「いただきます」。','「ありがとう」があちこちから聞こえる。ソラもにっこり笑った。','ソラ「昔みたいに、みんなで食べたいな……その願い、かなったね」'];
function openFestivalScene(){festivalSceneStep=0;put($('festival-scene-copy'),festivalSceneLines[0]);$('festival-scene').showModal();sound('ending');}
$('festival-scene-next').addEventListener('click',()=>{festivalSceneStep++;if(festivalSceneStep>=festivalSceneLines.length){state.book.push([new Date().toISOString().slice(0,10),'おひさん祭りの記念写真 · '+state.orders+'食 · '+state.townShops.length+'軒 · '+state.thanks+'ありがとう']);save();$('festival-scene').close();notify('写真館に、みんなの記念写真を残したで');return;}put($('festival-scene-copy'),festivalSceneLines[festivalSceneStep]);});
$('town-open').addEventListener('click',()=>{if(state.festival){openFestivalScene();return;}renderTown();$('town-dialog').showModal();});
$('festival-start').addEventListener('click',()=>{state.festival=true;state.festivalReady=false;save();$('festival-dialog').close();notify('おひさん祭りの長い食卓を、今から囲もか');sound('ending');openFestivalScene();renderUI();});
nationalButton.addEventListener('click',()=>{
  const area=REGIONS[state.journey.regions];
  if(area&&powerLevel()>=8&&state.orders>=area.meals){
    mutate(area.cost,()=>{state.journey.regions++;},null,true,area.name+'に出店！');
  }
});

function instruction(page,button,hint) {
  return {page,button,hint};
}
function salesTip(store) {
  if(store.id!==0) return;
  for(const [meals,kind,i,count=1] of SALES_TIPS){
    if(meals>state.orders) break;
    if((kind==='grade')!==(state.rounds>0)) continue;
    if(kind==='hire' && !store.staff[i].n && allowedStaff(store,i) && state.money>=ROLES[i].cost){
      return instruction('staff',staffUI[i].hire,'従業員 → '+ROLES[i].name+'で評判UP');
    }
    if(kind==='equipment' && store.equipment[i]<count && state.total>=EQUIPMENT[i].unlock &&
       state.money>=priceUp(EQUIPMENT[i].cost,store.equipment[i])){
      return instruction('equipment',equipUI[i].buy,'設備 → '+EQUIPMENT[i].name+'を増設しよう');
    }
    if(kind==='grade' && store.grade<i){
      const next=GRADES[store.grade+1];
      if(store.sales>=next[2] && state.money>=next[1]){
        return instruction('equipment',gradeUI.buy,'設備 → '+next[0]+'に改装しよう');
      }
    }
  }
}
function helpServe(store) {
  const work=store.tasks.find(t=>t.owner);
  const tutorial=state.journey.tutorial<3;
  const prefix=step=>tutorial?step+'/3　':'';
  if(work) return instruction('shop',null,['もうすぐできるよ','お席にお届け中…','お会計中…','食材の搬入中…'][work.role]);
  if(jobTarget(store,2)) return instruction('shop',$('serve'),prefix(3)+'「お会計」で売上を受け取ろか');
  if(jobTarget(store,1)) return instruction('shop',$('serve'),prefix(2)+'右下の「料理を運ぶ」をタップ');
  if(tutorial && store.queue.some(g=>g.stage==='eat')) return instruction('shop',null,'お食事中。次はお会計やね');
  if(jobTarget(store,0)) return instruction('shop',$('cook'),prefix(1)+'下の「調理する」をタップ');
  if(lowStock(store)!==undefined && !store.delivery && !roleCapacity(store,3)){
    return instruction('shop',quickSupply,'「仕入れる」で無料補充しよう');
  }
  if(store.queue.some(g=>g.stage==='eat')) return instruction('shop',null,'もうすぐお会計やね');
  return instruction('shop',null,tutorial?'お客さんが来たら「調理する」':'お客さんの注文を待とう');
}
function recommend(goal) {
  const [,,type,amount]=goal;
  const shop=selected(), money=state.money;
  const canHire=i=>allowedStaff(shop,i)&&money>=priceUp(ROLES[i].cost*(1+shop.id*.36),shop.staff[i].n);
  const fullyAuto=[0,1,2,3].every(i=>roleCapacity(shop,i)>0);
  if(type==='rice' && shop.menu!==0) return instruction('menu',foodUI[0].use,'メニューでおにぎりを提供しよう');
  if(type==='cooks' && canHire(0)) return instruction('staff',staffUI[0].hire,'従業員 → 調理担当を迎える');
  if(type==='team'){
    const index=[0,2,3,4,1].find(i=>!shop.staff[i].n);
    if(index!==undefined && canHire(index)) return instruction('staff',staffUI[index].hire,'従業員 → '+ROLES[index].name+'を迎える');
    if(index!==undefined && [0,1,2].every(i=>roleCapacity(shop,i)) && !jobTarget(shop,0) && lowStock(shop)===undefined){
      const missing=Math.max(ROLES[index].unlock-state.total,Math.ceil(ROLES[index].cost*(1+shop.id*.36))-money);
      if(missing>0) return instruction('shop',null,ROLES[index].name+'を迎えるまであと'+format(missing)+'コイン');
    }
  }
  if(type==='dishes'||type==='rebuiltDishes'){
    const i=state.menu.indexOf(false), dish=FOOD[i];
    if(dish && money>=dish.cost && state.total>=dish.unlock) return instruction('menu',foodUI[i].buy,'メニュー → '+dish.name+'を追加');
  }
  if(type==='fixtures'||type==='rep'){
    const i=type==='rep'?5:shop.equipment[1]?3:1;
    const cost=priceUp(EQUIPMENT[i].cost*(1+shop.id*.3),shop.equipment[i]);
    if(money>=cost && state.total>=EQUIPMENT[i].unlock && shop.equipment[i]<TUNING.maxEquipment){
      return instruction('equipment',equipUI[i].buy,'設備 → '+EQUIPMENT[i].name+'を増設');
    }
  }
  if(type==='grade'){
    const next=GRADES[shop.grade+1];
    if(next && shop.sales>=next[2] && money>=Math.ceil(next[1]*(1+shop.id*.24))){
      return instruction('equipment',gradeUI.buy,'設備 → 店舗改装');
    }
    if(shop.id!==0) return instruction('city',branchUI[0].visit,'街 → 本店で改装しよう');
  }
  const needsManagers=type==='managers'||type==='rebuiltManagers';
  const expansion=type==='stores'||type==='rebuiltStores'||needsManagers;
  if(expansion){
    const nextId=state.stores.length, area=AREAS[nextId];
    if(area && nextId<amount && money>=area.cost && state.total>=area.unlock){
      return instruction('city',branchUI[nextId].buy,'街 → '+area.name+'に出店');
    }
    const next=state.stores.find(s=>!s.manager);
    if(next && money>=managerPrice(next.id)&&state.total>=2200){
      return instruction('city',branchUI[next.id].manager,'街 → '+AREAS[next.id].name+'に店長を迎える');
    }
  }
  if(type==='rounds' && starReward()) return instruction('city',prestigeButton,'街 → 暖簾分けで星を受け取ろう');
  if(type==='regions'){
    const area=REGIONS[state.journey.regions];
    if(area && state.orders>=area.meals && money>=area.cost) return instruction('city',nationalButton,'街 → 全国展開から出店');
  }
  if(type!=='rice' && type!=='cooks' && type!=='lifetime'){
    const best=state.menu.lastIndexOf(true), current=FOOD[best];
    if(shop.menu!==best && (roleCapacity(shop,3)||shop.stock[current.ingredient]>=current.units)){
      return instruction('menu',foodUI[best].use,'メニュー → '+current.name+'を提供');
    }
    if(!fullyAuto && money>=managerPrice(shop.id) && state.total>=2200) {
      return instruction('city',branchUI[shop.id].manager,'街 → 店長を雇って自動営業');
    }
    if(!fullyAuto) return helpServe(shop);
    if(type==='peak' && shop.equipment[3]<3 && money>=priceUp(EQUIPMENT[3].cost,shop.equipment[3])){
      return instruction('equipment',equipUI[3].buy,'設備 → テーブルで客席を増やそう');
    }
    if(type==='regions'){
      const area=REGIONS[state.journey.regions];
      if(area && state.orders<area.meals) return instruction('shop',null,'出店まであと'+(area.meals-state.orders).toLocaleString('ja-JP')+'食 · 自動営業中');
    }
    if(type==='orders') return salesTip(shop)||instruction('shop',null,'自動営業中 · 改装や増席で回転率UP');
    return instruction('shop',null,'自動営業中 · 売上を伸ばそう');
  }
  return helpServe(shop);
}
function focusGuide() {
  if(!guide) return;
  if(guide.page!==tab) showTab(guide.page);
  const el=guide?.button;
  if(!el) {window.scrollTo(0,0);return;}
  const rect=el.getBoundingClientRect();
  if(rect.bottom>innerHeight-86 || rect.top<$('journey').getBoundingClientRect().bottom){
    el.scrollIntoView({block:'center',behavior:state.quiet?'instant':'smooth'});
  }
  bump(el);
}
let deferredReward='', previousCoins,previousRate,seenMedals=0;
function vibrate(ms){
  if(state.haptic && /Android/i.test(navigator.userAgent)) navigator.vibrate?.(ms);
}
function dismiss(dialog){
  if(['welcome','chapter-win'].includes(dialog.id)){
    deferredReward=dialog.id;
    document.body.append($('festivities'));
  }
  dialog.close();
  dirty=true;
}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) dismiss(dialog);
  });
  if(dialog.querySelector('.icon-button'))continue;
  const close=document.createElement('button');
  close.className='icon-button dismiss';close.innerHTML=svg('close');
  close.setAttribute('aria-label','閉じる');
  close.onclick=()=>dismiss(dialog);dialog.append(close);
}
function delta(id,old,n){
  const el=$(id);
  if(old===undefined||old===n||state.quiet||state.light)return;
  el.animate([{color:n>old?'#008051':'#bb3218',transform:'translateY(-2px)'},{transform:'none'}],{duration:310});
}
function badges(store,cash){
  const next=AREAS[state.stores.length], grade=GRADES[store.grade+1];
  if(tab==='records')seenMedals=state.medals.length;
  const flags={
    staff:ROLES.some((r,i)=>allowedStaff(store,i)&&store.staff[i].n<TUNING.maxStaff&&cash>=priceUp(r.cost*(1+store.id*.36),store.staff[i].n)),
    equipment:EQUIPMENT.some((e,i)=>state.total>=e.unlock&&store.equipment[i]<TUNING.maxEquipment&&cash>=priceUp(e.cost*(1+store.id*.3),store.equipment[i]-(i===0?1:0)))||
      grade&&store.sales>=grade[2]&&cash>=Math.ceil(grade[1]*(1+store.id*.24)),
    menu:FOOD.some((f,i)=>!state.menu[i]&&cash>=f.cost&&state.total>=f.unlock),
    city:starReward()||next&&cash>=next.cost&&state.total>=next.unlock||state.stores.some(s=>!s.manager&&state.total>=2200&&cash>=managerPrice(s.id)),
    records:state.medals.length>seenMedals,
    shop:deferredReward
  };
  for(const btn of document.querySelectorAll('[data-tab]')){
    const id=btn.dataset.tab;
    btn.classList.toggle('dot',!!flags[id]&&id!==tab);
  }
  delta('money',previousCoins,cash);previousCoins=cash;
  delta('rate',previousRate,currentRate);previousRate=currentRate;
}
function price(label,cost){
  return label+' '+format(cost)+(state.money<cost?'\nあと'+format(cost-state.money):'');
}
function requestText(goal){
  if(!goal)return '';
  const [,,type,value]=goal;
  const names={rice:'おにぎり',cooks:'調理の手を',team:'仲間を',dishes:'品書きを',fixtures:'店の道具を',rep:'評判を',grade:'店構えを',stores:'支店を',managers:'店長を',orders:'料理を',lifetime:'売上を',regions:'街を'};
  const subject=names[type]||'お店を';
  if(type==='rice')return `ソラが「${subject}、もう少し食べたいなぁ」って言うてはる`;
  if(type==='orders')return `常連さんが「あと${format(value)}食、届けられたらええね」って笑ってる`;
  if(type==='lifetime')return 'ハル「今日は新しい味、試してみたい気分やなぁ」';
  if(type==='grade')return 'お客さんが「もうちょっと広いお店やったらなぁ」って言うてはる';
  return `ハル「${subject}、そろそろ考えてみよか」`;
}

function renderGoal(){
  showEnding();
  completeGoals();
  const journey=state.journey, chapter=currentChapter(), goal=activeGoal();
  const progress=goal?Math.min(metric(goal[2]),goal[3]):1;
  const target=goal?goal[3]:1;
  if(goal && lastGoalId===goal[0] && progress>lastProgress){
    bump($('goal-count'));sound('progress');
  }
  lastGoalId=goal?.[0];lastProgress=progress;
  const portion=goal?progress/target:0;
  const percent=Math.round(100*(journey.done.length+portion)/allGoals.length);
  put($('overall'),(journey.done.length===allGoals.length?100:Math.min(99,percent))+'%');
  track.forEach((fill,i)=>{
    const group=CHAPTERS[i].goals;
    const fraction=(group.filter(completed).length+(i===journey.claimed?portion:0))/group.length;
    fill.style.width=100*fraction+'%';
  });
  put($('goal-stamp'),'一二三四五六七八九'[journey.claimed]||'福');
  put($('chapter-label'),chapter?'いまの目標 · 第'+(journey.claimed+1)+'章　ありがとう！':'全'+CHAPTERS.length+'章、ありがとう');
  const opening=goal?.[0]==='flagship' && progress===target && performance.now()<flagshipUntil;
  const deferred=state.journey.deferUntil>state.elapsed;
  put($('goal-name'),deferred?'今日はゆっくりでええよ':opening?'旗艦店オープン！':goal?requestText(goal):chapter?'章のお礼を受け取ろう':'全国へ、ありがとう！');
  put($('goal-count'),goal?exactCount(progress)+' / '+exactCount(target):'花まる');
  $('goal-progress').value=progress/target;
  put($('power-rate'),format(projectedRate())+'/秒');
  guide=goal&&!opening?recommend(goal):null;
  const hint=opening?'第6章、よう頑張ったね':guide?.hint||(chapter?'お礼が届いてるよ':'暖簾分けでさらに強くなろう');
  put($('goal-hint'),deferredReward?'タップしてお礼を受け取ろう':deferred?'お店はあなたがいない間も回ってるよ':hint);
  put($('next-treat'),chapter?'次の楽しみ　'+chapter.power:'次の楽しみ　星を集めて暖簾分け');
  if(deferredReward) put($('goal-name'),deferredReward==='welcome'?'留守中の売上を受け取ろか':'章のお礼を受け取ろう');
  let mark=guide && (tab===guide.page?guide.button:document.querySelector('[data-tab="'+guide.page+'"]'));
  if((!mark || mark.hidden || !mark.getClientRects?.().length) && featureLevel()===0){
    mark=$('cook');
  }
  if(mark?.disabled)mark=null;
  if(highlighted!==mark){
    highlighted?.classList.remove('guide');
    highlighted=mark;highlighted?.classList.add('guide');
  }
  if($('chapters').open && goal){
    const row=$('road-list').querySelector('.active b');
    if(row) put(row,$('goal-count').textContent);
  }
}

function openChapterReward(reward){
  const index=reward.chapter, chapter=CHAPTERS[index];
  if(!chapter || index!==powerLevel()) return false;
  put($('memo'),journals[index]);
  put($('win-kicker'),'第'+(index+1)+'章　'+chapter.title);
  put($('reward-icon'),'御礼');
  put($('reward-name'),chapter.power+'！');
  put($('reward-info'),chapter.detail);
  put($('win-bonus'),reward.amount?'ありがとう！　+'+format(reward.amount)+' コインのお礼':'おおきに、章のお礼をどうぞ');
  prepareChoices(index);
  const modal=$('chapter-win');
  modal.showModal();
  if(!state.quiet) modal.animate([{scale:'.75',opacity:0},{scale:'1.04',opacity:1},{scale:'1'}],{duration:480});
  shower(true);sound('chapter');
  return true;
}
function renderGoalTab(){
  if(!started)return;
  const rewards=state.journey.rewards||[], chapterReward=rewards.find(r=>r.kind==='chapter');
  const goal=activeGoal(), chapter=currentChapter();
  const count=rewards.length;
  const festivalReady=state.festivalReady===true;
  $('goal-tab-count').hidden=!count&&!festivalReady;
  put($('goal-tab-count'),festivalReady?'祭':count);
  $('goal-tab').classList.toggle('ready',!!count||festivalReady);
  $('goal-tab').setAttribute('aria-expanded',String(state.journey.goalOpen===true));
  $('goal-drawer').hidden=state.journey.goalOpen!==true;
  if(state.journey.goalOpen!==true)return;
  put($('goal-drawer-title'),'おひさん祭りまで あと'+(TOWN_SHOPS.length-state.townShops.length)+'軒　·　'+(festivalReady?'献立を選べるよ':chapterReward?'章のお礼が届いてるよ':count?'お礼が届いてるよ':'いまのお願い'));
  put($('goal-drawer-name'),chapterReward?`「${chapter?.title||'章'}」をよう頑張ったね`:(goal?requestText(goal):'次のお願いを考え中やよ'));
  const progress=goal?Math.min(metric(goal[2]),goal[3]):chapterReward?1:0, target=goal?.[3]||1;
  $('goal-drawer-progress').value=progress/target;
  put($('goal-drawer-count'),goal?exactCount(progress)+' / '+exactCount(target):chapterReward?'章のお礼を受け取れるよ':'お店は、あなたがいない間も回ってるよ');
  put($('goal-drawer-reward'),count?(count+'件のお礼 · '+(rewards[0].kind==='chapter'?'新しい力もあるよ':'コインを用意したよ')):'お願いは、急がんでも大丈夫やで');
  $('goal-reward').hidden=!count;
  put($('goal-reward'),chapterReward?'章のお礼と新しい力を開く':'コインのお礼を受け取る');
}
$('goal-tab').addEventListener('click',()=>{
  if(state.festivalReady){openFestival();return;}
  state.journey.goalOpen=!state.journey.goalOpen;save();renderGoalTab();
});
$('goal-drawer-close').addEventListener('click',()=>{$('goal-tab').click();});
$('goal-reward').addEventListener('click',()=>{
  const rewards=state.journey.rewards||[], reward=rewards[0];
  if(!reward)return;
  if(reward.kind==='chapter'){
    if(openChapterReward(reward)){$('goal-drawer').hidden=true;state.journey.goalOpen=false;save();}
    return;
  }
  rewards.shift();credit(reward.amount,true);floatCoin(canvas.clientWidth*.5,canvas.clientHeight*.28,reward.amount);
  sound('coin');notify('ありがとう！　+'+format(reward.amount)+' コイン');save();renderUI();renderGoalTab();
});
document.addEventListener('pointerdown',e=>{
  if(state.journey?.goalOpen && !e.target.closest('#goal-drawer,#goal-tab')){state.journey.goalOpen=false;save();renderGoalTab();}
});

$('goal-later').addEventListener('click',()=>{
  state.journey.deferUntil=state.elapsed+35;
  notify('あとでええよ。お店は、のんびり回っとくね');
  save();renderUI();
});

function mutate(cost,change,origin,large=false,message) {
  if(cost>state.money) return false;
  vibrate(12);state.money-=cost;change();bump($('power-rate'));
  celebrate(origin,large);sound(large?'unlock':'buy');if(message) notify(message);
  checkAchievements();save();dirty=true;renderUI();
  return true;
}
function allowedStaff(store,i) {
  return state.total>=ROLES[i].unlock && (i===0||store.staff[0].n>0||store.manager||state.stores[0].staff[0].n>0);
}
function awardWorker(store,role,rare=false){
  const team=store.staff[role];
  if(team.people?.length!==team.n) Object.assign(team,readTeam(team,role));
  const people=team.people, levels=CAREER.thresholds;
  let slot=people.length, action='';
  if(slot<TUNING.maxStaff){
    people.push(workerProfile(role,slot,{rare,xp:rare?levels[CAREER.rareStart-1]:0}));
    team.n=people.length;
  }else{
    // A full team trains its least experienced member without displacing anyone.
    slot=people.reduce((index,p,i)=>p.xp<people[index].xp?i:index,0);
    const pupil=people[slot];
    if(pupil.xp<levels.at(-1)){
      pupil.xp=levels[Math.min(levels.length-1,workerLevel(pupil)+(rare?2:0))];
      if(rare) pupil.rare=true;
      action='研修 · ';
    }else{
      slot=people.findIndex(p=>!p.rare);
      if(slot<0){
        const payment=Math.round(Math.max(ROLES[role].cost,projectedRate()*120)*(rare?2:1));
        state.money=Math.min(LIMIT,state.money+payment);
        return '全員が名人 · +'+format(payment)+'コイン';
      }
      people[slot].rare=true;
      action='昇格 · ';
    }
  }
  births.set(store.id+':r'+role+'-'+slot,performance.now());
  const p=people[slot];
  return action+workerName(store,role,slot)+' Lv.'+workerLevel(p)+' · '+CAREER.skills[p.skill];
}
function hire(i) {
  const store=selected(), staff=store.staff[i];
  if(!allowedStaff(store,i)||staff.n>=TUNING.maxStaff) return;
  const at=staff.n;
  mutate(priceUp(ROLES[i].cost*(1+store.id*.36),at),()=>{
    awardWorker(store,i);
  },workerSpot(store,i,at,null,false,0));
}
function train(i,kind) {
  const store=selected(), member=store.staff[i];
  if(!member.n) return;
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
  const fee=Math.ceil(next[1]*(1+store.id*.24));
  if(fee>state.money) return;
  if(store.grade===3) flagshipUntil=state.quiet?0:performance.now()+TUNING.flagshipMs;
  mutate(fee,()=>{
    store.grade++;
    if(store.grade===4){
      resetMap();
      window.scrollTo(0,0);
      flagshipOpenings.set(store,performance.now()/1000);
      sound('flagship');
      shower(true);
    }
  },null,true,'新しい店構えやね · '+next[0]);
}
function buyDish(i) {
  if(state.menu[i]||state.total<FOOD[i].unlock) return;
  mutate(FOOD[i].cost,()=>{state.menu[i]=true;},[275,146],true,'お品書きに仲間入り · '+FOOD[i].name);
}
function chooseDish(i) {
  if(!state.menu[i]) return;
  const store=selected();store.menu=i;
  notify('おすすめ · '+FOOD[i].name);sound('buy');dirty=true;save();renderUI();
}
function rank(i) {
  const store=selected(), level=store.ranks[i];
  if(!ingredientOpen(i)) return;
  mutate(rankPrice(i,level),()=>{store.ranks[i]++;},[278,149]);
}
const rankPrice=(i,level)=>priceUp(90*(1+i*1.9),level-1);
const ingredientOpen=i=>FOOD.some((f,k)=>state.menu[k]&&f.ingredient===i);
function supply(i) {
  const store=selected();
  if(!ingredientOpen(i)||!startTask(store,3,0,true,i)) return;
  notify(STOCK[i][0]+'を運んでるよ');save();renderUI();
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
function createRow(parent,title,extra='') {
  const node=document.createElement('article');node.style.setProperty('--tilt',(hash(title.charCodeAt(0)+parent.childElementCount)*2.1-1.05)+'deg');node.className='row '+extra;
  const tile=document.createElement('span');tile.className='tile-icon';tile.textContent=title.slice(0,1);tile.setAttribute('aria-hidden','true');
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
const teamGuide=document.createElement('details');
teamGuide.className='team-guide';
const teamTitle=document.createElement('summary');
const teamHelp=document.createElement('p');
teamHelp.textContent='働くほど腕が上がるよ。Lv.2でエプロン、Lv.3で帽子、Lv.5で金の名札。各職種の偶数人目は「段取り上手」で、経験値が'+CAREER.coordinatorXP+'倍になるよ。';
teamGuide.append(teamTitle,teamHelp);
const pairRows=CAREER.pairs.map(pair=>{
  const line=document.createElement('div');
  line.append(pair.map(i=>CAREER.skills[i]).join(' × '));
  const status=document.createElement('b');
  line.append(status);teamGuide.append(line);
  return {line,status};
});
$('staff-list').append(teamGuide);
function renderTeamGuide(store) {
  put(teamTitle,'特技のシナジー　·　料理の単価 +'+synergyBonus(store)+'%');
  pairRows.forEach(({line,status},index)=>{
    const active=hasPair(store,CAREER.pairs[index]);
    line.classList.toggle('linked',active);
    put(status,active?'発動 +'+CAREER.synergyPrice+'%':'未発動');
  });
}
const journals=[
  `おにぎりを握る手が、少し震えた。\n最初のお客さんが、もうひとつ、と。
あの笑顔、忘れんとこ。`,
  `小さな食堂に、椅子を並べた。
窓ぎわの一席が、もう誰かの定位置。
明日は花でも飾ろうか。`,
  `今日ものれんの先に人の列。
待ってくれた子に、湯のみを渡した。
「また来るね」が何よりや。`,
  `ふたつの店で、同じだしの香り。
向こうの通りからも笑い声がした。
帰り道が少し長く、楽しくなった。`,
  `「いつもの」が通じるようになった。
台所で顔を見合わせて、にやり。
この街の味になってきたかな。`,
  `旗艦店の灯りが、川に映った。\n最初の屋台の看板も連れてきた。
大きな店でも、ひと皿ずつやね。`,
  `今日はのれんを分ける日。
使い込んだ杓子を、一本渡した。
今度はお客で行くからね。`,
  `二代目の握るおにぎりは少し丸い。
頬ばると、ちょうどいい塩加減。
おかわり、と声が出た。`,
  `全国から届いた便りを広げた。
どの店にも、誰かのいつもの席。
明日も炊きたてを用意しよう。`
];
function showPages(){
  const count=powerLevel();
  if($('pages').childElementCount===count)return;
  $('pages').replaceChildren(...journals.slice(0,count).map((entry,i)=>{
    const page=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('p');
    title.textContent='店主の日記　其の'+(i+1)+'　'+CHAPTERS[i].title;
    body.textContent=entry;page.append(title,body);return page;
  }));
}
const introductions=['朝に強い「一番だし、任せてね」','気配り上手「お茶、おかわりいかが？」','几帳面「小銭はそろえておくね」','目利き「今朝の野菜、ええ色やね」','きれい好き「床までぴかぴかや」'];
let speaker=2;
function conversation(){
  const mood=isNight()?3:Math.floor(state.elapsed/9)%3;
  const key=speaker+'-'+mood;
  if($('regular').dataset.line===key)return;
  $('regular').dataset.line=key;
  $('regular').innerHTML=character(speaker,mood)+'<span>'+cast[speaker]+'「'+voices[speaker]+'」</span>';
}
$('regular').onclick=()=>{speaker=(speaker+1)%4;conversation();};
const tasting=['炊きたてを、ふんわり。','鉄板の端の、おこげが自慢。','玉ねぎがとろけるまで。','最後のひと口まで熱々。','朝いちばんの魚を握ったよ。','じゅわっと、肉汁たっぷり。','小鉢にも海の幸を少しずつ。','商店街のおいしいとこ取り。','今夜はとっておきの器で。'];
function renderWorkers(store,role,roster) {
  const team=store.staff[role];
  roster.parentElement.hidden=!team.n;
  if(team.people?.length!==team.n) Object.assign(team,readTeam(team,role));
  while(roster.children.length>team.n) roster.lastElementChild.remove();
  team.people.forEach((person,slot)=>{
    let line=roster.children[slot];
    if(!line){
      line=document.createElement('div');
      line.innerHTML='<span class="portrait"></span><b></b><span></span><progress></progress><small></small><em></em>';
      roster.append(line);
    }
    const [face,name,skill,bar,xp]=line.children;
    const level=workerLevel(person), next=CAREER.thresholds[level], base=CAREER.thresholds[level-1];
    const title=workerName(store,role,slot);
    line.classList.toggle('rare',person.rare);
    const look=(role+slot)%introductions.length;
    if(face.dataset.look!==String(look)){
      face.dataset.look=look;
      const hair=['#604132','#422f24','#9b5735','#524039','#74563b'][look];
      face.innerHTML=`<svg viewBox="0 0 36 38" aria-hidden="true"><path d="M2 37Q5 20 19 25Q30 23 34 37" fill="#476558"/>
        <path d="M4 21Q0 2 16 2Q34 0 32 21L28 28H7Z" fill="${hair}"/>
        <ellipse cx="18" cy="18" rx="12" ry="11" fill="#f4c493"/>
        <path d="${look%2?'M5 17Q5 -4 28 8Q26 14 18 9Q12 15 5 17':'M5 16Q8 -6 29 11L30 16L22 11L21 15Z'}" fill="${hair}"/>
        <path d="M11 19q2-4 4 0m6 0q2-4 4 0M15 22q3 4 6 0" stroke="#583426" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <path d="M9 22h4m10 0h4" stroke="#dc8765" stroke-width="2"/></svg>`;
    }
    put(line.lastChild,introductions[look]);
    put(name,(person.rare?'★ ':'')+title+' Lv.'+level);
    put(skill,CAREER.skills[person.skill]+' · 速度 +'+workerSpeed(person)+'%');
    bar.max=next?next-base:1;
    bar.value=next?person.xp-base:1;
    bar.setAttribute('aria-label',title+'の経験値');
    put(xp,next?'経験値 '+Math.floor(person.xp-base)+' / '+(next-base):'最高レベル');
  });
}
const staffUI=ROLES.map((r,i)=>{
  const row=createRow($('staff-list'),r.name,'staff-card'), group=buttons(row.node);
  const roster=document.createElement('div');
  const details=document.createElement('details');
  details.innerHTML='<summary>仲間のひとこと・特技・経験値</summary>';
  details.className='roster-fold';
  roster.className='team-roster';details.append(roster);row.node.append(details);
  return {...row,roster,hire:action(group,()=>hire(i),true),speed:action(group,()=>train(i,'speed'),true),quality:action(group,()=>train(i,'quality'),true)};
});
const gradeUI=createRow($('equipment-list'),'店舗改装');
gradeUI.buy=action(gradeUI.node,improve);
const equipUI=EQUIPMENT.map((e,i)=>{
  const row=createRow($('equipment-list'),e.name);row.node.firstChild.textContent=['火','台','冷','席','勘定','看板','緑'][i];return {...row,buy:action(row.node,()=>equip(i),true)};
});
const foodUI=FOOD.map((dish,i)=>{
  const row=createRow($('food-list'),dish.name,'food-card');
  const group=buttons(row.node);row.node.firstChild.replaceChildren(plates[i]);
  plates[i].alt='';
  const note=document.createElement('span');note.className='aside';note.textContent=tasting[i];row.name.after(note);
  const price=document.createElement('b');row.detail.before(price);
  return {...row,price,buy:action(group,()=>buyDish(i)),use:action(group,()=>chooseDish(i))};
});
const stockUI=STOCK.map(([name],i)=>{
  const row=createRow($('stock-list'),name), group=buttons(row.node);
  return {...row,buy:action(group,()=>supply(i)),rank:action(group,()=>rank(i),true)};
});
const branchUI=AREAS.map((area,i)=>{
  const row=createRow($('branch-list'),area.name,'food-card'),group=buttons(row.node);
  return {...row,buy:action(group,()=>openStore(i)),visit:action(group,()=>chooseStore(i)),manager:action(group,()=>hireManager(i))};
});
const prestigeUI=createRow($('prestige'),'暖簾分け','food-card');
prestigeUI.node.firstChild.innerHTML=svg('star');
const prestigeButton=action(buttons(prestigeUI.node),()=>{
  if(deferredReward){deferredReward='';welcome();renderUI();return;}
  const reward=starReward();if(!reward) return;
  $('prestige-summary').textContent='星を '+format(reward)+' 個もらって、屋台から出直そか。お店と仲間（福引の仲間も）、今周の売上は最初に戻るよ。縁起物・飾り・まかない券・目標・章の力・全国展開・累計記録・実績・星はそのまま。星が増えると、元手・料理の値段・店の回転も上がるよ。';
  $('prestige-dialog').showModal();
});
const supplyUI=createRow($('shop-lines'),'食材の搬入');
const enhanceOpen=$('enhance-open'), enhanceRecommend=$('enhance-recommend'), enhanceAll=$('enhance-all');
function buyUpgrade(id,count=1){
  const u=UPGRADES.find(x=>x.id===id);if(!u||featureLevel()<u.chapter)return;
  let bought=0;for(let i=0;i<count;i++){const cost=upgradePrice(u);if(state.money<cost)break;state.money-=cost;state.total=Math.min(LIMIT,state.total+cost);state.upgrades[id]=(state.upgrades[id]||0)+1;bought++;}
  if(bought){vibrate(12);sound('unlock');notify(u.name+'が '+bought+'段階、育ったで');save();renderUI();renderEnhancements();}
}
function upgradeRow(u,parent){
  const row=document.createElement('article');row.className='upgrade-note';
  const level=upgradeLevel(u.id),cost=upgradePrice(u),before=projectedRate(),after=before*(1+(u.id==='quality'?.06:.02));
  row.innerHTML='<strong></strong><small></small><span></span><div class="upgrade-actions"></div>';
  put(row.querySelector('strong'),u.name+' · Lv.'+level);put(row.querySelector('small'),u.desc+' · 次 '+format(cost)+' コイン');put(row.querySelector('span'),'毎秒 '+format(before)+' → '+format(after));
  const actions=row.querySelector('.upgrade-actions');for(const [label,n] of [['×1',1],['×10',10],['買えるだけ',999]]){const b=document.createElement('button');b.className='buy';b.textContent=label;b.disabled=state.money<cost;b.onclick=()=>buyUpgrade(u.id,n);actions.append(b)}parent.append(row);
}
function renderEnhancements(){
  enhanceRecommend.replaceChildren();enhanceAll.replaceChildren();
  const open=UPGRADES.filter(u=>featureLevel()>=u.chapter), picks=open.slice(-3);
  if(!open.length){put(enhanceRecommend,'もう少し店を育てたら、帳面が増えるよ');return}
  picks.forEach(u=>upgradeRow(u,enhanceRecommend));open.forEach(u=>upgradeRow(u,enhanceAll));
  put($('enhance-summary'),'おすすめ '+picks.map(u=>u.name).join('・')+' · 同じ種類は足し算、違う強化は掛け算で効くよ');
}
enhanceOpen.onclick=()=>{renderEnhancements();$('enhance-book').showModal();};
const quickSupply=action(supplyUI.node,()=>{
  const s=selected(), ingredient=lowStock(s)??FOOD[s.menu].ingredient;
  supply(ingredient);
});
const refillNow=$('refill-now');
refillNow.addEventListener('click',()=>quickSupply.node.querySelector('button')?.click());
const shopsUI=createRow($('shop-lines'),'営業の様子');
const recordUI=medals.map(([name,desc],i)=>{
  const row=createRow($('achievements'),name);
  put(row.detail,desc+' · 報酬 '+format(medalReward(i)));
  const status=document.createElement('span');status.className='earned';row.node.append(status);
  return {...row,status};
});
const spots=[[50,32],[151,32],[286,31],[149,76],[275,68],[173,104],[54,66]];
$('marks').innerHTML=spots.map(([x,y])=>`<text x="${x}" y="${y}"></text>`).join('');
function applyFeatureGates(){
  const level=featureLevel();
  document.body.classList.toggle('early-game',level===0);
  document.body.dataset.featureLevel=String(level);
  const tabs={staff:'staff',equipment:'equipment',menu:'menu',city:'city',records:'records'};
  for(const [id,tabName] of Object.entries(tabs)){
    const open=featureOpen(id);
    const button=document.querySelector(`[data-tab="${tabName}"]`);
    if(button)button.hidden=!open;
    const panel=$(tabName);if(panel&&!open)panel.hidden=true;
  }
  const collectionOpen=$('collection-open');
  if(collectionOpen)collectionOpen.hidden=!featureOpen('collection');
  if(enhanceOpen)enhanceOpen.hidden=featureLevel()<4;
  const tabButtons=[...document.querySelectorAll('.tabs button:not([hidden])')];
  document.querySelector('.tabs').style.gridTemplateColumns=`repeat(${Math.max(1,tabButtons.length)},minmax(48px,1fr))`;
  const visibleTab=tabButtons.some(b=>b.dataset.tab===tab);
  if(!visibleTab){tab='shop';$('shop').hidden=false;}
  document.querySelector('.income').hidden=!featureOpen('menu');
  document.querySelector('.power').hidden=!featureOpen('records');
  $('journey').hidden=level===0;
  if(level===0){$('serve').hidden=true;$('shop-lines').hidden=true;$('regular').hidden=true;$('stock-summary').hidden=true;}
  else {$('serve').hidden=false;$('shop-lines').hidden=false;$('regular').hidden=false;$('stock-summary').hidden=false;}
}
function announceFeatures(){
  if(!started)return;
  const level=featureLevel(),seen=state.journey.featureSeen||0;
  if(level>seen){
    state.journey.featureSeen=level;
    const unlocked=Object.entries(FEATURE_UNLOCK).filter(([,n])=>n===level).map(([id])=>FEATURE_LABEL[id]).filter(Boolean);
    if(unlocked.length){
      $('feature-curtain').classList.add('show');
      notify(unlocked[0]);
      setTimeout(()=>$('feature-curtain').classList.remove('show'),1500);
    }
    save();
  }
}
const SMALL_EVENTS=[
  ['ひなたが常連さんにすりすり','肉球印を一つ、帳場に押してくれたよ'],
  ['雨宿りのお客さん','軒下が少しにぎやか。今日はゆっくりでええよ'],
  ['ムギが焼きたてを持ってきた','ハルもお返しに、おにぎりを一つ包んだよ']
];
function maybeEvent(){
  if(featureLevel()<1 || state.pending.money || document.querySelector('dialog[open]:not(#prologue)'))return;
  const slot=Math.floor(state.elapsed/55);
  if(slot<1 || slot===state.journey.eventAt)return;
  state.journey.eventAt=slot;
  const event=SMALL_EVENTS[slot%SMALL_EVENTS.length];
  const box=$('small-event');box.hidden=false;put(box.querySelector('b'),event[0]);put(box.querySelector('span'),event[1]);
  box.querySelector('button').onclick=()=>{state.paws=Math.min(99999,state.paws+(slot%3===0?1:0));box.hidden=true;notify('ひなた「にゃふ」　ありがとう');save();};
}
function renderUI() {
  applyFeatureGates();
  announceFeatures();
  maybeEvent();
  document.body.classList.toggle('light',reducedLoad());
  updateCollectionButton();
  const store=selected(), menu=FOOD[store.menu], cash=state.money;
  const owner=store.tasks.find(t=>t.owner);
  incomeWindow();badges(store,cash);
  if(tab==='equipment')EQUIPMENT.forEach((e,i)=>put($('marks').children[i],e.name+' ×'+store.equipment[i]));
  put($('map-name'),tab==='city'?'ひるまち全域':AREAS[store.id].name);
  const light=dayPart();
  if(document.body.dataset.light!==light)document.body.dataset.light=light;
  put($('clock'),{day:'お昼',dusk:'夕暮れ',night:'夜ふけ'}[light]);
  put($('map-caption'),tab==='city'?state.stores.length+' 店舗が営業中':GRADES[store.grade][0]+' · '+AREAS[store.id].type);
  if(tab==='city') $('map-detail').innerHTML=svg('star')+format(state.stars);
  else put($('map-detail'),menu.name);
  if(tab==='shop'){
    put($('cook-label'),featureLevel()===0?'つくる':'調理する');
    const pending=store.queue.find(t=>t.stage==='order'), candidate=jobTarget(store,0);
    const listed=FOOD[(candidate||pending)?.dish??store.menu];
    const bill=jobTarget(store,2), ready=jobTarget(store,1);
    conversation();
    put($('stock-summary'),STOCK[menu.ingredient][0]+' '+store.stock[menu.ingredient]+' / '+capacity(store));
    put($('cook-label'),featureLevel()===0?'つくる':owner?.role===0?'調理中…':'調理する');
    put($('cook-detail'),owner?.role===0?FOOD[store.queue.find(t=>t.id===owner.id)?.dish||0].name+' · '+Math.max(1,Math.ceil(owner.rem))+'秒':candidate?listed.name+' · 約'+Math.ceil(taskTime(store,0,candidate.dish,true))+'秒':pending&&store.stock[listed.ingredient]<listed.units?'食材の搬入を待つ':'ご注文待ちやね');
    put($('serve-label'),owner?.role===2?'会計中…':bill?'お会計':owner?.role===1?'配膳中…':'料理を運ぶ');
    put($('serve-detail'),owner&&(owner.role===1||owner.role===2)?'いま手が離せへん':bill?'コイン '+format(bill.price):ready?FOOD[ready.dish].name+'が完成':store.queue.some(t=>t.stage==='eat')?'お食事中':'できたら運ぼう');
    $('cook').disabled=!!owner||(!candidate&&featureLevel()>0);
    $('serve').disabled=!!owner||!(bill||ready);
    const refill=lowStock(store)??menu.ingredient;
    put(supplyUI.detail,store.tasks.some(t=>t.role===3)?'トラックで搬入中':STOCK[refill][0]+' · '+store.stock[refill]+' / '+capacity(store)+' · 仕入れ無料');
    buttonState(quickSupply,'仕入れる',!owner&&store.stock[refill]<capacity(store));
    put(shopsUI.detail,'評判 '+rep(store)+' / 99 · '+store.queue.filter(t=>t.stage!=='leave').length+' 組が来店中 · '+format(store.served)+' 食販売');
    put(shopsUI.name,store.manager?'店長が自動運営中':'営業の様子');
    const needsRefill=lowStock(store)!==undefined&&!store.delivery&&!store.tasks.some(t=>t.role===3)&&!roleCapacity(store,3);
    refillNow.hidden=!needsRefill;
    refillNow.onclick=()=>{const ingredient=lowStock(store)??menu.ingredient;supply(ingredient);};
  }
  if(tab==='staff'){
    renderTeamGuide(store);
    staffUI.forEach((row,i)=>{
      const member=store.staff[i], cost=priceUp(ROLES[i].cost*(1+store.id*.36),member.n);
      put(row.detail,member.n?member.n+' 人 · 速度 Lv.'+member.speed+' · 品質 Lv.'+member.quality:ROLES[i].task);
      renderWorkers(store,i,row.roster);
      const unlocked=allowedStaff(store,i);
      buttonState(row.hire,member.n>=TUNING.maxStaff?'満員やね':unlocked?price('迎える',cost):'累計 '+format(ROLES[i].unlock),unlocked&&cash>=cost&&member.n<TUNING.maxStaff,ROLES[i].name+'を迎える '+format(cost));
      for(const [kind,label] of [['speed','速度'],['quality','品質']]){
        const fee=priceUp(ROLES[i].cost*(kind==='quality'?.72:.61)*(1+store.id*.36),member[kind]-1);
        buttonState(row[kind],!member.n?label+' · 募集中':price(label,fee),!!member.n&&cash>=fee);
      }
    });
  }
  if(tab==='equipment'){
    const next=GRADES[store.grade+1], fee=next?Math.ceil(next[1]*(1+store.id*.24)):0;
    put(gradeUI.detail,next?GRADES[store.grade][0]+' → '+next[0]+' · この店の売上 '+format(store.sales)+' / '+format(next[2]):'旗艦店まで改装済み');
    buttonState(gradeUI.buy,next?price('改装',fee):'改装済み',!!next&&cash>=fee&&store.sales>=next[2]);
    equipUI.forEach((row,i)=>{
      const e=EQUIPMENT[i], n=store.equipment[i], cost=priceUp(e.cost*(1+store.id*.3),Math.max(0,n-(i===0?1:0))), open=state.total>=e.unlock;
      put(row.detail,(open?e.desc+' · '+n+' 台':'累計 '+format(e.unlock)+' からやで'));
      buttonState(row.buy,open?price('増設',cost):'準備中',open&&cash>=cost);
    });
  }
  if(tab==='menu'){
    put($('capacity'),'各 '+capacity(store)+' 個まで');
    foodUI.forEach((row,i)=>{
      const f=FOOD[i], owned=state.menu[i], unlocked=state.total>=f.unlock;
      put(row.price,format(salePrice(store,i))+' コイン');
      put(row.detail,'約'+Math.ceil(taskTime(store,0,i,true))+'秒 · '+STOCK[f.ingredient][0]+' ×'+f.units+' · 熟練度 '+masteryLevel(i)+(favorite(store,i)?' · この街で人気':''));
      row.buy.hidden=owned;row.use.hidden=!owned;
      buttonState(row.buy,unlocked?price('追加',f.cost):'累計 '+format(f.unlock),unlocked&&cash>=f.cost);
      buttonState(row.use,store.menu===i?'提供中':'この店で出す',store.menu!==i);
    });
    stockUI.forEach((row,i)=>{
      const n=store.stock[i], r=store.ranks[i], cost=rankPrice(i,r), open=ingredientOpen(i);
      put(row.detail,open?n+' / '+capacity(store)+' 個 · ランク '+r:'お品書きに載せたら仕入れよう');
      buttonState(row.buy,'仕入れ',open&&!owner&&n<capacity(store)&&!store.tasks.some(t=>t.role===3&&t.ingredient===i));
      buttonState(row.rank,price('ランク',cost),open&&cash>=cost);
    });
  }
  if(tab==='city'){
    renderTown();
    renderNetwork();
    branchUI.forEach((row,i)=>{
      const branch=state.stores[i], area=AREAS[i];
      put(row.detail,area.type+' · 人気 '+area.fav.map(j=>FOOD[j].name).join('・')+(branch?' · 売上 '+format(branch.sales):''));
      row.buy.hidden=!!branch;row.visit.hidden=!branch;row.manager.hidden=!branch;
      const open=i===state.stores.length&&state.total>=area.unlock;
      buttonState(row.buy,open?price('開店',area.cost):'累計 '+format(area.unlock),open&&cash>=area.cost);
      buttonState(row.visit,'店を見る',!!branch);
      buttonState(row.manager,branch?.manager?'店長にお任せ':price('店長',managerPrice(i)),!!branch&&!branch.manager&&cash>=managerPrice(i)&&state.total>=2200);
    });
    put(prestigeUI.detail,'星 '+format(state.stars)+' 個 · 初期資金 +'+format(state.stars*TUNING.starCapital)+' · 基本価格 +'+format(state.stars*TUNING.starIncome*100)+'% · 今周回 '+format(state.total)+' / '+format(starGate()));
    const reward=starReward();buttonState(prestigeButton,reward?'暖簾分け · 星 +'+format(reward):'暖簾分けを準備中',!!reward);
  }
  if(tab==='records'){
    put($('achievement-count'),'実績 '+state.medals.length+' / '+medals.length);
    put($('record-summary'),['累計売上　'+format(state.lifetime)+' コイン','販売数　'+format(state.orders)+' 食','最高売上　'+format(state.peak)+' / 秒','暖簾分け　'+format(state.rounds)+' 回'].join('\n'));
    put($('paws'),'ひなたの肉球印　'+state.paws+' 個');
    showPages();
    put($('book'),state.book.length?'日々の売上（入金日）\n'+state.book.slice().reverse().map(([d,v])=>d+'　　 '+format(v)+' コイン').join('\n'):'次の売上から、ここに日付も記しとくね。');
    $('record-summary').className='info-card';
    recordUI.forEach((row,i)=>{const won=state.medals.includes(i);row.node.classList.toggle('locked',!won);put(row.status,won?'花まる':'これから');});
  }
  renderGoal();
  renderGoalTab();
  maybeFestival();
  if($('enhance-book')?.open)renderEnhancements();
}
function showTab(next) {
  if(next===tab && tab!=='shop') next='shop';
  document.body.dataset.page=next;
  const changed=tab!==next;tab=next;
  window.threeSetTab?.(next);
  if(changed){resetMap();visual.clear();coins=[];window.scrollTo(0,0);}
  document.querySelectorAll('.panel').forEach(panel=>{panel.hidden=panel.id!==tab;});
  document.querySelectorAll('.tabs button').forEach(button=>{
    if(button.dataset.tab===tab) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  renderUI();dirty=true;
  if(changed&&!state.quiet&&!state.light) $(next).animate([{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:200});
}
document.querySelectorAll('.tabs button').forEach(button=>button.addEventListener('click',()=>{
  const suggested=button.classList.contains('guide');
  showTab(button.dataset.tab);
  if(suggested) focusGuide();
}));
let sheetTouchY=0;
document.querySelectorAll('.panel:not(#shop)').forEach(panel=>{
  panel.addEventListener('touchstart',e=>{sheetTouchY=e.touches[0].clientY},{passive:true});
  panel.addEventListener('touchend',e=>{if(e.changedTouches[0].clientY-sheetTouchY>58)showTab('shop')},{passive:true});
});
document.addEventListener('pointerdown',event=>{
  if(tab!=='shop' && (event.target===canvas || event.target.classList.contains('map-card'))){
    showTab('shop');
  }
});
document.addEventListener('click',e=>{
  if(e.target.closest('button:not(.buy):not(.control)')) sound('tap');
});
$('cook').addEventListener('click',()=>manualJob(0));
$('serve').addEventListener('click',()=>manualJob(1));

for(const id of ['light','haptic']) $(id).onclick=()=>{
  state[id]=!state[id];settingsUI();resizeMap();save();
};
$('ambience').onclick=()=>{
  state.ambience=!state.ambience;unlockAudio();syncVolume();settingsUI();save();
  if(street)strike('glass',audio.currentTime,.019,1,streetGain);
};
function settingsUI() {
  put($('ambience'),'商店街の音 · '+(state.ambience?'オン':'オフ'));
  put($('light'),'軽量モード · '+(state.light?'オン':'オフ'));
  put($('haptic'),'振動 · '+(state.haptic?'オン':'オフ'));
  put($('effects'),'演出 · '+(state.quiet?'ひかえめ':'ふつう'));
  put($('sound'),'効果音 · '+(state.mute?'オフ':'オン'));
  $('street-volume').value=Math.round(state.streetVolume*100);
  put($('street-value'),$('street-volume').value+'%');
  $('volume').value = Math.round(state.volume * 100);
  put($('volume-value'), $('volume').value + '%');
  put($('save-status'),storageOK?'このブラウザに自動で残しとくね。':'自動保存ができないみたい。書き出して残してね。');
}
$('settings-open').addEventListener('click',()=>{settingsUI();$('settings').showModal();});
$('effects').addEventListener('click',()=>{state.quiet=!state.quiet;document.body.classList.toggle('quiet',state.quiet);save();settingsUI();});
$('sound').addEventListener('click', () => {
  state.mute = !state.mute;
  unlockAudio();
  syncVolume();
  sound('buy');
  save();
  settingsUI();
});
$('street-volume').oninput=e=>{
  state.streetVolume=e.target.valueAsNumber/100;
  put($('street-value'),e.target.value+'%');
  unlockAudio();syncVolume();
};
$('street-volume').onchange=save;
$('volume').addEventListener('input', event => {
  state.volume = event.target.valueAsNumber / 100;
  put($('volume-value'), event.target.value + '%');
  unlockAudio();
  syncVolume();
});
$('volume').addEventListener('change', () => {
  save();
  sound('progress');
});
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
    stop();deferredReward='';clearLottery();state=imported;wall=state.stamp;displayed=state.money;accumulator=0;
    syncVolume(); migrateJourney(); clearGuide(); visual.clear();births.clear();coins=[];particles=[];
    $('settings').close();resume();showTab('shop');notify('続きから始めよか');
  }catch{put($('save-status'),'読み込めなかったよ。書き出したファイルか確かめてね。');}
  e.target.value='';
});
$('prestige-confirm').addEventListener('click',()=>{
  const reward=starReward();if(!reward) return;
  const old=state;
  state=fresh(Math.min(1e9,old.stars+reward));
  for(const key of ['rounds','lifetime','orders','medals','peak','mute','quiet','haptic','light','volume','journey','collection','book','ambience','paws','streetVolume','thanks','townShops','prologueSeen','festival','festivalReady','ticketMilestone','upgrades']) state[key]=old[key];
  clearLottery();state.rounds++;if(powerLevel()>=7) state.stores[0].manager=true;
  displayed=state.money;clearGuide();visual.clear();births.clear();coins=[];particles=[];
  $('prestige-dialog').close();showTab('shop');
  checkAchievements();save();celebrate(null,true);sound('level');notify('またよろしくね · 星 +'+format(reward));
});
function welcome() {
  if(deferredReward)return;
  if(!state.pending.money||document.hidden) return;
  if(document.querySelector('dialog[open]:not(#prologue)')&&!$('welcome').open) return;
  const {money,time,orders,dish}=state.pending;
  const mins=Math.floor(time/60), hours=Math.floor(mins/60);
  const label=hours?hours+' 時間 '+mins%60+' 分':mins?mins+' 分':Math.floor(time)+' 秒';
  put($('away-summary'),label+' の営業で '+format(orders)+' 食、届けたよ。');
  put($('away-coins'),'+'+format(money)+' コイン');
  put($('away-event'),'店番の間は '+FOOD[dish].name+' が人気やったよ。');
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
let mapInView=true, fpsSince=0, frames=0;
const reducedLoad=()=>state.light||slow>42;
if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{mapInView=entry.isIntersecting;}).observe(canvas);
}
const fpsMeter=new URLSearchParams(location.search).get('debug')==='1'?document.createElement('output'):null;
if(fpsMeter){
  fpsMeter.id='fps-meter';document.body.append(fpsMeter);
}
function loop(now) {
  if(fpsMeter){
    frames++;
    if(now-fpsSince>=1000){
      put(fpsMeter,Math.round(frames*1000/(now-fpsSince))+' fps'+(reducedLoad()?' · 軽量':''));
      fpsSince=now;frames=0;
    }
  }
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
  put($('money'),format(displayed));drawPower(now);
  if(mapInView && (tab==='shop'||tab==='city') && !window.threeActive) renderMap(now,Math.max(0,dt));
  else if(coins.length||particles.length||screenFlash){coins=[];particles=[];screenFlash=zoomBurst=0;}
  running=requestAnimationFrame(loop);
}
function stop() {
  if(!started)return;
  if(running){sync();cancelAnimationFrame(running);running=0;}
  save();
}
function resume() {
  if(!started||document.hidden||running) return;
  fpsSince=performance.now();frames=0;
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
function shopfront(){
  const wood='#ab643e',dark='#482e27',light='#ffe7aa',indigo='#184b57';
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const door=side=>`<g class="door ${side}"><path fill="${wood}" d="M0 0H113V188H0Z"/>
    <path fill="#fbe1a6" d="M9 10H104V126H9Z"/>
    <path d="M10 51H104M10 91H104M33 10V126M57 10V126M81 10V126M8 140H103V178H8Z" stroke-width="4" fill="none"/>
    <path d="M${side==='left'?103:10} 111v25" stroke-width="6"/></g>`;
  const lamp=x=>`<g transform="translate(${x} 112)"><path d="M0-50V0"/>
    <path fill="#bf4834" d="M-10-23C-28-17-28 19-10 26H10C27 19 27-18 10-23Z"/>
    <path d="M-13-23H12M-12 26H13" stroke-width="6"/>
    <path d="M-17-13H17M-19 0H19M-17 14H17" opacity=".45"/>
    <ellipse cx="-3" cy="1" rx="11" ry="20" fill="#ffbc65" stroke="none"/><path d="M-8 4Q-2 15 5 5Z" fill="${indigo}" stroke="none"/></g>`;
  return `<svg viewBox="0 0 400 310" aria-label="ひるまちの店先でハルとひなたがお出迎え" role="img">
  <defs><clipPath id="door-frame"><rect x="87" y="67" width="226" height="188"/></clipPath></defs>
  <g stroke="${dark}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path fill="#d88b54" d="M24 60L376 59V257H24Z"/>
    <path fill="#73402b" d="M85 65H315V254H85Z"/>
    <path d="M35 96H76V206H35ZM326 96H364V206H326Z" fill="var(--window)"/>
    <path d="M55 96V206M345 96V206M36 165H76M326 165H364M29 210H78M322 210H375"/>
    <path fill="#d6844a" d="M92 98H309V165H92Z"/>
    <path d="M93 139H308M93 107H308" stroke-width="6"/>
    ${repeat(5,i=>`<path d="M${109+i*38} 122h31q-3 16-16 15t-15-15" fill="${i%2?'#afc2a2':'#fffae9'}"/>`)}
    <path d="M89 194H314V251H89Z" fill="${wood}"/>
    ${repeat(10,i=>`<path d="M${97+23*i} 206v41" stroke-width="1.5"/>`)}
    <path fill="${light}" d="M88 183L314 182V199L88 201Z"/>
    <g id="greeters" stroke="none"></g>
    <g clip-path="url(#door-frame)"><g transform="translate(87 67)">${door('left')}<g transform="translate(113 0)">${door('right')}</g></g></g>
    <path d="M85 62V254M315 62V254" stroke-width="10"/>
    <path fill="#774633" d="M21 57H380V74H21Z"/>
    ${lamp(50)}${lamp(350)}
    <g class="curtain">
      ${repeat(5,i=>`<path fill="${indigo}" d="M${88+45*i} 61h44l-1 ${43+i%2*4}q-20 5-42 0Z"/>
        <path d="M${94+45*i} ${99+i%2*4}h30" stroke="#fff6d4" stroke-width="1.6" stroke-dasharray="3 3"/>`)}
      <path d="M184 84q16-23 32 0M184 86h32q-17 18-32 0" fill="#ffedae" stroke="none"/>
    </g>
    <path d="M13 57L37 13H359L389 58Z" fill="${indigo}"/>
    ${repeat(16,i=>`<path fill="${i%3?'#346467':'#43746d'}" d="M${38+20.3*i} 14l19 -1L${36+i*23.4} 56q-9 14-23 0Z"/>`)}
    <path d="M33 13Q191 8 364 12" stroke-width="8"/>
    <path d="M17 255H381L394 273H6Z" fill="#bd8863"/>
    <path d="M103 269H302L327 288H79Z" fill="#d8ac7a"/>
    <path d="M128 284H270L283 301H117Z" fill="#f2d19a"/>
    ${repeat(2,i=>`<g transform="translate(${i?360:42} 252)"><path d="M-21-21H21L15 10H-14Z" fill="#a94c31"/>${repeat(6,j=>`<ellipse transform="rotate(${j*29-76} 0 -20)" cx="0" cy="-41" rx="9" ry="${23+j%3*4}" fill="${j%2?'#658451':'#a6b66c'}" stroke-width="2"/>`)}</g>`)}
  </g></svg>`;
}
const title=$('title'),choices=$('choices');
const hour=new Date().getHours();
title.dataset.time=hour<6||hour>=19?'night':hour>=16?'dusk':'day';
$('title-version').textContent='v'+APP_VERSION;
$('crest').innerHTML=sunBowl;
$('letters').innerHTML=lettering;
$('facade').innerHTML=shopfront();
$('greeters').innerHTML=[0,1].map(i=>character(i,i?0:1).replace('<svg ',i?'<svg x="216" y="119" ':'<svg x="109" y="97" ').replace('width="200" height="212"',i?'width="77" height="82"':'width="93" height="100"')).join('');
const firstVisit=!hasSave;
const calm=state.light||state.quiet;
title.classList.toggle('calm',calm);
$('begin').textContent=hasSave?'つづきから':'はじめる';
$('restart').hidden=!hasSave;
if(hasSave){
  const date=new Date(state.stamp).toLocaleDateString('ja-JP');
  $('previous').textContent='前回 '+date+'　'+GRADES[selected().grade][0]+' · '+(powerLevel()===CHAPTERS.length?'全国展開':'第'+(1+powerLevel())+'章');
}
let revealed=false,canChoose=false;
function reveal(){
  if(revealed)return;
  revealed=true;
  $('splash').hidden=true;
  $('storefront').hidden=false;
  setTimeout(()=>{title.classList.add('ready');canChoose=true;},calm?1000:1550);
}
setTimeout(reveal,500);
function openChoices(){
  if(!choices.hidden||firstVisit&&!canChoose)return;
  reveal();
  title.classList.add('ready','skipped');
  unlockAudio();
  $('title-tap').hidden=true;
  choices.hidden=false;
  $('begin').focus({preventScroll:true});
}
title.addEventListener('click',openChoices);
$('restart').onclick=()=>$('restart-dialog').showModal();
$('new-game').onclick=()=>{
  const original=state;
  state=fresh();
  for(const key of ['quiet','light','haptic','volume','mute','ambience','streetVolume'])state[key]=original[key];
  $('restart-dialog').close();
  startShop(true);
};
$('begin').onclick=()=>startShop(!hasSave);
function startShop(reset){
  if(started||choices.hidden)return;
  started=true;
  if(reset)wall=state.stamp=Date.now();
  displayed=state.money;
  sound('door');
  title.remove();
  document.querySelector('.app').inert=false;
  document.body.classList.remove('at-title');
  migrateJourney();clearGuide();resizeMap();resume();
  if(!state.prologueSeen){setTimeout(openPrologue,180);}
}
let prologueStep=0;
const prologueLines=['暗い商店街に、天窓の光がひとすじ落ちた。','ソラ「昔みたいに、みんなで食べたいな」','ハル「ほな、屋台に火を入れよか。町の灯りも、少しずつ戻そ」'];
function openPrologue(){if(state.prologueSeen||!started)return;prologueStep=0;put($('prologue-line'),prologueLines[0]);$('prologue').show();}
$('prologue-next').addEventListener('click',()=>{prologueStep++;if(prologueStep>=prologueLines.length){state.prologueSeen=true;save();$('prologue').close();return;}put($('prologue-line'),prologueLines[prologueStep]);});
$('prologue-skip').addEventListener('click',()=>{state.prologueSeen=true;save();$('prologue').close();});
