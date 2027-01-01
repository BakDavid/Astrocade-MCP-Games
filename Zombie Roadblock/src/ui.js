// All menus and the battle HUD. Sheets are built on demand from save data.
import { WORLDS, WEAPONS, HEROES, UPGRADES, UNIFORMS, PERKS, DAILY, TROPHIES, TIERS,  upCost, cardsNeed, cardsCost, weaponMul, heroPassive } from './data.js';
import * as Sv from './save.js';
import { sfx, sync, buzz, unlock } from './audio.js';
const { S } = Sv, $ = id => document.getElementById(id);

// Painted icons live in one 8 x 5 atlas (asset "ui_icons").
export const ICONS = 'coin star gift list gear tools skull trophy lock drone mortar storm mine saw frost medic boom giant dmg rate men crit armor loot gate pierce skill chisel hero gun chest turret wall cure moon truck'.split(' ');
const ic = (id, cls = '') => { const i = ICONS.indexOf(id); return `<i class="ic ${cls}" style="background-position:${i % 8 / 7 * 100}% ${Math.floor(i / 8) / 4 * 100}%"></i>`; };
const url = id => { const a = window.lib && lib.getAsset && lib.getAsset(id); return a ? a.url : ''; };
const HAND = '<svg class="hand" viewBox="0 0 48 48"><path d="M19 4c3 0 5 2 5 5v11l13 3c4 1 6 4 5 8l-3 14H20L8 31c-2-3 2-7 5-5l2 2V9c0-3 1-5 4-5z" fill="#fff" stroke="#2a1240" stroke-width="3" stroke-linejoin="round"/></svg>', K = t => `<kbd>${t}</kbd>`, AR = l => `<kbd><svg viewBox="0 0 20 20"><path d="${l ? 'M14 3v14L4 10z' : 'M6 3v14l10-7z'}" fill="#2a1240"/></svg></kbd>`;
// Both sets are in the page; the body class picks the one that fits the device in use.
const CONTROLS = `<div class="ctl touch"><p><span class="slide">${HAND}</span><b>Drag to move</b></p><p><span class="press">${HAND}</span><b>Tap hero for skill</b></p></div><div class="ctl keys"><p><span>${K('A')}${K('D')}${AR(1)}${AR(0)}</span><b>Move</b></p><p><span>${K('Space')}</span><b>Hero skill</b></p><p><span>${K('Esc')}</span><b>Pause</b></p></div>`;
const MIS_ICON = { kills: 'skull', gates: 'gate', statues: 'chisel', giants: 'giant', skills: 'skill', wins: 'trophy', cured: 'cure' };
const RARITY = ['#5fb2ff', '#4fd860', '#b566ff', '#ffb521'];
export const fmt = n => { n = Math.floor(n); return n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : String(n); };
const coin = n => ic('coin') + fmt(n);
const ribbon = (t, c = '') => `<h2 class="ribbon ${c}"><span>${t}</span></h2>`;
const bar = (n, need) => `<div class="bar ${n >= need ? 'full' : ''}"><i style="width:${Math.min(100, n / need * 100)}%"></i><span class="out">${n}/${need}</span></div>`;

// Mouse users can grab a page and throw it, just like touch. A drag never counts as a click on what is under it.
function dragScroll(el) {
  let id = null, y0 = 0, top0 = 0, moved = false, v = 0, ly = 0, lt = 0, raf = 0, k = 1;
  el.addEventListener('pointerdown', e => { cancelAnimationFrame(raf); moved = false; if (e.pointerType === 'touch' || e.button) return; k = el.getBoundingClientRect().width / el.offsetWidth || 1; id = e.pointerId; y0 = ly = e.clientY; top0 = el.scrollTop; v = 0; lt = e.timeStamp; });
  window.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const d = (e.clientY - y0) / k; if (!moved && Math.abs(d) < 9) return; if (!moved) { moved = true; el.classList.add('drag'); } el.scrollTop = top0 - d; const dt = Math.max(1, e.timeStamp - lt); v = v * .6 + (ly - e.clientY) / k / dt * .4; ly = e.clientY; lt = e.timeStamp; });
  const end = e => { if (e.pointerId !== id) return; id = null; el.classList.remove('drag'); if (!moved) return; if (e.timeStamp - lt > 90) v = 0; let t = performance.now(); const glide = n => { const dt = Math.min(40, n - t); t = n; el.scrollTop += v * dt; v *= Math.pow(.995, dt); if (Math.abs(v) > .03) raf = requestAnimationFrame(glide); }; raf = requestAnimationFrame(glide); setTimeout(() => { moved = false; }, 0); };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
}

export class UI {
  constructor(view, api) {
    this.view = view; this.api = api; this.page = null; this.sel = 1; this.open = null; this.timers = []; this.picking = false;
    document.documentElement.style.setProperty('--atlas', `url("${url('ui_icons')}")`); for (const k of ['chest_closed', 'chest_open', 'boss_faces']) { const im = new Image(); im.src = url(k); }
    document.querySelectorAll('[data-i]').forEach(e => { e.insertAdjacentHTML('afterbegin', ic(e.dataset.i)); });
    const tap = (id, f) => $(id).addEventListener('click', e => { unlock(); sfx.click(); buzz('tick'); f(e); });
    tap('play', () => api.start(this.sel));
    for (const t of ['upgrades', 'heroes', 'arsenal', 'hunt', 'endless', 'missions', 'daily', 'chest', 'settings']) tap('n-' + t, () => this.sheet(t));
    tap('close', () => this.sheet(null)); tap('pause', () => api.pause(true)); tap('resume', () => api.pause(false)); tap('quit', () => { api.pause(false); api.home(); });
    $('skill').addEventListener('pointerdown', e => { e.stopPropagation(); unlock(); api.skill(); });
    dragScroll($('sheetBody')); $('pauseCtl').innerHTML = CONTROLS;
    $('hint').innerHTML = `<div class="touch"><span class="rail">${HAND}</span><b>Drag to move</b></div><div class="keys">${K('A')}${K('D')}<i>or</i>${AR(1)}${AR(0)}<b>Move</b></div>`; $('tapTip').innerHTML = `<div class="touch">${HAND}<b>Tap</b></div><div class="keys">${K('Space')}</div>`;
    $('sheetBody').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; unlock(); this.act(b.dataset.a, b.dataset.v, b); });
    $('result').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; unlock(); sfx.click(); api.after(b.dataset.a); });
    $('perks').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) this.takePerk(b); });
    $('path').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.classList.contains('locked')) { sfx.no(); this.shake(b); return; } unlock(); sfx.click(); this.sel = +b.dataset.l; this.home(true); });
    $('wprev').addEventListener('click', () => { unlock(); this.turn(-1); }); $('wnext').addEventListener('click', () => { unlock(); this.turn(1); });
    // swipe between worlds
    let sx = null; const sw = $('swipe'); sw.addEventListener('pointerdown', e => { sx = e.clientX; }); window.addEventListener('pointerup', e => { if (sx === null) return; const d = (e.clientX - sx) / (sw.getBoundingClientRect().width || 720); sx = null; if (Math.abs(d) > .08) this.turn(d < 0 ? 1 : -1); }); window.addEventListener('pointercancel', () => { sx = null; });
  }
  icon(k) { return ic(k); }
  face(key, size = 0) { return `<span class="face" data-face="${key}" data-size="${size}"></span>`; }
  faces(root) { root.querySelectorAll('[data-face]').forEach(e => { if (e.firstChild) return; const bs = /^boss:(\d)/.exec(e.dataset.face); if (bs && url('boss_faces')) { e.innerHTML = `<i class="bf" style="background-image:url('${url('boss_faces')}');background-position:${bs[1] % 4 / 3 * 100}% ${bs[1] > 3 ? 100 : 0}%"></i>`; return; } const s = this.view.portrait(e.dataset.face, +e.dataset.size || 176), c = document.createElement('canvas'); c.width = c.height = s.width; c.getContext('2d').drawImage(s, 0, 0); e.appendChild(c); }); }
  money() { $('coins').textContent = $('sheetCoins').textContent = fmt(S.coins); $('stars').textContent = Sv.starTotal(); }
  shake(el) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }
  // rewards leave the button and land in the purse
  fly(from, icon = 'coin', n = 9) {
    const st = $('stage'), R = st.getBoundingClientRect(), k = R.width / 720, a = from.getBoundingClientRect(), b = $('sheet').querySelector('.pill').getBoundingClientRect(), x = (a.left + a.width / 2 - R.left) / k - 32, y = (a.top + a.height / 2 - R.top) / k - 32, X = (b.left - R.left) / k, Y = (b.top - R.top) / k;
    for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.className = 'fly'; d.innerHTML = ic(icon).replace('class="ic ', 'class="ic fl '); d.firstChild.style.width = d.firstChild.style.height = '64px'; st.appendChild(d); const q = i * 2.4, r = 60 + Math.random() * 90, an = d.animate([{ transform: `translate(${x}px,${y}px) scale(.3)` }, { transform: `translate(${x + Math.cos(q) * r}px,${y + Math.sin(q) * r}px) scale(1.15)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${X}px,${Y}px) scale(.7)` }], { duration: 620 + i * 45, easing: 'ease-out' }); an.onfinish = () => { d.remove(); if (i % 2 === 0) sfx.coin(); }; }
  }

  // ---- home ----
  pages() { return Math.max(WORLDS.length, Math.floor((S.level - 1) / 10) + 2); }
  turn(d) { const p = Math.max(0, Math.min(this.pages() - 1, this.page + d)); if (p === this.page) return; this.page = p; sfx.click(); buzz('tick'); this.home(true); const w = $('wbox'); w.className = ''; void w.offsetWidth; w.className = d > 0 ? 'inr' : 'inl'; }
  showHome() { this.sel = S.level; $('home').hidden = false; $('hud').hidden = $('result').hidden = $('perks').hidden = true; this.sheet(null); this.home(); }
  home(keepPage) {
    if (!keepPage) this.page = Math.floor((this.sel - 1) / 10);
    const p = this.page, wl = p * 10, max = this.pages(); this.money(); this.api.preview(p % 8); $('wname').textContent = WORLDS[p % 8].name;
    const open = Math.floor((S.level - 1) / 10), from = Math.floor(p / 8) * 8; let d = ''; for (let i = from; i < Math.min(max, from + 8); i++) d += `<i class="${i < open ? 'won' : i > open ? 'shut' : ''} ${i === p ? 'on' : ''}">${i > open ? ic('lock') : ''}</i>`; $('dots').innerHTML = d;
    $('wprev').classList.toggle('end', p === 0); $('wnext').classList.toggle('end', p === max - 1); $('wlock').hidden = p <= open; $('wlock').innerHTML = ic('lock') + 'Level ' + (wl + 1);
    let h = ''; for (let i = 1; i <= 10; i++) { const L = wl + i, st = Sv.starsOf(L), lock = L > S.level, boss = i === 10; h += `<button class="node tap ${boss ? 'boss' : ''} ${lock ? 'locked' : ''} ${L === this.sel ? 'sel' : ''}" data-l="${L}" aria-label="Level ${L}">${boss ? this.face('boss:' + p % 8) : `<span class="${lock ? '' : 'out'}">${L}</span>`}${st ? `<em>${[1, 2, 3].map(k => ic('star', k <= st ? '' : 'no')).join('')}</em>` : ''}</button>`; } $('path').innerHTML = h; this.faces($('path'));
    $('playL').textContent = 'Level ' + this.sel;
    const dot = (id, on) => $('n-' + id).classList.toggle('dot', !!on);
    dot('upgrades', UPGRADES.some(Sv.canBuy)); dot('heroes', HEROES.some((q, i) => Sv.heroOpen(i) && Sv.cardReady('h', q.id))); dot('arsenal', WEAPONS.some(w => Sv.cardReady('w', w.id))); dot('missions', S.missions.some(m => Sv.missionInfo(m).done)); dot('daily', Sv.dailyReady()); $('chestN').textContent = S.chests || ''; dot('endless', S.level > 5 && Sv.mileReady());
    dot('hunt', WORLDS.some((w, i) => Sv.tier(i) === 1 && !S.seen['t' + i]));
    for (const [id, shut] of [['n-endless', S.level < 6], ['n-hunt', S.level < 11]]) { const e = $(id); e.classList.toggle('locked', shut); if (shut && !e.querySelector('.lk')) e.insertAdjacentHTML('beforeend', ic('lock', 'lk')); if (!shut && e.querySelector('.lk')) e.querySelector('.lk').remove(); }
    $('n-chest').classList.toggle('ready', S.chests > 0); const early = S.level < 3; for (const id of ['n-missions', 'n-daily', 'n-chest']) $(id).hidden = early;
  }

  // ---- sheets ----
  sheet(t) {
    if (t === 'endless' && S.level < 6) { sfx.no(); this.toast('Level 6', 'lock'); return; }
    if (t === 'hunt' && S.level < 11) { sfx.no(); this.toast('Level 11', 'lock'); return; }
    this.clear(); this.open = t; $('sheet').hidden = !t; if (!t) { if (!$('home').hidden) this.home(true); return; }
    $('sheetT').innerHTML = ribbon({ upgrades: 'Upgrades', heroes: 'Heroes', arsenal: 'Weapons', hunt: 'Boss Hunt', endless: 'Endless', missions: 'Missions', daily: 'Daily', chest: 'Chests', settings: 'Settings' }[t], t === 'endless' || t === 'hunt' ? 'red' : t === 'daily' || t === 'chest' ? '' : 'blue');
    this.tab = 'heroes'; this.hsel = S.hero; this.usel = S.uniform; this.wsel = this.wsel || 'pistol'; if (t === 'hunt') { const n = WORLDS.findIndex((w, i) => Sv.huntOpen(i)); if (this.bsel === undefined || !Sv.huntOpen(this.bsel)) this.bsel = Math.max(0, n); S.seen['t' + this.bsel] = 1; } $('sheetBody').className = t === 'chest' ? 'still' : ''; this.fill(); $('sheetBody').scrollTop = 0;
  }
  fill() {
    const b = $('sheetBody'), t = this.open, y = b.scrollTop; this.money(); let h = '';
    if (t === 'upgrades') h = '<div class="grid2">' + UPGRADES.map(u => { const l = S.up[u.id] || 0, max = l >= u.max, c = upCost(u, l); return `<button class="panel tap up ${!max && S.coins >= c ? '' : 'poor'}" data-a="up" data-v="${u.id}">${ic(u.id, 'art')}<h3 class="out">${u.name}</h3><span class="val out">${u.show(l)}</span><span class="price out">${max ? 'MAX' : coin(c)}</span></button>`; }).join('') + '</div>';
    if (t === 'heroes') h = `<div class="tabs"><button data-a="tab" data-v="heroes" class="${this.tab === 'heroes' ? 'on out' : ''}">Heroes</button><button data-a="tab" data-v="uniforms" class="${this.tab === 'uniforms' ? 'on out' : ''}">Costumes</button></div>` + (this.tab === 'heroes' ? this.heroPage() : this.costumePage());
    if (t === 'arsenal') h = this.weaponPage();
    if (t === 'missions') h = `<div class="panel mchest"><div class="segs">${[0, 1, 2].map(i => `<i class="${i < S.claimed % 3 ? 'on' : ''}"></i>`).join('')}</div>${ic('chest')}</div>` + S.missions.map((m, k) => { const q = Sv.missionInfo(m); return `<div class="panel mis ${q.done ? 'done' : ''}">${ic(MIS_ICON[q.d.id])}<h3 class="out">${q.text}</h3>${`<div class="bar ${q.done ? 'full' : ''}"><i style="width:${Math.min(100, m.p / q.goal * 100)}%"></i><span class="out">${fmt(Math.min(m.p, q.goal))}/${fmt(q.goal)}</span></div>`}${q.done ? `<button class="btn green" data-a="mis" data-v="${k}">${coin(q.coins)}</button>` : `<span class="pay out">${coin(q.coins)}</span>`}</div>`; }).join('');
    if (t === 'daily') { const r = Sv.dailyReady(), cur = S.dayN % 7; h = '<div class="days">' + DAILY.map((d, i) => { const now = r && i === cur, got = i < cur || (!r && cur === 0); return `<button class="panel day ${i === 6 ? 'last' : ''} ${got ? 'got' : ''} ${now ? 'now' : ''}" data-a="day" data-v="${i}">${i < 6 ? `<small class="out">${i + 1}</small>` : ''}${ic(d.chest ? 'chest' : i > 2 ? 'loot' : 'coin')}${i === 6 ? ic('loot', 'two') : ''}<b class="out">${i === 6 ? 'Day 7' : d.chest ? '×' + d.chest : fmt(d.coins)}</b></button>`; }).join('') + '</div>' + (r ? `<button class="btn green wide claim" data-a="day" data-v="${cur}">Claim</button>` : ''); }
    if (t === 'chest') { this.vault(); return; }
    if (t === 'endless') h = this.endlessPage(); if (t === 'hunt') h = this.huntPage();
    if (t === 'settings') h = [['mus', 'Music'], ['sfx', 'Sound']].map(([k, n]) => `<button class="panel tap set out" data-a="${k}" role="switch" aria-checked="${!!S[k]}"><span>${n}</span><i class="sw ${S[k] ? 'on' : ''}"></i></button>`).join('') + `<div class="panel ctlbox">${CONTROLS}</div>`;
    b.innerHTML = h; this.faces(b); b.scrollTop = y; if (t === 'endless') this.board();
  }
  heroPage() {
    const i = this.hsel, q = HEROES[i], open = Sv.heroOpen(i), [l, n] = S.h[q.id] || [1, 0], need = cardsNeed(l), ps = heroPassive(q, l), rdy = open && n >= need;
    return `<div class="panel hcard ${open ? '' : 'shut'}"><span class="rays"></span>${this.face('hero:' + i, 400)}<h2 class="out">${q.name}</h2>${open ? `<span class="lv out">Lv ${l}</span><span class="stat out">${ic(q.passive)}+${q.passive === 'men' ? Math.round(ps) : Math.round(ps * 100) + '%'}</span>` : ''}<p class="say out">${q.text}</p>${open ? bar(n, need) : ''}<div class="acts">${!open ? `<span class="on out">${ic('lock')} Level ${q.unlock}</span>` : (S.hero === i ? (rdy ? '' : '<span class="on out">In battle</span>') : `<button class="btn" data-a="equip" data-v="${i}">Pick</button>`) + (rdy ? `<button class="btn ${S.coins >= cardsCost(l) ? 'green' : 'grey'}" data-a="lvh" data-v="${q.id}">${coin(cardsCost(l))}</button>` : '')}</div></div><div class="grid4">` + HEROES.map((h, k) => { const ok = Sv.heroOpen(k); return `<button class="thumb tap ${ok ? '' : 'shut'} ${k === i ? 'sel' : ''} ${ok && Sv.cardReady('h', h.id) ? 'dot' : ''}" data-a="hsel" data-v="${k}" aria-label="${h.name}">${this.face('hero:' + k)}${ok ? (S.hero === k ? ic('hero', 'mini') : '') : ic('lock', 'mini')}</button>`; }).join('') + '</div>';
  }
  costumePage() {
    const have = Sv.starTotal(), i = this.usel, u = UNIFORMS[i], ok = have >= u.stars, tint = q => `style="--a:${q.a};--b:${q.b}"`;
    return `<div class="panel cos" ${tint(u)}><span class="rays"></span><h2 class="out">${u.name}</h2><div class="duo">${this.face('uniback:' + i, 400)}${this.face('uniform:' + i, 480)}</div><div class="acts">${!ok ? `<div class="need">${ic('star')}${bar(have, u.stars)}</div>` : S.uniform === i ? '<span class="on out">Wearing</span>' : `<button class="btn green" data-a="uni" data-v="${i}">Wear</button>`}</div></div><div class="grid4">` + UNIFORMS.map((q, k) => { const own = have >= q.stars; return `<button class="thumb cost tap ${own ? '' : 'lockd'} ${k === i ? 'sel' : ''}" ${tint(q)} data-a="usel" data-v="${k}" aria-label="${q.name}">${this.face('uniform:' + k)}${own ? (S.uniform === k ? '<i class="tick"></i>' : '') : `<span class="need out">${ic('star')}${q.stars}</span>`}</button>`; }).join('') + '</div>';
  }
  weaponPage() {
    const rank = q => Math.min(3, Math.floor(WEAPONS.indexOf(q) / 3)), seen = q => q.id === 'pistol' || S.seen['w' + q.id] || (S.w[q.id] && (S.w[q.id][1] || S.w[q.id][0] > 1)), w = WEAPONS.find(q => q.id === this.wsel), ok = seen(w), [l, n] = S.w[w.id] || [1, 0], need = cardsNeed(l), rdy = ok && n >= need, now = Math.round(w.power * weaponMul(l) * 10), then = Math.round(w.power * weaponMul(l + 1) * 10);
    const top = Math.round(WEAPONS[WEAPONS.length - 1].power * 10), pw = v => 18 + 82 * Math.log(v / 20) / Math.log(top * weaponMul(l + 1) / 20), row = (icon, k, more, val) => `<div class="wst">${ic(icon)}<div class="wbar">${more ? `<i class="more" style="width:${Math.min(100, more)}%"></i>` : ''}<i style="width:${Math.min(100, k)}%"></i></div><b class="out">${val}</b></div>`;
    return `<div class="panel gunbox r${rank(w)} ${ok ? '' : 'shut'}"><span class="rays"></span><h2 class="out">${ok ? w.name : '? ? ?'}</h2><span class="lvb out">${l}</span><div class="stand"></div>${this.face('gun:' + w.id, 520)}${ok ? '' : ic('lock', 'biglock')}</div>`
      + `<div class="panel gunstat">${ok ? row('dmg', pw(now), rdy ? pw(then) : 0, rdy ? `${now}<em>+${then - now}</em>` : now) + row('rate', w.rate / 9 * 100, 0, w.rate) + row('crit', w.range / 36 * 100, 0, w.range) : ''}<div class="gunup">${ok ? bar(n, need) + `<button class="btn ${rdy && S.coins >= cardsCost(l) ? 'green' : 'grey'}" data-a="lvw" data-v="${w.id}">${coin(cardsCost(l))}</button>` : `<span class="out find">${ic('chisel')}Free its statue</span>`}</div></div>`
      + '<div class="rack">' + WEAPONS.map(q => { const has = seen(q), [a, c] = S.w[q.id] || [1, 0], nd = cardsNeed(a); return `<button class="gcard tap r${rank(q)} ${has ? '' : 'shut'} ${q === w ? 'sel' : ''} ${has && Sv.cardReady('w', q.id) ? 'dot' : ''}" data-a="wsel" data-v="${q.id}" aria-label="${q.name}">${this.face('gun:' + q.id, 200)}${has ? `<span class="glv out">${a}</span><span class="gbar ${c >= nd ? 'full' : ''}"><i style="width:${Math.min(100, c / nd * 100)}%"></i></span>` : ic('lock', 'mini')}</button>`; }).join('') + '</div>';
  }
  // Every beaten boss comes back meaner. Five cups each, and every cup is a lasting bonus.
  huntPage() {
    const w = this.bsel, W = WORLDS[w], t = Sv.tier(w), q = TROPHIES[w], open = Sv.huntOpen(w), show = n => '+' + (q.per >= 1 ? q.per * n : Math.round(q.per * n * 100) + '%'), COL = [['#b8f08a', '#2f7a3a'], ['#ffb0e0', '#a02f8a'], ['#e0ff7a', '#5a8a1a'], ['#ff9a8a', '#a81d4a'], ['#c8f2ff', '#3a78b8'], ['#9af0d0', '#1f6a6a'], ['#c0b0ff', '#4a35a8'], ['#d8a0ff', '#5a1f9a']];
    return `<div class="panel cos hunt ${t ? '' : 'shut'}" style="--a:${COL[w][0]};--b:${COL[w][1]}"><span class="rays"></span><h2 class="out">${t ? W.boss : '? ? ?'}</h2><div class="big">${this.face('boss:' + w, 460)}</div>${t ? '' : ic('lock', 'biglock')}<div class="cups">${[1, 2, 3, 4, 5].map(k => `<span class="cup t${k} ${k <= t ? 'on' : k === t + 1 && open ? 'nx' : ''}">${ic('trophy')}</span>`).join('')}</div><div class="acts"><span class="bon out">${ic(q.stat)}${show(open ? t + 1 : Math.max(1, t))}</span>${open ? `<button class="btn red" data-a="hunt" data-v="${w}">Fight ${coin(Sv.huntPay(w))}</button>` : t ? '' : `<span class="on out" style="margin-left:24px">Level ${(w + 1) * 10}</span>`}</div></div><div class="grid4">` + WORLDS.map((b, k) => { const n = Sv.tier(k); return `<button class="thumb tap ${n ? '' : 'shut'} ${k === w ? 'sel' : ''}" style="${n ? `background:radial-gradient(circle at 50% 35%,${COL[k][0]},${COL[k][1]} 85%)` : ''}" data-a="bsel" data-v="${k}" aria-label="${b.boss}">${this.face('boss:' + k)}${n ? `<span class="cp t${n}">${ic('trophy')}</span>` : ic('lock', 'mini')}</button>`; }).join('') + '</div>';
  }
  endlessPage() {
    const st = Sv.stats(), k = S.mile || 0, base = Math.floor(k / 8) * 8, next = Sv.mile(k), prev = next.wave - 5, rdy = Sv.mileReady(), pc = v => Math.round(v * 100) + '%';
    const nodes = Array.from({ length: 8 }, (q, i) => { const n = base + i, m = Sv.mile(n), got = n < k, now = n === k; return `<button class="ms tap ${got ? 'got' : ''} ${now ? 'now' : ''} ${now && rdy ? 'rdy' : ''}" data-a="mile" data-v="${n}" aria-label="Wave ${m.wave}">${this.face('boss:' + n % 8)}<b class="out">${m.wave}</b><span class="rw">${ic('chest')}${m.chest > 1 ? `<em class="out">×${m.chest}</em>` : ''}</span></button>`; }).join('');
    return `<div class="endl"><div class="panel rec"><span class="rays"></span>${this.face('boss:' + k % 8, 400)}<div class="nums"><div>${ic('trophy')}<b class="out">${S.wave || 0}</b><small class="out">Best wave</small></div><div>${ic('skull')}<b class="out">${fmt(S.score || 0)}</b><small class="out">Best kills</small></div></div></div>
      <div class="panel track"><div class="tb"><div class="bar ${rdy ? 'full' : ''}"><i style="width:${Math.max(3, Math.min(100, (S.wave - prev) / 5 * 100))}%"></i><span class="out">Wave ${Math.min(S.wave, next.wave)}/${next.wave}</span></div>${rdy ? `<button class="btn green" data-a="mile" data-v="${k}">Claim</button>` : `<span class="pay out">${coin(next.coins)}</span>`}</div><div class="mss">${nodes}</div></div>
      <div class="panel load"><button class="lh tap" data-a="goheroes" aria-label="Heroes">${this.face('hero:' + S.hero, 220)}</button><div class="ls">${[['men', st.men], ['dmg', '×' + st.dmg.toFixed(1)], ['rate', '×' + st.rate.toFixed(1)], ['crit', pc(st.crit)], ['armor', pc(st.armor)], ['loot', '×' + st.loot.toFixed(1)]].map(([i, v]) => `<span class="out">${ic(i)}${v}</span>`).join('')}</div></div>
      <div id="board" class="board">${S.score ? `<div class="me"><span>${ic('trophy')}</span><span>You</span><span>${fmt(S.score)}</span></div>` : ''}</div></div><div class="fight"><button class="btn red wide" data-a="endless">Fight</button></div>`;
  }
  async board() { try { const r = await lib.getTopNEntriesFromLeaderboard(8); const b = $('board'); if (!b || !r || !r.entries || !r.entries.length) return; b.textContent = ''; r.entries.forEach((e, i) => { const d = document.createElement('div'); d.className = (r.userRank === i + 1 ? 'me' : '') + (i < 3 ? ' m' + (i + 1) : ''); for (const s of [i + 1, e.username, fmt(e.score)]) { const q = document.createElement('span'); q.textContent = s; d.appendChild(q); } b.appendChild(d); }); } catch (e) { /* offline or signed out */ } }

  // ---- chest opening ---- idle hop, tap, rumble, burst, cards deal face down, then turn over one by one
  clear() { for (const t of this.timers) clearTimeout(t); this.timers = []; this.busy = false; }
  later(ms, f) { this.timers.push(setTimeout(f, ms)); }
  vault() {
    this.clear(); this.money(); const need = (S.chestStars + 1) * 10, have = Sv.starTotal(), left = have - S.chestStars * 10;
    $('sheetBody').innerHTML = `<div id="vault" class="${S.chests ? 'ready' : 'none'}" data-a="chest"><span class="rays"></span><div id="glow"></div><div id="cbox"><img class="o" src="${url('chest_open')}" alt="" draggable="false"><img class="c" src="${url('chest_closed')}" alt="" draggable="false"></div>${S.chests > 1 ? `<span id="vcount" class="out">×${S.chests}</span>` : ''}<div id="cards"></div>${S.chests ? '<button id="vgo" class="btn green wide" data-a="chest">Open</button>' : `<div id="vnext">${ic('star')}<div class="bar"><i style="width:${Math.max(4, left * 10)}%"></i><span class="out">${have}/${need}</span></div></div>`}<div id="flash"></div></div>`;
  }
  openChest() {
    if (this.busy) { if (this.skip) this.skip(); return true; }
    if (this.dealt && S.chests) { this.dealt = false; this.vault(); } else if (this.dealt) { this.dealt = false; this.sheet(null); return true; }
    const r = Sv.openChest(); if (!r) return false; const v = $('vault'); this.busy = true; this.skip = null; $('vgo').classList.add('off'); v.className = 'charge'; buzz('thud'); for (const [i, t] of [0, 170, 330, 470, 590, 690, 780, 860].entries()) this.later(t, () => { sfx.chip(); buzz('tick'); });
    this.later(950, () => {
      v.className = 'open'; sfx.unlock(); sfx.boom(.35); buzz('success');
      for (let i = 0; i < 26; i++) { const d = document.createElement('div'); d.className = 'spark'; d.innerHTML = ic(i % 3 ? 'coin' : 'star'); d.firstChild.style.width = d.firstChild.style.height = 34 + Math.random() * 34 + 'px'; v.insertBefore(d, $('cards')); const a = Math.random() * 6.28, q = 240 + Math.random() * 320, x = Math.cos(a) * q, y = Math.sin(a) * q * .7 - 220; d.animate([{ transform: 'translate(0,0) scale(.3)' }, { transform: `translate(${x * .75}px,${y}px) rotate(${x}deg) scale(1.2)`, offset: .45, easing: 'ease-in' }, { transform: `translate(${x}px,${y + 900}px) rotate(${x * 3}deg)` }], { duration: 1100 + Math.random() * 500, easing: 'ease-out' }).onfinish = () => d.remove(); }
      const N = r.length; $('cards').innerHTML = r.map((q, i) => { const k = q.k === 'coins' ? 0 : q.k === 'h' ? 2 : Math.min(3, Math.floor(WEAPONS.findIndex(w => w.id === q.id) / 3)), own = q.k === 'coins' ? null : S[q.k][q.id]; return `<div class="lc in ${k > 1 ? 'rare' : ''}" style="--x:${((N - 1) / 2 - i) * 174}px;--c:${q.k === 'coins' ? '#ffcf40' : RARITY[k]}"><div class="fr">${q.k === 'coins' ? ic('loot') : this.face(q.k === 'w' ? 'weapon:' + q.id : 'hero:' + HEROES.findIndex(h => h.id === q.id))}<b class="out">${q.k === 'coins' ? '+' : '×'}${fmt(q.n)}</b>${own ? `<div class="bar ${own[1] >= cardsNeed(own[0]) ? 'full' : ''}"><i style="width:${Math.min(100, own[1] / cardsNeed(own[0]) * 100)}%"></i></div>` : ''}</div><div class="bk">${ic('star')}</div></div>`; }).join(''); this.faces($('cards'));
      const cards = [...$('cards').children], flip = (c, i) => { if (!c.classList.contains('down')) return; c.classList.remove('down'); sfx.star(Math.min(2, i)); buzz('tap'); if (c.classList.contains('rare')) { sfx.level(); c.classList.add('lit'); } if (!i) { this.money(); this.fly(c, 'coin', 7); } };
      const done = () => { this.clear(); cards.forEach((c, i) => { if (c.classList.contains('in')) c.className = c.className.replace(' in', ' down'); flip(c, i); }); this.money(); this.dealt = true; const g = $('vgo'); g.textContent = S.chests ? 'Next ×' + S.chests : 'Collect'; g.classList.remove('off'); };
      cards.forEach((c, i) => { this.later(260 + i * 130, () => { c.className = c.className.replace(' in', ' down'); sfx.click(); }); this.later(1150 + i * 430, () => flip(c, i)); }); this.later(1150 + N * 430 + 250, done); this.later(420, () => { this.skip = done; });
    });
    return true;
  }

  act(a, v, el) {
    let ok = true; const good = () => { sfx.buy(); buzz('tap'); };
    if (a === 'up') { ok = Sv.buy(UPGRADES.find(u => u.id === v)); if (ok) { good(); this.fill(); const c = $('sheetBody').querySelector(`[data-v="${v}"]`); c.classList.add('hit'); return; } }
    else if (a === 'tab') { this.tab = v; sfx.click(); }
    else if (a === 'hsel') { this.hsel = +v; sfx.click(); } else if (a === 'wsel') { this.wsel = v; sfx.click(); }
    else if (a === 'equip') { S.hero = +v; Sv.save(); good(); }
    else if (a === 'lvh') { ok = Sv.levelCard('h', v); if (ok) { good(); sfx.level(); } } else if (a === 'lvw') { ok = Sv.levelCard('w', v); if (ok) { good(); sfx.level(); } }
    else if (a === 'usel') { this.usel = +v; sfx.click(); }
    else if (a === 'uni') { ok = Sv.starTotal() >= UNIFORMS[+v].stars; if (ok) { S.uniform = +v; this.view.setUniform(+v); Sv.save(); good(); } }
    else if (a === 'mis') { const r = Sv.claimMission(+v); ok = !!r; if (r) { good(); this.fly(el); if (r.chest) { sfx.level(); this.toast('+1', 'chest'); } } }
    else if (a === 'day') { ok = Sv.dailyReady() && +v === S.dayN % 7; const r = ok && Sv.claimDaily(); if (r) { good(); sfx.level(); const c = $('sheetBody').querySelector('.day.now') || el; if (r.coins) this.fly(c, 'coin', 12); if (r.chest) this.toast('+' + r.chest, 'chest'); } }
    else if (a === 'chest') { if (!this.openChest()) { sfx.no(); this.shake($('cbox')); } return; }
    else if (a === 'mile') { const r = +v === (S.mile || 0) && Sv.claimMile(); ok = !!r; if (r) { good(); sfx.level(); this.fly(el, 'coin', 12); this.toast('+' + r.chest, 'chest'); } }
    else if (a === 'bsel') { this.bsel = +v; S.seen['t' + v] = 1; sfx.click(); }
    else if (a === 'hunt') { sfx.click(); this.sheet(null); this.api.hunt(+v, Sv.tier(+v) + 1); return; }
    else if (a === 'goheroes') { sfx.click(); this.sheet('heroes'); return; }
    else if (a === 'endless') { sfx.click(); this.sheet(null); this.api.endless(); return; }
    else if (a === 'mus' || a === 'sfx') { S[a] = S[a] ? 0 : 1; sync(); sfx.click(); Sv.save(); const w = el.querySelector('.sw'); w.classList.toggle('on', !!S[a]); el.setAttribute('aria-checked', !!S[a]); return; }
    if (!ok) { sfx.no(); this.shake(el); return; }
    this.fill();
  }

  // ---- battle ----
  battle(sim) {
    $('home').hidden = $('result').hidden = $('perks').hidden = true; $('hud').hidden = false; this.sheet(null); $('bossbar').hidden = true; $('hint').hidden = !!S.seen.mv; $('hint').className = ''; $('tapTip').hidden = true; this.picking = false;
    $('intro').hidden = true; $('lvl').textContent = sim.endless ? sim.wave : sim.hunt ? sim.level.hunt.tier : sim.level.L; $('skillFace').textContent = ''; const s = this.view.portrait('hero:' + sim.stats.hero), c = document.createElement('canvas'); c.width = c.height = s.width; c.getContext('2d').drawImage(s, 0, 0); $('skillFace').appendChild(c);
    $('waves').innerHTML = sim.level.waves > 1 ? Array.from({ length: sim.level.waves }, (q, i) => `<i style="left:${(i + 1) / sim.level.waves * 100}%"></i>`).join('') : ''; this.build(sim);
    $('skill').hidden = !sim.endless && !sim.hunt && sim.level.L < 2; this.cache = {};
  }
  set(k, v, f) { if (this.cache[k] !== v) { this.cache[k] = v; f(v); } }
  tick(sim) {
    this.set('p', Math.round(Math.min(1, sim.levelKills / sim.level.total) * 200) / 2, v => { $('prog').style.width = v + '%'; }); this.set('c', fmt(sim.coins), v => { $('gain').textContent = v; });
    if (!sim.endless) { const a = sim.ranks ? sim.rankAt(sim.ranks) : 0, b = sim.rankAt(sim.ranks + 1), full = sim.ranks >= sim.level.picks; this.set('r', full ? 100 : Math.round((sim.levelKills - a) / (b - a) * 100), v => { $('rankp').style.width = v + '%'; $('rank').classList.toggle('near', v > 80 && !full); }); } this.set('rh', !!sim.endless, v => { $('rank').hidden = v; });
    this.set('s', Math.round(sim.skillCharge * 60), v => { $('charge').style.strokeDashoffset = 352 * (1 - v / 60); $('skill').classList.toggle('ready', v >= 60); });
    this.set('st', sim.skillCharge >= 1 && !S.seen.sk && !$('skill').hidden, v => { $('tapTip').hidden = !v; });
    const b = sim.boss || sim.champ; this.set('b', b ? b.id : 0, v => { $('bossbar').hidden = !v; if (v) { $('bossname').textContent = b.name; $('bosstrack').className = sim.boss ? '' : 'mini'; } }); this.set('bg', !!(b && b.stage === 2), v => $('bossbar').classList.toggle('rage', v)); if (b) this.set('bh', Math.max(0, Math.round(b.hp / b.max * 200) / 2), v => { $('bosshp').style.width = v + '%'; });
  }
  banner(title, face, cls = '') { const b = $('banner'); if (face && cls === 'enemy') cls += ' big'; b.className = 'on ' + cls; b.innerHTML = (face ? this.face(face, 260) : '') + `<h2>${title}</h2>`; this.faces(b); clearTimeout(this.bt); this.bt = setTimeout(() => { b.className = cls; }, cls.includes('big') ? 2300 : 1500); }
  intro(name, sub) { const e = $('intro'); $('introN').innerHTML = `<p class="out">${sub}</p><h2 class="out">${name}</h2>`; e.hidden = false; e.classList.add('off'); void e.offsetWidth; e.classList.remove('off'); $('hud').style.opacity = 0; }
  introEnd() { $('intro').classList.add('off'); $('hud').style.opacity = ''; setTimeout(() => { if ($('intro').classList.contains('off')) $('intro').hidden = true; }, 400); }
  // picks collected so far, shown under the level bar
  build(sim) { $('build').innerHTML = PERKS.filter(p => sim.perks[p.id]).sort((a, b) => (b.g || 0) - (a.g || 0)).slice(0, 7).map(p => `<span class="${sim.perks[p.id] >= 5 ? 'maxed' : ''}">${ic(p.id)}<b>${sim.perks[p.id]}</b></span>`).join(''); }
  toast(t, icon) { const e = $('toast'); e.innerHTML = (icon ? ic(icon) : '') + ' ' + t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => { e.classList.remove('on'); }, 1500); }

  // ---- rank-up picker ---- three big cards dealt from below; the chosen one bursts and the others drop away
  perkPick(sim) {
    const list = sim.choices(), endless = sim.state === 'wave'; this.lockT = performance.now() + 450; this.picking = false; $('perkT').innerHTML = ribbon(endless ? 'Wave ' + (sim.wave + 1) : 'Rank Up!');
    $('perkList').innerHTML = list.map((c, i) => { const p = PERKS.find(q => q.id === c.id), l = sim.perks[p.id] || 0, to = Math.min(5, l + (c.epic ? 2 : 1)), mx = to === 5, val = p.per ? '+' + p.per * (to - l + (mx ? 1 : 0)) + (p.unit === undefined ? '%' : p.unit) : ''; return `<div class="pkw">${mx ? '<span class="tag m">MAX</span>' : c.epic ? '<span class="tag e">EPIC</span>' : !l && p.g ? '<span class="tag">NEW</span>' : ''}<button class="pk ${mx ? 'ultra' : c.epic ? 'epic' : p.g ? 'gadget' : ''}" data-p="${p.id}" data-e="${c.epic ? 1 : 0}" style="animation-delay:${.08 + i * .11}s"><span class="halo"></span>${ic(p.id)}<h3 class="out">${p.name}</h3><p class="out ${val ? 'num' : ''}">${val || p.text}</p><span class="pips5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= l ? 'on' : k <= to ? 'nw' : ''}"></i>`).join('')}</span></button></div>`; }).join(''); $('perks').hidden = false;
    list.forEach((c, i) => setTimeout(() => { if (!$('perks').hidden) sfx.click(); }, 120 + i * 110));
  }
  takePerk(b) {
    if (this.picking || performance.now() < this.lockT) return; this.picking = true; sfx.power(); sfx.star(2); buzz('success');
    for (const w of $('perkList').children) w.classList.add(w.contains(b) ? 'take' : 'lose');
    setTimeout(() => { if (!this.picking) return; this.picking = false; $('perks').hidden = true; this.api.perk(b.dataset.p, b.dataset.e === '1'); }, 430);
  }
  result(r) {
    const e = $('result'); $('hud').hidden = true; e.hidden = false; e.className = 'layer ' + (r.win ? 'win' : r.endless ? 'end' : 'lost');
    const btn = (a, c, t) => `<button class="btn ${c}" data-a="${a}">${t}</button>`;
    e.innerHTML = (r.win || r.best ? '<span class="rays"></span>' : '') + `<div class="panel box"><div class="slime"></div>${ribbon(r.endless ? 'Wave ' + r.wave : r.win ? 'Victory!' : 'Defeat', r.win || r.best ? '' : 'red')}`
      + (r.hunt && r.win ? `<div class="cups" style="margin:40px 0 34px">${[1, 2, 3, 4, 5].map(k => `<span class="cup t${k} ${k <= r.cup.t ? 'on' : ''}">${ic('trophy')}</span>`).join('')}</div>` : r.win ? `<div class="st3">${[1, 2, 3].map(k => `<i class="${k <= r.stars ? 'on' : 'no'}" style="animation-delay:${.25 + k * .22}s;display:inline-block">${ic('star')}</i>`).join('')}</div>` : r.endless ? '' : `<div class="pct"><div class="bar"><i style="width:${r.pct}%"></i><span class="out">${r.pct}%</span></div></div>`)
      + `<div class="gains out"><div>${ic('coin')}<span id="count">0</span></div>${r.chests ? `<div>${ic('chest')}×${r.chests}</div>` : ''}${r.cup ? `<div>${ic(TROPHIES[r.cup.w].stat)}+${TROPHIES[r.cup.w].per >= 1 ? TROPHIES[r.cup.w].per : Math.round(TROPHIES[r.cup.w].per * 100) + '%'}</div>` : ''}${r.endless ? `<div>${ic('skull')}${fmt(r.kills)}</div>` : ''}${r.win && r.stars < 3 && !r.revived ? `<div>${ic('men')}${r.men}/${r.need}</div>` : ''}</div>`
      + (r.hero !== undefined ? `<div class="panel newhero"><span class="rays"></span>${this.face('hero:' + r.hero, 300)}<h3 class="out">${HEROES[r.hero].name}</h3></div>` : r.endless || r.hunt ? '' : this.goal()) + '<div class="btns">' + (r.win ? btn('next', 'green', r.hunt ? 'Bosses' : 'Next') + btn('home', '', 'Base') : btn(r.endless ? 'retry' : 'upgrade', 'green', r.endless ? 'Again' : 'Upgrade') + btn(r.endless ? 'home' : 'retry', '', r.endless ? 'Base' : 'Retry')) + '</div></div>';
    this.faces(e); if (r.win && !r.hunt) for (let k = 0; k < r.stars; k++) setTimeout(() => { if (!e.hidden) { sfx.star(k); buzz('tap'); } }, 480 + k * 220);
    const t0 = performance.now(), roll = () => { const c = $('count'); if (!c) return; const k = Math.min(1, (performance.now() - t0 - 300) / 900); c.textContent = '+' + fmt(r.coins * Math.max(0, k)); if (k < 1) { requestAnimationFrame(roll); if (k > 0) sfx.coin(); } }; roll();
  }
  // always show what is just ahead: the next hero or the next boss
  goal() { const L = S.level, h = HEROES.findIndex((q, i) => i && !Sv.heroOpen(i)), boss = Math.ceil(L / 10) * 10, useH = h > 0 && HEROES[h].unlock <= boss + 5, at = useH ? HEROES[h].unlock : boss, from = useH ? HEROES[h - 1].unlock : boss - 10, k = Math.max(5, Math.min(100, (L - 1 - from) / (at - from) * 100)); return `<div class="goal">${this.face(useH ? 'hero:' + h : 'boss:' + Math.floor((boss - 1) / 10) % 8)}<h3 class="out">${useH ? HEROES[h].name : WORLDS[Math.floor((boss - 1) / 10) % 8].boss}</h3><div class="bar"><i style="width:${k}%"></i><span class="out">Level ${at}</span></div></div>`; }
  paused(on) { $('pausebox').hidden = !on; }
  moved() { if (S.seen.mv) return; S.seen.mv = 1; $('hint').className = 'done'; setTimeout(() => { $('hint').hidden = true; }, 700); }
}
