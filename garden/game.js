'use strict';

const $ = id => document.getElementById(id);
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const V = 1;
const KEY = 'hidamari-garden-v1';
const AWAY_CAP = 8 * 3600;
const MAX_VALUE = 1e120;
const FX = { particles: 105, quietParticles: 36, idle: 24, bounce: .62, evolution: 1.15, dpr: 2 };
const GOODS = [
  ['じょうろ', 8, .6, 0, 'can', '庭に水をまく'],
  ['野花の種', 32, 1.65, 8, 'sprout', 'あたらしい芽が出る'],
  ['花畑', 120, 5, 65, 'flower', '花びらが風に舞う'],
  ['若木', 515, 16, 440, 'tree', '庭に木陰ができる'],
  ['みつばち', 2450, 58, 2250, 'bee', '花のそばを飛び回る'],
  ['小鳥', 13800, 215, 12400, 'bird', '庭の空を羽ばたく'],
  ['水辺', 75000, 720, 67500, 'pond', '池から小川が流れる'],
  ['こもれびの鹿', 450000, 2500, 408000, 'deer', '草原を散歩する'],
  ['星の木', 3150000, 9300, 2775000, 'star', '枝先に星が灯る'],
  ['月の花', 23500000, 36000, 20500000, 'moon', '夜の花が光る'],
  ['空のゆりかご', 165000000, 150000, 145000000, 'cloud', '空に小さな島が浮く'],
  ['星降る丘', 1700000000, 720000, 1500000000, 'spark', '空に星の軌跡を描く']
];
const UP = [
  ['朝露', 'タップ ×2 · 水滴が光る', 60, 25, 'drop'],
  ['花の便り', '生産 ×1.4 · 花びらが増える', 240, 160, 'flower'],
  ['琥珀の羽音', '生産 ×1.6 · 黄金の蜂が訪れる', 3400, 1870, 'bee'],
  ['虹のしらべ', '生産 ×1.8 · 庭に虹が架かる', 62500, 39000, 'rainbow'],
  ['蛍の輪舞', '生産 ×2 · 蛍が増える', 935000, 560000, 'spark'],
  ['月夜のしずく', 'タップ ×4 · 月色の波紋', 14000000, 9600000, 'moon'],
  ['雨のレース', '生産 ×2.4 · やさしい通り雨', 128000000, 95000000, 'rain'],
  ['星界のそよ風', '生産 ×3 · 星の粒子が舞う', 990000000, 690000000, 'star']
];
const SCENES = [
  ['春の昼', 0, 'sun'], ['夏の夕暮れ', 720, 'sun'], ['秋の星空', 18500, 'moon'],
  ['冬のオーロラ', 1600000, 'spark']
];
const EVOLUTIONS = [['最初の芽', 0], ['ひだまりの花', 100], ['大輪の花', 5700], ['光る花', 180000], ['星を宿す花', 48000000]];
const THEMES = [['季節の庭', 0, 'sprout'], ['夜桜', 1, 'flower'], ['雪原', 3, 'spark'], ['海辺', 6, 'pond']];
const RANKS = [0, 1, 3, 6, 10, 18, 30, 48];
const ICONS = {
  sprout:'<path d="M12 21v-9m0 3C5 15 3 11 3 6c5 0 9 2 9 9Zm0-3c0-5 4-8 9-8 0 5-3 8-9 8Z"/>',
  drop:'<path d="M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z"/><path d="M8 15a4 4 0 0 0 3 4"/>',
  can:'<path d="M6 11h11v9H6zm11 1 4-4 2 2-6 7M6 12C0 10 0 18 6 18m1-7 2-4h5l2 4M20 4l-1 2m4-1-1 2"/>',
  flower:'<path d="M12 20v-5m-1 4-4-2"/><path d="M12 6c-4-7-9 0-5 3-6 2-1 8 3 5 1 5 7 3 6-1 6-1 3-8-2-6 0-4-3-4-2-1Z"/><circle cx="12" cy="10" r="1.7"/>',
  tree:'<path d="M12 22v-8m-5 4a5 5 0 0 1-4-7 5 5 0 0 1 4-5 5 5 0 0 1 10 0 5 5 0 0 1 4 5 5 5 0 0 1-4 7Z"/>',
  bee:'<ellipse cx="12" cy="14" rx="7" ry="5"/><path d="M10 10C5 9 4 3 8 3c3 0 4 4 4 7 0-3 2-7 5-7 4 0 3 6-2 7M9 10v8m5-8v8m5-4h3"/>',
  bird:'<path d="M4 15 2 11l6 2c5 0 4-8 9-8 2 0 3 2 3 4l3 1-3 2c-1 7-7 8-12 5Zm8 3v3m3-3v3"/><circle cx="17" cy="8" r=".6"/>',
  pond:'<path d="M2 8c3 0 3 2 5 2s3-2 5-2 3 2 5 2 3-2 5-2M2 14c3 0 3 2 5 2s3-2 5-2 3 2 5 2 3-2 5-2M6 20c3 0 4-2 6-2s3 2 6 2"/>',
  deer:'<path d="M5 19c0-4 3-6 6-6l3-5 5 2c2 1 1 4-1 4h-3l-2 4H8v4m5-4 3 4M14 8l-1-5m2 5 3-4m-4 1-3-1m6 2 3-1"/>',
  star:'<path d="m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/>',
  spark:'<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/><path d="M20 2v5m-2-2.5h4"/>',
  moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/><path d="M17 3v6m-3-3h6"/>',
  cloud:'<path d="M6 18a4 4 0 1 1 1-8 6 6 0 0 1 12 1 3.5 3.5 0 1 1 1 7Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  rainbow:'<path d="M2 19v-3a10 10 0 0 1 20 0v3M6 19v-3a6 6 0 0 1 12 0v3m-8 0v-3a2 2 0 0 1 4 0v3"/>',
  rain:'<path d="M5 14a4 4 0 1 1 1-8 6 6 0 0 1 11 1 3.5 3.5 0 1 1 3 7ZM7 17l-2 4m8-4-2 4m8-4-2 4"/>',
  flag:'<path d="M5 22V3m0 1c5-5 9 4 15 0v11c-6 4-10-5-15 0"/>',
  book:'<path d="M12 21V6C8 3 5 3 2 4v15c4-1 7 0 10 2Zm0 0V6c4-3 7-3 10-2v15c-4-1-7 0-10 2Z"/>',
  chart:'<path d="M3 3v18h19M7 16l4-5 4 2 5-7m-4 0h4v4"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M10 2h4l1 3 3 1 3 1 1 4-2 2v3l-1 3-4 2-3-1-3 1-4-2-1-3v-3l-2-2 1-4 3-1 3-1Z"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0 6 6m0-6-6 6"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
document.querySelectorAll('[data-icon-name]').forEach(el => el.insertAdjacentHTML('afterbegin', icon(el.dataset.iconName)));

function fresh() {
  return { v: V, drops: 0, total: 0, lifetime: 0, taps: 0, seeds: 0, rounds: 0, counts: GOODS.map(() => 0), upgrades: UP.map(() => false), found: [], medals: [], history: [], pending: 0, away: 0, stamp: Date.now(), mute: false, quiet: matchMedia('(prefers-reduced-motion: reduce)').matches, theme: 0 };
}
const bounded = (n, max = MAX_VALUE) => typeof n === 'number' && Number.isFinite(n) ? clamp(n, 0, max) : 0;
const int = (n, max) => Math.floor(bounded(n, max));
function normalize(input) {
  if (!input || input.v !== V || !Array.isArray(input.counts)) throw new Error('Unsupported save');
  const out = fresh();
  for (const key of ['drops', 'total', 'lifetime', 'taps', 'seeds', 'rounds', 'pending', 'away']) out[key] = bounded(input[key], key === 'away' ? AWAY_CAP : MAX_VALUE);
  out.seeds = Math.floor(out.seeds);
  out.rounds = Math.floor(out.rounds);
  out.counts = GOODS.map((_, i) => int(input.counts[i], 180));
  out.upgrades = UP.map((_, i) => input.upgrades?.[i] === true);
  for (const key of ['found', 'medals']) out[key] = Array.isArray(input[key]) ? [...new Set(input[key].slice(0, 200).filter(x => typeof x === 'string' && x.length < 40))] : [];
  out.history = Array.isArray(input.history) ? input.history.slice(-120).filter(Array.isArray).map(row => [bounded(row[0], Date.now()), bounded(row[1]), bounded(row[2])]) : [];
  out.stamp = Math.min(bounded(input.stamp, Date.now()) || Date.now(), Date.now());
  out.theme = int(input.theme, THEMES.length - 1);
  if (out.seeds < THEMES[out.theme][1]) out.theme = 0;
  out.quiet = input.quiet === true;
  out.mute = input.mute === true;
  return out;
}
let state = fresh();
let storageOK = true;
try {
  const raw = localStorage.getItem(KEY);
  if (raw) state = normalize(JSON.parse(raw));
} catch { storageOK = false; }
let tab = 'grow', displayed = state.drops, frameId = 0, lastFrame = 0, lastTick = performance.now();
let wall = state.stamp, uiAt = -Infinity, saveAt = performance.now(), toastTimer, audio, lastTap = 0, combo = 0;
let flash = 0, zoom = 0, celebration = 0, density = 1, slowFrames = 0;
let particles = [], ripples = [], popups = [], births = new Map();
const W = 440, H = 342;
const canvas = $('land');
let ctx = canvas.getContext('2d', { alpha: false });
const buyNodes = [], upgradeNodes = [];
const format = n => {
  if (n < 1000) return n >= 10 || Number.isInteger(n) ? Math.floor(n).toLocaleString('en-US') : n.toFixed(1);
  const unit = Math.min(5, Math.floor(Math.log10(n) / 3));
  return n >= 1e18 ? n.toExponential(1) : (n / 1000 ** unit).toFixed(1) + ['', 'K', 'M', 'B', 'T', 'Qa'][unit];
};
const stage = list => list.reduce((at, row, i) => state.total >= row[1] ? i : at, 0);
const sceneIndex = () => stage(SCENES);
const evolution = () => stage(EVOLUTIONS);
const price = i => Math.ceil(GOODS[i][1] * 1.135 ** state.counts[i]);
const bonus = () => 1 + state.seeds * .20;
const production = () => state.counts.reduce((n, count, i) => n + count * GOODS[i][2], 0) * bonus() *
  [1, 1.4, 1.6, 1.8, 2, 1, 2.4, 3].reduce((n, v, i) => state.upgrades[i] ? n * v : n, 1);
const tapPower = () => ((1 + state.counts[0] * .06) * bonus() + production() * .045) * (state.upgrades[0] ? 2 : 1) * (state.upgrades[5] ? 4 : 1);
const lightThreshold = () => 120000000 * 1.72 ** Math.min(state.rounds, 100);
const lightReward = () => state.total < lightThreshold() ? 0 : Math.max(1, Math.floor(Math.sqrt(state.total / lightThreshold())));
const timestamp = () => Math.max(wall, Date.now());

function save() {
  state.stamp = wall;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    storageOK = true;
  } catch { storageOK = false; }
}
function ping(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}
function tone(type) {
  if (state.mute) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audio ||= new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    const now = audio.currentTime;
    const notes = type === 'tap' ? [440 * 2 ** (combo / 19)] : type === 'buy' ? [523.25, 659.25] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((hz, i) => {
      const start = now + i * .062, osc = audio.createOscillator(), amp = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, start);
      osc.frequency.exponentialRampToValueAtTime(hz * .84, start + .15);
      amp.gain.setValueAtTime(.001, start);
      amp.gain.exponentialRampToValueAtTime(.10, start + .013);
      amp.gain.exponentialRampToValueAtTime(.001, start + .21);
      osc.connect(amp).connect(audio.destination);
      osc.start(start);
      osc.stop(start + .22);
    });
  } catch { /* The garden remains playable if audio is unavailable. */ }
}
const achievements = [
  ...[1, 15, 60, 200, 750].map((n, i) => ['tap' + n, ['はじめの一滴', '水やり日和', '庭のおともだち', '指先の雨', '雨を呼ぶ手'][i], n + ' 回水をあげる', () => state.taps >= n]),
  ...[10, 100, 1000, 10000, 100000, 1000000, 100000000].map((n, i) => ['total' + n, ['小さな収穫', 'しずくの輪', '泉の手紙', 'うるおう庭', '雲の贈り物', '水の記憶', '空いっぱいのしずく'][i], '累計 ' + format(n) + ' しずく', () => state.lifetime >= n]),
  ...[1, 3, 6, 9, 12].map((n, i) => ['variety' + n, ['最初の仲間', '三つの彩り', 'にぎわう庭', '広がる世界', '庭のすべて'][i], '施設を ' + n + ' 種発見', () => state.found.filter(k => /^g\d+$/.test(k)).length >= n]),
  ...[1, 100, 10000].map((n, i) => ['rate' + n, ['静かな湧き水', '絶えない小川', '星の水脈'][i], '毎秒 ' + format(n) + ' しずく', () => production() >= n]),
  ...[1, 3, 6].map((n, i) => ['seed' + n, ['光の種', '雪の静けさ', '潮風の庭'][i], '光の種を ' + n + ' 個集める', () => state.seeds >= n]),
  ['night', 'おやすみの庭', '秋の星空を発見', () => state.found.includes('s2')],
  ['aurora', '空のカーテン', '冬のオーロラを発見', () => state.found.includes('s3')]
];
const discovery = [
  ...GOODS.map(([name,,,, sym], i) => ['g' + i, name, sym]),
  ...SCENES.map(([name,, sym], i) => ['s' + i, name, sym]),
  ...EVOLUTIONS.map(([name], i) => ['e' + i, name, i ? 'flower' : 'sprout']),
  ...UP.map(([name,,,, sym], i) => ['u' + i, name, sym]),
  ...THEMES.slice(1).map(([name,, sym], i) => ['t' + (i + 1), name, sym])
];
function rewardFor(i) { return Math.ceil(3 * 1.58 ** i); }
function observe(animate = true) {
  const existing = new Set(state.found);
  const now = [
    ...state.counts.flatMap((n, i) => n ? ['g' + i] : []),
    ...state.upgrades.flatMap((v, i) => v ? ['u' + i] : []),
    ...SCENES.slice(0, sceneIndex() + 1).map((_, i) => 's' + i),
    ...EVOLUTIONS.slice(0, evolution() + 1).map((_, i) => 'e' + i),
    ...THEMES.flatMap((row, i) => i && state.seeds >= row[1] ? ['t' + i] : [])
  ];
  const discovered = now.filter(key => !existing.has(key));
  state.found.push(...discovered);
  const earned = [];
  achievements.forEach(([key, name,, check], i) => {
    if (state.medals.includes(key) || !check()) return;
    state.medals.push(key);
    const reward = rewardFor(i);
    state.drops = Math.min(MAX_VALUE, state.drops + reward);
    earned.push(name + ' +' + format(reward));
  });
  if (animate && (discovered.some(key => /^[set]/.test(key)) || earned.length)) {
    const names = discovered.filter(key => /^[set]/.test(key)).map(key => discovery.find(row => row[0] === key)[1]);
    if (names.length) { zoom = FX.evolution; celebrate(); }
    if (earned.length && !names.length) burst(220, 180, 18, '#fff2a3');
    ping([...names, ...earned].slice(0, 2).join(' · '));
  }
  return discovered.length || earned.length;
}
function gain(n) {
  if (!(n > 0)) return;
  const before = state.total, oldOrder = Math.floor(Math.log10(Math.max(10, before)));
  state.drops = Math.min(MAX_VALUE, state.drops + n);
  state.total = Math.min(MAX_VALUE, state.total + n);
  state.lifetime = Math.min(MAX_VALUE, state.lifetime + n);
  const order = Math.floor(Math.log10(Math.max(10, state.total)));
  if (order > oldOrder) { flash = .42; if (order >= 3) celebrate(); }
}
function sample(force = false) {
  const now = Date.now();
  if (!force && now - (state.history.at(-1)?.[0] || 0) < 30000) return;
  state.history.push([now, state.lifetime, production()]);
  if (state.history.length > 120) state.history.shift();
}
function advance(now = performance.now()) {
  const current = timestamp();
  const elapsed = Math.max((now - lastTick) / 1000, 0);
  gain(production() * elapsed);
  lastTick = Math.max(now, lastTick);
  wall = current;
}
function buy(i) {
  advance();
  const count = state.counts[i], cost = price(i);
  if (state.total < GOODS[i][3] || count >= 180 || state.drops < cost) return false;
  state.drops -= cost;
  state.counts[i]++;
  births.set(i + ':' + count, performance.now());
  const [x, y] = placement(i, count);
  burst(x, y, 20, '#fff4ba');
  ripples.push({ x, y, age: 0 });
  tone('buy');
  observe();
  sample(true);
  save();
  renderUI();
  return true;
}
function onTap(event) {
  advance();
  const now = performance.now(), amount = tapPower();
  combo = now - lastTap < 370 ? Math.min(14, combo + 1) : 0;
  lastTap = now;
  const rect = canvas.getBoundingClientRect();
  const x = event.detail ? clamp((event.clientX - rect.left) / rect.width * W, 10, W - 10) : 220;
  const y = event.detail ? clamp((event.clientY - rect.top) / rect.height * H, 30, H - 25) : 185;
  gain(amount);
  state.taps++;
  ripples.push({ x, y, age: 0 });
  if (ripples.length > 20) ripples.shift();
  popups.push({ x, y, age: 0, text: '+' + format(amount) });
  if (popups.length > 18) popups.shift();
  burst(x, y, 9, state.upgrades[5] ? '#fff0b0' : '#d4fcf5');
  tone('tap');
  observe();
  save();
  renderUI();
}

const PALETTES = [
  ['#9dd2d2','#fff0bf','#ffedb2','#abcab1','#88b6a3','#729d82','#9ac37a','#5d996d','#d8d881','#926b55'],
  ['#a6a4d5','#ffd2aa','#ffe0a4','#ccabb8','#ad9ab2','#858ea3','#a8b77b','#6d9a73','#e5cb83','#97705c'],
  ['#334266','#8589ab','#fff0cc','#777c9a','#606e91','#4f657e','#708e81','#4b7775','#b8ba8d','#715c6a'],
  ['#2d3f69','#6789a7','#edf6ee','#869eb4','#698ba8','#5a8299','#a9c3bf','#6b9eaa','#d3e5db','#72828f']
];
const VARIANTS = [
  null,
  ['#3d4775','#9d83a9','#ffeddb','#a88bad','#8b7599','#786f91','#b992a5','#807c9a','#edbbcd','#9b6e81'],
  ['#859fca','#f0e7f3','#fff6e3','#c5d7e7','#aec5df','#96b4d1','#d8ecec','#9abcc9','#f4f8ed','#7e9ba8'],
  ['#7ebdd2','#fde9bd','#fff2c9','#a0caca','#73b6bd','#58a2ab','#b9ce8d','#80b4a3','#f4dca2','#ba9c78']
];
const ground = new Path2D('M0 223 Q48 204 97 214 Q147 217 185 202 Q240 180 299 201 Q368 224 440 193 L440 342 L0 342Z');
const nearGround = new Path2D('M0 281 Q75 248 155 271 Q250 292 338 257 Q401 237 440 250 L440 342 L0 342Z');
const pathBed = new Path2D('M0 324 Q75 308 129 301 Q189 290 206 252 Q217 235 254 223 Q284 215 308 217 Q273 219 250 235 Q233 245 228 261 Q214 301 169 322 L137 342 L0 342Z');
const streamBed = new Path2D('M440 201 Q407 223 352 221 Q320 223 332 239 Q352 257 406 262 Q433 273 440 292 L440 330 Q430 298 381 294 Q316 282 305 254 Q288 224 333 216 Q392 218 421 201Z');
const farHills = new Path2D('M0 188 Q44 159 75 151 Q97 145 120 156 Q138 161 152 151 Q175 124 202 126 Q235 127 264 160 Q279 170 301 167 Q343 131 373 131 Q412 130 440 163 V342 H0Z');
const midHills = new Path2D('M0 193 Q40 179 87 179 Q132 181 163 168 Q202 149 236 163 Q276 190 307 183 Q377 158 440 172 V342 H0Z');
const nearHills = new Path2D('M0 204 Q76 183 129 200 Q167 208 205 186 Q240 170 296 193 Q344 212 440 184 V342 H0Z');
const rows = Array.from({length: 88}, (_, i) => [random(i * 6 + 92) * W, 227 + random(i * 6 + 3) * 112, random(i * 6 + 5)]);
const skyDots = Array.from({length: 75}, (_, i) => [random(i * 4 + 10) * W, random(i * 4 + 3) * 197, random(i * 4 + 1)]);
function random(seed) { return ((Math.sin(seed * 127.1 + 37.7) * 43758.5453) % 1 + 1) % 1; }
function oval(x, y, rx, ry, color, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
  ctx.fill();
}
function line(color, width, points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.stroke();
}
function shape(color, path) { ctx.fillStyle = color; ctx.fill(path); }
function star(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y-r);
  ctx.quadraticCurveTo(x+r*.18,y-r*.17,x+r,y);
  ctx.quadraticCurveTo(x+r*.18,y+r*.17,x,y+r);
  ctx.quadraticCurveTo(x-r*.18,y+r*.17,x-r,y);
  ctx.quadraticCurveTo(x-r*.18,y-r*.17,x,y-r);
  ctx.fill();
}
function grass(x, y, size, shade) {
  ctx.strokeStyle = shade;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x-4*size,y); ctx.quadraticCurveTo(x-4*size,y-4*size,x-7*size,y-6*size);
  ctx.moveTo(x,y); ctx.quadraticCurveTo(x-1*size,y-6*size,x+1*size,y-10*size);
  ctx.moveTo(x+3*size,y); ctx.quadraticCurveTo(x+4*size,y-4*size,x+7*size,y-6*size);
  ctx.stroke();
}
function flower(x, y, height, bloom, time, seed, evolved = 0) {
  const sway = Math.sin(time * 1.35 + seed) * height * .07;
  const stem = '#507c58', top = y - height;
  ctx.strokeStyle = stem;
  ctx.lineWidth = Math.max(1.5, height * .055);
  ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x-height*.07,y-height*.56,x+sway,top+3); ctx.stroke();
  oval(x-height*.125,y-height*.31,height*.22,height*.088,'#648f5d',.56);
  oval(x+height*.16,y-height*.48,height*.22,height*.087,'#80a35d',-.58);
  if (!bloom) {
    oval(x+sway-height*.12,top+1,height*.20,height*.085,'#7aa85e',.61);
    oval(x+sway+height*.14,top-4,height*.23,height*.10,'#609b66',-.64);
    return;
  }
  const radius = height * (evolved >= 2 ? .30 : .22);
  const petals = evolved >= 2 ? 9 : 6;
  if (evolved >= 3) {
    const glow = ctx.createRadialGradient(x+sway,top,1,x+sway,top,radius*3.5);
    glow.addColorStop(0,'#fff8ab95'); glow.addColorStop(1,'#fff8ab00');
    oval(x+sway,top,radius*3.5,radius*3.5,glow);
  }
  for (let p=0; p<petals; p++) {
    const angle = p * Math.PI * 2 / petals + time * .12;
    oval(x+sway+Math.cos(angle)*radius*.69,top+Math.sin(angle)*radius*.69,radius*.72,radius*.44,bloom,angle);
  }
  oval(x+sway,top,radius*.48,radius*.48,'#f2c66b');
  oval(x+sway-radius*.09,top-radius*.10,radius*.16,radius*.13,'#fff2b5');
}
function tree(x,y,size,time,seed,starred) {
  const sway = Math.sin(time*.85+seed)*size*.04;
  const pink = state.theme === 1;
  const snow = state.theme === 2;
  const shades = starred ? ['#7c83ad','#a6a0cd','#e2c6df'] : pink ? ['#ad7898','#dc9eb5','#f3c2cf'] :
    snow ? ['#82a8b3','#a9cbd1','#ebf3ee'] : ['#568c78','#78a480','#a1bf83'];
  line('#755e55', size*.095, [[x,y],[x+sway,y-size*.78]]);
  line('#755e55', size*.045, [[x,y-size*.27],[x-size*.23+sway,y-size*.56]]);
  oval(x+sway,y-size*.76,size*.44,size*.35,shades[0]);
  oval(x+sway-size*.22,y-size*.76,size*.27,size*.23,shades[1]);
  oval(x+sway+size*.18,y-size*.88,size*.31,size*.25,shades[1]);
  oval(x+sway-size*.10,y-size*.98,size*.27,size*.19,shades[2]);
  if (starred || pink || snow) {
    for (let j=0;j<4;j++) {
      const sx=x+sway+(random(seed+j*4)-.5)*size*.64, sy=y-size*(.78+random(seed+j*7)*.28);
      star(sx,sy,Math.max(1.4,size*.06)*(1+.2*Math.sin(time*2+j)),starred?'#fff4b2':'#fff4ee');
    }
  }
}
function placement(i, index) {
  const starts = [[153,254],[281,242],[99,272],[325,231],[253,171],[307,123],[353,251],[339,278],[81,232],[275,291],[299,88],[114,97]];
  if (!index) return starts[i];
  const mix = random(index * 41 + i * 653), alt = random(index * 71 + i * 743);
  if ([4,5,10,11].includes(i)) return [37+mix*366, (i === 4 ? 129 : 57)+alt*105];
  return [29+mix*382, 217+alt*85];
}
function drawObject(i,x,y,time,j,scale=1) {
  ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
  const wobble = Math.sin(time*1.8+j);
  if (i===0) {
    oval(0,1,17,5,'#416f4c35');
    oval(-9,-11,9,8,'#628e83');
    oval(-9,-11,6,5,'#acce99');
    line('#699b95',5,[[8,-8],[16,-18],[23,-19]]);
    oval(21,-19,5,3,'#83b3aa',-.45+wobble*.13);
    oval(0,-9,13,10,'#78a8a1');
    oval(-3,-13,8,4,'#a2c7b7');
    oval(1,-18,7,2.6,'#517f79');
    oval(25,-11+wobble*3,1.5,2.6,'#def7ef',.3);
  } else if (i===1 || i===2 || i===9) {
    const colors=['#f5d483','#ffc3cd','#e2c2ec','#ffe9c3','#ee9faf'];
    for(let k=0;k<(i===2?3:1);k++) flower((k-1)*8,0,17+random(j*3+k)*14,i===1 && j%2===0 ? null : i===9?'#efdcff':colors[(j+k)%5],time,j+k,i===9?3:0);
  } else if (i===3 || i===8) {
    tree(0,0,(i===8?61:46)+random(j+3)*22,time,j,i===8);
  } else if (i===4) {
    ctx.translate(Math.sin(time*1.4+j)*15,wobble*8);
    oval(-2,-4,5,3,'#f4f4d5',wobble*.8-1);
    oval(3,-4,5,3,'#fff0d3',wobble*.8+1);
    oval(0,0,6,3.5,state.upgrades[2]?'#f9c34f':'#f1cf78');
    line('#685c4c',1.4,[[-1,-2.5],[-1,2.5]]);
    oval(3.5,-.6,.8,.8,'#514946');
  } else if (i===5) {
    ctx.translate(wobble*19,Math.cos(time*1.1+j)*6);
    oval(-4,1,5,2,'#788eaf',.5);
    oval(1,0,7,4,'#94a8c3');
    oval(6,-2,4,3.5,'#b4c5d5');
    oval(1,-1,5,2.5,'#dce3dc',Math.sin(time*8+j)*.7);
    oval(7,-3,1,1,'#33485a');
    oval(10,-1,2,1,'#e3ad64');
  } else if (i===6) {
    oval(0,4,23,9,'#72adab');
    oval(-3,1,20,6,'#a2d1c5');
    oval(-7+wobble*3,0,9,1,'#e2eadd');
    oval(13,1,5,2,'#638e74');
    oval(13,-1,2.5,2,'#f2bad3');
  } else if (i===7) {
    ctx.translate(Math.sin(time*.52+j)*13,0);
    oval(0,2,16,4,'#416f4c33');
    for(let k=0;k<4;k++) line('#856458',2,[[k*6-10,-9],[k*6-9+wobble*(k%2?2:-2),0]]);
    oval(-1,-12,14,7,'#bf8865');
    oval(10,-18,4,8,'#c09171',.35);
    oval(15,-24,7,4,'#c99a77',.24);
    oval(11,-28,3,5,'#d0a084',-.75);
    oval(16,-27,2,4,'#d0a084',.54);
    oval(17,-25,1,1,'#4d4643');
    for(let k=0;k<3;k++) oval(-8+k*5,-14-k%2*2,1.3,.9,'#f5dfb6');
  } else if (i===10) {
    ctx.translate(0,wobble*6);
    oval(0,3,25,7,'#c7bdd7'); oval(0,0,25,6,'#e8dad9');
    tree(2,-2,19,time,j,true);
    star(-18,8,4,'#fff2c3');
  } else {
    const offset = (time*22+j*37)%62-31;
    line('#f7eace72',2,[[offset-21,-9],[offset,0]]);
    star(offset,0,5,'#fff3bd');
  }
  ctx.restore();
}

const groveLayers = [];
let groveStamp = '';
function prepareGrove(time, style) {
  const activeBirths = [...births].filter(([, born]) => time*1000-born < FX.bounce*1000).map(([key]) => key).join(',');
  const stamp = objectStamp + ':' + style + ':' + activeBirths;
  if (stamp === groveStamp) return;
  groveStamp = stamp;
  const mainContext = ctx;
  for (let layer=0; layer<2; layer++) {
    let surface = groveLayers[layer];
    if (!surface) {
      surface = document.createElement('canvas');
      surface.width = W;
      surface.height = H;
      groveLayers[layer] = surface;
    }
    ctx = surface.getContext('2d');
    ctx.clearRect(0,0,W,H);
    for (const {i,j,x,y,size} of objects) {
      const recent = (time*1000-(births.get(i+':'+j)??-9999))/1000 < FX.bounce;
      if (j<3 || recent || (y>221 ? 1 : 0)!==layer) continue;
      drawObject(i,x,y,0,j,size);
    }
  }
  ctx = mainContext;
}
function drawGrove(layer,time) {
  const sway = Math.sin(time*.96+layer)*1.4;
  ctx.drawImage(groveLayers[layer],sway,Math.sin(time*.73+layer)*.65);
}

let objects = [], objectStamp = '';
function updateObjects() {
  const stamp = state.counts.join(',') + ':' + state.upgrades[2];
  if (stamp === objectStamp) return;
  objectStamp = stamp;
  objects = state.counts.flatMap((count,i) => Array.from({length:count+(i===4 && state.upgrades[2]?3:0)}, (_,j) => {
    let [x,y] = placement(i,j);
    if (j >= 22) {
      const layer = Math.floor(j / 22);
      x = clamp(x + (layer%5-2)*2, 16, W-16);
      y = i===5 || i>=10 ? y : clamp(y-layer*2, 205, H-34);
    }
    return {i,j,x,y,size: j < 22 ? .76+random(i*53+j)*.39 : Math.max(.26,.54-j*.0014)};
  })).sort((a,b) => a.y-b.y);
}
function burst(x,y,count,color) {
  const cap = state.quiet ? FX.quietParticles : FX.particles;
  for (let i=0;i<Math.ceil(count*density*(state.quiet?.45:1));i++) {
    if (particles.length >= cap) particles.shift();
    const angle = Math.random()*Math.PI*2, speed = 30+Math.random()*115;
    particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-30,life:.35+Math.random()*.48,max:.83,color,p:Math.random()});
  }
}
function celebrate() {
  celebration = 1.35;
  flash = .44;
  for (let i=0;i<5;i++) burst(37+i*92,80+i%2*42,15,['#fff2b4','#fbd0df','#e9d3f3'][i%3]);
}
function draw(time, dt) {
  const phase = sceneIndex(), look = VARIANTS[state.theme] || PALETTES[phase];
  const [top,bottom,sun,far,mid,near,grassTop,grassBottom,path,dirt] = look;
  const night = phase>=2 || state.theme===1;
  const pulse = Math.sin(time*.12);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  const sky = ctx.createLinearGradient(0,0,0,235+18*pulse);
  sky.addColorStop(0,top); sky.addColorStop(.94,bottom);
  ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
  if (night || state.counts[8]) {
    for (const [x,y,v] of skyDots.slice(0, night ? 48 : 14)) {
      ctx.globalAlpha = .32 + .35*(1+Math.sin(time*1.15+v*31))/2;
      if(v>.83) star(x,y,2+v,'#fff6d1');
      else oval(x,y,.7+v,.7+v,'#fff8dc');
    }
    ctx.globalAlpha=1;
  }
  const sunY = (phase===1?112:79) + Math.sin(time*.18)*2;
  const glow=ctx.createRadialGradient(327,sunY,1,327,sunY,67);
  glow.addColorStop(0,'#fff7cb80'); glow.addColorStop(1,'#fff7cb00');
  oval(327,sunY,67,67,glow); oval(327,sunY,28,28,sun);
  if(night) oval(337,sunY-8,23,23,top);
  if (phase===3 || state.theme===1) {
    for(let i=0;i<4;i++) {
      ctx.strokeStyle=['#c1e7d640','#a3ebcd44','#c1c6fa37','#f3c1e232'][i];
      ctx.lineWidth=9+i*3; ctx.beginPath(); ctx.moveTo(-5,68+i*8);
      ctx.bezierCurveTo(90,1+9*pulse,196,121+i*8,445,36+i*14+9*pulse); ctx.stroke();
    }
  }
  for(let j=0;j<5;j++) {
    const x=((33+j*101+time*(1.5+j*.2))%(W+130))-62, y=67+(j%3)*21;
    const shade=night?'#dde5ed38':'#fff9e1c7';
    oval(x,y,23,6,shade); oval(x-9,y-3,15,6,shade); oval(x+8,y-5,13,7,shade);
  }
  shape(far,farHills);
  shape(mid,midHills);
  shape(near,nearHills);
  // Rounded distant canopies give the initial clearing a soft edge.
  for(let j=0;j<34;j++) {
    const x=j*14, baseline=211+Math.sin(j*.36)*10, r=7+random(j+18)*9;
    oval(x,baseline-r,r*.7,r*(.85+Math.sin(time*.66+j)*.04),j%3===0?mid:near);
  }
  const field=ctx.createLinearGradient(0,196,0,H);
  field.addColorStop(0,grassTop); field.addColorStop(1,grassBottom);
  shape(field,ground);
  ctx.globalAlpha=.16; shape(look[5],nearGround); ctx.globalAlpha=1;
  ctx.globalAlpha=.67; shape(path,pathBed); ctx.globalAlpha=1;
  if(state.theme===3 || state.counts[6]) {
    const water=ctx.createLinearGradient(0,200,0,H);
    water.addColorStop(0,'#b9e1cf'); water.addColorStop(1,'#68aeb3');
    shape(water,streamBed);
    ctx.save(); ctx.clip(streamBed);
    for(let i=0;i<11;i++) {
      const x=304+(i*31+time*(9+i%3))%153, y=220+i*7;
      oval(x,y,10+random(i)*15,1.2,'#e5f8df98');
    }
    ctx.restore();
  }
  for(const [x,y,v] of rows) {
    if(x>125 && x<283 && y>233 && y<305 && v>.45) continue;
    if(v>.54) grass(x+Math.sin(time+v*82)*.6,y,.35+v*.47,v>.76?'#e5e6a66e':'#4d815957');
    else oval(x,y,1.1+v*2,.7+v*.35,v>.26?'#e7e8ac83':'#4a80604d');
  }
  if (state.upgrades[3] || celebration>.08) {
    ctx.globalAlpha=state.upgrades[3]?.53:Math.min(.76,celebration);
    for(let i=0;i<5;i++) {
      ctx.strokeStyle=['#f4a4ae','#ffd698','#fff3ad','#c6e9bb','#b8d7f0'][i];
      ctx.lineWidth=4; ctx.beginPath(); ctx.ellipse(220,199,134-i*4,108-i*4,0,Math.PI,2*Math.PI); ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  updateObjects();
  const style = state.theme + ':' + state.upgrades[2];
  const dense = objects.length>60;
  if (dense) { prepareGrove(time,style); drawGrove(0,time); }
  const ev=evolution(), bounce=state.quiet?0:Math.sin(Math.PI*zoom/FX.evolution)*.20;
  const mainBloom=[null,'#ffd5d0','#f8babf','#f7d3fa','#fff2c2'][ev];
  function drawCenter() {
    oval(218,228,48+ev*3,12+ev*2,'#437b5f3d');
    oval(218,224,43+ev*3,12+ev,dirt);
    oval(216,222,36+ev*3,8+ev,night?'#a09092':'#b6906b');
    for(let j=0;j<9;j++) oval(185+j*8,225+Math.sin(j*1.9)*3,1.4+random(j),.75,'#e8ca9d95');
    ctx.save(); ctx.translate(218,221); ctx.scale(1+bounce,1+bounce);
    flower(0,0,ev===0?45:50+ev*8,mainBloom,time,2,ev);
    ctx.restore();
  }
  let centerDrawn=false;
  const center = () => { drawCenter(); if(dense) drawGrove(1,time); centerDrawn=true; };
  for(const {i,j,x,y,size} of objects) {
    if(!centerDrawn && y>221) center();
    const age=(time*1000-(births.get(i+':'+j)??-9999))/1000;
    const p=clamp(age/FX.bounce,0,1);
    if (p===1 && births.has(i+':'+j)) births.delete(i+':'+j);
    const sprout=state.quiet?1:1-(1-p)**3*Math.cos(p*11);
    if(!dense || j<3 || p<1) drawObject(i,x,y,time,j,Math.max(.03,sprout*size));
  }
  if(!centerDrawn) center();
  const idle=Math.ceil(Math.min(FX.idle,6+evolution()*3+state.counts[2]+(state.upgrades[4]?9:0))*density*(state.quiet?.5:1));
  for(let j=0;j<idle;j++) {
    const x=(random(j*13+1)*W+time*(j%2?5:2))%W, y=122+(random(j*12+6)*210-time*(j%3+1)*3%210+210)%210;
    ctx.globalAlpha=.27+(1+Math.sin(time*1.8+j))* .27;
    if(j%3===0) star(x,y,2.3+random(j)*1.9,'#fff5ba');
    else oval(x,y,2.3,1.2,state.upgrades[1]||state.theme===1?'#fbd2dd':'#fff4c2',time+j);
  }
  ctx.globalAlpha=1;
  if((state.upgrades[6] || phase>=1) && Math.sin(time*.16)>(state.upgrades[6]?.52:.96)) for(let j=0;j<16*density;j++) {
    const x=random(j*8)*W, y=(j*22+time*101)%H;
    if(phase===3 || state.theme===2) oval(x+Math.sin(time+j)*7,y,1.5,1.5,'#f7faf0b0');
    else line('#e4f6ed7a',1,[[x,y],[x-3,y+8]]);
  }
  for (const r of ripples) {
    r.age+=dt; const p=r.age/.46;
    if(p>=1) continue;
    ctx.globalAlpha=(1-p)*(state.quiet?.35:.8);
    ctx.strokeStyle='#f4fff3'; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(r.x,r.y,5+p*33,4+p*22,0,0,Math.PI*2); ctx.stroke();
  }
  ripples=ripples.filter(r=>r.age<.46);
  for(const item of particles) {
    item.life-=dt; item.x+=item.vx*dt; item.y+=item.vy*dt; item.vy+=100*dt;
    ctx.globalAlpha=clamp(item.life/item.max,0,1);
    if(item.p>.68) star(item.x,item.y,3.8,item.color);
    else oval(item.x,item.y,2.1,3.3,item.color,item.vx*.02);
  }
  particles=particles.filter(p=>p.life>0);
  ctx.textAlign='center'; ctx.font='800 16px system-ui';
  for(const p of popups) {
    p.age+=dt;
    ctx.globalAlpha=clamp(1-p.age/.65,0,1);
    ctx.strokeStyle='#315744'; ctx.lineWidth=3.2;
    ctx.strokeText(p.text,p.x,p.y-12-p.age*41);
    ctx.fillStyle='#fffcee'; ctx.fillText(p.text,p.x,p.y-12-p.age*41);
  }
  popups=popups.filter(p=>p.age<.65);
  ctx.globalAlpha=1;
  if(celebration>.2 && !state.quiet) {
    const x=68+(1.35-celebration)*255, y=39+(1.35-celebration)*79;
    line('#fff9e18a',2,[[x-32,y-11],[x,y]]); star(x,y,6,'#fff7cb');
  }
  if(flash>0) {
    ctx.globalAlpha=flash*(state.quiet?.17:.62);
    ctx.fillStyle='#fffbe9'; ctx.fillRect(0,0,W,H); ctx.globalAlpha=1;
  }
  flash=Math.max(0,flash-dt); zoom=Math.max(0,zoom-dt); celebration=Math.max(0,celebration-dt);
}
function resize() {
  const box = canvas.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, FX.dpr);
  canvas.width = Math.max(1, Math.round(box.width*dpr));
  canvas.height = Math.max(1, Math.round(box.height*dpr));
}

const goals = [
  ['最初のじょうろを置く', 1, () => state.counts[0]],
  ['野花の種をまく', 1, () => state.counts[1]],
  ['ひだまりの花を咲かせる', 100, () => state.total],
  ['花畑を作る', 1, () => state.counts[2]],
  ['若木を植える', 1, () => state.counts[3]],
  ['夏の夕暮れを迎える', 720, () => state.total],
  ['みつばちを迎える', 1, () => state.counts[4]],
  ['大輪の花を咲かせる', EVOLUTIONS[2][1], () => state.total],
  ['小鳥を迎える', 1, () => state.counts[5]],
  ['秋の星空を迎える', SCENES[2][1], () => state.total],
  ['水辺を作る', 1, () => state.counts[6]],
  ['光る花を咲かせる', EVOLUTIONS[3][1], () => state.total],
  ['鹿を迎える', 1, () => state.counts[7]],
  ['オーロラを迎える', SCENES[3][1], () => state.total],
  ['星の木を植える', 1, () => state.counts[8]],
  ['月の花を咲かせる', 1, () => state.counts[9]],
  ['星を宿す花を咲かせる', EVOLUTIONS[4][1], () => state.total],
  ['光の種が実る庭にする', 0, () => state.total],
  ['空のゆりかごを作る', 1, () => state.counts[10]],
  ['星降る丘を作る', 1, () => state.counts[11]]
];
let goalKey;
function renderGoal() {
  const goal = goals.find(([, target, amount]) => amount() < (target || lightThreshold()));
  const index = RANKS.find(n => n > state.seeds);
  const next = goal || (index ? ['光の種を ' + index + ' 個集める', index, () => state.seeds] :
    ['累計 ' + format(10 ** (Math.floor(Math.log10(Math.max(10, state.lifetime))) + 1)) + ' しずく', 10 ** (Math.floor(Math.log10(Math.max(10, state.lifetime))) + 1), () => state.lifetime]);
  const [name, target, amount] = next;
  const max = target || lightThreshold();
  if (goalKey && name !== goalKey && !quietGoal) {
    celebrate();
    const message = '目標達成 · ' + goalKey;
    if (!$('toast').classList.contains('show')) ping(message);
  }
  goalKey = name;
  $('goal-name').textContent = name;
  $('goal-progress').value = clamp(amount()/max, 0, 1);
  $('goal-count').textContent = format(amount()) + ' / ' + format(max);
}
let quietGoal = true;
function holdPurchase(button, action) {
  let timeout, interval, holding = false, pointer;
  const stop = () => { clearTimeout(timeout); clearInterval(interval); };
  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button!==0) return;
    stop(); holding=false; pointer=event.pointerId;
    timeout=setTimeout(() => {
      holding=true;
      action();
      interval=setInterval(action, 125);
    }, 380);
  });
  button.addEventListener('pointerleave', stop);
  button.addEventListener('pointercancel', stop);
  window.addEventListener('pointerup', event => { if(event.pointerId===pointer) stop(); });
  window.addEventListener('blur', stop);
  button.addEventListener('click', event => {
    if (!holding || event.detail===0) action();
    holding=false;
  });
}
function row(target, heading, symbol, desc) {
  const el=document.createElement('article');
  el.className='facility';
  el.innerHTML='<span class="item-icon">'+icon(symbol)+'</span><div class="item-info"><strong></strong><small></small></div>';
  el.querySelector('strong').textContent=heading;
  const info=el.querySelector('small');
  info.textContent=desc;
  target.append(el);
  return {el,info};
}
GOODS.forEach(([name,, rate,, symbol, description],i) => {
  const {el,info}=row($('facilities'),name,symbol,description);
  const button=document.createElement('button');
  button.className='buy'; el.append(button);
  holdPurchase(button,()=>buy(i));
  buyNodes.push({el,info,button,description,rate,name});
});
UP.forEach(([name,desc,, ,symbol],i) => {
  const {el}=row($('upgrade-list'),name,symbol,desc);
  const button=document.createElement('button');
  button.className='buy'; el.append(button);
  button.addEventListener('click',()=>{
    advance();
    const cost=UP[i][2];
    if(state.upgrades[i] || state.drops<cost || state.total<UP[i][3]) return;
    state.drops-=cost; state.upgrades[i]=true;
    tone('milestone'); celebrate(); observe(); sample(true); save(); renderUI(true);
  });
  upgradeNodes.push({el,button,name});
});
$('prestige').innerHTML='<div class="prestige-card"><h3>光の種</h3><p id="light-info"></p><button id="light-button" class="action">光の種をまく</button></div>';
$('light-button').addEventListener('click',()=>{
  const earned=lightReward();
  if(!earned) return;
  $('renew-message').textContent='光の種を '+format(earned)+' 個受け取ります。しずく、施設、アップグレードは最初から。図鑑と記録は引き継ぎ、光の種 1 個につき生産とタップが永続 +20% になります。';
  $('renew').showModal();
});
$('renew-cancel').addEventListener('click',()=>$('renew').close());
$('renew-confirm').addEventListener('click',()=>{
  advance();
  const reward=lightReward();
  if(!reward) { $('renew').close(); return; }
  sample(true);
  state.seeds+=reward; state.rounds++;
  state.drops=0; state.total=0; state.counts.fill(0); state.upgrades.fill(false);
  displayed=0; births.clear(); quietGoal=true;
  const theme=THEMES.findLastIndex(([, required])=>state.seeds>=required);
  state.theme=theme;
  observe(false); sample(true); save();
  $('renew').close(); showPage('grow'); quietGoal=false;
  celebrate(); tone('milestone'); ping('新しい庭 · 光の種 +' + format(reward));
});

function buttonState(button, content, ready, label, disabled=false) {
  if(button.dataset.content!==content) { button.innerHTML=content; button.dataset.content=content; }
  if(button.disabled!==disabled) button.disabled=disabled;
  button.classList.toggle('ready',ready);
  button.setAttribute('aria-label',label);
}
function renderUI(full=false) {
  $('rate').textContent='+'+format(production())+' / 秒';
  $('tap-value').textContent='+'+format(tapPower());
  $('scene-name').textContent=state.theme ? THEMES[state.theme][0] : ['春 · 昼','夏 · 夕暮れ','秋 · 星空','冬 · オーロラ'][sceneIndex()];
  renderGoal();
  if (tab==='grow' || full) {
    const lockedIndex=GOODS.findIndex(row => state.total<row[3]);
    buyNodes.forEach(({el,info,button,description,rate,name},i)=>{
      const unlocked=state.total>=GOODS[i][3], owned=state.counts[i], cost=price(i);
      el.hidden=!unlocked && i>lockedIndex;
      info.textContent=unlocked ? description+' · +'+(rate<1000?rate:format(rate))+'/秒'+(owned?' · '+owned+' 個':'') : '累計 '+format(GOODS[i][3])+' で解放';
      const ready=unlocked && owned<180 && state.drops>=cost;
      buttonState(button, owned>=180?'満開':unlocked?'<span>'+icon('drop')+' '+format(cost)+'</span><small>購入</small>':'解放前',ready,name+'を購入 '+format(cost)+' しずく',!unlocked || owned>=180);
      button.setAttribute('aria-disabled', String(!ready));
    });
  }
  if (tab==='upgrades' || full) {
    const next=UP.findIndex(row=>state.total<row[3]);
    upgradeNodes.forEach(({el,button,name},i)=>{
      const cost=UP[i][2], unlocked=state.total>=UP[i][3], owned=state.upgrades[i];
      el.hidden=!unlocked && i>next;
      const ready=unlocked && !owned && state.drops>=cost;
      buttonState(button,owned?'取得済み':unlocked?format(cost)+' しずく':'累計 '+format(UP[i][3]),ready,name+'を購入',!ready);
    });
    const reward=lightReward();
    $('light-info').textContent='所持 '+format(state.seeds)+' 個 · 永続 +'+format(state.seeds*20)+'% · '+(reward?'光の種 '+format(reward)+' 個を収穫できます':'今の庭で累計 '+format(lightThreshold())+' しずくを育てると解放');
    $('light-button').disabled=!reward;
    $('light-button').classList.toggle('soft-button',!reward);
  }
  if(full || (tab==='collection' && collectionStamp!==state.found.join())) renderCollection();
  if(full || tab==='records') renderRecords();
  if(full) {
    $('mute').innerHTML=icon(state.mute?'mute':'sound');
    $('mute').setAttribute('aria-pressed',String(state.mute));
    $('effects').textContent='演出 · '+(state.quiet?'ひかえめ':'ふつう');
    $('sound').textContent='効果音 · '+(state.mute?'オフ':'オン');
    $('save-status').textContent=storageOK?'このブラウザに自動保存します。':'このブラウザでは自動保存できません。書き出しで保存できます。';
    $('themes').replaceChildren();
    THEMES.forEach(([name,required],i)=>{
      const button=document.createElement('button');
      button.className='soft-button'; button.textContent=name+(required>state.seeds?' · 光の種 '+required+' 個':'');
      button.disabled=required>state.seeds;
      button.setAttribute('aria-pressed',String(i===state.theme));
      button.addEventListener('click',()=>{state.theme=i; celebrate(); save(); renderUI(true);});
      $('themes').append(button);
    });
  }
}
let collectionStamp='', recordStamp='';
function renderCollection() {
  const target=$('collection-list'); target.replaceChildren();
  collectionStamp=state.found.join();
  $('collection-count').textContent=discovery.filter(([key])=>state.found.includes(key)).length+' / '+discovery.length;
  for(const [key,name,symbol] of discovery) {
    const known=state.found.includes(key);
    const tile=document.createElement('div');
    tile.className='collection-card'+(known?'':' unknown');
    tile.innerHTML='<span class="item-icon">'+icon(symbol)+'</span><strong></strong>';
    if(!known) tile.querySelector('svg').style.fill='currentColor';
    tile.querySelector('strong').textContent=known?name:'未発見';
    target.append(tile);
  }
}
function renderRecords() {
  const stamp=[state.history.length,state.history.at(-1)?.join(),state.medals.join(),format(state.lifetime),format(production())].join(':');
  if(recordStamp===stamp) return;
  recordStamp=stamp;
  $('achievement-count').textContent='実績 '+state.medals.length+' / '+achievements.length;
  const timeline=state.history.length>1 ? state.history : [[state.stamp,0,0],[Date.now(),state.lifetime,production()]];
  $('history').innerHTML=[['累計しずく',state.lifetime,1],['毎秒の生産',production(),2]].map(([label,value,index])=>{
    const peak=Math.max(1,...timeline.map(row=>row[index]));
    const first=timeline[0][0], last=timeline.at(-1)[0], span=last-first;
    const points=timeline.map((row,i)=>[8+284*(span?(row[0]-first)/span:i/(timeline.length-1)),62-54*row[index]/peak].join(',')).join(' ');
    return '<article class="history-card"><h3>'+label+' · '+format(value)+'</h3><svg viewBox="0 0 300 70" role="img" aria-label="'+label+'の推移" preserveAspectRatio="none"><path d="M8 62H292M8 35H292M8 8H292" fill="none" stroke="#dce6d7"/><polygon points="8,62 '+points+' 292,62" fill="#e5efdb"/><polyline points="'+points+'" fill="none" stroke="#488064" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></article>';
  }).join('');
  const target=$('achievements'); target.replaceChildren();
  achievements.forEach(([key,name,desc],i)=>{
    const completed=state.medals.includes(key);
    const {el}=row(target,name,completed?'spark':'flag',desc+' · 報酬 '+format(rewardFor(i))+' しずく');
    el.classList.add('achievement');
    el.classList.toggle('locked',!completed);
    const badge=document.createElement('small');
    badge.textContent=completed?'達成':'未達成'; el.append(badge);
  });
}
function showPage(page) {
  const changed = tab !== page;
  tab=page;
  document.querySelectorAll('.panel').forEach(panel=>{panel.hidden=panel.id!==page;});
  document.querySelectorAll('.tabs button').forEach(button=>{
    if(button.dataset.page===page) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  renderUI(true);
  if(changed) window.scrollTo(0,0);
}
document.querySelectorAll('.tabs button').forEach(button=>button.addEventListener('click',()=>showPage(button.dataset.page)));
$('garden').addEventListener('click',onTap);
function toggleSound() {
  state.mute=!state.mute;
  if(!state.mute) tone('buy');
  save(); renderUI(true);
}
$('mute').addEventListener('click',toggleSound);
$('sound').addEventListener('click',toggleSound);
$('effects').addEventListener('click',()=>{state.quiet=!state.quiet; save(); renderUI(true);});
$('export').addEventListener('click',()=>{
  advance(); save();
  const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
  const link=document.createElement('a'); link.href=url; link.download='hidamari-garden.json'; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
$('import').addEventListener('change',async event=>{
  const file=event.target.files[0];
  if(!file) return;
  try {
    if(file.size>200000) throw new Error('File too large');
    const imported=normalize(JSON.parse(await file.text()));
    state=imported; wall=state.stamp; displayed=state.drops; births.clear(); particles=[]; quietGoal=true;
    resume(); quietGoal=false; renderUI(true); ping('保存を読み込みました');
  } catch { ping('この保存ファイルは読み込めませんでした'); }
  event.target.value='';
});

function collectAway() {
  const now=timestamp(), elapsed=clamp((now-wall)/1000,0,AWAY_CAP);
  wall=now; lastTick=performance.now();
  const income=production()*elapsed;
  if(elapsed>=15 && income>=.1) {
    state.pending=Math.min(MAX_VALUE,state.pending+income);
    state.away=Math.min(AWAY_CAP,state.away+elapsed);
  } else gain(income);
  if(state.pending>0 && !document.hidden) {
    const hours=Math.floor(state.away/3600), mins=Math.floor(state.away/60)%60, secs=Math.floor(state.away)%60;
    const duration=(hours?hours+' 時間 ':'')+(mins?mins+' 分':!hours?secs+' 秒':'');
    $('away-time').textContent=duration+' のあいだ、庭がしずくを集めました。';
    $('away-amount').textContent='+'+format(state.pending)+' しずく';
    if(!$('welcome').open && !$('renew').open) $('welcome').showModal();
  }
  save();
}
$('welcome').addEventListener('cancel',event=>event.preventDefault());
$('renew').addEventListener('close',()=>{
  if(state.pending>0 && !$('welcome').open && !document.hidden) $('welcome').showModal();
});
$('claim').addEventListener('click',()=>{
  gain(state.pending); state.pending=0; state.away=0;
  observe(); sample(true); save(); $('welcome').close(); renderUI(true); tone('milestone'); celebrate();
});
function frame(now) {
  if(document.hidden) {frameId=0;return;}
  const dt=lastFrame ? Math.min(.05,(now-lastFrame)/1000) : 1/60;
  if(lastFrame && now-lastFrame>23) slowFrames=Math.min(90,slowFrames+3);
  else slowFrames=Math.max(0,slowFrames-1);
  density=clamp(1-slowFrames/130,.32,1);
  lastFrame=now;
  if(now-uiAt>=125) {
    advance(now);
    const changed=observe();
    sample();
    if(changed || now-saveAt>=4000) {save();saveAt=now;}
    renderUI();
    uiAt=now;
  }
  displayed+=(state.drops-displayed)*Math.min(1,dt*12);
  if(Math.abs(displayed-state.drops)<1) displayed=state.drops;
  const shown=format(displayed);
  if($('balance').textContent!==shown) $('balance').textContent=shown;
  draw(now/1000,dt);
  frameId=requestAnimationFrame(frame);
}
function resume() {
  collectAway(); observe(false); sample();
  lastFrame=0; uiAt=-Infinity;
  if(!frameId && !document.hidden) frameId=requestAnimationFrame(frame);
}
function pause() {
  if(frameId) {
    advance(); cancelAnimationFrame(frameId); frameId=0;
  }
  save();
}
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
new ResizeObserver(resize).observe(canvas);
resize(); resume(); renderUI(true); quietGoal=false;
