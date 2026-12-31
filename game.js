{
const $ = id => document.getElementById(id), T = THREE, BANKS = window.BANKS, L = 2, LET = ['أ', 'ب', 'ج'], LC = ['#1d8a91', '#ffc93c', '#c94f7c'];
// وقت السؤال: الركض يهدأ والممر يخلو، والبوابة تصل مع نهاية العداد
const TIME = 30, SLOW = 3;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
// المادة المختارة: من الرابط (#اسم-البنك)، ثم آخر اختيار، ثم أول مادة. لكل مادة تقدّم محفوظ وحده.
let B, KEY, save;
const subject = b => { B = b; KEY = 'runquiz:' + B.id; save = { ok: {}, best: 0 }; try { save = JSON.parse(localStorage[KEY]) || save; } catch (e) { } try { localStorage.rqBank = B.id; } catch (e) { } };
{ let id = location.hash.slice(1); if (!BANKS.some(b => b.id == id)) try { id = localStorage.rqBank; } catch (e) { } subject(BANKS.find(b => b.id == id) || BANKS[0]); }
const store = () => { try { localStorage[KEY] = JSON.stringify(save); } catch (e) { } };

/* ---------- المشهد ---------- */
const R = new T.WebGLRenderer({ canvas: $('cv'), antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.shadowMap.enabled = true;
const S = new T.Scene(), HZ = '#fbeed6'; S.fog = new T.Fog(HZ, 45, 125);
const cam = new T.PerspectiveCamera(60, 1, .1, 300);
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
S.background = new T.Color(HZ);
// لوحة فيها كتابة عربية: تُرسم مرة أخرى بعد وصول الخط
const sign = (w, h, f) => { const t = tex(w, h, f); document.fonts && document.fonts.load('60px Lalezar', 'اختبار').then(() => { f(t.image.getContext('2d'), w, h); t.needsUpdate = true; }).catch(() => { }); return t; };
const write = (g, s, x, y, px, c) => { g.fillStyle = c; g.font = px + 'px Lalezar,Tahoma'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(s, x, y); };
S.add(new T.HemisphereLight('#ffffff', '#e8c9a0', .8));
const sun = new T.DirectionalLight('#fff6e4', .5); sun.position.set(-7, 14, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 14, bottom: -22, far: 60 }); S.add(sun, sun.target); sun.target.position.z = -6;
const mats = {}, M = c => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color: c }));
const add = (p, g, c, x, y, z) => { const m = new T.Mesh(g, typeof c == 'string' ? M(c) : c); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
const geo = {}, rb = (w, h, d, r = .06) => {
  const k = [w, h, d, r].join(); if (geo[k]) return geo[k];
  const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.lineTo(-a, -b);
  const g = new T.ExtrudeGeometry(s, { depth: d - 2 * r, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 2 }); g.translate(0, 0, -d / 2 + r); return geo[k] = g;
};
const box = (p, w, h, d, c, x, y, z, r) => add(p, rb(w, h, d, r), c, x, y, z);
const ball = (p, r, c, x, y, z) => add(p, new T.SphereGeometry(r, 16, 12), c, x, y, z);

// أرضية الممر: ثلاثة مسارات من البلاط
const gt = tex(512, 256, (g, w, h) => {
  for (let l = 0; l < 3; l++) for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) { g.fillStyle = (a + b + l) % 2 ? ['#e9d3ae', '#f0dfc2', '#e9d3ae'][l] : ['#f3e3c8', '#f8ecd8', '#f3e3c8'][l]; g.fillRect(w / 3 * (l + a / 2), h / 3 * b, w / 6 + 1, h / 3 + 1); }
  g.strokeStyle = '#d8bf97'; g.lineWidth = 2; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(w / 6 * i, 0); g.lineTo(w / 6 * i, h); g.stroke(); } for (let i = 0; i <= 3; i++) { g.beginPath(); g.moveTo(0, h / 3 * i); g.lineTo(w, h / 3 * i); g.stroke(); }
  g.fillStyle = '#ee4b2f'; for (const x of [w / 3, w * 2 / 3]) for (const y of [20, 148]) g.fillRect(x - 5, y, 10, 72);
});
gt.wrapT = T.RepeatWrapping; gt.repeat.y = 180 / 4;
const flat = (w, m, x, y) => { const p = new T.Mesh(new T.PlaneGeometry(w, 180), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, -75); p.receiveShadow = true; S.add(p); return p; };
flat(L * 3, new T.MeshLambertMaterial({ map: gt }), 0, 0);
for (const s of [-1, 1]) flat(1.6, M('#12757c'), s * 3.8, .01);
flat(9.4, new T.MeshBasicMaterial({ color: '#fff8ea' }), 0, 7).rotation.x = Math.PI / 2;
// جدران الممر: قاعات وخزائن ونوافذ ولوحات إعلان
const sides = [], LEN = 132, glow = new T.MeshBasicMaterial({ color: '#ffffff' }), glass = new T.MeshBasicMaterial({ color: '#8fd6dc' });
const bx = (g, w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), typeof m == 'string' ? M(m) : m); b.position.set(x, y, z); g.add(b); return b; };
const board = sign(256, 160, (g, w, h) => { g.fillStyle = '#d99a5b'; g.fillRect(0, 0, w, h); [['#fffdf8', 14, 16, 70, 92], ['#ffc93c', 96, 24, 62, 62], ['#8fd6dc', 172, 14, 68, 84], ['#fde6df', 100, 98, 130, 48]].forEach(([c, x, y, a, b]) => { g.fillStyle = c; g.fillRect(x, y, a, b); g.fillStyle = '#ee4b2f'; g.beginPath(); g.arc(x + a / 2, y + 6, 5, 0, 7); g.fill(); g.fillStyle = '#14323a55'; for (let i = 0; i < 3; i++) g.fillRect(x + 10, y + 22 + i * 12, a - 20, 4); }); });
for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
  const g = new T.Group(), X = s * 4.6, F = s * 4.42;
  bx(g, .3, 5.2, 11, '#f7dfb6', X, 4.4, 0); bx(g, .34, 1.8, 11, '#1d8a91', X, .9, 0); bx(g, .4, .12, 11, '#fffdf8', X, 1.85, 0); bx(g, .4, .35, 11, '#fffdf8', X, 6.8, 0);
  const k = (i + (s > 0 ? 2 : 0)) % 4;
  if (k == 0) { // باب قاعة
    bx(g, .16, 3.7, 2.7, '#fffdf8', F, 1.85, 0); bx(g, .2, 3.4, 2.3, pick(['#ee4b2f', '#e8a21c', '#c94f7c']), F, 1.7, 0); for (const z of [-.55, .55]) bx(g, .24, 1.0, .6, glass, F, 2.4, z); bx(g, .3, .1, .5, '#fffdf8', F, 1.5, .1);
    const n = 100 + i * 2 + (s > 0 ? 1 : 0), p = new T.Mesh(new T.PlaneGeometry(2.3, .7), new T.MeshBasicMaterial({ map: sign(256, 78, (c, w, h) => { c.fillStyle = '#14323a'; c.fillRect(0, 0, w, h); write(c, 'قاعة ' + n, w / 2, h / 2 + 4, 52, '#fffdf8'); }) })); p.position.set(s * 4.4, 4.2, 0); p.rotation.y = -s * Math.PI / 2; g.add(p);
  } else if (k == 1) { // خزائن
    for (let j = 0; j < 6; j++) { const z = -3.4 + j * 1.35; bx(g, .8, 3, 1.28, ['#ffc93c', '#f0492e', '#ffc93c', '#8fc4bd', '#f0492e', '#8fc4bd'][j], s * 4.1, 1.5, z); for (const y of [2.3, 2.5, 2.7]) bx(g, .84, .06, .7, '#14323a', s * 4.1, y, z); bx(g, .88, .3, .08, '#fffdf8', s * 4.1, 1.5, z + .4); }
  } else if (k == 2) { // نوافذ
    for (const z of [-2.6, 2.6]) { bx(g, .36, 3, 3.6, '#fffdf8', X, 4, z); bx(g, .4, 2.6, 3.2, glass, X, 4, z); bx(g, .44, 2.6, .12, '#fffdf8', X, 4, z); bx(g, .44, .12, 3.2, '#fffdf8', X, 4, z); }
    for (const z of [0]) { add(g, new T.CylinderGeometry(.38, .28, .7, 10), '#ee4b2f', s * 4, .35, z); for (let j = 0; j < 6; j++) { const l = add(g, new T.ConeGeometry(.16, 1.5, 5), j % 2 ? '#2f9160' : '#3ba970', s * 4 + Math.cos(j) * .22, 1.3, z + Math.sin(j) * .22); l.rotation.set(Math.sin(j) * .4, 0, -Math.cos(j) * .4); } }
  } else { // لوحة إعلانات ومقعد
    bx(g, .2, 2.5, 4.2, '#8a5a34', F, 3.6, 0); const p = new T.Mesh(new T.PlaneGeometry(3.9, 2.2), new T.MeshLambertMaterial({ map: board })); p.position.set(s * 4.3, 3.6, 0); p.rotation.y = -s * Math.PI / 2; g.add(p); bx(g, .8, .14, 3.6, '#c9824a', s * 4, .8, 0); for (const z of [-1.4, 1.4]) bx(g, .6, .8, .14, '#14323a', s * 4, .4, z);
  }
  if (s > 0) { bx(g, 3.4, .1, 1.1, glow, 0, 6.93, 0); bx(g, 9, .3, .4, '#f7dfb6', 0, 6.85, 5.4); }
  g.position.z = 6 - i * 11; S.add(g); sides.push(g);
}
bx(S, 9.6, 7.2, .3, '#f3d3a6', 0, 3.6, 21);
// قاعة الاختبار في نهاية الممر
const fin = new T.Group(); {
  for (const s of [-1, 1]) { bx(fin, 1.3, 5.2, .6, '#ee4b2f', s * 3.85, 2.6, 0); const d = bx(fin, .16, 4.9, 2.5, '#ffc93c', s * 3.1, 2.45, -1.4); d.rotation.y = s * .12; }
  bx(fin, 9, 1.9, .7, '#ee4b2f', 0, 6.05, 0);
  const p = new T.Mesh(new T.PlaneGeometry(6, 1.45), new T.MeshBasicMaterial({ map: sign(512, 124, (c, w, h) => { c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, h); write(c, 'قاعة الاختبار', w / 2, h / 2 + 6, 92, '#14323a'); }) })); p.position.set(0, 5.95, .4); fin.add(p); fin.visible = false; S.add(fin);
}

/* ---------- الشخصيات ---------- */
function person(o) {
  const g = new T.Group(), b = new T.Group(); g.add(b);
  box(b, .62, .72, .36, o.top, 0, 1.12, 0, .1); box(b, .56, .2, .34, o.leg, 0, .74, 0, .08);
  const head = new T.Group(); head.position.y = 1.78; b.add(head); ball(head, .3, o.skin, 0, 0, 0);
  for (const s of [-1, 1]) { ball(head, .07, o.skin, s * .3, -.02, 0); ball(head, .04, '#10333b', s * .11, .03, -.28); }
  const limb = (x, y, len, w, c, end, ec) => { const u = new T.Group(); u.position.set(x, y, 0); b.add(u); box(u, w, len, w, c, 0, -len / 2 + .05, 0, .06); const l = new T.Group(); l.position.y = -len + .06; u.add(l); box(l, w * .92, len, w * .92, c, 0, -len / 2 + .04, 0, .06); end == 'foot' ? box(l, w * 1.1, .15, .38, ec, 0, -len + .02, -.08, .05) : ball(l, .1, ec, 0, -len, 0); return { u, l }; };
  const legs = [-1, 1].map(s => limb(s * .16, .7, .35, .23, o.leg, 'foot', o.shoe)), arms = [-1, 1].map(s => limb(s * .4, 1.4, .33, .19, o.top, 'hand', o.skin));
  g.userData = { b, head, legs, arms }; S.add(g); return g;
}
const P = person({ top: '#f0492e', leg: '#24566a', skin: '#d99a6c', shoe: '#ffffff' });
{ const { b, head } = P.userData; const hair = ball(head, .32, '#2b1c18', 0, .07, .05); hair.scale.y = .9; box(b, .5, .6, .26, '#ffc93c', 0, 1.14, .3, .1); box(b, .36, .26, .1, '#f2a91f', 0, 1.0, .45, .04); for (const s of [-1, 1]) box(b, .09, .62, .06, '#f2a91f', s * .2, 1.14, -.19, .02); const bk = box(b, .2, .3, .1, '#ffffff', .12, 1.5, .28, .02); bk.rotation.z = -.15; }
// ورقة الاختبار
const C = person({ top: '#14323a', leg: '#14323a', skin: '#fffdf8', shoe: '#ee4b2f' });
{
  const { b, head, arms, legs } = C.userData; b.children.slice(0, 2).forEach(m => b.remove(m)); b.remove(head);
  arms.forEach((a, i) => { a.u.position.x = i ? .74 : -.74; a.u.position.y = 1.55; for (const q of [a.u, a.l]) q.scale.set(.75, 1, .75); });
  box(b, 1.4, 1.85, .12, '#fffdf8', 0, 1.62, 0, .04);
  const face = (f, z, ry) => { const p = new T.Mesh(new T.PlaneGeometry(1.32, 1.77), new T.MeshLambertMaterial({ map: sign(384, 512, f) })); p.position.set(0, 1.62, z); p.rotation.y = ry; b.add(p); };
  const paper = (g, w, h) => { g.fillStyle = '#fef6ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfc9e8'; for (let y = 92; y < h - 20; y += 40) g.fillRect(24, y, w - 48, 6); write(g, 'ورقة الاختبار', w / 2, 48, 62, '#1b1233'); };
  face((g, w, h) => { // الظهر: أسئلة ودرجة
    paper(g, w, h); for (let i = 0; i < 4; i++) { const y = 118 + i * 80; g.fillStyle = '#1b1233'; g.fillRect(150, y, 200, 13); for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(336 - j * 66, y + 40, 12, 0, 7); g.fillStyle = j == i % 3 ? '#f0603e' : '#fff'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1b1233'; g.stroke(); } }
    g.strokeStyle = '#ee4b2f'; g.lineWidth = 9; g.beginPath(); g.arc(82, 436, 48, 0, 7); g.stroke(); write(g, '؟', 82, 442, 78, '#ee4b2f');
  }, .075, 0);
  face((g, w, h) => { // الوجه: حواجب مائلة، حدقتان برتقاليتان، وأسنان مثلثة
    paper(g, w, h); const K = '#1b1233';
    for (const s of [-1, 1]) { const x = w / 2 + s * 78, y = 206; g.beginPath(); g.arc(x, y, 54, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 9; g.strokeStyle = K; g.stroke(); g.beginPath(); g.arc(x - s * 6, y + 8, 22, 0, 7); g.fillStyle = '#f0603e'; g.fill();
      g.save(); g.beginPath(); g.moveTo(x + s * 74, 60); g.lineTo(x + s * 74, 116); g.lineTo(x - s * 54, 172); g.lineTo(x - s * 54, 60); g.clip(); g.fillStyle = '#fef6ea'; g.fillRect(x - 64, 138, 128, 40); g.restore();
      g.lineWidth = 24; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x + s * 72, 112); g.lineTo(x - s * 52, 170); g.stroke(); }
    g.fillStyle = K; g.beginPath(); g.moveTo(74, 302); g.quadraticCurveTo(w / 2, 284, w - 74, 302); g.quadraticCurveTo(w - 78, 452, w / 2, 456); g.quadraticCurveTo(78, 452, 74, 302); g.fill();
    g.fillStyle = '#fef6ea'; for (let i = 0; i < 7; i++) { const x = 82 + i * 31.5, y = 303 - Math.sin((i + .5) / 7 * Math.PI) * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 31, y); g.lineTo(x + 15.5, y + (i % 2 ? 58 : 50)); g.fill(); }
  }, -.075, Math.PI);
  const pen = new T.Group(); pen.position.set(0, -.36, -.1); pen.rotation.x = .5; arms[1].l.add(pen); add(pen, new T.CylinderGeometry(.075, .075, 1, 10), '#ee4b2f', 0, .2, 0); add(pen, new T.ConeGeometry(.075, .2, 10), '#14323a', 0, .8, 0);
}
C.scale.setScalar(1.05);
function pose(g, ph, amp) {
  const { b, legs, arms } = g.userData;
  [0, 1].forEach(i => { const s = Math.sin(ph + i * Math.PI); legs[i].u.rotation.x = s * amp; legs[i].l.rotation.x = -Math.max(0, Math.cos(ph + i * Math.PI)) * amp * 1.3 - .1; arms[i].u.rotation.x = -s * amp * .9; arms[i].l.rotation.x = 1.2; });
  b.position.y = Math.abs(Math.cos(ph)) * .1; b.rotation.x = -.14;
}

/* ---------- العوائق ---------- */
const plain = (p, w, h, d, m, x, y, z) => add(p, new T.BoxGeometry(w, h, d), m, x, y, z), BK = ['#ee4b2f', '#1d8a91', '#ffc93c', '#c94f7c', '#14323a', '#3ba970', '#fffdf8'];
const hush = new T.MeshLambertMaterial({ map: sign(384, 180, (g, w, h) => { g.fillStyle = '#ffc93c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#14323a'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); write(g, 'هدوء', w / 2, h / 2 + 6, 116, '#14323a'); }) });
const spines = tex(512, 128, (g, w, h) => { g.fillStyle = '#5b3a22'; g.fillRect(0, 0, w, h); let x = 4; while (x < w - 18) { const a = 14 + Math.random() * 16, t = 12 + Math.random() * 26; g.fillStyle = pick(BK); g.fillRect(x, t, a, h - t); g.fillStyle = '#ffffff66'; g.fillRect(x + 3, t + 16, a - 6, 6); x += a + 2; } }); spines.wrapS = T.RepeatWrapping;
const make = {
  low() {
    const g = new T.Group();
    if (Math.random() < .5) { // طاولة وكرسي
      box(g, 1.7, .1, .75, '#c9824a', 0, .92, 0, .03); for (const x of [-.72, .72]) for (const z of [-.28, .28]) plain(g, .08, .9, .08, '#14323a', x, .45, z); plain(g, 1.5, .4, .05, '#e09a5e', 0, .66, .3); const p = plain(g, .5, .02, .36, '#fffdf8', .25, .99, 0); p.rotation.y = .3; box(g, .7, .08, .6, '#1d8a91', 0, .52, -.75, .03); box(g, .7, .6, .08, '#1d8a91', 0, .95, -1.05, .03);
    } else { let y = 0; for (let i = 0; i < 5; i++) { const h = rnd(.16, .22), b = box(g, rnd(1.35, 1.65), h, .8, BK[(i * 2 + (Math.random() * 2 | 0)) % 6], rnd(-.06, .06), y + h / 2, 0, .03); b.rotation.y = rnd(-.12, .12); plain(g, 1.2, h * .6, .82, '#fffdf8', 0, y + h / 2, 0).rotation.y = b.rotation.y; y += h; } }
    return g;
  },
  high() { const g = new T.Group(); for (const s of [-1, 1]) plain(g, .05, 4.4, .05, '#14323a', s * .7, 4.7, 0); plain(g, 1.9, 1.05, .14, hush, 0, 2.0, 0); return g; },
  train() { // عربات كتب طويلة
    const g = new T.Group(), c = pick(['#1d8a91', '#e8a21c', '#c94f7c']);
    for (let i = 0; i < 3; i++) {
      const z = -2.25 - i * 4.75; box(g, 1.75, .16, 4.4, c, 0, .32, z, .04); box(g, 1.75, .14, 4.4, c, 0, 2.75, z, .04); for (const e of [-2.12, 2.12]) plain(g, 1.75, 2.4, .12, c, 0, 1.54, z + e); plain(g, 1.6, .1, 4.2, c, 0, 1.52, z);
      for (const y of [.94, 2.12]) { const m = new T.Mesh(new T.BoxGeometry(1.5, 1.0, 4.1), new T.MeshLambertMaterial({ map: spines })); m.position.set(0, y, z); g.add(m); }
      for (const x of [-.7, .7]) for (const e of [-1.8, 1.8]) { const w = add(g, new T.CylinderGeometry(.15, .15, .1, 12), '#14323a', x, .15, z + e); w.rotation.z = Math.PI / 2; }
    }
    const f = new T.Mesh(new T.PlaneGeometry(1.35, 1.9), new T.MeshLambertMaterial({ map: front })); f.position.set(0, 1.56, .0); g.add(f); return g;
  },
  coin() { const g = new T.Group(), p = new T.Group(); p.position.y = .95; p.rotation.z = .5; g.add(p); add(p, new T.CylinderGeometry(.1, .1, .62, 6), '#ffc93c', 0, 0, 0); add(p, new T.ConeGeometry(.1, .2, 6), '#f3d3a6', 0, .41, 0); add(p, new T.CylinderGeometry(.105, .105, .13, 6), '#ee4b2f', 0, -.36, 0); return g; }
};
const front = tex(192, 256, (g, w, h) => { g.fillStyle = '#5b3a22'; g.fillRect(0, 0, w, h); for (const y of [0, 130]) { let x = 6; while (x < w - 16) { const a = 16 + Math.random() * 14, t = 14 + Math.random() * 24; g.fillStyle = pick(BK); g.fillRect(x, y + t, a, 118 - t); g.fillStyle = '#ffffff77'; g.fillRect(x + 3, y + t + 18, a - 6, 6); x += a + 2; } g.fillStyle = '#c9824a'; g.fillRect(0, y + 118, w, 12); } });
const pool = { low: [], high: [], train: [], coin: [] }; let obs = [];
const put = (k, lane, z) => { const g = pool[k].pop() || make[k](); g.position.set(lane * L, 0, z); g.visible = true; S.add(g); obs.push({ k, lane, g, len: k == 'train' ? 14 : .3 }); };
const drop = o => { S.remove(o.g); pool[o.k].push(o); pool[o.k][pool[o.k].length - 1] = o.g; };
// البوابات
const gates = [0, 1, 2].map(i => {
  const g = new T.Group(), m = new T.MeshLambertMaterial({ color: '#1d8a91' }); for (const s of [-1, 1]) add(g, rb(.2, 3, .3), m, s * .86, 1.5, 0); add(g, rb(1.92, 1.1, .34), m, 0, 3.3, 0);
  const draw = () => tex(128, 80, (c, w, h) => { c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, h); c.fillStyle = '#10333b'; c.font = '66px Lalezar,Tahoma'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(LET[i], w / 2, h / 2 + 4); });
  const sg = new T.Mesh(new T.PlaneGeometry(1.5, .85), new T.MeshBasicMaterial({ map: draw() })); sg.position.set(0, 3.3, .18); g.add(sg); document.fonts && document.fonts.load('66px Lalezar', 'أبج').then(() => { sg.material.map = draw(); sg.material.needsUpdate = true; }).catch(() => { });
  const v = new T.Mesh(new T.PlaneGeometry(1.55, 2.75), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .28, depthWrite: false })); v.position.y = 1.38; g.add(v);
  const f = new T.Mesh(new T.PlaneGeometry(L - .12, TIME * SLOW + 12), new T.MeshBasicMaterial({ color: LC[i], transparent: true, opacity: .45, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.set(0, .02, (TIME * SLOW + 12) / 2); g.add(f);
  g.userData = { m, v, sg, f }; g.visible = false; S.add(g); return g;
});

/* ---------- الصوت ---------- */
let AC, mute = false; try { mute = localStorage.rqMute == 1; } catch (e) { }
const beep = (f, t = .12, type = 'triangle', at = 0, v = .12) => { if (mute || !AC) return; const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g).connect(AC.destination); o.start(n); o.stop(n + t); };
const snd = { ok() { [523, 659, 784].forEach((f, i) => beep(f, .18, 'triangle', i * .08)); }, no() { beep(196, .3, 'sawtooth', 0, .07); beep(147, .35, 'sawtooth', .14, .07); }, coin() { beep(1175, .07, 'sine', 0, .06); }, jump() { beep(390, .1, 'sine'); }, hit() { beep(110, .22, 'square', 0, .08); } };
const icon = () => $('mute').innerHTML = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path fill="currentColor" d="M3 8h3l4-4v12l-4-4H3z"/>${mute ? '<path d="M13 8l4 4M17 8l-4 4"/>' : '<path d="M13 7.500a4 4 0 0 1 0 5M15.500 5a8 8 0 0 1 0 10"/>'}</svg>`;

/* ---------- حالة اللعبة ---------- */
let mode = 'menu', prev = '', topic = -1, focus = true, lane = 0, px = 0, y = 0, vy = 0, slide = 0, ph = 0, gap = 3, gapv = 3, inv = 0, score = 0, combo = 0, runT = 0, nextZ = 0, v = 0, dist = 0, cur = null, order = [], gz = 0, rush = false, shake = 0, freeL = 0, left = 0, away = 0, tick = 0;
let faceT = 0, turn = 0, side = innerWidth < innerHeight ? 1.3 : 1.75;
let queue = [], total = 0, done = 0, tried = 0, first = 0, missed = new Map(), seen = new Set(), tstat = {};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const show = id => { for (const s of ['menu', 'why', 'stop', 'over']) $(s).hidden = s != id; $('hud').hidden = id == 'menu' || id == 'over'; };
function hud() { [...$('gap').querySelectorAll('i')].forEach((e, i) => e.className = i < gap ? 'on' : ''); $('gap').className = gap < 2 ? 'low' : ''; $('prog').textContent = `${done} من ${total}`; $('score').textContent = score; }
let tt; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 800); };
function menu() {
  mode = 'menu'; turn = 0; clear(); show('menu'); $('ask').hidden = true; $('ttl').textContent = `${B.questions.length} سؤالًا في ${B.title}`;
  $('subj').replaceChildren(...BANKS.map(k => { const b = document.createElement('button'); b.textContent = k.title; b.setAttribute('aria-pressed', k == B); b.onclick = () => { subject(k); topic = -1; menu(); }; return b; }));
  const n = i => B.questions.filter((q, k) => (i < 0 || q.t == i) && save.ok[k]).length + '/' + B.questions.filter(q => i < 0 || q.t == i).length;
  $('topics').replaceChildren(...[-1, ...B.topics.keys()].map(i => { const b = document.createElement('button'); b.textContent = `${i < 0 ? 'الكل' : B.topics[i]} ${n(i)}`; b.setAttribute('aria-pressed', i == topic); b.onclick = () => { topic = i; menu(); }; return b; }));
  $('pace').replaceChildren(...[[true, 'أسئلة أكثر'], [false, 'جري أكثر']].map(([f, s]) => { const b = document.createElement('button'); b.textContent = s; b.setAttribute('aria-pressed', f == focus); b.onclick = () => { focus = f; menu(); }; return b; }));
}
function clear() { obs.forEach(drop); obs = []; gates.forEach(g => g.visible = false); fin.visible = false; }
function start(list) {
  queue = shuffle(list || [...B.questions.keys()].filter(i => topic < 0 || B.questions[i].t == topic)); total = queue.length; done = tried = first = score = 0; missed = new Map(); seen = new Set(); tstat = {}; go();
}
function go() { clear(); lane = px = y = vy = slide = combo = runT = inv = 0; gap = 3; gapv = 1; faceT = .9; turn = Math.PI; nextZ = -45; mode = 'run'; show(''); $('ask').hidden = true; hud(); }
function spawn() {
  const a = shuffle([-1, 0, 1]), hard = Math.min(1, dist / 1500); let len = 0; freeL = a[0];
  const kinds = [Math.random() < .3 ? pick(['low', 'high']) : '', Math.random() < .5 + hard * .3 ? pick(['low', 'high', 'train', 'train']) : '', Math.random() < .5 ? pick(['low', 'train', 'high']) : ''];
  kinds.forEach((k, i) => { if (k) { put(k, a[i], nextZ); if (k == 'train') len = 14; } });
  if (!kinds[0]) for (let i = 0; i < 4; i++) put('coin', a[0], nextZ - i * 1.8 + 2);
  nextZ -= len + v * 1.05 + 5;
}
function askQ() {
  cur = queue.shift(); const q = B.questions[cur]; order = q.o.length == 2 ? [0, null, 1] : shuffle([0, 1, 2]);
  mode = 'ask'; rush = false; gz = -TIME * SLOW - 4; left = tick = TIME; y = vy = slide = 0; clock();
  gates.forEach((g, i) => { g.visible = true; g.position.set((1 - i) * L, 0, gz); g.userData.m.color.set(order[i] == null ? '#8b9a9e' : LC[i]); g.userData.v.material.color.set('#fff'); g.userData.v.material.opacity = order[i] == null ? .9 : .28; g.userData.sg.visible = g.userData.f.visible = order[i] != null; });
  $('q').textContent = q.q;
  $('opts').replaceChildren(...order.map((o, i) => { const b = document.createElement('button'); if (o == null) { b.className = 'off'; b.tabIndex = -1; return b; } const l = document.createElement('b'), s = document.createElement('span'); l.textContent = LET[i]; b.style.setProperty('--c', LC[i]); s.textContent = q.o[o]; s.dir = 'auto'; b.append(l, s); b.onclick = () => { lane = 1 - i; mark(); }; return b; }));
  mark(); $('ask').hidden = false;
}
const mark = () => { if (mode != 'ask') return; [...$('opts').children].forEach((b, i) => { const on = order[i] != null && 1 - i == lane; b.classList.toggle('me', on); if (order[i] != null) b.setAttribute('aria-pressed', on); gates[i].userData.f.material.opacity = on ? .8 : .3; }); $('rush').disabled = order[1 - lane] == null; };
const clock = () => { const n = Math.max(0, Math.ceil(left)); $('sec').textContent = n; $('ask').classList.toggle('low', n <= 5); $('bar').firstElementChild.style.transform = `scaleX(${Math.max(0, left / TIME)})`; if (n < tick && n <= 5 && n > 0 && !rush) beep(880, .07, 'triangle', 0, .05); tick = n; };
const confirm_ = () => { if (mode == 'ask' && order[1 - lane] != null && left < TIME - .8) rush = true; }; // مهلة قصيرة حتى لا تُحسب قفزة متأخرة إجابةً
function answer() {
  const i = 1 - lane, q = B.questions[cur], ok = order[i] === q.a, right = order.indexOf(q.a); $('ask').hidden = true; tried++;
  const ts = tstat[q.t] = tstat[q.t] || [0, 0], fresh = !seen.has(cur); seen.add(cur); if (fresh) ts[1]++;
  gates.forEach(g => g.userData.f.visible = false); gates[right].userData.m.color.set('#0b8a5b'); if (!ok && order[i] != null) gates[i].userData.m.color.set('#f0492e');
  runT = 0; nextZ = -60; mode = 'run';
  if (ok) { done++; combo++; if (fresh) { first++; ts[0]++; } save.ok[cur] = 1; score += 100 * Math.min(combo, 5); gap = Math.min(3, gap + 1); snd.ok(); toast(combo > 1 ? `صحيح ×${Math.min(combo, 5)}` : 'صحيح'); if (!queue.length) { store(); hud(); fin.position.z = -62; fin.visible = true; } }
  else { combo = 0; gap--; missed.set(cur, 1); delete save.ok[cur]; queue.splice(Math.min(3, queue.length), 0, cur); snd.no(); mode = 'why'; $('wh').textContent = gap > 0 ? 'الورقة اقتربت' : 'أمسكتك ورقة الاختبار'; $('wq').textContent = q.q; $('wa').textContent = q.o[q.a]; $('wy').textContent = q.why || ''; $('cont').textContent = gap > 0 ? 'أكمل الجري' : 'النتيجة'; show('why'); $('cont').focus({ preventScroll: true }); }
  store(); hud();
}
function hurt() { inv = 1.6; combo = 0; gap--; shake = calm ? 0 : .35; snd.hit(); hud(); if (gap <= 0) end(false); }
function end(win) {
  mode = 'over'; $('ask').hidden = true; if (score > save.best) save.best = score; store(); show('over'); snd[win ? 'ok' : 'no']();
  $('oh').textContent = win ? 'وصلت القاعة وأنت جاهز' : 'أمسكتك ورقة الاختبار'; $('os').textContent = `أتقنت ${done} من ${total}. من أول محاولة: ${first} من ${seen.size}. النقاط ${score}، وأفضل نتيجة ${save.best}.`;
  $('ot').replaceChildren(...Object.entries(tstat).filter(() => B.topics.length > 1).map(([t, [a, n]]) => { const r = document.createElement('div'); r.className = 'tp'; const s = document.createElement('span'), d = document.createElement('div'), f = document.createElement('i'), c = document.createElement('span'); s.textContent = B.topics[t]; f.style.width = a / n * 100 + '%'; d.append(f); c.textContent = `${a}/${n}`; r.append(s, d, c); return r; }));
  $('ol').replaceChildren(...[...missed.keys()].map(k => { const q = B.questions[k], l = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), w = document.createElement('div'); b.textContent = q.q; s.textContent = q.o[q.a]; w.textContent = q.why || ''; for (const e of [b, s, w]) e.dir = 'auto'; l.append(b, s, w); return l; }));
  $('again').textContent = win ? (missed.size ? 'راجع أخطائي' : 'العب مرة أخرى') : 'أكمل من حيث وقفت'; $('again').onclick = () => win ? start(missed.size ? [...missed.keys()] : null) : go();
}

/* ---------- التحكم ---------- */
const act = d => {
  if (mode != 'run' && mode != 'ask') return;
  if (d == 'r' || d == 'l') { const n = Math.max(-1, Math.min(1, lane + (d == 'r' ? 1 : -1))); if (n != lane) { const o = lane; lane = n; if (obs.some(b => b.k == 'train' && b.lane == n && b.g.position.z > -.4 && b.g.position.z - 14 < .4)) { lane = o; if (inv <= 0) hurt(); } mark(); } }
  else if (mode == 'ask') { if (d == 'u') confirm_(); }
  else if (d == 'u') { if (y <= 0) { vy = 9.2; slide = 0; snd.jump(); } } else { slide = .75; if (y > 0) vy = -14; }
};
const pauseG = () => { if (mode == 'run' || mode == 'ask') { prev = mode; mode = 'stop'; $('ask').hidden = true; show('stop'); } }, resume = () => { mode = prev; show(''); $('ask').hidden = mode != 'ask'; };
addEventListener('keydown', e => {
  const d = { ArrowRight: 'r', ArrowLeft: 'l', ArrowUp: 'u', ArrowDown: 'd', KeyD: 'r', KeyA: 'l', KeyW: 'u', KeyS: 'd' }[e.code]; if (d && (mode == 'run' || mode == 'ask')) { e.preventDefault(); if (!e.repeat) act(d); }
  if (e.code == 'Space' && mode == 'run') { e.preventDefault(); act('u'); } if (e.code == 'Enter' && mode == 'ask' && !e.target.closest?.('button')) { e.preventDefault(); confirm_(); } if (e.code == 'Escape' || e.code == 'KeyP') mode == 'stop' ? resume() : pauseG();
});
let sx, sy, sw = false; addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; sw = true; });
addEventListener('pointermove', e => { if (!sw) return; const a = e.clientX - sx, b = e.clientY - sy; if (Math.max(Math.abs(a), Math.abs(b)) < 26) return; sw = false; act(Math.abs(a) > Math.abs(b) ? (a > 0 ? 'r' : 'l') : (b < 0 ? 'u' : 'd')); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => sw = false);
document.addEventListener('visibilitychange', () => document.hidden && pauseG());
$('go').onclick = () => { try { AC = AC || new (window.AudioContext || webkitAudioContext)(); AC.resume(); } catch (e) { } start(); };
$('cont').onclick = () => { if (gap > 0) { mode = 'run'; show(''); } else end(false); };
$('res').onclick = resume; $('quit').onclick = $('home').onclick = menu; $('pause').onclick = pauseG; $('rush').onclick = confirm_;
$('mute').onclick = () => { mute = !mute; try { localStorage.rqMute = +mute; } catch (e) { } icon(); };

/* ---------- الحلقة ---------- */
const size = () => { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 74 : 56; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
function step(dt) {
  const live = mode == 'run' || mode == 'ask' || mode == 'menu';
  const want = mode == 'ask' ? (rush ? 46 : Math.max(1, Math.min(6, -gz / Math.max(left, .1)))) : mode == 'menu' ? 9 : Math.min(25, 16 + dist / 260);
  v += (want - v) * Math.min(1, dt * 5); if (!live) return;
  const d = v * dt; gt.offset.y += d / 4; ph += dt * (mode == 'ask' ? 4.5 + Math.min(v, 26) * .5 : 7 + Math.min(v, 26) * .42);
  for (const g of sides) { g.position.z += d; if (g.position.z > 14) g.position.z -= LEN; }
  if (mode == 'menu') { px += (0 - px) * dt * 5; y = 0; slide = 0; }
  else {
    dist += d; if (faceT > 0) faceT -= dt; else gapv += (gap - gapv) * Math.min(1, dt * 1.6); px += (lane * L - px) * Math.min(1, dt * 13); inv -= dt; slide -= dt; if (y > 0 || vy > 0) { y += vy * dt; vy -= 25 * dt; if (y <= 0) y = vy = 0; }
    for (const o of obs) {
      const z = o.g.position.z += d; if (o.k == 'coin') { o.g.rotation.y += dt * 4; if (Math.abs(z) < .6 && Math.abs(px - o.lane * L) < .8 && y < 1.2) { o.dead = 1; score += 5; snd.coin(); $('score').textContent = score; } }
      else if (mode == 'run' && inv <= 0 && z > -.3 && z - o.len < .3 && Math.abs(px - o.lane * L) < .95 && !(o.k == 'low' && y > .75) && !(o.k == 'high' && slide > 0 && y < .3)) {
        if (o.k == 'train') { const f = [-1, 0, 1].filter(l => !obs.some(b => b.k == 'train' && b.lane == l && b.g.position.z > -5 && b.g.position.z - 14 < 1)); f.sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane)); if (f.length) lane = f[0]; } else o.dead = 1; hurt(); if (mode != 'run') break;
      }
      if (z - o.len > 9) o.dead = 1;
    }
    obs = obs.filter(o => o.dead ? (drop(o), false) : true); nextZ += d;
    for (const g of gates) if (g.visible) { g.position.z += d; if (g.position.z > 9) g.visible = false; }
    if (fin.visible) { fin.position.z += d; if (fin.position.z > -1) end(true); }
    else if (mode == 'run') { runT += dt; if (runT < (focus ? 3 : 11)) { while (nextZ > -95) spawn(); } else if (queue.length && !obs.some(o => o.g.position.z - o.len < 1) && y <= 0) askQ(); }
    else if (mode == 'ask') { gz += d; if (!rush) { left -= dt; clock(); } if (gz >= -.2 || left <= 0) answer(); }
  }
}
function draw(dt) {
  const u = P.userData, low = slide > 0 && y < .3; pose(P, ph, y > 0 ? .35 : .95); P.position.set(px, y, 0); P.rotation.z = (px - lane * L) * .12; P.rotation.y = (px - lane * L) * .25;
  if (low) { u.b.rotation.x = 1.15; u.b.position.set(0, .05, .1); u.legs.forEach(l => { l.u.rotation.x = .35; l.l.rotation.x = -.1; }); } else u.b.position.z = 0;
  P.visible = !(inv > 0 && mode == 'run' && Math.sin(inv * 30) > .3);
  pose(C, ph * .96 + 1, .9); const m = mode == 'menu', caught = mode == 'over' && gap <= 0;
  away += ((mode == 'ask' && !rush ? 1 : 0) - away) * Math.min(1, dt * 3); // الورقة تبتعد أثناء السؤال
  C.position.set(m ? 1.7 : px * .9 + side, 0, m ? 2 : caught ? .7 : Math.max(2.5, 1 + gapv * gapv * .75) + away * 9); {
    const { arms, b } = C.userData, look = !m && (faceT > 0 || mode == 'why' || mode == 'over'); // تلتفت إليك لترى وجهها
    arms[0].u.rotation.x = 1.5 + Math.sin(ph) * .2; if (look) b.rotation.x = .08;
    turn += ((look ? Math.PI : 0) - turn) * Math.min(1, dt * 9); C.rotation.y = turn;
  }
  side += ((lane > 0 ? -1 : 1) * (cam.aspect < 1 ? 1.3 : 1.75) - side) * Math.min(1, dt * 6); shake = Math.max(0, shake - dt); const por = cam.aspect < 1;
  if (m) { cam.position.set(por ? 3.4 : 4.2, 2.3, -5.4); cam.lookAt(por ? .7 : .5, por ? -.35 : .45, 1); }
  else { cam.position.set(px * .55 + rnd(-shake, shake), 4.7, por ? 7.4 : 7); cam.lookAt(px * .45, por ? 1.9 : 1.7, -7); }
  R.render(S, cam);
}
let last = 0; const loop = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; step(dt); draw(dt); requestAnimationFrame(loop); };
icon(); menu(); requestAnimationFrame(loop);
window.__game = { get s() { return { mode, lane, gap, done, total, score, y, gz, queue: queue.length, obs: obs.map(o => [o.k, o.lane, o.g.position.z]) }; }, act, step, right: () => 1 - order.indexOf(B.questions[cur].a), set: l => { lane = l; mark(); }, rush: () => rush = true, get left() { return left; } };
}
