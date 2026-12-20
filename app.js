'use strict';
/* תרגול לוח הכפל משפחת שמי – שלב 1: הכול נשמר במכשיר */

const STORE_KEY = 'shemi-kefel-v1';
const AVATARS = ['🚀', '👽', '🤖', '👾', '🛸', '🧑‍🚀', '🪐', '🌟', '☄️', '🌙', '🦄', '🐱', '🐶', '🦊'];
const N_STICKERS = 100;
const STICKER_BASE = 100, STICKER_STEP = 10, STICKER_MAX = 300;
const stickerPrice = p => Math.min(STICKER_MAX, STICKER_BASE + STICKER_STEP * p.stickers.length);
const KNOWN_AT = 3, KNOWN_DAYS = 2;          // נשלטה = 3 תשובות נכונות ומהירות ברצף, בשני ימים שונים לפחות
const INTERVALS = [0, 1, 1, 3, 7, 14, 30, 60]; // קופסאות החזרה המרווחת (בימים)
const COIN_FAST = 2, COIN_SLOW = 1, COIN_RETRY = 1, COIN_FINISH = 10, COIN_MASTER = 10, COIN_TABLE = 50, COIN_RECORD = 20, COIN_RACE = 1;
const STREAK_BONUS = n => n === 3 ? 30 : n === 7 ? 100 : n === 14 ? 250 : (n > 14 && (n - 14) % 7 === 0) ? 100 : 0;
const RACE_MS = 60000;
const ORDER = [1, 2, 10, 5, 3, 4, 9, 6, 7, 8];   // סדר מדורג: קודם הלוחות הקלים
const PRAISE = ['כל הכבוד!', 'מעולה!', 'יש!', 'אלופים!', 'וואו!', 'מדהים!', 'בול!', 'סחתיין!'];
const CHEERS = ['🚀', '⭐', '🌟', '🪐', '👽', '✨', '💫', '🛸'];
const MODE_NAMES = { basic: 'תרגיל רגיל', choice: 'בחירה מבין 4', missing: 'השלמה וחילוק', race: 'מירוץ 60 שניות', groups: 'קבוצות בחלל', place: 'מבחן מיקום' };
const PLACE_FINISH = 30;

const $app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const rand = n => Math.floor(Math.random() * n);
const pick = a => a[rand(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dayStr = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parseDay = d => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd); };
const addDays = (d, n) => { const x = parseDay(d); x.setDate(x.getDate() + n); return dayStr(x); };
const yesterdayStr = () => addDays(dayStr(), -1);
const now = () => (window.performance && performance.now) ? performance.now() : Date.now();

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function cheer() {
  const d = document.createElement('div');
  d.className = 'cheer'; d.textContent = pick(CHEERS);
  document.body.appendChild(d); setTimeout(() => d.remove(), 950);
}

/* ---------- צלילים (נבנים בקוד) ---------- */
let actx = null;
function ac() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }
  catch (e) { return null; }
}
function tone(freqs, dur = 0.12, type = 'sine', vol = 0.18) {
  const a = ac(); if (!a) return;
  let t = a.currentTime;
  freqs.forEach(f => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
    t += dur * 0.8;
  });
}
const soundGood = () => tone([660, 880, 1175]);
const soundBad = () => tone([330, 260], 0.16);
const soundTick = () => tone([990], 0.05, 'square', 0.05);
let noiseBuf = null;
function burst(freq, type, dur, vol, q = 1) {
  const a = ac(); if (!a) return;
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = a.createBufferSource(); src.buffer = noiseBuf;
  const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain(), t = a.currentTime;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(a.destination); src.start(t); src.stop(t + dur + 0.05);
}
const sfxBeep = lvl => tone([520 + lvl * 260, 780 + lvl * 260], 0.07, 'square', 0.08);
const sfxClank = lvl => { burst(2600, 'bandpass', 0.06, 0.45, 3); setTimeout(() => tone([180 + lvl * 60], 0.12, 'triangle', 0.25), 30); };
const sfxWhoosh = () => { burst(900, 'lowpass', 1.2, 0.35); burst(5000, 'highpass', 0.8, 0.2); };
const sfxFanfare = () => setTimeout(() => tone([523, 659, 784, 1047, 1319], 0.16), 120);
const buzz = pat => { try { navigator.vibrate && navigator.vibrate(pat); } catch (e) { /* ignore */ } };

/* ---------- הקראה בעברית ---------- */
const canSpeak = 'speechSynthesis' in window;
const VOICE_KEY = 'shemi-kefel-voice';
let heVoice = null;
const heVoices = () => canSpeak ? speechSynthesis.getVoices().filter(v => /^(he|iw)([-_]|$)/i.test(v.lang)) : [];
function savedVoice() { try { return localStorage.getItem(VOICE_KEY) || ''; } catch (e) { return ''; } }
function pickVoice() {
  if (!canSpeak) return;
  const he = heVoices(), sv = savedVoice();
  heVoice = he.find(v => v.name === sv) || he.find(v => /natural|online|enhanced|premium|משופר|פרימיום/i.test(v.name)) || he[0] || null;
}
function speakHe(text) {
  if (!canSpeak || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'he-IL'; if (heVoice) u.voice = heVoice; u.rate = 0.95;
  speechSynthesis.speak(u);
}
const SHIPS_HE = ['', 'חללית אחת', 'שתי חלליות', 'שלוש חלליות', 'ארבע חלליות', 'חמש חלליות'];
const ALIENS_HE = ['', 'חייזר אחד', 'שני חייזרים', 'שלושה חייזרים', 'ארבעה חייזרים', 'חמישה חייזרים', 'שישה חייזרים', 'שבעה חייזרים', 'שמונה חייזרים', 'תשעה חייזרים', 'עשרה חייזרים'];

/* ---------- עובדות הכפל ---------- */
const key = (a, b) => a <= b ? `${a}x${b}` : `${b}x${a}`;
const unkey = k => k.split('x').map(Number);
const ALL_FACTS = [];
for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) ALL_FACTS.push(key(a, b));

/* ---------- מדבקות חלל (נוצרות בקוד, 100 שונות) ---------- */
function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
const STICKERS = Array.from({ length: N_STICKERS }, (_, i) => 's' + i);
const svgCache = {};
const hsl = (h, s, l, a = 1) => `hsla(${Math.round(h) % 360},${s}%,${l}%,${a})`;
function eyesSvg(n, cy, spread, R) {
  const xs = n === 1 ? [50] : n === 2 ? [50 - spread, 50 + spread] : [50 - spread * 1.4, 50, 50 + spread * 1.4];
  const r = n === 1 ? 11 : n === 2 ? 8 : 6.5;
  const dx = R() * 2 - 1;
  return xs.map((x, j) => {
    const y = n === 3 && j === 1 ? cy - 5 : cy;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + dx * r * .3}" cy="${y + r * .15}" r="${r * .55}" fill="#1b1340"/><circle cx="${x + dx * r * .3 - r * .2}" cy="${y - r * .15}" r="${r * .18}" fill="#fff"/>`;
  }).join('');
}
function alienSvg(i, R) {
  const h = R() * 360, shape = rand3(R);
  const [rx, ry] = shape === 0 ? [30, 30] : shape === 1 ? [24, 33] : [34, 26];
  const cy = 60, top = cy - ry;
  const body = hsl(h, 70, 58), dark = hsl(h, 60, 38), light = hsl(h, 80, 80), accent = hsl(h + 180, 85, 62);
  let s = '';
  const ant = Math.floor(R() * 3), horns = R() < .25;
  if (horns) s += `<path d="M${50 - rx * .55} ${top + 6} L${50 - rx * .75} ${top - 10} L${50 - rx * .25} ${top + 2} Z M${50 + rx * .55} ${top + 6} L${50 + rx * .75} ${top - 10} L${50 + rx * .25} ${top + 2} Z" fill="${accent}"/>`;
  else if (ant) {
    const xs = ant === 1 ? [50] : [42, 58];
    xs.forEach(x => { const tx = x + (x - 50) * .6; s += `<path d="M${x} ${top + 4} Q${tx} ${top - 6} ${tx} ${top - 14}" stroke="${dark}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${tx}" cy="${top - 15}" r="4.5" fill="${accent}"/>`; });
  }
  s += `<ellipse cx="${50 - rx * .5}" cy="${cy + ry - 2}" rx="8" ry="5" fill="${dark}"/><ellipse cx="${50 + rx * .5}" cy="${cy + ry - 2}" rx="8" ry="5" fill="${dark}"/>`;
  if (R() < .5) s += `<ellipse cx="${50 - rx - 3}" cy="${cy + 4}" rx="6" ry="10" fill="${body}" transform="rotate(25 ${50 - rx - 3} ${cy + 4})"/><ellipse cx="${50 + rx + 3}" cy="${cy + 4}" rx="6" ry="10" fill="${body}" transform="rotate(-25 ${50 + rx + 3} ${cy + 4})"/>`;
  s += `<ellipse cx="50" cy="${cy}" rx="${rx}" ry="${ry}" fill="${body}"/>`;
  s += `<ellipse cx="50" cy="${cy + ry * .38}" rx="${rx * .6}" ry="${ry * .45}" fill="${light}" opacity=".55"/>`;
  if (R() < .5) for (let k = 0; k < 3; k++) s += `<circle cx="${50 + (R() * 2 - 1) * rx * .7}" cy="${cy + (R() * 2 - 1) * ry * .5}" r="${2 + R() * 3}" fill="${dark}" opacity=".35"/>`;
  s += eyesSvg(1 + Math.floor(R() * 3), cy - ry * .28, rx * .38, R);
  const my = cy + ry * .25, mt = rand3(R);
  if (mt === 0) s += `<path d="M42 ${my} Q50 ${my + 9} 58 ${my}" stroke="#1b1340" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  else if (mt === 1) s += `<ellipse cx="50" cy="${my + 2}" rx="6" ry="5" fill="#1b1340"/><ellipse cx="50" cy="${my + 4.5}" rx="3.5" ry="2" fill="#ff7aa8"/>`;
  else s += `<path d="M40 ${my} Q50 ${my + 11} 60 ${my} Z" fill="#1b1340"/><rect x="47" y="${my}" width="5" height="4" fill="#fff"/>`;
  if (R() < .5) s += `<circle cx="${50 - rx * .6}" cy="${my - 1}" r="4" fill="#ff8fb8" opacity=".6"/><circle cx="${50 + rx * .6}" cy="${my - 1}" r="4" fill="#ff8fb8" opacity=".6"/>`;
  return s;
}
function rand3(R) { return Math.floor(R() * 3); }
function planetSvg(i, R) {
  const h1 = R() * 360, h2 = h1 + 40 + R() * 100, id = 'pg' + i, cid = 'pc' + i;
  let s = `<defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${hsl(h1, 85, 78)}"/><stop offset="1" stop-color="${hsl(h1, 65, 42)}"/></radialGradient><clipPath id="${cid}"><circle cx="50" cy="52" r="28"/></clipPath></defs>`;
  for (let k = 0; k < 3; k++) s += `<circle cx="${8 + R() * 84}" cy="${6 + R() * 18}" r="${.8 + R()}" fill="#fff"/>`;
  const ring = R() < .55, tilt = -10 - R() * 20;
  const ringCol = hsl(h2, 80, 70);
  if (ring) s += `<path d="M6 52 A44 11 0 0 1 94 52" transform="rotate(${tilt} 50 52)" stroke="${ringCol}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>`;
  s += `<circle cx="50" cy="52" r="28" fill="url(#${id})"/>`;
  if (R() < .5) { s += `<g clip-path="url(#${cid})" opacity=".45">`; for (let k = 0; k < 3; k++) { const y = 30 + k * 14 + R() * 6; s += `<rect x="18" y="${y}" width="64" height="${3 + R() * 5}" fill="${hsl(h2, 70, 60)}"/>`; } s += '</g>'; }
  else for (let k = 0; k < 4; k++) s += `<circle cx="${36 + R() * 28}" cy="${38 + R() * 28}" r="${2 + R() * 4}" fill="${hsl(h1, 55, 35)}" opacity=".45"/>`;
  if (R() < .4) s += `<circle cx="42" cy="50" r="3" fill="#1b1340"/><circle cx="58" cy="50" r="3" fill="#1b1340"/><path d="M44 58 Q50 63 56 58" stroke="#1b1340" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  if (ring) s += `<path d="M6 52 A44 11 0 0 0 94 52" transform="rotate(${tilt} 50 52)" stroke="${ringCol}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  if (R() < .4) s += `<circle cx="84" cy="20" r="7" fill="#d9dbe8"/><circle cx="82" cy="18" r="2" fill="#a9acc2"/>`;
  return s;
}
function shipSvg(i, R) {
  const h = R() * 360;
  if (R() < .5) {
    let s = '';
    if (R() < .45) s += `<polygon points="40,60 60,60 80,97 20,97" fill="${hsl(55, 100, 70, .3)}"/>`;
    s += `<path d="M34 50 A16 16 0 0 1 66 50 Z" fill="${hsl(190, 90, 80, .85)}"/>`;
    if (R() < .6) s += `<circle cx="50" cy="44" r="6" fill="${hsl(110, 70, 55)}"/><circle cx="48" cy="43" r="1.6" fill="#1b1340"/><circle cx="52" cy="43" r="1.6" fill="#1b1340"/>`;
    s += `<ellipse cx="50" cy="55" rx="37" ry="11" fill="${hsl(h, 60, 50)}"/><ellipse cx="50" cy="51.5" rx="35" ry="7" fill="${hsl(h, 70, 72)}"/>`;
    for (let k = 0; k < 5; k++) s += `<circle cx="${26 + k * 12}" cy="57" r="2.8" fill="${k % 2 ? '#ffd166' : '#ff6bcb'}"/>`;
    return s;
  }
  const rot = R() < .5 ? -30 : 0;
  return `<g transform="rotate(${rot} 50 55)">
    <path d="M42 76 Q50 ${98 + R() * 4} 58 76 Z" fill="#ff9f43"/><path d="M45 76 Q50 90 55 76 Z" fill="#ffd166"/>
    <path d="M38 58 L25 80 L39 75 Z M62 58 L75 80 L61 75 Z" fill="${hsl(h, 75, 55)}"/>
    <path d="M50 12 C66 28 66 60 62 76 L38 76 C34 60 34 28 50 12 Z" fill="${hsl(h, 25, 94)}"/>
    <path d="M50 12 C57 19 61 26 63 32 L37 32 C39 26 43 19 50 12 Z" fill="${hsl(h, 75, 55)}"/>
    <circle cx="50" cy="46" r="8" fill="${hsl(195, 90, 70)}" stroke="#59607e" stroke-width="3"/>
    <rect x="46" y="60" width="8" height="10" rx="2" fill="${hsl(h, 75, 55)}"/></g>`;
}
function stickerSvg(id) {
  if (svgCache[id]) return svgCache[id];
  const i = +String(id).slice(1), R = rng(i * 7919 + 101);
  const inner = i < 50 ? alienSvg(i, R) : i < 80 ? planetSvg(i, R) : shipSvg(i, R);
  return (svgCache[id] = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`);
}
const isSticker = a => /^s\d+$/.test(a || '');
const av = (a, cls = '') => `<span class="av ${cls}">${isSticker(a) ? stickerSvg(a) : esc(a)}</span>`;

/* ---------- נתונים ---------- */
function mkProfile(name, avatar, opt = {}) {
  return Object.assign({
    id: uid(), name, avatar, coins: 0, streak: { count: 0, last: null }, stickers: [], stats: {}, log: [],
    tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], groups: false, readHe: false, size: 20, fastSec: 4,
    best: 0, bests: {}, tablesDone: [], challenge: { on: false, settled: null, hist: [] }, wallet: {}, setAt: 0, avAt: 0,
    choiceOne: true, placed: false
  }, opt);
}
function fixProfile(p) {
  if (p.choiceOne == null) p.choiceOne = !p.groups;   // בבחירה מבין 4: מטבע אחד לתשובה, חוץ מהקטנים
  const d = mkProfile(p.name || '', p.avatar || '🚀');
  Object.keys(d).forEach(k => { if (p[k] == null) p[k] = d[k]; });
  p.challenge.hist = p.challenge.hist || [];
  if (!Object.keys(p.wallet).length && p.coins) p.wallet = { [DEV]: { e: p.coins, s: 0 } };   // מעבר מגרסה בלי ארנק
  p.coins = walletTotal(p.wallet);
  return p;
}
// ארנק לפי מכשיר: כל מכשיר סופר רק את מה שהוא הרוויח והוציא, ולכן מיזוג בין מכשירים לא מאבד מטבעות
const walletTotal = w => Object.values(w || {}).reduce((t, x) => t + (x.e || 0) - (x.s || 0), 0);
function addCoins(p, n) {
  if (!n) return;
  const w = p.wallet[DEV] || (p.wallet[DEV] = { e: 0, s: 0 });
  if (n > 0) w.e += n; else w.s += -n;
  p.coins = walletTotal(p.wallet);
}
let data = null;
try { data = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { data = null; }
const DEV = (data && data.dev) || uid();
if (!data || !Array.isArray(data.profiles)) {
  data = {
    profiles: [
      mkProfile('הלל', '👽', { challenge: { on: true, settled: yesterdayStr(), hist: [] } }),
      mkProfile('מיתר', '🚀', { fastSec: 5 }),
      mkProfile('יגל', '🤖', { tables: [2, 5, 10], groups: true, readHe: true, size: 12, fastSec: 8, choiceOne: false })
    ],
    family: { pin: null }
  };
}
data.dev = DEV;
data.profiles.forEach(fixProfile);
data.family = data.family || { pin: null };
if (data.family.pinAt == null) data.family.pinAt = data.family.updatedAt || (data.family.pin ? 1 : 0);
delete data.family.updatedAt;
// 🚀 החללית המשפחתית: יעד ברירת מחדל לשבועיים (goalAt=1 כדי שיעד שנקבע במכשיר אחר תמיד יגבר)
if (!data.family.goal) { data.family.goal = { start: dayStr(), days: 14, target: 3000, prize: 'פרס משפחתי 🎁' }; data.family.goalAt = 1; }
data.other = data.other || {};        // ההתקדמות של אותם ילדים באפליקציית המילים (למצב אתגר משותף)
data.dirty = data.dirty || [];        // ילדים שהשתנו ועוד לא עלו לענן
data.deleted = data.deleted || [];    // ילדים שנמחקו וצריך לעדכן בענן
// השוואה שלא תלויה בסדר המפתחות (מסד הנתונים מסדר מחדש את המפתחות)
const stable = o => Array.isArray(o) ? '[' + o.map(stable).join(',') + ']'
  : (o && typeof o === 'object') ? '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + stable(o[k])).join(',') + '}' : JSON.stringify(o);
const snapOf = p => stable(p);
const snap = {};
data.profiles.forEach(p => { snap[p.id] = snapOf(p); });
function markDirty(id) { if (!data.dirty.includes(id)) data.dirty.push(id); }
function persist() { try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { toast('לא הצלחתי לשמור במכשיר'); } }
function resnap() { Object.keys(snap).forEach(k => delete snap[k]); data.profiles.forEach(p => { snap[p.id] = snapOf(p); }); }
function save() {
  data.profiles.forEach(p => { const sn = snapOf(p); if (snap[p.id] !== sn) { snap[p.id] = sn; markDirty(p.id); } });
  persist();
  if (typeof schedulePush === 'function') schedulePush();
}
persist();
if (canSpeak) { pickVoice(); speechSynthesis.onvoiceschanged = () => { pickVoice(); if (view && view.name === 'parent' && parentUnlocked) render(); }; }

const cur = () => data.profiles.find(p => p.id === view.pid);
const inScope = (p, k) => { const [a, b] = unkey(k); return p.tables.includes(a) || p.tables.includes(b); };
const scope = p => ALL_FACTS.filter(k => inScope(p, k));
function rankOf(p, k) {
  const [a, b] = unkey(k);
  const ra = p.tables.includes(a) ? ORDER.indexOf(a) : 99, rb = p.tables.includes(b) ? ORDER.indexOf(b) : 99;
  return Math.min(ra, rb) * 100 + Math.max(ra === 99 ? ORDER.indexOf(a) : ra, rb === 99 ? ORDER.indexOf(b) : rb);
}
const isMastered = (p, k) => { const st = p.stats[k]; return !!st && st.s >= KNOWN_AT && st.days.length >= KNOWN_DAYS; };
const masteredCount = p => scope(p).filter(k => isMastered(p, k)).length;
const tableFacts = n => Array.from({ length: 10 }, (_, i) => key(n, i + 1));
const tableDone = (p, n) => tableFacts(n).every(k => isMastered(p, k));
const streakNow = p => (p.streak.last === dayStr() || p.streak.last === yesterdayStr()) ? p.streak.count : 0;
function bumpStreak(p) {
  const t = dayStr();
  if (p.streak.last === t) return 0;
  p.streak.count = p.streak.last === yesterdayStr() ? p.streak.count + 1 : 1;
  p.streak.last = t;
  const b = STREAK_BONUS(p.streak.count);
  addCoins(p, b);
  return b;
}
// מעדכן סטטיסטיקה וחזרה מרווחת. מחזיר אם הייתה מהירה ואם העובדה נשלטה עכשיו
function record(p, k, ok, ms) {
  const t = dayStr();
  const st = p.stats[k] || (p.stats[k] = { c: 0, w: 0, s: 0, days: [], box: 0, due: t, ms: [] });
  const was = isMastered(p, k);
  const fast = ok && ms <= p.fastSec * 1000;
  if (ok) {
    st.c++; st.ms = [...st.ms, Math.round(ms)].slice(-5);
    if (fast) {
      st.s++; if (!st.days.includes(t)) st.days = [...st.days, t].slice(-KNOWN_DAYS);
      st.box = Math.min(st.box + 1, INTERVALS.length - 1); st.due = addDays(t, INTERVALS[st.box]);
    } else st.due = addDays(t, 1);    // נכון אבל לאט: לא נספר לשליטה, חוזר מחר
  } else { st.w++; st.s = 0; st.days = []; st.box = 0; st.due = t; }
  st.last = Date.now();
  return { fast, masteredNow: !was && isMastered(p, k) };
}
const avgMs = st => st && st.ms.length ? st.ms.reduce((a, b) => a + b, 0) / st.ms.length : null;

/* ---------- מצב אתגר: קנס על יום בלי תרגול + יום אילוצים ---------- */
const CH_PENALTY = 50, CH_MAX_DAYS = 3;
const HE_DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const weekKey = d => { const x = parseDay(d); x.setDate(x.getDate() - x.getDay()); return dayStr(x); };
const dayLabel = d => { const x = parseDay(d); return `יום ${HE_DAYS[x.getDay()]} (${x.getDate()}.${x.getMonth() + 1})`; };
/* מצב אתגר משותף עם אפליקציית המילים: תרגול באחת מהן מספיק לשתיהן, וקנס או יום אילוצים נספרים פעם אחת */
const OTHER_KEY = 'hillel-words-v1';
let otherCache = { at: 0, map: null };
function otherOf(p) {
  if (!otherCache.map || Date.now() - otherCache.at > 3000) {
    const map = {};
    const add = q => {
      if (!q || !q.name) return;
      const o = map[q.name] || (map[q.name] = { days: new Set(), hist: new Map() });
      (q.log || []).forEach(x => x && x.t && o.days.add(dayStr(new Date(x.t))));
      ((q.challenge || {}).hist || []).forEach(h => { if (h && h.d && !o.hist.has(h.d)) o.hist.set(h.d, h.t); });
    };
    try { const o = JSON.parse(localStorage.getItem(OTHER_KEY)); ((o && o.profiles) || []).forEach(add); } catch (e) { /* ignore */ }
    Object.entries(data.other || {}).forEach(([name, q]) => add({ ...q, name }));
    otherCache = { at: Date.now(), map };
  }
  return otherCache.map[p.name] || { days: new Set(), hist: new Map() };
}
const excuseFree = (p, d) => !p.challenge.hist.some(h => h.t === 'x' && weekKey(h.d) === weekKey(d))
  && ![...otherOf(p).hist].some(([dd, t]) => t === 'x' && weekKey(dd) === weekKey(d));
// ימים שכבר טופלו באפליקציה השנייה נסגרים כאן לבד, בלי קנס נוסף
function autoSettle(p) {
  const ch = p.challenge; if (!ch || !ch.on) return false;
  const oh = otherOf(p).hist; let changed = false;
  pendingMissed(p).forEach(d => {
    const t = oh.get(d); if (!t) return;
    if (t === 'x') { ch.hist.push({ d, t: 'x', via: 'words' }); if (p.streak.last === addDays(d, -1)) p.streak.last = d; }
    else ch.hist.push({ d, t: 'o' });
    changed = true;
  });
  return changed;
}
const BOOT = Date.now();
const challengeReady = () => !sb || !user || otherFresh || Date.now() - BOOT > 8000;
function pendingMissed(p) {
  const ch = p.challenge;
  if (!ch || !ch.on || !ch.settled) return [];
  const y = yesterdayStr();
  const practiced = new Set((p.log || []).map(x => dayStr(new Date(x.t))));
  otherOf(p).days.forEach(d => practiced.add(d));
  const handled = new Set(ch.hist.map(h => h.d));
  const out = [];
  for (let d = addDays(ch.settled, 1); d <= y && out.length < 400; d = addDays(d, 1)) if (!practiced.has(d) && !handled.has(d)) out.push(d);
  return out;
}
function penaltiesInRowBefore(p, d) {
  let n = 0;
  for (let k = addDays(d, -1); ; k = addDays(k, -1)) {
    const h = p.challenge.hist.find(x => x.d === k);
    if (!h || (h.t !== 'p' && h.t !== 'c')) break;
    if (h.t === 'p') n++;
    if (n >= CH_MAX_DAYS) break;
  }
  return n;
}
function settleDay(p, d, useExcuse) {
  const ch = p.challenge;
  if (useExcuse && excuseFree(p, d)) {
    ch.hist.push({ d, t: 'x' });
    if (p.streak.last === addDays(d, -1)) p.streak.last = d;   // הרצף לא נשבר
  } else if (penaltiesInRowBefore(p, d) >= CH_MAX_DAYS) ch.hist.push({ d, t: 'c' });
  else { const amt = Math.min(CH_PENALTY, p.coins); addCoins(p, -amt); ch.hist.push({ d, t: 'p', amt }); }
  if (!ch.settled || d > ch.settled) ch.settled = d;
  if (ch.hist.length > 120) ch.hist = ch.hist.slice(-120);
}
function chWeekSummary(p) {
  const wk = weekKey(dayStr());
  const h = (p.challenge.hist || []).filter(x => weekKey(x.d) === wk);
  return { pen: h.filter(x => x.t === 'p').length, exc: h.filter(x => x.t === 'x').length };
}

/* ---------- ניווט ---------- */
let view = { name: 'profiles' };
let autoNext = null, raceTimer = null;
const BUSY = ['session', 'race', 'hatch', 'profileEdit'];
function go(name, params = {}) {
  clearTimeout(autoNext); if (view.name === 'hatch') stopRoll();
  if (name !== 'race') clearInterval(raceTimer);
  view = { ...params, name }; render(); window.scrollTo(0, 0);
  if (!BUSY.includes(name) && typeof pendingPull !== 'undefined' && pendingPull) pull();
}
function render() { $app.innerHTML = (V[view.name] || V.profiles)(); if (AFTER[view.name]) AFTER[view.name](); }
const topBar = (p, back = 'back') => `
  <div class="topbar">
    <button class="icon" data-act="${back}" aria-label="חזרה">→</button>
    ${view.name === 'home' ? `<button class="who" data-act="pickMe" aria-label="החלפת דמות">${av(p.avatar)} ${esc(p.name)} <small class="mini">🎭</small></button>` : `<span class="who">${av(p.avatar)} ${esc(p.name)}</span>`}
    <span class="coins">🪙 ${p.coins}</span>
  </div>`;

const V = {}, AFTER = {};

/* ---------- 🚀 החללית המשפחתית: כל תשובה נכונה של כל ילד = ליטר דלק ---------- */
const goalEnd = g => addDays(g.start, g.days);
// התרגול באפליקציית המילים נספר גם הוא לחללית (מאותו מכשיר ומהענן, בלי כפילויות)
function wordsLogs(name) {
  const seen = new Map();
  try { const o = JSON.parse(localStorage.getItem(OTHER_KEY)); ((o && o.profiles) || []).filter(q => q.name === name).forEach(q => (q.log || []).forEach(x => x && x.t && seen.set(x.t, x))); } catch (e) { /* ignore */ }
  (((data.other || {})[name] || {}).log || []).forEach(x => { if (x && x.t && !seen.has(x.t)) seen.set(x.t, x); });
  return [...seen.values()];
}
function fuel(g) {
  const s0 = parseDay(g.start).getTime(), e0 = parseDay(goalEnd(g)).getTime(), per = {}, split = {};
  const sumIn = logs => logs.filter(x => x.t >= s0 && x.t < e0).reduce((a, x) => a + (x.first || 0), 0);
  let total = 0;
  data.profiles.forEach(p => { const k = sumIn(p.log), w = sumIn(wordsLogs(p.name)); per[p.id] = k + w; split[p.id] = { k, w }; total += k + w; });
  return { total, per, split };
}
function goalState() {
  const g = data.family.goal; if (!g) return null;
  const f = fuel(g), t = dayStr(), end = goalEnd(g);
  const daysLeft = Math.max(0, Math.round((parseDay(end) - parseDay(t)) / 864e5));
  return { g, f, pct: Math.min(100, Math.round(f.total / g.target * 100)), done: f.total >= g.target, over: t >= end, daysLeft, started: t >= g.start };
}
function goalCard() {
  const st = goalState(); if (!st) return '';
  const { g, f, pct, done, over, daysLeft } = st;
  return `<div class="card goal ${done ? 'full' : ''}">
    <div class="goalhead"><b>🚀 החללית המשפחתית</b><span class="mini">${done ? '' : over ? 'הזמן נגמר' : daysLeft === 1 ? 'יום אחרון!' : `עוד ${daysLeft} ימים`}</span></div>
    <div class="fuelbar"><i style="width:${pct}%"></i><span class="rk" style="right:calc(${pct}% - 14px)">🚀</span></div>
    <b>⛽ ${f.total} / ${g.target} ליטר דלק</b>
    <span class="mini">${done ? `🎉 החללית מלאה! הפרס: <b>${esc(g.prize)}</b>` : over ? `הגעתם ל-${f.total}. ההורים יכולים להתחיל סבב חדש` : `כל תשובה נכונה של כל אחד מכם – בלוח הכפל וגם במילים – היא ליטר דלק. כשהחללית מתמלאת: <b>${esc(g.prize)}</b>`}</span>
  </div>`;
}
function goalMini() {
  const st = goalState(); if (!st || st.over && !st.done) return '';
  const p = cur(), mine = st.f.per[p.id] || 0;
  return `<div class="notice goalmini">🚀 החללית המשפחתית: ⛽ ${st.f.total}/${st.g.target}${st.done ? ' · 🎉 מלאה!' : ''} · אני תרמתי ${mine} ליטר</div>`;
}
function fuelLine(s) {
  const st = goalState(); if (!st || st.over || !s.firstOk && !s.score) return '';
  const n = s.mode === 'race' ? s.score : s.firstOk;
  return n ? `<p>⛽ +${n} ליטר דלק לחללית המשפחתית (${st.f.total}/${st.g.target})</p>` : '';
}
function goalEditor() {
  const st = goalState(), g = data.family.goal || { start: dayStr(), days: 14, target: 600, prize: '' };
  return `<div class="card kid goaledit" style="margin-top:14px">
    <b>🚀 החללית המשפחתית</b>
    ${st ? `<span class="mini">סבב מ-${parseDay(g.start).getDate()}.${parseDay(g.start).getMonth() + 1} ל-${g.days} ימים · ⛽ ${st.f.total}/${g.target}${st.done ? ' · 🎉 הושלם!' : st.over ? ' · הזמן נגמר' : ` · עוד ${st.daysLeft} ימים`}</span>
      <div class="chips">${data.profiles.map(p => `<span class="chip">${av(p.avatar)} ${esc(p.name)} ${st.f.per[p.id] || 0} <small class="mini">(✖️ ${st.f.split[p.id].k} · 🔤 ${st.f.split[p.id].w})</small></span>`).join('')}</div>` : ''}
    <label class="lbl">מה הפרס?</label>
    <input class="inp" id="gPrize" value="${esc(g.prize)}" placeholder="למשל: יציאה לפיצה עם כל המשפחה">
    <div class="vrow" style="margin-top:8px">
      <label class="mini" style="flex:1">כמה ליטר<br><input class="inp" id="gTarget" type="number" inputmode="numeric" min="50" step="50" value="${g.target}"></label>
      <label class="mini" style="flex:1">כמה ימים<br><select class="inp" id="gDays">${[7, 14, 21, 30, 45, 60].map(n => `<option value="${n}" ${g.days === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    </div>
    <p class="hint">הדלק נספר משתי האפליקציות: כל תשובה נכונה בלוח הכפל ובמילים = ליטר. בשבוע של 13–19.12 הקצב במילים לבד היה כ-135 ליטר ביום.</p>
    <div class="row"><button class="btn primary" data-act="saveGoal">💾 שמירה</button><button class="btn ghost" data-act="newGoal">🔄 סבב חדש מהיום</button></div>
  </div>`;
}
AFTER.profiles = () => {
  const st = goalState();
  if (st && st.done && data.goalSeen !== st.g.start + ':' + st.g.target) {
    data.goalSeen = st.g.start + ':' + st.g.target; persist();
    sfxFanfare(); toast(`🎉 החללית המשפחתית מלאה! הפרס: ${st.g.prize}`);
    const box = document.querySelector('.goal');
    if (box) for (let i = 0; i < 40; i++) { const c = document.createElement('span'); c.className = 'confetti'; c.style.cssText = `left:${rand(100)}%;background:${pick(['#ff6bcb', '#4de3ff', '#ffd166', '#5cf2b0'])};--x:${rand(160) - 80}px;--r:${rand(720)}deg;animation-delay:${rand(300)}ms;animation-duration:${1400 + rand(1000)}ms;position:fixed;top:0`; document.body.appendChild(c); setTimeout(() => c.remove(), 3000); }
  }
};

V.profiles = () => `
  <header class="top">
    <h1>לוח הכפל <span class="rocket">🚀</span></h1>
    <p class="sub">משפחת שמי · מי מתרגל היום?</p>
  </header>
  <div class="grid profiles">
    ${data.profiles.map(p => `
      <button class="card" data-act="openProfile" data-id="${p.id}">
        <span class="avatar big">${av(p.avatar)}</span>
        <span class="pname">${esc(p.name)}</span>
        <span class="mini">🪙 ${p.coins} · 🔥 ${streakNow(p)} · ⭐ ${masteredCount(p)}/${scope(p).length}</span>
      </button>`).join('')}
  </div>
  ${goalCard()}
  <div class="row center"><button class="btn ghost" data-act="parent">👨‍👩‍👧 מסך הורה</button></div>
  <div class="row center"><button class="syncbadge ${syncState}" data-act="account">${syncLabel()}</button></div>`;

function challengeNotice(p) {
  if (!p.challenge || !p.challenge.on) return '';
  const t = dayStr();
  const here = p.streak.last === t && !p.challenge.hist.some(h => h.d === t), there = otherOf(p).days.has(t);
  const done = here || there;
  const ex = excuseFree(p, t) ? '🛟 יום אילוצים זמין השבוע' : '🛟 יום האילוצים של השבוע נוצל';
  return done
    ? `<div class="notice good">🔥 מצב אתגר: תרגלת היום${!here ? ' באפליקציית המילים' : ''} ✅ · ${ex}<br><span class="mini">מצב האתגר משותף לשתי האפליקציות: תרגול באחת מהן מספיק</span></div>`
    : `<div class="notice">🔥 מצב אתגר: היום עוד לא תרגלת – אם לא, יירדו ${CH_PENALTY} 🪙<br><span class="mini">${ex}</span></div>`;
}

V.home = () => {
  const p = cur(), sc = scope(p);
  return `
  ${topBar(p)}
  <div class="stats">
    <div class="stat"><b>🪙 ${p.coins}</b><span>מטבעות</span></div>
    <div class="stat"><b>🔥 ${streakNow(p)}</b><span>ימים ברצף</span></div>
    <div class="stat"><b>⭐ ${masteredCount(p)}/${sc.length}</b><span>תרגילים שכבשתי</span></div>
  </div>
  ${challengeNotice(p)}
  ${!p.placed && placeLeft(p).length >= 10 ? `<button class="card placecard" data-act="startPlace"><span style="font-size:34px">🧭</span><b>מבחן מיקום</b><span class="mini">עונים מהר על הלוח, ומה שכבר יודעים נדלק מיד ⭐ ומדלגים עליו · ${placeLeft(p).length} תרגילים · +${PLACE_FINISH} 🪙 בסיום</span></button>` : ''}
  ${goalMini()}
  <h2>מה מתרגלים?</h2>
  <div class="modes">
    ${p.groups ? '<button class="mode m5 wide" data-act="start" data-mode="groups"><span>🛸</span><b>קבוצות בחלל</b><small>סופרים חייזרים בחלליות</small></button>' : ''}
    <button class="mode m1" data-act="start" data-mode="basic"><span>✖️</span><b>תרגיל רגיל</b><small>מקלידים את התשובה</small></button>
    <button class="mode m2" data-act="start" data-mode="choice"><span>🎯</span><b>בחירה מבין 4</b><small>בוחרים את התשובה</small></button>
    <button class="mode m3" data-act="start" data-mode="missing"><span>❓</span><b>השלמה וחילוק</b><small>מה המספר החסר?</small></button>
    <button class="mode m4" data-act="raceIntro"><span>⏱️</span><b>מירוץ 60 שניות</b><small>מעורב או לוח אחד 🔥</small></button>
  </div>
  <div class="grid two">
    <button class="card feature" data-act="board">🌌<b>הלוח שלי</b><span class="mini">⭐ ${masteredCount(p)}/${sc.length}</span></button>
    <button class="card feature" data-act="stickers">🎁<b>אלבום המדבקות</b><span class="mini">${p.stickers.length}/${N_STICKERS}</span></button>
  </div>`;
};
AFTER.home = () => {
  const p = cur(); if (!p) return;
  if (autoSettle(p)) save();
  if (challengeReady() && pendingMissed(p).length) go('settle', { pid: view.pid });
};

V.settle = () => {
  const p = cur(), days = pendingMissed(p);
  if (!days.length) return '';
  const d = days[0], capped = penaltiesInRowBefore(p, d) >= CH_MAX_DAYS, free = excuseFree(p, d);
  return `
  ${topBar(p)}
  <div class="qcard">
    <div class="bigemoji">🔥</div>
    <p class="prompt" style="color:var(--ink)">לא היה תרגול ב${dayLabel(d)}</p>
    ${capped ? `<p>כבר ירדו ${CH_MAX_DAYS} ימים ברצף, אז על היום הזה לא יורדות מטבעות. מתחילים מחדש! 💪</p>
      <button class="btn primary wide" data-act="settle" data-x="0">המשך</button>`
    : free ? `<p>מה קרה?</p>
      <button class="btn primary wide" data-act="settle" data-x="1">🛟 היה לי אילוץ (יום האילוצים של השבוע)</button>
      <button class="btn wide" data-act="settle" data-x="0">קיבלתי, ירדו לי ${CH_PENALTY} 🪙</button>`
    : `<p>יום האילוצים של אותו שבוע כבר נוצל, אז יורדים ${CH_PENALTY} 🪙.</p>
      <button class="btn primary wide" data-act="settle" data-x="0">הבנתי</button>`}
    ${days.length > 1 ? `<p class="mini">עוד ${days.length - 1} ${days.length - 1 === 1 ? 'יום' : 'ימים'} לבדוק אחרי זה</p>` : ''}
  </div>`;
};
AFTER.settle = () => { const p = cur(); if (autoSettle(p)) save(); if (!pendingMissed(p).length) go('home', { pid: view.pid }); };

V.avatarPick = () => {
  const p = cur(), opts = [...AVATARS, ...p.stickers];
  return `
  ${topBar(p)}
  <h2>🎭 בוחרים דמות</h2>
  <p class="mini">אפשר לבחור דמות מהרשימה או כל מדבקה שאספת באלבום.</p>
  <div class="album">${opts.map(a => `<button class="${a === p.avatar ? 'me' : ''}" data-act="useAvatar" data-a="${a}" style="font-size:28px">${isSticker(a) ? stickerSvg(a) : a}</button>`).join('')}</div>
  <button class="btn wide" data-act="stickers" style="margin-top:16px">🎁 לאלבום המדבקות</button>`;
};

/* ---------- בניית סשן ---------- */
function groupsOk(k) { const [a, b] = unkey(k); return a <= 5 && a * b <= 50; }
function composeSession(p, mode) {
  const t = dayStr();
  let pool = scope(p);
  if (mode === 'groups') pool = pool.filter(groupsOk);
  if (!pool.length) return [];
  const size = Math.min(p.size, Math.max(pool.length, 6));
  const seen = pool.filter(k => p.stats[k]), fresh = pool.filter(k => !p.stats[k]).sort((x, y) => rankOf(p, x) - rankOf(p, y));
  const due = seen.filter(k => p.stats[k].due <= t).sort((x, y) => p.stats[x].box - p.stats[y].box || (p.stats[x].due < p.stats[y].due ? -1 : 1));
  let nNew = Math.min(fresh.length, Math.ceil(size * 0.4));
  let nDue = Math.min(due.length, size - nNew);
  if (nDue + nNew < size) nNew = Math.min(fresh.length, size - nDue);
  let out = [...due.slice(0, nDue), ...fresh.slice(0, nNew)];
  if (out.length < size) {
    const extra = seen.filter(k => !out.includes(k))
      .sort((x, y) => (isMastered(p, x) - isMastered(p, y)) || (p.stats[x].box - p.stats[y].box) || (Math.random() - .5));
    out = out.concat(extra.slice(0, size - out.length));
  }
  while (out.length < size) out.push(pick(pool));     // מאגר קטן: עובדות חוזרות
  return shuffle(out).map(k => ({ k, retry: false }));
}
function makeOptions(ans, a, b) {
  const set = new Set([ans]);
  const cands = shuffle([a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b, ans + 10, ans - 10, a + b, ans + 1, ans - 1, ans + 2]).filter(x => x > 0 && x !== ans);
  for (const c of cands) { if (set.size >= 4) break; set.add(c); }
  while (set.size < 4) set.add(ans + set.size * 3);
  return shuffle([...set]);
}
function buildQ(mode, item) {
  let [a, b] = unkey(item.k);
  if (Math.random() < .5) [a, b] = [b, a];
  const c = a * b;
  if (mode === 'groups') {
    let g = Math.min(a, b), n = Math.max(a, b);
    if (n <= 5 && Math.random() < .5) [g, n] = [n, g];
    return { kind: 'groups', g, n, ans: g * n, options: makeOptions(g * n, g, n), typed: '' };
  }
  if (mode === 'missing') {
    const v = pick(['l', 'r', 'd', 'd']);
    if (v === 'd') return { kind: 'pad', parts: [c, '÷', a, '=', '?'], ans: b, typed: '', say: `${c} לחלק ל-${a}`, x: a, y: b };
    if (v === 'l') return { kind: 'pad', parts: ['?', '×', b, '=', c], ans: a, typed: '', say: `כמה כפול ${b} שווה ${c}?`, x: a, y: b };
    return { kind: 'pad', parts: [a, '×', '?', '=', c], ans: b, typed: '', say: `${a} כפול כמה שווה ${c}?`, x: a, y: b };
  }
  const q = { parts: [a, '×', b, '=', '?'], ans: c, typed: '', say: `${a} כפול ${b}`, x: a, y: b };
  if (mode === 'choice') return { ...q, kind: 'choice', options: makeOptions(c, a, b) };
  return { ...q, kind: 'pad' };
}
// טריק קצר אחרי טעות
function tipFor(a, b) {
  const pref = [1, 10, 2, 5, 9, 4, 3, 6, 8, 7];
  const f = pref.find(x => x === a || x === b), n = f === a ? b : a, r = a * b;
  const M = t => `<span class="m">${t}</span>`;           // חישוב משמאל לימין, בלי לשבור שורה
  const E = t => `<span class="m">${t} = <b>${r}</b></span>`;
  const chain = xs => `<span class="chain">${xs.map((x, i) => i === xs.length - 1 ? `<b>${x}</b>` : x).join(' ← ')}</span>`;
  if (f === 1) return `כל מספר כפול 1 נשאר אותו מספר:<br>${E(`${n} × 1`)}`;
  if (f === 10) return `כפול 10 – מוסיפים 0 בסוף:<br>${E(`${n} × 10`)}`;
  if (f === 2) return `כפול 2 זה פעמיים אותו מספר:<br>${E(`${n} + ${n}`)}`;
  if (f === 5) return `כפול 5 זה חצי מכפול 10:<br>${M(`${n} × 10 = ${n * 10}`)}, והחצי זה <b>${r}</b>`;
  if (f === 9) return `כפול 9 זה כפול 10 פחות פעם אחת:<br>${E(`${n * 10} − ${n}`)}`;
  if (f === 4) return `כפול 4 זה להכפיל פעמיים:<br>${chain([n, n * 2, r])}`;
  if (f === 3) return `כפול 3 זה כפול 2 ועוד פעם אחת:<br>${E(`${n * 2} + ${n}`)}`;
  if (f === 6) return `כפול 6 זה כפול 5 ועוד פעם אחת:<br>${E(`${n * 5} + ${n}`)}`;
  if (f === 8) return `כפול 8 זה להכפיל 3 פעמים:<br>${chain([n, n * 2, n * 4, r])}`;
  return `${M(`7 × ${n}`)} זה ${M(`5 × ${n}`)} ועוד ${M(`2 × ${n}`)}:<br>${E(`${5 * n} + ${2 * n}`)}`;
}

function startSession(mode) {
  const p = cur(), queue = composeSession(p, mode);
  if (!queue.length) return toast('אין תרגילים מתאימים – בודקים במסך ההורה אילו לוחות פתוחים');
  const s = { mode, queue, idx: 0, total: queue.length, firstOk: 0, coins: 0, wrong: [], mastered: 0, tables: [], answered: false, ok: null, spoken: -1 };
  s.q = buildQ(mode, queue[0]);
  go('session', { pid: view.pid, s });
}
function checkTables(p, s) {
  p.tables.forEach(n => {
    if (!p.tablesDone.includes(n) && tableDone(p, n)) { p.tablesDone.push(n); addCoins(p, COIN_TABLE); s.coins += COIN_TABLE; s.tables.push(n); }
  });
}
/* 🧭 מבחן מיקום: עוברים פעם אחת על התרגילים שעוד לא תורגלו. מה שעונים נכון ומהר נדלק מיד */
const placeLeft = p => scope(p).filter(k => !p.stats[k]);
function startPlace() {
  const p = cur();
  const queue = placeLeft(p).sort((x, y) => rankOf(p, x) - rankOf(p, y)).map(k => ({ k, retry: false }));
  if (!queue.length) return toast('אין תרגילים חדשים למבחן');
  const s = { mode: 'place', queue, idx: 0, total: queue.length, firstOk: 0, coins: 0, wrong: [], mastered: 0, tables: [], answered: false, ok: null, spoken: -1 };
  s.q = buildQ('basic', queue[0]);
  go('session', { pid: view.pid, s });
}
function placeAnswer(ok) {
  const s = view.s, p = cur(), item = s.queue[s.idx];
  if (s.answered) return;
  s.answered = true; s.ok = ok;
  const ms = now() - s.t0, fast = ok && ms <= p.fastSec * 1000, t = dayStr();
  if (fast) { p.stats[item.k] = { c: 1, w: 0, s: KNOWN_AT, days: ['placement', t], box: 3, due: addDays(t, INTERVALS[3]), ms: [Math.round(ms)], last: Date.now() }; s.firstOk++; }
  else { record(p, item.k, ok, ms); if (!ok && !s.wrong.includes(item.k)) s.wrong.push(item.k); }
  s.fast = fast;
  p.tables.forEach(n => { if (!p.tablesDone.includes(n) && tableDone(p, n)) p.tablesDone.push(n); });   // לוח שהושלם במבחן – בלי בונוס
  if (ok) tone([880], 0.06); else soundBad();
  save(); render();
  autoNext = setTimeout(() => { if (view.name === 'session' && view.s === s && s.answered) nextQ(); }, fast ? 450 : ok ? 900 : 1600);
}
function answer(ok) {
  const s = view.s, p = cur(), item = s.queue[s.idx];
  if (s.mode === 'place') return placeAnswer(ok);
  if (s.answered) return;
  s.answered = true; s.ok = ok;
  const ms = now() - s.t0;
  const r = record(p, item.k, ok, ms);
  s.gain = 0; s.learnedNow = false; s.fast = r.fast;
  if (ok) {
    s.gain = item.retry ? COIN_RETRY : r.fast ? COIN_FAST : COIN_SLOW;
    if (s.mode === 'choice' && p.choiceOne) s.gain = 1;      // בבחירה אפשר לנחש, אז פחות מטבעות
    if (r.masteredNow) { s.learnedNow = true; s.gain += COIN_MASTER; s.mastered++; }
    s.coins += s.gain; addCoins(p, s.gain);
    if (!item.retry) s.firstOk++;
    checkTables(p, s);
    soundGood(); cheer();
    if (p.readHe) setTimeout(() => speakHe(pick(PRAISE)), 250);
    autoNext = setTimeout(() => { if (view.name === 'session' && view.s === s && s.answered) nextQ(); }, s.learnedNow ? 1600 : 1000);
  } else {
    if (!item.retry) s.queue.push({ ...item, retry: true });
    if (!s.wrong.includes(item.k)) s.wrong.push(item.k);
    soundBad();
    const q = s.q;
    if (p.readHe) setTimeout(() => speakHe(q.kind === 'groups' ? `כמעט! יש ${q.ans} חייזרים` : `כמעט! ${q.x} כפול ${q.y} זה ${q.x * q.y}`), 300);
  }
  save(); render();
}
function nextQ() {
  clearTimeout(autoNext);
  const s = view.s;
  s.idx++;
  if (s.idx >= s.queue.length) return finish();
  s.answered = false; s.ok = null; s.gain = 0;
  s.q = buildQ(s.mode, s.queue[s.idx]);
  render();
}
function logSession(p, mode, total, first) {
  p.log.push({ t: Date.now(), mode, total, first });
  if (p.log.length > 400) p.log = p.log.slice(-400);
}
function finish(partial = false) {
  const s = view.s, p = cur();
  if (s.mode === 'place') { s.partial = partial; s.total = partial ? s.idx : s.queue.length; if (!partial) p.placed = true; }
  s.finishBonus = s.mode === 'place' ? (partial ? 0 : PLACE_FINISH) : COIN_FINISH;
  addCoins(p, s.finishBonus); s.coins += s.finishBonus;
  s.streakBonus = bumpStreak(p); s.coins += s.streakBonus;
  logSession(p, s.mode, s.total, s.firstOk);
  save();
  go('summary', { pid: view.pid, s });
}

const exprHtml = (q, s) => {
  const cls = s.answered ? (s.ok ? 'ok' : 'no') : '';
  return `<div class="expr" dir="ltr">${q.parts.map(x => x === '?' ? `<span class="blank ${cls}">${esc(q.typed) || '?'}</span>` : `<span>${x}</span>`).join('')}</div>`;
};
const keypad = () => `<div class="keypad" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button class="key" data-act="key" data-d="${d}">${d}</button>`).join('')}
  <button class="key del" data-act="del" aria-label="מחיקה">⌫</button><button class="key" data-act="key" data-d="0">0</button><button class="key ok" data-act="enter" aria-label="בדיקה">✔</button></div>`;
const sayBtn = p => p.readHe ? ' <button class="saybtn" data-act="sayQ" aria-label="הקראה">🔈</button>' : '';
function groupsHtml(q) {
  return `<div class="groups">${Array.from({ length: q.g }, () => `<div class="ship"><div class="hd">🚀</div><div class="crew" style="grid-template-columns:repeat(${Math.min(q.n, 5)},1fr)">${'<i>👽</i>'.repeat(q.n)}</div></div>`).join('')}</div>`;
}

V.session = () => {
  const p = cur(), s = view.s, q = s.q;
  const pct = Math.round(s.idx / s.queue.length * 100);
  let body = '';
  if (q.kind === 'groups') {
    body = `<p class="prompt">${q.g === 1 ? 'חללית אחת' : q.g + ' חלליות'}, ובכל אחת ${q.n === 1 ? 'חייזר אחד' : q.n + ' חייזרים'}. כמה חייזרים יש?${sayBtn(p)}</p>
      ${groupsHtml(q)}
      <div class="expr" dir="ltr" style="font-size:34px;margin:4px 0"><span>${q.g}</span><span>×</span><span>${q.n}</span><span>=</span><span class="blank ${s.answered ? (s.ok ? 'ok' : 'no') : ''}">${s.answered ? (q.chosen != null ? q.options[q.chosen] : '?') : '?'}</span></div>`;
  } else {
    body = `<p class="prompt">${s.mode === 'place' ? '🧭 מבחן מיקום · עונים מהר ככל שאפשר' : q.parts[4] === '?' ? 'כמה זה?' : 'מה המספר החסר?'}${sayBtn(p)}</p>${exprHtml(q, s)}`;
  }
  if (q.kind === 'choice' || q.kind === 'groups') {
    body += `<div class="options" dir="ltr">${q.options.map((o, i) => {
      const cls = s.answered ? (o === q.ans ? 'right' : (q.chosen === i ? 'wrong' : '')) : '';
      return `<button class="opt ${cls}" data-act="choose" data-i="${i}" ${s.answered ? 'disabled' : ''}>${o}</button>`;
    }).join('')}</div>`;
  } else if (!s.answered) body += keypad();

  let fb = '';
  if (s.mode === 'place') {
    if (s.answered) fb = s.fast ? '<div class="fb good">⭐ כבר יודעים! נדלק בלוח</div>'
      : s.ok ? '<div class="fb good">נכון! את זה נתרגל עוד קצת כדי שיהיה מהיר ⚡</div>'
      : `<div class="fb bad">התשובה היא <span class="big">${q.ans}</span></div>`;
    else body += `<button class="btn ghost wide" data-act="quit">⏹ מספיק לעכשיו${s.idx >= 10 ? '' : ` (עוד ${10 - s.idx} כדי שייחשב תרגול)`}</button>`;
  } else if (s.answered) {
    if (s.ok) fb = `<div class="fb good">${pick(PRAISE)} +${s.gain} 🪙${s.fast ? ' ⚡' : ''}${s.learnedNow ? `<span class="learned">⭐ כבשת את התרגיל! +${COIN_MASTER} 🪙</span>` : ''}${!s.fast && !s.queue[s.idx].retry ? '<span class="mini" style="display:block">נכון! בפעם הבאה ננסה קצת יותר מהר ⚡</span>' : ''}</div>`;
    else if (q.kind === 'groups') fb = `<div class="fb bad">כמעט! יש <b>${q.ans}</b> חייזרים<span class="addline">${Array(q.g).fill(q.n).join(' + ')} = ${q.ans}</span><span class="mini" style="display:block">התרגיל יחזור שוב בסוף 🔁</span></div>`;
    else fb = `<div class="fb bad">כמעט! התשובה היא <span class="big">${q.ans}</span><span class="tip">💡 ${tipFor(q.x, q.y)}</span><span class="mini" style="display:block;margin-top:6px">התרגיל יחזור שוב בסוף 🔁</span></div>`;
    fb += `<button class="btn primary wide" data-act="next" id="nextBtn">${s.idx + 1 >= s.queue.length ? 'לסיום 🏁' : 'הבא ←'}</button>`;
  }
  return `
    <div class="topbar">
      <button class="icon" data-act="quit" aria-label="יציאה">✕</button>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <span class="coins">🪙 ${p.coins}</span>
    </div>
    <p class="mini" style="text-align:center;margin:4px 0 0">${MODE_NAMES[s.mode]} · ${Math.min(s.idx + 1, s.queue.length)}/${s.queue.length}</p>
    <div class="qcard">${body}${fb}</div>`;
};
function sayQ(q) {
  if (q.kind === 'groups') speakHe(`${SHIPS_HE[q.g] || q.g + ' חלליות'}, ובכל אחת ${ALIENS_HE[q.n]}. כמה חייזרים יש?`);
  else speakHe(q.say);
}
AFTER.session = () => {
  const s = view.s, p = cur();
  if (!s.answered && s.spoken !== s.idx) {
    s.spoken = s.idx; s.t0 = now();
    if (p.readHe) sayQ(s.q);
  }
  const nb = document.getElementById('nextBtn');
  if (nb) nb.focus({ preventScroll: true });
};

function nextStreakHint(p) {
  const n = streakNow(p);
  for (let k = n + 1; k <= n + 7; k++) { const b = STREAK_BONUS(k); if (b) return `<p class="mini">עוד ${k - n} ${k - n === 1 ? 'יום' : 'ימים'} ברצף ← בונוס ${b} 🪙</p>`; }
  return '';
}
const factText = k => { const [a, b] = unkey(k); return `${a} × ${b}`; };
V.summary = () => {
  const p = cur(), s = view.s, race = s.mode === 'race';
  const ratio = race ? 1 : s.total ? s.firstOk / s.total : 1;
  const stars = s.mode === 'place' ? '🧭' : race ? (s.record ? '🏆' : '⏱️') : ratio === 1 ? '🌟🌟🌟' : ratio >= 0.7 ? '🌟🌟' : '🌟';
  return `
  <div class="summary">
    <div class="bigemoji">${stars}</div>
    ${s.mode === 'place' ? `<h2>${s.partial ? 'עצרנו באמצע – הכול נשמר' : 'סיימנו את מבחן המיקום!'}</h2>
      <p>⭐ <b>${s.firstOk}</b> תרגילים כבר ידועים – הם נדלקו בלוח</p>
      ${s.partial ? `<p class="mini">נשארו ${placeLeft(p).length} תרגילים למבחן. אפשר להמשיך מתי שרוצים.</p>` : '<p class="mini">מעכשיו התרגול יתמקד במה שעוד לא שולפים מהר</p>'}` : race && s.tooShort ? `<h2>${s.score} תרגילים נכונים</h2><p>כדי שהמירוץ ייחשב (וגם ייספר לרצף ולמצב האתגר) צריך לפחות 3 תשובות נכונות. ננסה שוב? 🚀</p>` : race ? `<h2>${s.record ? 'שיא חדש! ' : ''}${s.score} תרגילים נכונים בדקה!</h2>
      <p>${s.type.icon} ${s.type.name} · השיא שלי: <b>${bestOf(p, s.type.id)}</b></p>
      ${s.record ? `<p>🏆 בונוס שיא +${COIN_RECORD} 🪙</p>` : ''}` : `
      <h2>${ratio === 1 ? 'מושלם! ' : ''}סיימנו ${MODE_NAMES[s.mode]}!</h2>
      <p><b>${s.firstOk}</b> מתוך <b>${s.total}</b> נכונים כבר בפעם הראשונה</p>`}
    <p>🪙 +${s.coins} מטבעות${s.finishBonus ? ` (כולל ${s.finishBonus} בונוס סיום)` : ''}</p>
    ${s.mastered ? `<p>⭐ כבשת ${s.mastered} ${s.mastered === 1 ? 'תרגיל חדש' : 'תרגילים חדשים'}!</p>` : ''}
    ${s.tables && s.tables.length ? `<p>🪐 השלמת את לוח ה-${s.tables.join(', ה-')}! +${COIN_TABLE * s.tables.length} 🪙</p>` : ''}
    ${fuelLine(s)}
    <p>🔥 ${streakNow(p)} ימים ברצף${s.streakBonus ? ` · <b>בונוס רצף +${s.streakBonus} 🪙</b>` : ''}</p>
    ${nextStreakHint(p)}
    ${s.wrong.length ? `<h3>תרגילים לחזור עליהם</h3><div class="chips" dir="ltr">${s.wrong.map(k => `<span class="chip">${factText(k)}</span>`).join('')}</div>` : ''}
    <div class="row">
      <button class="btn" data-act="toHome">🏠 לבית</button>
      <button class="btn" data-act="board">🌌 הלוח שלי</button>
      <button class="btn" data-act="stickers">🎁 מדבקות</button>
    </div>
  </div>`;
};

/* ---------- ⏱️ מירוץ 60 שניות ---------- */
function racePool(p) {
  const sc = scope(p), seen = sc.filter(k => p.stats[k]);
  return seen.length >= 10 ? seen : sc;
}
const TIER = n => [6, 7, 8].includes(n) ? 3 : [3, 4, 9].includes(n) ? 2 : 1;
const FIN_BY_TIER = [0, 10, 15, 20];
function raceTypes(p) {
  const list = [{ id: 'mix', name: 'מעורב', icon: '🎲', coin: 1, fin: 10 }];
  if (p.tables.some(n => [6, 7, 8].includes(n))) list.push({ id: 'hard', name: 'הקשים: 6, 7, 8', icon: '🔥', coin: 3, fin: 20 });
  p.tables.filter(n => n > 1).forEach(n => list.push({ id: 't' + n, name: '×' + n, icon: TIER(n) === 3 ? '🔥' : TIER(n) === 2 ? '💪' : '🙂', n, coin: TIER(n), fin: FIN_BY_TIER[TIER(n)] }));
  return list;
}
function racePoolOf(p, t) {
  if (t.id === 'mix') return racePool(p);
  if (t.id === 'hard') return scope(p).filter(k => { const [a, b] = unkey(k); return a >= 3 && ([6, 7, 8].includes(a) || [6, 7, 8].includes(b)); });
  return tableFacts(t.n);
}
const bestOf = (p, id) => id === 'mix' ? p.best : (p.bests[id] || 0);
function raceQ(s) {
  let k; do { k = pick(s.pool); } while (s.pool.length > 1 && k === s.lastK);
  s.lastK = k;
  const q = buildQ('basic', { k }); q.k = k; return q;
}
V.raceIntro = () => {
  const p = cur();
  return `${topBar(p)}
  <div class="qcard">
    <div class="bigemoji">⏱️</div>
    <h2 style="margin-top:0">מירוץ 60 שניות</h2>
    <p>כמה תרגילים נכונים תספיק בדקה? בוחרים מסלול – ככל שהלוח קשה יותר, מקבלים יותר מטבעות.</p>
    <div class="races">${raceTypes(p).map(t => `<button class="race-opt tier${t.id === 'hard' ? 3 : t.id === 'mix' ? 0 : TIER(t.n)}" data-act="raceGo" data-t="${t.id}">
      <b>${t.icon} ${t.name}</b><small>${t.coin} 🪙 לתשובה · שיא ${bestOf(p, t.id)}</small></button>`).join('')}</div>
    <p class="mini">שיא חדש במסלול +${COIN_RECORD} 🪙 · בונוס סיום: 10 במעורב ובלוחות הקלים, 15 ב-3, 4 ו-9, ו-20 ב-6, 7, 8</p>
  </div>`;
};
V.race = () => {
  const p = cur(), s = view.s, q = s.q;
  const left = Math.max(0, s.end - Date.now());
  return `
  <div class="topbar">
    <button class="icon" data-act="quit" aria-label="יציאה">✕</button>
    <span class="who">⏱️ מירוץ · ${s.type.icon} ${s.type.name}</span>
    <span class="coins">✅ ${s.score}</span>
  </div>
  <div class="racehead"><span id="raceSec">${Math.ceil(left / 1000)} שניות</span><span class="mini">שיא: ${bestOf(p, s.type.id)} · ${s.type.coin} 🪙 לתשובה</span></div>
  <div class="racebar"><i id="raceBar" style="width:${left / RACE_MS * 100}%"></i></div>
  <div class="qcard ${s.flash ? 'flash-' + s.flash : ''}">
    <div class="expr" dir="ltr">${q.parts.map(x => x === '?' ? `<span class="blank">${esc(q.typed) || '?'}</span>` : `<span>${x}</span>`).join('')}</div>
    <p class="raceright">${s.lastWrong ? `✗ ${s.lastWrong}` : ''}</p>
    ${keypad()}
  </div>`;
};
AFTER.race = () => {
  const s = view.s;
  if (s.qShown !== s.q) { s.qShown = s.q; s.t0 = now(); }
  s.flash = null;
  clearInterval(raceTimer);
  raceTimer = setInterval(() => {
    if (view.name !== 'race' || view.s !== s) return clearInterval(raceTimer);
    const left = s.end - Date.now();
    if (left <= 0) { clearInterval(raceTimer); return finishRace(); }
    const sec = document.getElementById('raceSec'), bar = document.getElementById('raceBar');
    if (sec) sec.textContent = Math.ceil(left / 1000) + ' שניות';
    if (bar) bar.style.width = (left / RACE_MS * 100) + '%';
    if (left < 10000 && Math.ceil(left / 1000) !== s.lastTick) { s.lastTick = Math.ceil(left / 1000); soundTick(); }
  }, 200);
};
function raceAnswer() {
  const s = view.s, p = cur(), q = s.q;
  if (!q.typed) return;
  const ok = +q.typed === q.ans;
  record(p, q.k, ok, now() - s.t0);
  if (ok) { s.score++; s.coins += s.type.coin; addCoins(p, s.type.coin); s.flash = 'ok'; s.lastWrong = ''; tone([880], 0.06); }
  else { s.flash = 'no'; s.lastWrong = `${q.x} × ${q.y} = ${q.ans}`; if (!s.wrong.includes(q.k)) s.wrong.push(q.k); soundBad(); }
  s.attempts++;
  s.q = raceQ(s);
  render();
}
function finishRace() {
  const s = view.s, p = cur();
  if (s.score < 3) { s.tooShort = true; s.finishBonus = 0; s.streakBonus = 0; s.tables = []; save(); return go('summary', { pid: view.pid, s }); }
  const id = s.type.id, prev = bestOf(p, id);
  s.record = s.score > prev && prev > 0;
  if (s.score > prev) { if (id === 'mix') p.best = s.score; else p.bests[id] = s.score; }
  if (s.record) { addCoins(p, COIN_RECORD); s.coins += COIN_RECORD; }
  s.finishBonus = s.type.fin; addCoins(p, s.finishBonus); s.coins += s.finishBonus;
  s.streakBonus = bumpStreak(p); s.coins += s.streakBonus;
  s.tables = []; checkTables(p, s);
  logSession(p, 'race', s.attempts, s.score); p.log[p.log.length - 1].rt = s.type.id;
  save(); sfxFanfare();
  go('summary', { pid: view.pid, s });
}

/* ---------- 🌌 הלוח שלי ---------- */
function boardHtml(p, heat) {
  let h = '<div class="board"><span class="h">×</span>';
  for (let c = 1; c <= 10; c++) h += `<span class="h ${tableDone(p, c) ? 'done' : ''}">${tableDone(p, c) ? '🪐' : c}</span>`;
  for (let r = 1; r <= 10; r++) {
    h += `<span class="h ${tableDone(p, r) ? 'done' : ''}">${tableDone(p, r) ? '🪐' : r}</span>`;
    for (let c = 1; c <= 10; c++) {
      const k = key(r, c), st = p.stats[k];
      let cls = 'c', txt = '·';
      if (!inScope(p, k)) cls += ' off';
      else if (heat) {
        if (!st) cls += '';
        else if (isMastered(p, k)) { cls += ' heat4'; txt = r * c; }
        else { const acc = st.c / Math.max(1, st.c + st.w), slow = (avgMs(st) || 0) > p.fastSec * 1000; cls += acc < .6 ? ' heat1' : (acc < .85 || slow) ? ' heat2' : ' heat3'; txt = r * c; }
      } else if (isMastered(p, k)) { cls += ' star'; txt = r * c; }
      else if (st) cls += ' prog';
      h += `<button class="${cls}" data-act="cell" data-k="${k}" data-pid="${p.id}" aria-label="${r} כפול ${c}">${txt}</button>`;
    }
  }
  return h + '</div>';
}
V.board = () => {
  const p = cur(), sc = scope(p), m = masteredCount(p);
  return `
  ${topBar(p)}
  <h2>🌌 הלוח שלי</h2>
  <p class="mini">כל תרגיל שכובשים נדלק ככוכב ⭐. לוח שלם הופך לכוכב לכת 🪐 (+${COIN_TABLE} 🪙).</p>
  <p style="text-align:center;font-weight:800;font-size:20px">⭐ ${m} מתוך ${sc.length}</p>
  ${boardHtml(p, false)}
  <div class="legend"><span><i style="background:#ffd166"></i>כבשתי</span><span><i style="background:rgba(143,107,255,.5)"></i>בדרך</span><span><i style="background:rgba(255,255,255,.12)"></i>עוד לא</span><span><i style="background:rgba(0,0,0,.4)"></i>לא פתוח</span></div>
  <button class="btn primary wide" data-act="toHome" style="margin-top:16px">🚀 ממשיכים לתרגל</button>`;
};

/* ---------- 🎁 מדבקות + קפסולת חלל ---------- */
V.stickers = () => {
  const p = cur(), left = STICKERS.filter(x => !p.stickers.includes(x)), price = stickerPrice(p);
  return `
  ${topBar(p)}
  <h2>🎁 אלבום המדבקות</h2>
  <p class="mini">אוספים את כל ${N_STICKERS} המדבקות: חייזרים, כוכבי לכת וחלליות! כל מדבקה מתייקרת קצת (עד ${STICKER_MAX} 🪙).<br>נוגעים במדבקה שכבר יש ← היא הופכת לדמות שלי.</p>
  ${view.got ? `<div class="reveal">${stickerSvg(view.got)}</div><p style="text-align:center;font-weight:700">מדבקה חדשה באלבום!</p>` : ''}
  <button class="btn primary wide" data-act="buySticker" ${p.coins < price || !left.length ? 'disabled' : ''}>
    ${left.length ? (p.coins < price ? `צריך עוד ${price - p.coins} 🪙 למדבקה הבאה (${price})` : `🛸 קפסולת הפתעה · ${price} 🪙`) : 'כל האלבום נאסף! 🏆'}
  </button>
  <p class="mini" style="text-align:center">${p.stickers.length}/${N_STICKERS} באלבום</p>
  <div class="album">${STICKERS.map(x => p.stickers.includes(x) ? `<button class="${x === p.avatar ? 'me' : ''}" data-act="useAvatar" data-a="${x}">${stickerSvg(x)}</button>` : '<div class="no">?</div>').join('')}</div>`;
};
let rollTimer = null;
function stopRoll() { clearTimeout(rollTimer); rollTimer = null; }
function startRoll() {
  stopRoll();
  const tick = () => {
    if (view.name !== 'hatch' || view.taps >= 3) return stopRoll();
    sfxBeep(view.taps);
    rollTimer = setTimeout(tick, [520, 260, 120][view.taps] || 120);
  };
  rollTimer = setTimeout(tick, 1100);
}
const HATCH_TITLES = ['קפסולה נחתה! לוחצים עליה 👆', 'היא מהבהבת... עוד! 👀', 'עוד פעם אחת!! 😮'];
V.hatch = () => {
  if (view.taps >= 3) return `
  <div class="hatch done">
    <div class="stars"></div>
    <div class="shells" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36 + rand(20)}deg;--d:${110 + rand(90)}px;--r:${rand(540) - 270}deg"></i>`).join('')}</div>
    <div class="newsticker">${stickerSvg(view.got)}</div>
    <h2>מדבקה חדשה! 🎉</h2>
    <button class="btn primary wide" data-act="useAvatar" data-a="${view.got}">להפוך לדמות שלי</button>
    <button class="btn wide" data-act="hatchAlbum">🎁 לאלבום המדבקות</button>
  </div>`;
  return `
  <div class="hatch">
    <div class="stars"></div>
    <button class="skip" data-act="hatchSkip">דלג ⏭</button>
    <p class="hatch-title">${HATCH_TITLES[view.taps]}</p>
    <button class="pod lvl${view.taps}" data-act="hatchTap" aria-label="לפתוח את הקפסולה">
      <span class="leg l"></span><span class="leg r"></span>
      <span class="body"></span><span class="seam"></span>
      <span class="win">?</span>
      <span class="lights"><i></i><i></i><i></i><i></i></span>
      ${view.taps === 0 ? '<span class="smoke"></span>' : ''}
    </button>
    <div class="taps">${[0, 1, 2].map(i => `<i class="${i < view.taps ? 'on' : ''}"></i>`).join('')}</div>
  </div>`;
};
AFTER.hatch = () => {
  if (view.taps >= 3) {
    const box = document.querySelector('.hatch.done'); if (!box) return;
    const colors = ['#ff6bcb', '#4de3ff', '#ffd166', '#5cf2b0', '#8f6bff', '#ff9f43'];
    for (let i = 0; i < 60; i++) {
      const c = document.createElement('span'); c.className = 'confetti' + (i % 4 === 0 ? ' st' : '');
      if (i % 4 === 0) c.textContent = pick(['⭐', '✨', '💫']);
      c.style.cssText = `left:${rand(100)}%;background:${pick(colors)};--x:${rand(160) - 80}px;--r:${rand(720)}deg;animation-delay:${rand(400)}ms;animation-duration:${1400 + rand(1200)}ms`;
      box.appendChild(c);
    }
    return;
  }
  if (!rollTimer) startRoll();
  const p = cur(); if (p && p.readHe) speakHe(HATCH_TITLES[view.taps].replace(/[^\u0590-\u05FF\s!.]/g, ''));
};

/* ---------- 👨‍👩‍👧 מסך הורה ---------- */
let parentUnlocked = false;
const daysAgoText = t => {
  if (!t) return 'אין עדיין תרגול';
  const n = Math.round((parseDay(dayStr()) - parseDay(dayStr(new Date(t)))) / 864e5);
  return n <= 0 ? 'תרגול אחרון: היום' : n === 1 ? 'תרגול אחרון: אתמול' : `תרגול אחרון: לפני ${n} ימים`;
};
function pinView() {
  const setting = !data.family.pin || view.changing;
  return `
  <div class="topbar"><button class="icon" data-act="back" aria-label="חזרה">→</button><span class="who">👨‍👩‍👧 מסך הורה</span></div>
  <div class="qcard">
    <p class="prompt" style="color:var(--ink)">${setting ? 'בוחרים קוד הורה בן 4 ספרות' : 'מקלידים את קוד ההורה'}</p>
    <input class="inp pin" id="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" dir="ltr">
    ${setting ? '<p class="mini">ושוב, לאישור:</p><input class="inp pin" id="pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" dir="ltr">' : ''}
    <button class="btn primary wide" data-act="pinSubmit">${setting ? 'שמירת הקוד' : 'כניסה'}</button>
  </div>`;
}
function kidCard(p) {
  const sc = scope(p), m = masteredCount(p);
  const last = p.log.length ? p.log[p.log.length - 1].t : null;
  const wk = p.log.filter(x => x.t > Date.now() - 7 * 864e5);
  const graded = wk.filter(x => x.mode !== 'race');
  const tot = graded.reduce((a, x) => a + x.total, 0), first = graded.reduce((a, x) => a + x.first, 0);
  const acc = tot ? Math.round(first / tot * 100) : null;
  const modes = Object.keys(MODE_NAMES).map(md => [md, wk.filter(x => x.mode === md).length]).filter(x => x[1]);
  const hard = sc.filter(k => p.stats[k] && !isMastered(p, k))
    .map(k => { const st = p.stats[k]; return [k, st.w * 2 + ((avgMs(st) || 0) > p.fastSec * 1000 ? 1 : 0), st]; })
    .filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 8);
  return `
  <div class="card kid">
    <div class="kidhead">${av(p.avatar)}<b>${esc(p.name)}</b><span class="mini">${daysAgoText(last)}</span></div>
    <div class="stats small">
      <div class="stat"><b>⭐ ${m}/${sc.length}</b><span>תרגילים שנכבשו</span></div>
      <div class="stat"><b>🔥 ${streakNow(p)}</b><span>ימים ברצף</span></div>
      <div class="stat"><b>⏱️ ${p.best}</b><span>שיא במירוץ</span></div>
    </div>
    <p>השבוע: <b>${wk.length}</b> סשנים${acc != null ? ` · <b>${acc}%</b> נכון כבר בפעם הראשונה` : ''} · 🪙 ${p.coins}</p>
    <p class="mini">לוחות פתוחים: ${p.tables.slice().sort((a, b) => a - b).join(', ')}${p.groups ? ' · קבוצות בחלל' : ''} · תשובה מהירה: עד ${p.fastSec} שניות</p>
    ${p.challenge && p.challenge.on ? (() => { const c = chWeekSummary(p); return `<p class="mini">🔥 מצב אתגר · השבוע: ${c.pen} קנסות, ${c.exc} ימי אילוצים</p>`; })() : ''}
    ${modes.length ? `<div class="chips">${modes.map(([md, n]) => `<span class="chip">${MODE_NAMES[md]} ×${n}</span>`).join('')}</div>` : ''}
    <details class="pw" style="margin-top:6px"><summary>🗺️ מפת חום של הלוח</summary>
      ${boardHtml(p, true)}
      <div class="legend"><span><i style="background:rgba(61,220,151,.8)"></i>נכבש</span><span><i style="background:rgba(143,107,255,.5)"></i>בדרך</span><span><i style="background:rgba(255,159,67,.7)"></i>איטי או מתבלבל</span><span><i style="background:rgba(255,107,107,.75)"></i>הרבה טעויות</span></div>
    </details>
    ${hard.length ? `<p class="mini">תרגילים לחזק:</p><div class="chips" dir="ltr">${hard.map(([k, , st]) => `<span class="chip">${factText(k)} <small class="bad">${st.w ? '✗' + st.w : '🐢'}</small></span>`).join('')}</div>` : '<p class="mini">אין עדיין תרגילים שצריך לחזק 👍</p>'}
    <button class="btn ghost" data-act="editProfile" data-id="${p.id}">✏️ הגדרות של ${esc(p.name)}</button>
  </div>`;
}
function voiceSettings() {
  if (!canSpeak) return '<div class="notice">הדפדפן הזה לא יודע להקריא. כדאי לפתוח בכרום או בספארי.</div>';
  const he = heVoices();
  return `
  <div class="card kid" style="margin-top:14px">
    <b>🔊 קול עברי במכשיר הזה</b>
    <span class="mini">משמש להקראת התרגילים (מופעל בהגדרות של כל ילד).</span>
    <div class="vrow"><select class="inp" id="voiceHe">${he.map(v => `<option value="${esc(v.name)}" ${heVoice && heVoice.name === v.name ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('') || '<option>אין קול עברי במכשיר</option>'}</select>
      <button class="icon" data-act="voiceTest" aria-label="השמעה">🔊</button></div>
  </div>`;
}
V.parent = () => {
  if (!parentUnlocked || view.changing) return pinView();
  return `
  <div class="topbar"><button class="icon" data-act="back" aria-label="חזרה">→</button><span class="who">👨‍👩‍👧 מסך הורה</span></div>
  <div class="row center" style="margin-top:0"><button class="syncbadge ${syncState}" data-act="account">${syncLabel()}</button></div>
  ${user ? '<button class="btn primary wide" data-act="pairNew">📱 חיבור מכשיר חדש</button>' : '<button class="btn primary wide" data-act="account">☁️ חיבור המכשיר הזה למשפחה</button>'}
  <div class="lists">${data.profiles.map(kidCard).join('')}</div>
  <button class="btn primary wide" data-act="addProfile">➕ הוספת ילד</button>
  ${goalEditor()}
  ${installCard()}
  ${voiceSettings()}
  <div class="row"><button class="btn ghost" data-act="changePin">🔑 שינוי קוד הורה</button></div>`;
};
AFTER.parent = () => { const el = document.getElementById('pin'); if (el) el.focus(); };

V.profileEdit = () => {
  const d = view.draft;
  const stickersOf = (data.profiles.find(x => x.id === d.id) || {}).stickers || [];
  return `
  <div class="topbar"><button class="icon" data-act="back">→</button><span class="who">${av(d.avatar)} ${esc(d.name || 'ילד חדש')}</span></div>
  <label class="lbl">שם</label>
  <input class="inp" data-field="name" value="${esc(d.name)}" placeholder="השם">
  <label class="lbl">דמות</label>
  <div class="avatars">${[...AVATARS, ...stickersOf].map(a => `<button class="${a === d.avatar ? 'on' : ''}" data-act="pickAvatar" data-a="${a}">${isSticker(a) ? stickerSvg(a) : a}</button>`).join('')}</div>
  <label class="lbl">לוחות פתוחים</label>
  <div class="tables" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button class="${d.tables.includes(n) ? 'on' : ''}" data-act="toggleTable" data-n="${n}">×${n}</button>`).join('')}</div>
  <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="tablesAll">הכול</button><button class="btn ghost" data-act="tablesEasy">2, 5, 10</button></div>
  <label class="check"><input type="checkbox" id="dGroups" ${d.groups ? 'checked' : ''}> 🛸 קבוצות בחלל (לסופרים חייזרים בחלליות)</label>
  <label class="check"><input type="checkbox" id="dReadHe" ${d.readHe ? 'checked' : ''}> 🔈 להקריא את התרגילים בעברית</label>
 <label class="check"><input type="checkbox" id="dChoice" ${d.choiceOne ? 'checked' : ''}> 🎯 בבחירה מבין 4 – מטבע אחד לתשובה (כי אפשר לנחש)</label>
  <label class="check"><input type="checkbox" id="dCh" ${d.chOn ? 'checked' : ''}> 🔥 מצב אתגר – יורדים ${CH_PENALTY} 🪙 על יום בלי תרגול (עם יום אילוצים אחד בשבוע)</label>
  <label class="lbl">כמה תרגילים בסשן</label>
  <select class="inp" id="dSize">${[8, 12, 16, 20, 25].map(n => `<option value="${n}" ${d.size === n ? 'selected' : ''}>${n}</option>`).join('')}</select>
  <label class="lbl">תשובה נחשבת מהירה עד</label>
  <select class="inp" id="dFast">${[3, 4, 5, 6, 8, 10].map(n => `<option value="${n}" ${d.fastSec === n ? 'selected' : ''}>${n} שניות</option>`).join('')}</select>
  ${canSpeak && !heVoice ? '<p class="hint">ייתכן שבמכשיר הזה אין קול עברי, ואז ההקראה לא תישמע.</p>' : ''}
  <button class="btn primary wide" data-act="saveProfile">💾 שמירה</button>
  ${d.id && data.profiles.length > 1 ? `<button class="btn ghost danger wide" data-act="delProfile">${view.confirmDel ? 'בטוח? כל ההתקדמות תימחק. ללחוץ שוב' : '🗑️ מחיקת הפרופיל'}</button>` : ''}`;
};

/* ---------- 📲 התקנה כאפליקציה + עבודה בלי אינטרנט ---------- */
let deferredInstall = null;
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (view.name === 'parent' && parentUnlocked) render(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; toast('📲 האפליקציה הותקנה!'); });
if ('serviceWorker' in navigator) window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
function installCard() {
  if (isStandalone()) return '<div class="notice good" style="margin-top:14px">📲 האפליקציה מותקנת במכשיר הזה ועובדת גם בלי אינטרנט</div>';
  return `<div class="card kid" style="margin-top:14px">
    <b>📲 התקנה כאפליקציה במכשיר הזה</b>
    <span class="mini">אחרי ההתקנה יש סמל במסך הבית, והיא נפתחת מהר וגם בלי אינטרנט. כשהאינטרנט חוזר, הכול מסתנכרן.</span>
    ${deferredInstall ? '<button class="btn primary" data-act="install">📲 התקנה</button>'
      : isIOS ? '<p class="hint">באייפון ובאייפד (בספארי): לוחצים על כפתור השיתוף ⬆️ ← "הוספה למסך הבית" ← "הוסף".</p>'
      : '<p class="hint">בכרום: תפריט ⋮ ← "התקנת האפליקציה" או "הוספה למסך הבית".</p>'}
  </div>`;
}

/* ---------- פעולות ---------- */
const BACK = { settle: 'profiles', avatarPick: 'home', home: 'profiles', stickers: 'home', board: 'home', summary: 'home', raceIntro: 'home', profileEdit: 'parent' };
const A = {
  back() {
    if (view.name === 'pairing') return go(view.from === 'account' ? 'account' : 'parent', { from: 'parent' });
    if (view.name === 'account') return go(view.from === 'parent' ? 'parent' : 'profiles');
    if (view.name === 'parent') { view.changing = false; return go('profiles'); }
    go(BACK[view.name] || 'profiles', { pid: view.pid });
  },
  parent() { go('parent'); },
  openProfile(el) { go('home', { pid: el.dataset.id }); },
  toHome() { go('home', { pid: view.pid }); },
  board() { go('board', { pid: view.pid }); },
  stickers() { go('stickers', { pid: view.pid }); },
  pickMe() { go('avatarPick', { pid: view.pid }); },
  settle(el) {
    const p = cur(), days = pendingMissed(p); if (!days.length) return go('home', { pid: view.pid });
    const before = p.coins;
    settleDay(p, days[0], el.dataset.x === '1'); save();
    if (p.coins < before) toast(`ירדו ${before - p.coins} 🪙 – מחר מתרגלים! 💪`);
    else if (el.dataset.x === '1') toast('🛟 יום אילוצים נרשם – הרצף נשמר');
    if (pendingMissed(p).length) render(); else go('home', { pid: view.pid });
  },
  start(el) { startSession(el.dataset.mode); },
  key(el) {
    const q = view.s && view.s.q; if (!q || view.s.answered) return;
    if (q.typed.length >= 3) return;
    q.typed = (q.typed + el.dataset.d).replace(/^0+(?=\d)/, '');
    if (view.name === 'race' && q.typed.length >= String(q.ans).length) return raceAnswer();   // במירוץ: בודקים מיד
    render();
  },
  del() { const q = view.s && view.s.q; if (!q || view.s.answered) return; q.typed = q.typed.slice(0, -1); render(); },
  enter() {
    if (view.name === 'race') return raceAnswer();
    const s = view.s; if (!s || s.answered) return;
    if (!s.q.typed) return toast('קודם מקלידים תשובה 🔢');
    answer(+s.q.typed === s.q.ans);
  },
  choose(el) { const s = view.s; if (s.answered) return; s.q.chosen = +el.dataset.i; answer(s.q.options[s.q.chosen] === s.q.ans); },
  next() { nextQ(); },
  sayQ() { sayQ(view.s.q); },
  quit() {
    if (canSpeak) speechSynthesis.cancel(); clearInterval(raceTimer); clearTimeout(autoNext);
    const s = view.s;
    if (view.name === 'session' && s && s.mode === 'place' && s.idx + (s.answered ? 1 : 0) >= 10) { if (s.answered) s.idx++; return finish(true); }   // נספר כתרגול
    save(); go('home', { pid: view.pid });
  },
  startPlace() { startPlace(); },
  raceIntro() { go('raceIntro', { pid: view.pid }); },
  raceGo(el) {
    const p = cur(), type = raceTypes(p).find(t => t.id === ((el && el.dataset.t) || 'mix')) || raceTypes(p)[0], pool = racePoolOf(p, type);
    if (!pool.length) return toast('אין תרגילים פתוחים');
    const s = { mode: 'race', type, pool, score: 0, attempts: 0, coins: 0, wrong: [], end: Date.now() + RACE_MS };
    s.q = raceQ(s);
    ac();
    go('race', { pid: view.pid, s });
  },
  cell(el) {
    const k = el.dataset.k, p = data.profiles.find(x => x.id === el.dataset.pid), [a, b] = unkey(k);
    if (!p) return;
    if (view.name === 'parent') {
      const st = p.stats[k];
      return toast(st ? `${a} × ${b} · ✓${st.c} ✗${st.w}${avgMs(st) ? ' · ממוצע ' + (avgMs(st) / 1000).toFixed(1) + ' שנ׳' : ''}` : `${a} × ${b} · עוד לא תורגל`);
    }
    if (!inScope(p, k)) return toast(`${a} × ${b} – הלוח הזה עוד לא פתוח`);
    toast(isMastered(p, k) ? `⭐ ${a} × ${b} = ${a * b}` : p.stats[k] ? `${a} × ${b} – בדרך לכבוש! 💪` : `${a} × ${b} – עוד מחכה לך 🚀`);
  },
  useAvatar(el) {
    const p = cur(), a = el.dataset.a;
    if (!a || (!p.stickers.includes(a) && !AVATARS.includes(a))) return;
    p.avatar = a; p.avAt = Date.now(); save(); toast('זו הדמות החדשה שלך!');
    if (view.name === 'hatch') return go('stickers', { pid: view.pid, got: a });
    if (view.name === 'avatarPick') go('home', { pid: view.pid }); else render();
  },
  buySticker() {
    const p = cur(), left = STICKERS.filter(x => !p.stickers.includes(x)), price = stickerPrice(p);
    if (p.coins < price || !left.length) return;
    const got = pick(left);
    addCoins(p, -price); p.stickers.push(got); save();     // נשמרת כבר עכשיו, גם אם מדלגים
    ac(); sfxWhoosh();
    go('hatch', { pid: view.pid, got, taps: 0 });
  },
  hatchTap() {
    if (view.name !== 'hatch' || view.taps >= 3) return;
    view.taps++;
    if (view.taps < 3) { sfxClank(view.taps); buzz(25 * view.taps); }
    else { stopRoll(); sfxWhoosh(); sfxFanfare(); buzz([60, 40, 140]); }
    render();
  },
  hatchSkip() { stopRoll(); view.taps = 3; sfxFanfare(); render(); },
  hatchAlbum() { go('stickers', { pid: view.pid, got: view.got }); },
  pinSubmit() {
    const a = (document.getElementById('pin') || {}).value || '', b = (document.getElementById('pin2') || {}).value;
    if (!/^\d{4}$/.test(a)) return toast('הקוד הוא 4 ספרות');
    if (!data.family.pin || view.changing) {
      if (a !== b) return toast('שני הקודים לא זהים');
      data.family.pin = a; data.family.pinAt = Date.now(); data.familyDirty = true; save(); parentUnlocked = true; view.changing = false; toast('הקוד נשמר 🔑'); return render();
    }
    if (a !== data.family.pin) { toast('קוד לא נכון'); const el = document.getElementById('pin'); if (el) { el.value = ''; el.focus(); } return; }
    parentUnlocked = true; render();
  },
  changePin() { view.changing = true; render(); },
  saveGoal() {
    const g = { ...(data.family.goal || { start: dayStr() }) };
    g.prize = ((document.getElementById('gPrize') || {}).value || '').trim() || 'פרס משפחתי 🎁';
    g.target = Math.max(10, +((document.getElementById('gTarget') || {}).value) || 600);
    g.days = +((document.getElementById('gDays') || {}).value) || 14;
    data.family.goal = g; data.family.goalAt = Date.now(); data.familyDirty = true; save(); toast('נשמר 🚀'); render();
  },
  newGoal() {
    if (!view.confirmGoal) { view.confirmGoal = true; toast('ללחוץ שוב כדי להתחיל סבב חדש מאפס'); return; }
    view.confirmGoal = false;
    const old = data.family.goal || {};
    data.family.goal = { start: dayStr(), days: +((document.getElementById('gDays') || {}).value) || old.days || 14, target: Math.max(10, +((document.getElementById('gTarget') || {}).value) || old.target || 600), prize: ((document.getElementById('gPrize') || {}).value || '').trim() || old.prize || 'פרס משפחתי 🎁' };
    data.family.goalAt = Date.now(); data.familyDirty = true; save(); toast('🚀 סבב חדש התחיל!'); render();
  },
  async install() {
    if (deferredInstall) { deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (e) { /* ignore */ } deferredInstall = null; render(); }
  },
  voiceTest() { speakHe('שבע כפול שמונה שווה חמישים ושש. כל הכבוד!'); },
  editProfile(el) {
    const p = data.profiles.find(x => x.id === el.dataset.id);
    go('profileEdit', { draft: { id: p.id, name: p.name, avatar: p.avatar, tables: [...p.tables], groups: p.groups, readHe: p.readHe, chOn: !!p.challenge.on, size: p.size, fastSec: p.fastSec, choiceOne: p.choiceOne } });
  },
  addProfile() { go('profileEdit', { draft: { id: null, name: '', avatar: pick(AVATARS), tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], groups: false, readHe: false, chOn: false, size: 20, fastSec: 4, choiceOne: true } }); },
  pickAvatar(el) { view.draft.avatar = el.dataset.a; render(); },
  toggleTable(el) {
    const n = +el.dataset.n, t = view.draft.tables;
    view.draft.tables = t.includes(n) ? t.filter(x => x !== n) : [...t, n];
    render();
  },
  tablesAll() { view.draft.tables = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; render(); },
  tablesEasy() { view.draft.tables = [2, 5, 10]; render(); },
  saveProfile() {
    const d = view.draft, name = (d.name || '').trim();
    if (!name) return toast('צריך לכתוב שם');
    if (!d.tables.length) return toast('צריך לפתוח לפחות לוח אחד');
    let p = d.id && data.profiles.find(x => x.id === d.id);
    if (!p) { p = mkProfile(name, d.avatar); data.profiles.push(p); }
    if (p.avatar !== d.avatar) p.avAt = Date.now();
    Object.assign(p, { name, avatar: d.avatar, tables: d.tables.slice().sort((a, b) => a - b), groups: d.groups, readHe: d.readHe, size: d.size, fastSec: d.fastSec, choiceOne: d.choiceOne, setAt: Date.now() });
    if (d.chOn && !p.challenge.on) { p.challenge.on = true; p.challenge.settled = yesterdayStr(); }   // מתחיל מהיום, בלי קנסות על העבר
    if (!d.chOn) p.challenge.on = false;
    save(); toast('נשמר 💾'); go('parent');
  },
  delProfile() {
    if (!view.confirmDel) { view.confirmDel = true; return render(); }
    const id = view.draft.id;
    data.profiles = data.profiles.filter(x => x.id !== id);
    data.dirty = data.dirty.filter(x => x !== id); delete snap[id];
    if (!data.deleted.includes(id)) data.deleted.push(id);
    save(); go('parent');
  }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const f = A[el.dataset.act];
  if (f) { e.preventDefault(); f(el); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'paircode') { el.value = el.value.replace(/\D/g, '').slice(0, 6); if (el.value.length === 6) redeemCode(el.value); return; }
  if (el.dataset && el.dataset.field === 'name' && view.draft) view.draft.name = el.value;
});
document.addEventListener('change', e => {
  const el = e.target, d = view.draft;
  if (el.id === 'voiceHe') { try { localStorage.setItem(VOICE_KEY, el.value); } catch (x) { /* ignore */ } pickVoice(); A.voiceTest(); return; }
  if (!d) return;
  if (el.id === 'dGroups') d.groups = el.checked;
  if (el.id === 'dReadHe') d.readHe = el.checked;
  if (el.id === 'dCh') d.chOn = el.checked;
  if (el.id === 'dChoice') d.choiceOne = el.checked;
  if (el.id === 'dSize') d.size = +el.value;
  if (el.id === 'dFast') d.fastSec = +el.value;
});
document.addEventListener('keydown', e => {
  if ((e.target.id === 'pin' || e.target.id === 'pin2') && e.key === 'Enter') { e.preventDefault(); return A.pinSubmit(); }
  if (e.target.id === 'paircode' && e.key === 'Enter') { e.preventDefault(); return A.redeemCode(); }
  if (view.name !== 'session' && view.name !== 'race') return;
  if (e.target.tagName === 'INPUT') return;
  const s = view.s;
  if (/^[0-9]$/.test(e.key)) {
    if (s.q.kind === 'choice' || s.q.kind === 'groups') return;
    A.key({ dataset: { d: e.key } });
  } else if (e.key === 'Backspace') { e.preventDefault(); A.del(); }
  else if (e.key === 'Enter') { e.preventDefault(); if (view.name === 'session' && s.answered) nextQ(); else A.enter(); }
});

/* ---------- ☁️ סנכרון (Supabase) – אותו חיבור משפחתי של אפליקציית המילים ---------- */
const SB_URL = 'https://txtdyynheirdztimqbkp.supabase.co';
const SB_KEY = 'sb_publishable_S8rmDWP2F_gclj8kYXvytQ_fszNAHOt'; // מפתח ציבורי – ההגנה היא ב-RLS
const APP_URL = location.origin + location.pathname;
let otherFresh = false;
let sb = null, user = null, syncState = 'off', pendingPull = false, pulling = false, pushing = false, pushTimer = null, pullTimer = null;
try {
  if (window.supabase && window.supabase.createClient) {
    sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' } });
  }
} catch (e) { sb = null; }
if (!sb) syncState = 'local';

function syncLabel() {
  return { off: '☁️ חיבור לסנכרון', local: '📱 נשמר רק במכשיר', syncing: '🔄 מסנכרן…', ok: '☁️ מסונכרן', error: '⚠️ אין חיבור – נשמר במכשיר' }[syncState] || '';
}
function setSync(st) {
  syncState = st;
  document.querySelectorAll('.syncbadge').forEach(b => { b.className = 'syncbadge ' + st; b.textContent = syncLabel(); });
}
const clone = o => JSON.parse(JSON.stringify(o));
const isPristine = p => !p.coins && !p.stickers.length && !Object.keys(p.stats).length && !p.log.length;
// מיזוג של אותו ילד משני מכשירים. כל שדה מתמזג בדרך שלא מאבדת התקדמות
function mergeKid(a, b) {
  const A = fixProfile(clone(a)), B = fixProfile(clone(b)), m = clone(B);
  const set = (A.setAt || 0) > (B.setAt || 0) ? A : B;
  ['name', 'tables', 'groups', 'readHe', 'size', 'fastSec', 'choiceOne'].forEach(f => { m[f] = set[f]; });
  m.placed = A.placed || B.placed;
  m.bests = { ...B.bests }; Object.entries(A.bests).forEach(([k, v]) => { m.bests[k] = Math.max(v, m.bests[k] || 0); });
  m.setAt = Math.max(A.setAt || 0, B.setAt || 0);
  const avs = (A.avAt || 0) > (B.avAt || 0) ? A : B;
  m.avatar = avs.avatar; m.avAt = Math.max(A.avAt || 0, B.avAt || 0);
  m.wallet = {};
  new Set([...Object.keys(A.wallet), ...Object.keys(B.wallet)]).forEach(d => {
    const x = A.wallet[d] || {}, y = B.wallet[d] || {};
    m.wallet[d] = { e: Math.max(x.e || 0, y.e || 0), s: Math.max(x.s || 0, y.s || 0) };
  });
  m.coins = walletTotal(m.wallet);
  m.stickers = [...new Set([...B.stickers, ...A.stickers])];
  m.stats = { ...B.stats };
  Object.entries(A.stats).forEach(([k, v]) => {
    const o = m.stats[k];
    if (!o || (v.last || 0) > (o.last || 0) || ((v.last || 0) === (o.last || 0) && (v.c + v.w) > (o.c + o.w))) m.stats[k] = v;
  });
  const seen = new Set();
  m.log = [...A.log, ...B.log].sort((x, y) => x.t - y.t).filter(x => !seen.has(x.t) && seen.add(x.t)).slice(-400);
  const sa = A.streak.last || '', sb2 = B.streak.last || '';
  m.streak = sa > sb2 ? A.streak : sb2 > sa ? B.streak : { last: B.streak.last, count: Math.max(A.streak.count, B.streak.count) };
  m.best = Math.max(A.best, B.best);
  m.tablesDone = [...new Set([...B.tablesDone, ...A.tablesDone])];
  const days = new Set(B.challenge.hist.map(h => h.d));
  m.challenge = {
    on: set.challenge.on,
    settled: [A.challenge.settled, B.challenge.settled].filter(Boolean).sort().pop() || null,
    hist: [...B.challenge.hist, ...A.challenge.hist.filter(h => !days.has(h.d))].sort((x, y) => x.d < y.d ? -1 : 1).slice(-120)
  };
  m.id = B.id;
  return m;
}
const localIdx = id => data.profiles.findIndex(p => p.id === id);
// הגדרות המשפחה: כל שדה מתעדכן לפי מי ששינה אותו אחרון
function famFromRow(f) {
  const st = f.settings || {};
  return { pin: st.pin || null, pinAt: st.pinAt != null ? st.pinAt : (Date.parse(f.updated_at) || 0), goal: st.goal || null, goalAt: st.goalAt || 0 };
}
function mergeFam(a, b) {
  const m = { ...b };
  if ((a.pinAt || 0) > (b.pinAt || 0)) { m.pin = a.pin; m.pinAt = a.pinAt; }
  if (a.goal && (!b.goal || (a.goalAt || 0) > (b.goalAt || 0))) { m.goal = a.goal; m.goalAt = a.goalAt; }
  return m;
}

// לא מציירים מחדש מסך שמקלידים בו או שבאמצע תרגול
const canRender = () => !BUSY.includes(view.name) && !(view.name === 'parent' && (!parentUnlocked || view.changing)) && !(view.name === 'account' && !user)
  && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('.goaledit'));
function schedulePull(ms = 700) { clearTimeout(pullTimer); pullTimer = setTimeout(() => pull(), ms); }
async function pull(manual = false) {
  if (!sb || !user) return;
  if (BUSY.includes(view.name)) { pendingPull = true; return; }
  if (pulling) { pendingPull = true; return; }
  pendingPull = false; pulling = true; setSync('syncing');
  try {
    const [{ data: rows, error: e1 }, { data: fam, error: e2 }] = await Promise.all([
      sb.from('kefel_kids').select('id,data,sort,deleted,rev'),
      sb.from('kefel_family').select('settings,updated_at').maybeSingle()
    ]);
    if (e1 || e2) throw (e1 || e2);
    try {
      const { data: kids, error: e3 } = await sb.from('kids').select('name:data->>name,log:data->log,challenge:data->challenge').eq('deleted', false);
      if (!e3 && kids) {
        data.other = {};
        kids.forEach(k => { if (k.name) data.other[k.name] = { log: (k.log || []).map(x => ({ t: x.t, first: x.first || 0 })).slice(-300), challenge: { hist: ((k.challenge || {}).hist || []).slice(-60) } }; });
        otherCache.map = null;
      }
    } catch (e) { /* האפליקציה השנייה לא חובה */ }
    otherFresh = true;
    if (BUSY.includes(view.name)) { pendingPull = true; setSync('ok'); return; }
    mergeRemote(rows || [], fam);
    setSync('ok');
    if (canRender()) render();
    if (manual) toast('מסונכרן ☁️');
    push();
  } catch (e) { setSync('error'); if (manual) toast('הסנכרון נכשל – ננסה שוב אחר כך'); }
  finally { pulling = false; if (pendingPull && !BUSY.includes(view.name)) schedulePull(1500); }
}
function mergeRemote(rows, fam) {
  const live = rows.filter(r => !r.deleted);
  if (!data.synced) {
    // מכשיר שמתחבר בפעם הראשונה: מאחדים לפי שם, כדי שלא יהיו כפילויות של אותו ילד
    data.profiles = data.profiles.filter(p => {
      if (rows.some(r => r.id === p.id)) return true;
      const twin = live.find(r => r.data && r.data.name === p.name);
      if (twin) { twin.data = mergeKid(p, { ...twin.data, id: twin.id }); twin._merged = true; return false; }
      if (isPristine(p) && live.length) return false;
      return true;
    });
    data.synced = true;
  }
  rows.forEach(r => {
    const i = localIdx(r.id);
    if (r.deleted) { if (i >= 0) data.profiles.splice(i, 1); data.dirty = data.dirty.filter(x => x !== r.id); return; }
    if (data.deleted.includes(r.id)) return;
    const remote = fixProfile({ ...r.data, id: r.id });
    if (i < 0) { data.profiles.push(remote); if (r._merged) markDirty(r.id); return; }
    const merged = mergeKid(data.profiles[i], remote);
    data.profiles[i] = merged;
    if (snapOf(merged) !== snapOf(fixProfile(clone(remote)))) markDirty(r.id);
  });
  data.profiles.forEach(p => { if (!rows.some(r => r.id === p.id)) markDirty(p.id); });
  // שני מכשירים שהתחברו לראשונה באותו רגע יכולים ליצור את אותו ילד פעמיים – מאחדים לפי שם (בכל המכשירים באותה דרך)
  const byName = {};
  data.profiles.forEach(p => { (byName[p.name] = byName[p.name] || []).push(p); });
  Object.values(byName).filter(l => l.length > 1).forEach(list => {
    list.sort((x, y) => x.id < y.id ? -1 : 1);
    let keep = list[0];
    list.slice(1).forEach(o => {
      keep = mergeKid(o, keep);
      data.profiles = data.profiles.filter(x => x.id !== o.id);
      data.dirty = data.dirty.filter(x => x !== o.id);
      if (rows.some(r => r.id === o.id) && !data.deleted.includes(o.id)) data.deleted.push(o.id);
    });
    data.profiles[localIdx(keep.id)] = keep; markDirty(keep.id);
  });
  const order = new Map(rows.map(r => [r.id, r.sort]));
  const pos = new Map(data.profiles.map((p, i) => [p.id, i]));
  const ord = p => order.has(p.id) ? order.get(p.id) : 1000 + pos.get(p.id);
  data.profiles.sort((x, y) => ord(x) - ord(y));
  if (fam) {
    const rf = famFromRow(fam), merged = mergeFam(data.family, rf);
    data.familyDirty = stable(merged) !== stable(rf);
    data.family = merged;
  } else data.familyDirty = true;
  resnap(); persist();
}

function schedulePush() { if (!sb || !user) return; clearTimeout(pushTimer); pushTimer = setTimeout(push, 1200); }
async function pushOne(id) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const p = data.profiles.find(x => x.id === id);
    if (!p) return true;
    const before = snapOf(p);
    const { data: row, error } = await sb.from('kefel_kids').select('data,rev,deleted').eq('id', id).maybeSingle();
    if (error) throw error;
    if (row && row.deleted) {
      const i = localIdx(id); if (i >= 0) data.profiles.splice(i, 1);
      data.dirty = data.dirty.filter(x => x !== id); return true;
    }
    const merged = row ? mergeKid(p, { ...row.data, id }) : clone(p);
    const sort = Math.max(0, localIdx(id));
    if (row && snapOf(merged) === snapOf(fixProfile({ ...row.data, id }))) {
      // הענן כבר מעודכן – אין מה לכתוב
    } else if (!row) {
      const { error: e } = await sb.from('kefel_kids').insert({ id, data: merged, sort, rev: 1 });
      if (e) { if (e.code === '23505') continue; throw e; }   // מכשיר אחר יצר את השורה באותו רגע
    } else {
      const { data: upd, error: e } = await sb.from('kefel_kids')
        .update({ data: merged, sort, rev: row.rev + 1, updated_at: new Date().toISOString() })
        .eq('id', id).eq('rev', row.rev).select('id');
      if (e) throw e;
      if (!upd || !upd.length) continue;                         // מכשיר אחר כתב בינתיים – ממזגים שוב
    }
    const i = localIdx(id);
    if (i < 0) return true;
    if (snapOf(data.profiles[i]) !== before) data.profiles[i] = mergeKid(data.profiles[i], merged);   // השתנה בזמן ההעלאה
    else { data.profiles[i] = merged; snap[id] = snapOf(merged); data.dirty = data.dirty.filter(x => x !== id); }
    return true;
  }
  return false;
}
async function push() {
  if (!sb || !user || pushing) return;
  if (!data.dirty.length && !data.deleted.length && !data.familyDirty) return;
  pushing = true; setSync('syncing');
  try {
    for (const id of [...data.dirty]) await pushOne(id);
    if (data.deleted.length) {
      const del = [...data.deleted];
      const { error } = await sb.from('kefel_kids').upsert(del.map(id => ({ id, data: {}, sort: 0, deleted: true, updated_at: new Date().toISOString() })));
      if (error) throw error;
      data.deleted = data.deleted.filter(id => !del.includes(id));
    }
    if (data.familyDirty) {
      const { data: f } = await sb.from('kefel_family').select('settings,updated_at').maybeSingle();
      if (f) data.family = mergeFam(data.family, famFromRow(f));
      const fs = data.family;
      const { error } = await sb.from('kefel_family').upsert({ user_id: user.id, settings: { pin: fs.pin, pinAt: fs.pinAt, goal: fs.goal, goalAt: fs.goalAt }, updated_at: new Date().toISOString() });
      if (error) throw error;
      data.familyDirty = false;
    }
    persist(); setSync('ok');
    if (canRender() && ['profiles', 'home', 'parent', 'stickers', 'board'].includes(view.name)) render();
  } catch (e) {
    setSync('error'); persist();
  } finally {
    pushing = false;
    if (syncState === 'ok' && (data.dirty.length || data.deleted.length)) schedulePush();
  }
}

/* ---------- חיבור מכשיר ---------- */
V.account = () => `
  <div class="topbar"><button class="icon" data-act="back" aria-label="חזרה">→</button><span class="who">☁️ חיבור המכשיר למשפחה</span></div>
  ${!sb ? '<div class="notice">אין כרגע חיבור לשרת. אפשר להמשיך לתרגל – הכול נשמר במכשיר.</div>' : user ? `
    <div class="card kid">
      <b>✅ המכשיר הזה מחובר למשפחה</b>
      <span class="mini">חשבון: <span dir="ltr">${esc(user.email || '')}</span></span>
      <span class="syncbadge ${syncState}">${syncLabel()}</span>
    </div>
    <button class="btn primary wide" data-act="pairNew">📱 חיבור מכשיר חדש</button>
    <button class="btn wide" data-act="syncNow">🔄 סנכרון עכשיו</button>
    <button class="btn ghost danger wide" data-act="logout">${view.confirmOut ? 'בטוח? זה מנתק גם את אפליקציית המילים במכשיר הזה. ללחוץ שוב' : 'ניתוק המכשיר הזה'}</button>` : `
    <p>כשהמכשיר מחובר, ההתקדמות, המטבעות והמדבקות של כל הילדים זהים בכל המכשירים בבית – גם כשמתרגלים במקביל.</p>
    <div class="notice">💡 מכשיר שכבר מחובר באפליקציית המילים מתחבר כאן לבד. אם לא, מקלידים קוד חיבור.</div>
    <div class="qcard">
      <p class="prompt" style="color:var(--ink)">🔑 מקלידים קוד חיבור</p>
      <p class="hint">את הקוד מקבלים במכשיר שכבר מחובר (כאן או באפליקציית המילים):<br>מסך הורה ← 📱 חיבור מכשיר חדש</p>
      <input class="inp pin" id="paircode" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" dir="ltr" placeholder="······">
      <button class="btn primary wide" data-act="redeemCode">חיבור</button>
    </div>`}`;
AFTER.account = () => { const el = document.getElementById('paircode'); if (el && !('ontouchstart' in window)) el.focus(); };

let pairTimer = null;
function qrSvg(text) {
  try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }
  catch (e) { return ''; }
}
const pairLink = code => APP_URL + '?pair=' + code;
function pairLeftText() {
  const left = Math.max(0, Math.round((view.until - Date.now()) / 1000));
  return left ? `תקף עוד ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · לחיבור של מכשיר אחד` : 'הקוד פג תוקף – יוצרים קוד חדש';
}
V.pairing = () => {
  const code = view.code || '', link = pairLink(code);
  const wa = 'https://wa.me/?text=' + encodeURIComponent(`לחיבור אפליקציית לוח הכפל למשפחה – לוחצים על הקישור:\n${link}\n\nאו פותחים את האפליקציה ומקלידים את הקוד: ${code}\n(תקף ל-10 דקות)`);
  return `
  <div class="topbar"><button class="icon" data-act="back" aria-label="חזרה">→</button><span class="who">📱 חיבור מכשיר חדש</span></div>
  <div class="qcard">
    <p class="prompt" style="color:var(--ink)">במכשיר החדש סורקים במצלמה</p>
    <div class="qr">${qrSvg(link)}</div>
    <p class="mini">או פותחים בו את האפליקציה ← "☁️ חיבור לסנכרון" ומקלידים:</p>
    <div class="paircode" dir="ltr">${esc(code.slice(0, 3))} ${esc(code.slice(3))}</div>
    <p class="mini" id="pairLeft">${pairLeftText()}</p>
    <a class="btn primary wide wa" href="${wa}" target="_blank" rel="noopener">💬 שליחה בוואטסאפ</a>
    <button class="btn wide" data-act="pairNew">🔄 קוד חדש</button>
  </div>
  <p class="hint">כל קוד מחבר מכשיר אחד, וגם את אפליקציית המילים באותו מכשיר.</p>`;
};
AFTER.pairing = () => {
  clearInterval(pairTimer);
  pairTimer = setInterval(() => {
    if (view.name !== 'pairing') { clearInterval(pairTimer); return; }
    const el = document.getElementById('pairLeft'); if (el) el.textContent = pairLeftText();
    if (Date.now() > view.until) clearInterval(pairTimer);
  }, 1000);
};
let redeeming = false;
async function redeemCode(code) {
  code = String(code || '').replace(/\D/g, '');
  if (code.length !== 6) return toast('הקוד הוא 6 ספרות');
  if (!sb) return toast('אין חיבור לשרת');
  if (redeeming) return;
  redeeming = true;
  try {
    toast('מחבר…');
    const { data: res, error } = await sb.functions.invoke('pair', { body: { action: 'redeem', code } });
    if (error || !res || !res.token_hash) {
      let e = ''; try { e = (await error.context.json()).error; } catch (x) { /* ignore */ }
      return toast(e === 'too_many' ? 'יותר מדי ניסיונות – נסו שוב בעוד כמה דקות' : 'הקוד לא נכון או שפג תוקפו');
    }
    const { error: ve } = await sb.auth.verifyOtp({ token_hash: res.token_hash, type: 'email' });
    if (ve) return toast('החיבור נכשל – בקשו קוד חדש');
    toast('המכשיר חובר למשפחה! ☁️');
    if (view.name === 'account') go('profiles');
  } finally { redeeming = false; }
}
Object.assign(A, {
  account() { go('account', { from: view.name }); },
  async pairNew() {
    if (!sb || !user) return toast('צריך שהמכשיר הזה יהיה מחובר');
    const from = view.name === 'pairing' ? view.from : view.name;
    toast('יוצר קוד…');
    const { data: res, error } = await sb.functions.invoke('pair', { body: { action: 'create' } });
    if (error || !res || !res.code) return toast('לא הצלחתי ליצור קוד – נסו שוב');
    go('pairing', { from, code: res.code, until: Date.now() + (res.expires_in || 600) * 1000 });
  },
  redeemCode() { redeemCode((document.getElementById('paircode') || {}).value); },
  syncNow() { pull(true); },
  async logout() {
    if (!view.confirmOut) { view.confirmOut = true; return render(); }
    await sb.auth.signOut(); parentUnlocked = false; toast('התנתקת – הנתונים נשארו במכשיר'); go('profiles');
  }
});

let PAIR_FROM_URL = (new URLSearchParams(location.search).get('pair') || '').replace(/\D/g, '');
if (PAIR_FROM_URL) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ } }
if (sb) {
  let channel = null;
  sb.auth.onAuthStateChange((event, session) => {
    const was = user;
    user = session ? session.user : null;
    if (PAIR_FROM_URL && event === 'INITIAL_SESSION') {
      const c = PAIR_FROM_URL; PAIR_FROM_URL = '';
      if (user) setTimeout(() => toast('המכשיר הזה כבר מחובר למשפחה ☁️'), 300);
      else setTimeout(() => redeemCode(c), 0);
    }
    if (!user) { setSync('off'); if (channel) { sb.removeChannel(channel); channel = null; } if (canRender()) render(); return; }
    if (!was) {
      setTimeout(() => pull(), 0);
      // עדכון מיידי כשמכשיר אחר שומר
      try { channel = sb.channel('kefel-kids').on('postgres_changes', { event: '*', schema: 'public', table: 'kefel_kids' }, () => schedulePull(800)).subscribe(); } catch (e) { channel = null; }
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  window.addEventListener('online', () => pull());
  setInterval(() => { if (document.visibilityState === 'visible') pull(); }, 30000);
}

render();
