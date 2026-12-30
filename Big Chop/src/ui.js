// HUD, menus and pop-ups (DOM over the 3D canvas).
import { BAYS, FISH, GEAR, OUTFITS, GIFTS, ORDERS, ALBUM, ALBUM_PEARLS, STARS, needXp, fmt } from './data.js';
import * as P from './save.js';
import { cropShot, fitShot, liveFit, treasureShot } from './view.js';
import { fx, sync } from './audio.js';
const $ = id => document.getElementById(id), IC = { cash: 0, pearl: 1, map: 2, album: 3, gift: 4, gear: 5, orders: 6, trophy: 7, gold: 8 };
export const ic = k => `<span class="ic" style="background-image:url('${(lib.getAsset('icons') || {}).url || ''}');background-position:${IC[k] % 3 * 50}% ${(IC[k] / 3 | 0) * 50}%"></span>`;
const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
let A = {}, floats = [], fi = 0, shown = -1, toastQ = [], toastT = 0, cardQ = [], cardT = 0, hps = [], openId = '', seen = '';

export function mount(actions, edit) {
  A = actions; const h = $('hud'); toastQ = []; cardQ = []; toastT = cardT = 0; openId = '';
  h.innerHTML = edit ? '' : `<div id="lvl"><svg viewBox="0 0 104 104"><circle cx="52" cy="52" r="44" fill="#ef5a45" stroke="#17352f" stroke-width="16"/><circle id="xp" cx="52" cy="52" r="44" fill="none" stroke="#ffd23a" stroke-width="9" stroke-dasharray="0 999" transform="rotate(-90 52 52)" stroke-linecap="round"/></svg><b class="o"></b></div>
  <div id="cash" class="pill">${ic('cash')}<span></span></div><div id="pearl" class="pill">${ic('pearl')}<span></span></div>
  <button id="set" class="rb" aria-label="Settings"><svg viewBox="0 0 24 24" fill="none" stroke="#17352f" stroke-width="3" stroke-linecap="round"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6" fill="#5fb8ff"/><circle cx="8" cy="17" r="2.6" fill="#ff9a4d"/></svg></button>
  <button id="b0" class="rb" aria-label="Daily">${ic('gift')}</button><button id="b1" class="rb" aria-label="Album">${ic('album')}</button><button id="b2" class="rb" aria-label="Map">${ic('map')}</button><button id="b3" class="rb" aria-label="Upgrades">${ic('gear')}</button>
  ${'<div class="hp"><i><u></u></i></div>'.repeat(6)}<div id="heat">${gic('kite')}<div class="bar"><i></i></div><b class="o">TAP!</b></div><div id="event"><span class="o"></span>${ic('gold')}<div class="bar"><i></i></div></div><div id="hunt"><span></span><i><u></u></i></div><div id="load" class="o"><em></em><i><u></u></i></div><div id="stick"><i></i></div>
  <div id="hint"><svg viewBox="0 0 24 28"><path d="M8 27c-3-4-6-7-6-10 0-2 2-2 4 1V4c0-3 4-3 4 0v8c1-2 4-1 4 1 1-2 4-1 4 1 1-1 4-1 4 2v5c0 3-2 6-3 6z" fill="#fff" stroke="#17352f" stroke-width="1.8" stroke-linejoin="round"/></svg></div><div id="card"></div><div id="toast" class="o"></div>` + '<div class="float o"></div>'.repeat(18);
  hps = [...h.querySelectorAll('.hp')].map(e => ({ e, f: null })); floats = [...h.querySelectorAll('.float')].map(e => ({ e, t: 9 })); if (edit) return;
  const b = (id, f) => { $(id).onclick = () => { fx.click(); f(); }; }; b('b0', daily); b('b1', () => album()); b('b2', map); b('b3', () => shop(0)); b('set', settings); $('shade').onclick = e => { if (e.target.id === 'shade') close(); }; $('shade').style.display = 'none'; dragScroll($('shade'));
}
// Click and drag scrolls any menu with a mouse or pen, with a short glide. Touch keeps the browser's own scrolling
function dragScroll(s) {
  if (s.dragOn) return; s.dragOn = true; let d = null, moved = false, raf = 0; const scale = () => s.getBoundingClientRect().height / 1280 || 1;
  s.addEventListener('pointerdown', e => {
    cancelAnimationFrame(raf); moved = false; d = null; if (e.pointerType === 'touch' || e.button !== 0) return;
    const list = $('list') || $('body'); if (list && $('sheet').contains(e.target) && list.scrollHeight > list.clientHeight + 2) d = { el: list, id: e.pointerId, y0: e.clientY, y: e.clientY, top: list.scrollTop, t: performance.now(), v: 0 };
  });
  s.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return; const k = scale(), dy = (e.clientY - d.y0) / k; if (!moved) { if (Math.abs(dy) < 9) return; moved = true; s.classList.add('drag'); try { s.setPointerCapture(d.id); } catch (q) { /* pointer already gone */ } }
    const now = performance.now(), dt = Math.max(1, now - d.t); d.v = d.v * .6 + (d.y - e.clientY) / k / dt * .4; d.y = e.clientY; d.t = now; d.el.scrollTop = d.top - dy;
  });
  const end = e => {
    if (!d || e.pointerId !== d.id) return; const { el, t } = d; let v = performance.now() - t < 70 ? Math.max(-2.5, Math.min(2.5, d.v)) : 0, last = performance.now(), y = el.scrollTop; d = null; s.classList.remove('drag'); if (!moved) return;
    const glide = now => { const f = Math.exp(-Math.max(0, now - last) / 180); last = now; y += v * 180 * (1 - f); v *= f; if (!el.isConnected) return; el.scrollTop = y; if (Math.abs(v) < .03) return; raf = requestAnimationFrame(glide); }; raf = requestAnimationFrame(glide);
  };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(n, end);
  // Letting go after a drag must not press the button underneath, or close the menu
  s.addEventListener('click', e => { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true); s.addEventListener('dragstart', e => e.preventDefault());
}
export const paused = () => openId !== '';
export function close() { if (!openId) return; openId = ''; if (live) { live(); live = null; } $('shade').style.display = 'none'; $('shade').innerHTML = ''; P.save(); if (A.closed) A.closed(); }
function sheet(id, title, html, mini) { const top = openId === id && $('body') ? $('body').scrollTop : 0, same = openId === id; openId = id; const s = $('shade'); s.style.display = 'block'; s.innerHTML = `<div id="sheet" class="${mini ? 'mini' : ''}" ${same ? 'style="animation:none"' : ''}><h1 class="o">${title}</h1><button id="x" aria-label="Close">✕</button><div id="body">${html}</div></div>`; $('x').onclick = () => { fx.click(); close(); }; $('body').scrollTop = top; A.stop(); }
const on = (q, f) => document.querySelectorAll('#body ' + q).forEach(e => { e.onclick = () => f(e); });

// ---- HUD
export function hud(sim, view, dt) {
  const S = P.S, c = Math.floor(S.cash); if (shown < 0) shown = c; shown += (c - shown) * Math.min(1, dt * 12); if (Math.abs(c - shown) < 1) shown = c;
  const set = (id, t) => { const e = $(id).lastElementChild; if (e.textContent !== t) { const up = e.textContent !== ''; e.textContent = t; if (id === 'pearl' && up) { $(id).classList.remove('pop'); void $(id).offsetWidth; $(id).classList.add('pop'); } } };
  set('cash', fmt(shown)); set('pearl', fmt(S.pearls)); const l = $('lvl').lastElementChild; if (l.textContent !== '' + S.lvl) l.textContent = S.lvl; $('xp').setAttribute('stroke-dasharray', Math.min(1, S.xp / P.floorXp()) * 276 + ' 999');
  const p = sim.p, cap = P.netCap(), L = $('load'), n = p.load, show = n > 0 || p.carry > 0; L.style.display = show ? 'block' : 'none';
  if (show) { const m = p.carry && !n ? sim.carryCap() : cap, v = n || p.carry, [x, y] = view.project(p.x, 0, p.z), t = v + '/' + m; L.style.transform = `translate(${x}px,${y + 26}px)`; if (L.firstElementChild.textContent !== t) { L.firstElementChild.textContent = t; L.lastElementChild.firstElementChild.style.width = Math.min(100, v / m * 100) + '%'; L.className = 'o' + (n >= cap ? ' full' : ''); } }
  health(sim, view);
  // Knife heat: fills with fast tapping, then burns down during a frenzy
  { const h = $('heat'), at = p.at >= 0 || sim.frenzy > 0 || sim.heat >= 1, v = at ? 'block' : 'none'; if (h.style.display !== v) h.style.display = v; if (at) { h.querySelector('i').style.width = Math.min(1, sim.heat) * 100 + '%'; const c = sim.frenzy > 0 ? 'hot' : sim.heat >= 1 ? 'hot' : taps < 14 && !p.moving && !(p.at >= 0 && sim.l[p.at].full) ? 'ask' : ''; if (h.className !== c) h.className = c; } }
  const e = $('event'), lg = sim.legend && sim.legend.close ? sim.legend : null; if (sim.tide > 0 || lg) { e.style.display = 'block'; const bar = e.querySelector('i'), T = lg && (lg.close || !(sim.tide > 0)) ? sim.B.fish[4].name : 'Golden hour'; bar.style.width = (lg && (lg.close || !(sim.tide > 0)) ? lg.hp : sim.tide / 22) * 100 + '%'; if (e.firstElementChild.textContent !== T) e.firstElementChild.textContent = T; } else e.style.display = 'none';
  // Treasure hunt: a slot per lost thing, colored in when found, and the time left
  const hu = sim.hunt, H = $('hunt'), hv = hu ? 'block' : 'none'; if (H.style.display !== hv) H.style.display = hv;
  if (hu) { if (H.hu !== hu) { H.hu = hu; H.firstElementChild.innerHTML = ''; hu.all.forEach(f => H.firstElementChild.appendChild(clone(treasureShot(f.k)))); } hu.all.forEach((f, i) => { const c = H.firstElementChild.children[i]; if (f.got && !c.className) c.className = 'got'; }); H.lastElementChild.firstElementChild.style.width = hu.t / hu.long * 100 + '%'; const c = (e.style.display === 'block' ? 'low ' : '') + (hu.t < 15 ? 'late' : ''); if (H.className !== c) H.className = c; }
  // Buttons appear one by one as they start to matter
  const d = P.dots(), b = sim.st.b, vis = [S.bays.length > 1 || b[1], S.fish > 40, S.bays.length > 1 || b[4], S.pearls >= 4 || Object.keys(S.gear).length], key = JSON.stringify([d, vis]); if (key !== seen) { seen = key; ['orders', 'album', 'map', 'gear'].forEach((k, i) => { $('b' + i).style.display = vis[i] ? 'block' : 'none'; $('b' + i).classList.toggle('dot', !!d[k]); }); }
  for (const f of floats) { if (f.t > 1) continue; f.t += dt * 1.15; if (f.t > 1) { f.e.style.display = 'none'; continue; } const [x, y] = view.project(f.x, f.y, f.z), k = Math.min(1, f.t * 6); f.e.style.transform = `translate(${x}px,${y - f.t * 90}px) translate(-50%,-50%) scale(${.5 + k * .5 * f.s})`; f.e.style.opacity = f.t > .65 ? (1 - f.t) / .35 : 1; }
  if (toastT > 0) toastT -= dt; else if (toastQ.length) { const t = toastQ.shift(), q = $('toast'); q.innerHTML = t; q.className = 'o'; void q.offsetWidth; q.className = 'o on'; toastT = 1.9; }
  if (cardT > 0) { cardT -= dt; if (cardT <= .4) $('card').className = ''; } else if (cardQ.length) { const f = cardQ.shift(), q = $('card'); q.innerHTML = `<b>${f.tier === 4 ? 'Champion sliced!' : 'New veg!'}</b><span${f.name.length > 12 ? ' style="font-size:27px;top:62px"' : ''}>${f.name}</span>`; q.appendChild(clone(cropShot(f))); q.className = 'on'; cardT = 2.6; }
}
// Bars over wild vegetables that take several hits: they drain with every hit and refill if left alone.
// Each one keeps its own bar, so bars never swap places.
function health(sim, view) {
  const live = f => f && f.dead <= 0 && f.hp < .99;
  for (const h of hps) if (h.f && !live(h.f)) { h.f = null; h.e.style.display = 'none'; }
  for (const f of sim.wild) if (live(f) && !hps.some(h => h.f === f)) { const h = hps.find(q => !q.f); if (h) { h.f = f; h.e.style.display = 'block'; h.w = f.big ? 124 : 92; h.e.style.width = h.w + 'px'; } }
  for (const h of hps) if (h.f) { const f = h.f, v = Math.max(0, f.hp), [x, y] = view.project(f.x, f.big ? 2.3 : 1.5, f.z), u = h.e.firstElementChild.firstElementChild; h.e.style.transform = `translate(${x - h.w / 2}px,${y - 30}px)`; u.style.width = v * 100 + '%'; u.style.backgroundColor = v > .6 ? '#62e36b' : v > .3 ? '#ffc93a' : '#ff5a5a'; }
}
let taps = 0; export function tapped() { taps++; const h = $('heat'); if (h) { h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); } }
export const resetHud = () => { for (const h of hps) { h.f = null; h.e.style.display = 'none'; } seen = ''; shown = -1; };
export function float(x, y, z, t, c = '#a9ff8a', s = 1) { const f = floats[fi = (fi + 1) % floats.length]; if (!f) return; Object.assign(f, { x, y, z, t: 0, s }); f.e.textContent = t; f.e.style.color = c; f.e.style.display = 'block'; }
export const toast = (t, sub) => { if (toastQ.length < 4) toastQ.push(esc(t) + (sub ? `<small>${sub}</small>` : '')); };
export const newCrop = f => { if (cardQ.length < 6) cardQ.push(f); };
export const pearls = n => ic('pearl') + ' +' + n;
const clone = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; d.getContext('2d').drawImage(c, 0, 0); return d; };
export function stick(x, y, dx, dy) { const s = $('stick'); if (!s) return; if (x === undefined) { s.style.display = 'none'; return; } s.style.display = 'block'; s.style.left = x + 'px'; s.style.top = y + 'px'; s.firstElementChild.style.transform = `translate(${dx * 62}px,${dy * 62}px)`; }
export const hint = v => { const h = $('hint'); if (h) h.style.display = v ? 'block' : 'none'; };

// ---- daily: gift, three orders, chest
function daily() {
  const S = P.S, ready = P.giftReady(), g0 = S.gift % 7, at = i => ready ? i < g0 : i < (g0 || 7), left = new Date(); left.setHours(24, 0, 0, 0); const m = Math.floor((left - Date.now()) / 60000), all = S.orders.every(o => o.d);
  sheet('daily', 'Daily', `<h2>Gift <span>Day ${S.days}</span></h2><div class="gifts">${GIFTS.map((g, i) => `<div class="gift ${at(i) ? 'done' : i === g0 && ready ? 'now' : ''}">${ic(g.p ? 'pearl' : 'cash')}${g.p || fmt(P.giftCash(g.m))}</div>`).join('')}</div><div class="c"><button class="go ${ready ? 'or' : 'off'}" id="gift" style="width:330px">${ready ? 'Open gift' : 'Tomorrow'}</button></div>
  <h2>Orders <span>${Math.floor(m / 60)}h ${m % 60}m</span></h2>${S.orders.map((o, i) => `<div class="row"><div class="t">${ORDERS[o.i].name}</div><div class="bar"><i style="width:${o.c / o.n * 100}%"></i><em class="o">${o.c}/${o.n}</em></div><button class="go ${o.d ? 'off' : o.c >= o.n ? '' : 'off'}" data-o="${i}">${o.d ? '✓' : ic('pearl') + P.orderPearls(i)}</button></div>`).join('')}
  <div class="row" style="background:#fff0b8;border-color:#ffc83d"><div class="t">All three</div><div class="bar"><i style="width:${S.orders.filter(o => o.d).length / 3 * 100}%"></i><em class="o">${S.orders.filter(o => o.d).length}/3</em></div><button class="go ${all && !S.chest ? 'or' : 'off'}" id="chest">${S.chest ? '✓' : ic('pearl') + P.CHEST}</button></div>`);
  on('#gift', () => { const g = P.takeGift(); if (!g) return fx.no(); fx.win(); toast('Gift!', g.pearls ? pearls(g.pearls) : ic('cash') + ' +' + fmt(g.cash)); P.save(); daily(); });
  on('[data-o]', e => { const i = +e.dataset.o, o = S.orders[i]; if (o.d || o.c < o.n) return fx.no(); o.d = 1; S.pearls += P.orderPearls(i); P.touch(); fx.level(); P.save(); daily(); });
  on('#chest', () => { if (!all || S.chest) return fx.no(); S.chest = 1; S.pearls += P.CHEST; P.touch(); fx.win(); P.save(); daily(); });
}
// ---- album
function album() {
  const S = P.S; sheet('album', 'Album', `<h2>${Object.keys(S.album).length} / 30 <span>+${P.mastery()}% cash</span></h2>` + BAYS.map((b, i) => `<h2>${i < S.bays.length ? b.name : '???'}</h2><div class="g3">${b.fish.map(f => { const n = S.album[f.id] || 0, g = S.got[f.id] || 0, t = ALBUM[f.tier]; return `<button class="cell ${n ? 't' + f.tier : 'no'} ${P.albumReady(f.id) ? 'claim' : ''}" data-f="${f.id}"><em>${n ? '★'.repeat(g) : ''}</em><span>${P.albumReady(f.id) ? 'Claim' : n ? g < 3 ? fmt(n) + ' / ' + fmt(t[g]) : f.name : '?'}</span></button>`; }).join('')}</div>`).join(''));
  on('.cell', e => { const id = e.dataset.f, f = FISH[id], p = P.claimAlbum(id); if (p) { fx.level(); toast(f.name, pearls(p)); P.save(); album(); } else if (S.album[id]) { fx.click(); fishCard(f); } else fx.no(); }); let i = 0; const cs = [...document.querySelectorAll('#body .cell')], step = () => { for (let k = 0; k < 3 && i < cs.length; k++, i++) { const f = FISH[cs[i].dataset.f]; if (openId === 'album' && cs[i].isConnected) cs[i].insertBefore(clone(cropShot(f, !S.album[f.id])), cs[i].firstChild); } if (i < cs.length) requestAnimationFrame(step); }; step();
}
function fishCard(f) { const n = P.S.album[f.id], g = P.S.got[f.id] || 0, t = ALBUM[f.tier]; sheet('fish', f.name, `<div class="c"><div id="pic"></div><h2 class="c">${['First rail', 'Second rail', 'Third rail', 'Wild', 'Champion'][f.tier]}</h2><div style="font-size:40px;margin:14px">${f.tier === 4 ? 'Beaten' : 'Slices'} ${fmt(n)}</div><div style="font-size:52px;color:#ffa51f">${'★'.repeat(g)}<span style="color:#c9d8ef">${'★'.repeat(3 - g)}</span></div>${g < 3 ? `<div style="font-size:34px;margin-top:14px">Next at ${fmt(t[g])} ${'<span style="zoom:.6">' + ic('pearl').replace('style="', 'style="width:80px;height:80px;vertical-align:-26px;') + '</span>'} ${ALBUM_PEARLS[f.tier][g]}</div>` : ''}</div>`, true); const c = clone(cropShot(f)); c.className = 'hero'; $('pic').appendChild(c); $('x').onclick = () => { fx.click(); album(); }; }
// ---- workshop: the baker on a stage, upgrades below, wardrobe on the second tab. Purchases update the page in place
const GI = { fins: 0, hoop: 1, pack: 2, tips: 3, crew: 4, night: 5, lure: 6, coat: 7, kite: 8 }, RANK = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'], GROUPS = ['Gardener', 'Helpers', 'Fortune'];
export const gic = k => `<span class="ic" style="background-image:url('${(lib.getAsset('gear_icons') || {}).url || ''}');background-position:${GI[k] % 3 * 50}% ${(GI[k] / 3 | 0) * 50}%"></span>`;
const LOCK = '<svg class="ic" viewBox="0 0 60 60"><path d="M18 28v-9a12 12 0 0124 0v9" fill="none" stroke="#17352f" stroke-width="13"/><path d="M18 28v-9a12 12 0 0124 0v9" fill="none" stroke="#e9e2f5" stroke-width="6"/><rect x="11" y="26" width="38" height="27" rx="7" fill="#ffc63a" stroke="#17352f" stroke-width="5"/><circle cx="30" cy="39" r="4.5" fill="#17352f"/></svg>';
const short = t => t.replace(/ .*/, '').replace(/h$/, 'h'), bump = e => { if (!e) return; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); };
let live = null; const fitNow = () => OUTFITS.find(o => o.id === P.S.fit) || OUTFITS[0];
function shop(tab) {
  const S = P.S; if (live) live(); let pick = fitNow();
  sheet('shop', 'Workshop', `<div class="stage"><div class="rays"></div><div class="spark"></div><canvas id="live" width="330" height="390"></canvas><div id="purse">${ic('pearl')}<b></b></div><div id="info"></div></div>
  <div class="tabs"><button class="tab" data-t="0">${gic('pack')}Upgrades</button><button class="tab" data-t="1">${gic('coat')}Outfits</button></div><div id="list"></div>`); $('sheet').classList.add('shop');
  live = liveFit($('live'), () => pick.id === 'acorn' && window.gameConfig && window.gameConfig.coat ? { ...pick, coat: window.gameConfig.coat } : pick);
  const purse = () => { const e = $('purse').lastElementChild; if (e.textContent !== fmt(S.pearls)) { e.textContent = fmt(S.pearls); bump($('purse')); } };
  const stats = hit => { $('info').innerHTML = [['pack', 'Tower', P.netCap()], ['kite', 'Frenzy', +P.frenzyLen().toFixed(1) + 's'], ['tips', 'Cash', '×' + P.cashMult().toFixed(2)], ['night', 'Away pay', P.awayHours() + 'h']].map(q => `<div class="stat ${hit === q[0] ? 'hit' : ''}">${gic(q[0])}<span>${q[1]}</span><b>${q[2]}</b></div>`).join(''); };
  const card = (g, i) => { const l = P.gear(g.k), mx = l >= g.max, c = P.gearCost(g), can = !mx && S.pearls >= c; return `<div class="gc g${g.g} ${can ? 'can' : ''} ${mx ? 'mx' : ''}" id="gc${i}"><div class="gi">${gic(g.k)}<b>${mx ? 'MAX' : l}</b></div><strong>${g.name}</strong><div class="val"><i>${l || g.k === 'night' ? short(g.val(l)) : '+0%'}</i>${mx ? '' : `<u></u><em>${short(g.val(l + 1))}</em>`}<small>${g.val(1).replace(/^\S+ ?/, '').replace('h away pay', 'away pay')}</small></div><div class="seg">${Array.from({ length: g.max }, (_, n) => `<s class="${n < l ? 'on' : n === l && can ? 'nx' : ''}"></s>`).join('')}</div><button class="buy" data-g="${i}">${mx ? '✓' : `<span style="width:${Math.min(100, S.pearls / c * 100)}%"></span><b>${ic('pearl')}${c}</b>`}</button></div>`; };
  const buy = e => { const i = +e.dataset.g, g = GEAR[i], c = P.gearCost(g); if (P.gear(g.k) >= g.max || S.pearls < c) { fx.no(); bump(e); return; } S.pearls -= c; S.gear[g.k] = P.gear(g.k) + 1; P.touch(); fx.build(); if (lib.haptics) lib.haptics.play('success'); P.save(); purse(); stats(g.k); GEAR.forEach((q, n) => { $('gc' + n).outerHTML = card(q, n); }); wire(); bump($('gc' + i)); cheer(); };
  const wire = () => on('[data-g]', buy), cheer = () => { const q = document.querySelector('#body .spark'); q.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="--a:${i * 22.5}deg;--d:${110 + i % 3 * 45}px;background:${['#ffe27a', '#fff', '#7dff9b', '#7fd4ff'][i % 4]}"></i>`).join(''); };
  const upgrades = () => { stats(); $('list').innerHTML = GROUPS.map((n, k) => `<h3 class="g${k}">${n}</h3>` + GEAR.map((g, i) => g.g === k ? card(g, i) : '').join('')).join(''); wire(); };
  const why = o => o.days ? `Play ${o.days} days <span>${Math.min(S.days, o.days)}/${o.days}</span>` : `Beat 6 champions <span>${P.legends()}/6</span>`;
  const info = () => { const o = pick, has = P.fitOpen(o), worn = S.fit === o.id; $('info').innerHTML = `<div class="rank r${o.tier}">${RANK[o.tier]}</div><h4 class="o">${o.name}</h4>${o.trail ? `<div class="trail">${o.trail.map(c => `<i style="background:${c}"></i>`).join('')}Sparkle trail</div>` : ''}${has ? `<button class="go ${worn ? 'off' : ''}" id="wear">${worn ? '✓ Wearing' : 'Wear'}</button>` : o.pearls ? `<button class="go ${S.pearls >= o.pearls ? 'or' : 'off'}" id="wear">${ic('pearl')}${o.pearls}</button>` : `<div class="why">${LOCK}${why(o)}</div>`}`;
    const w = $('wear'); if (w) w.onclick = () => { if (!P.fitOpen(o)) { if (S.pearls < o.pearls) { fx.no(); bump(w); return; } S.pearls -= o.pearls; S.fits.push(o.id); fx.win(); cheer(); purse(); } else if (S.fit === o.id) return; else fx.click(); S.fit = o.id; P.touch(); P.save(); A.outfit(); info(); cells(); }; };
  const cells = () => document.querySelectorAll('#body .fc').forEach(e => { const o = OUTFITS.find(q => q.id === e.dataset.k), has = P.fitOpen(o); e.className = `fc r${o.tier} ${pick === o ? 'sel' : ''} ${has ? '' : 'lk'}`; e.lastElementChild.innerHTML = S.fit === o.id ? '<b class="wn">✓</b>' : has ? '' : o.pearls ? `<b>${ic('pearl')}${o.pearls}</b>` : `<b>${LOCK}${o.days ? 'Day ' + o.days : P.legends() + '/6'}</b>`; });
  const outfits = () => { $('list').innerHTML = `<div class="g3">${OUTFITS.map(o => `<button data-k="${o.id}"><i></i></button>`).join('')}</div>`; on('[data-k]', e => { fx.click(); pick = OUTFITS.find(q => q.id === e.dataset.k); info(); cells(); }); document.querySelectorAll('#list [data-k]').forEach(e => { e.insertBefore(clone(fitShot(OUTFITS.find(o => o.id === e.dataset.k), window.gameConfig && window.gameConfig.coat)), e.firstChild); e.classList.add('fc'); }); info(); cells(); };
  const show = v => { document.querySelectorAll('#body .tab').forEach((e, i) => e.classList.toggle('on', i === v)); $('list').scrollTop = 0; $('body').className = v ? 'wear' : ''; pick = fitNow(); v ? outfits() : upgrades(); };
  on('[data-t]', e => { fx.click(); show(+e.dataset.t); }); purse(); show(tab);
}
// ---- map and ranking
export function map() {
  const S = P.S, lb = S.leg === P.today() ? -1 : P.legendBay(); sheet('map', 'Map', BAYS.map((b, i) => { const st = S.bays[i]; return `<div class="bay ${st ? '' : 'lock'}" style="background:linear-gradient(100deg,${b.sky[0]},${b.lawn[1]})" data-i="${i}"><b class="o">${st ? b.name : '???'}</b><div class="s o">${st ? '★'.repeat(st.star) + `<span style="color:#ffffff66">${'★'.repeat(3 - st.star)}</span>` : ''}</div><div class="r o">${st ? st.star < 3 ? fmt(st.served) + ' / ' + fmt(STARS[st.star]) + ' served' : '$' + fmt(P.autoRate(i)) + '/s' : ''}</div>${lb === i ? ic('gold').replace('class="ic"', 'class="ic lg"') : ''}${st ? `<button class="go ${i === S.bay ? 'off' : ''}" data-b="${i}">${i === S.bay ? 'Here' : 'Go'}</button>` : ''}</div>`; }).join('') + `<div class="c"><button class="go or" id="rank" style="width:420px">${ic('trophy')} Top choppers</button></div>`);
  document.querySelectorAll('#body .bay').forEach(e => { const f = BAYS[+e.dataset.i].fish[0]; e.appendChild(clone(cropShot(f, !S.bays[+e.dataset.i]))); }); on('[data-b]', e => { const i = +e.dataset.b; if (i === S.bay) return fx.no(); fx.click(); close(); A.sail(i); }); on('#rank', () => { fx.click(); ranks(); });
}
async function ranks() {
  sheet('ranks', 'Top choppers', '<h2 class="c">Loading…</h2>'); let r = null; try { r = await lib.addPlayerScoreToLeaderboard(P.S.fish, 20); } catch (e) { try { r = await lib.getTopNEntriesFromLeaderboard(20); } catch (e2) { r = null; } } if (openId !== 'ranks') return;
  $('body').innerHTML = `<h2>Slices carried <span>${r && r.userRank ? 'You: #' + r.userRank : 'You: ' + fmt(P.S.fish)}</span></h2>` + (r && r.entries && r.entries.length ? r.entries.map((e, i) => `<div class="lb ${r.userRank === i + 1 ? 'me' : ''}"><b>${i + 1}</b><span>${esc(e.username)}</span><em>${fmt(e.score)}</em></div>`).join('') : '<h2 class="c" style="margin-top:120px">No scores yet</h2>');
}
function settings() { const S = P.S; sheet('set', 'Settings', [['sfx', 'Sounds'], ['mus', 'Music']].map(([k, n]) => `<div class="row sw"><div class="t" style="top:36px">${n}</div><button class="go ${S[k] ? '' : 'off'}" data-s="${k}">${S[k] ? 'On' : 'Off'}</button></div>`).join('') + (P.loadFailed() ? '<h2 class="c" style="color:#e0324a">Progress could not be loaded. This visit is not saved.</h2>' : ''), true); on('[data-s]', e => { S[e.dataset.s] = S[e.dataset.s] ? 0 : 1; P.touch(); sync(); fx.click(); settings(); }); }
// ---- pop-ups
export function away(r, done) { sheet('away', 'Welcome back', `<div class="c"><h2 class="c" style="margin-top:30px;font-size:42px">The mice kept cooking</h2><div class="big o">${ic('cash')} ${fmt(r.cash)}</div><h2 class="c" style="color:#6d83ad">${Math.floor(r.sec / 3600)}h ${Math.floor(r.sec / 60) % 60}m of ${P.awayHours()}h</h2><button class="go" id="ok" style="width:380px;height:120px;font-size:50px;margin-top:26px">Collect</button></div>`, true); let got = false; const take = () => { if (got) return; got = true; P.S.cash += r.cash; P.touch(); fx.cash(); fx.win(); done(); close(); }; on('#ok', take); $('x').onclick = take; }
export function legend(d, share) { sheet('legend', d.first ? 'Champion sliced!' : 'Champion sliced!', `<div class="c"><div id="pic"></div><div style="font-size:48px">${d.sp.name}</div><div class="big o" style="font-size:62px;margin:12px 0">${ic('pearl')} +${d.pearls}</div><button class="go" id="ok">Great!</button>${lib.share ? ' <button class="go or" id="sh">Share</button>' : ''}</div>`, true); const c = clone(cropShot(d.sp)); c.className = 'hero'; $('pic').appendChild(c); on('#ok', () => { fx.click(); close(); }); on('#sh', () => share(d.sp)); }
