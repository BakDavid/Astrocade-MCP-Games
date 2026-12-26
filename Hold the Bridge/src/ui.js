// All menus and the battle HUD. Sheets are built on demand from save data.
import { WORLDS, WEAPONS, HEROES, UPGRADES, UNIFORMS, PERKS, DAILY, CAMPAIGN, upCost, cardsNeed, cardsCost, weaponMul, heroPassive, heroSkillMul } from './data.js';
import * as Sv from './save.js';
import { sfx, sync, buzz, unlock } from './audio.js';
const { S } = Sv, $ = id => document.getElementById(id);
const P = (d, x = '') => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}${x}</svg>`, F = (c, d) => `<path fill="${c}" d="${d}"/>`;
export const ICON = {
  coin: P('<circle cx="24" cy="24" r="20" fill="#e08a0c"/><circle cx="24" cy="22" r="19" fill="#ffc928"/><circle cx="24" cy="22" r="13" fill="#ffe27a"/>' + F('#e08a0c', 'M24 12l3 6.5 7 .8-5.2 4.7 1.5 7L24 27.500l-6.300 3.500 1.500-7-5.200-4.700 7-.8z')),
  star: P('<path d="M24 3l6.300 13.200 14.500 1.900-10.600 10 2.600 14.400L24 35.500l-12.800 7 2.600-14.400-10.600-10 14.500-1.900z" fill="currentColor" stroke="#7a3f00" stroke-width="2.500" stroke-linejoin="round"/>'),
  dmg: P(F('#ff6a3d', 'M24 4l5 11 12-3-6 11 9 8-12 1-1 12-9-8-9 8-1-12-12-1 9-8-6-11 12 3z') + '<circle cx="24" cy="25" r="7" fill="#ffe27a"/>'),
  men: P('<circle cx="24" cy="25" r="11" fill="#f3bd92"/>' + F('#2f8df5', 'M10 24a14 14 0 0 1 28 0h3v4H7v-4z') + F('#fff', 'M22 8h4v10h-4z') + F('#2468bd', 'M10 45c0-8 6-10 14-10s14 2 14 10z')),
  rate: P(F('#ffcf33', 'M6 20l12-8v16zM19 20l12-8v16z') + F('#ff9a1f', 'M32 20l12-8v16z') + F('#ffcf33', 'M8 32h30v5H8z')),
  crit: P('<circle cx="24" cy="24" r="17" fill="none" stroke="#ff4a5e" stroke-width="5"/><circle cx="24" cy="24" r="5" fill="#ff4a5e"/>' + F('#ff4a5e', 'M22 2h4v11h-4zM22 35h4v11h-4zM2 22h11v4H2zM35 22h11v4H35z')),
  armor: P(F('#3f86d8', 'M24 4l17 6v13c0 11-7 18-17 22C14 41 7 34 7 23V10z') + F('#9fd0ff', 'M24 10l11 4v9c0 8-4 12-11 15z')),
  loot: P(F('#9a5b2b', 'M15 14h18c8 8 10 14 10 20 0 8-6 10-19 10S5 42 5 34c0-6 2-12 10-20z') + F('#7a431b', 'M14 5h20l-4 8H18z') + '<circle cx="24" cy="30" r="8" fill="#ffc928"/>'),
  drone: P(F('#eef4ff', 'M14 18h20v12c0 8-20 8-20 0z') + F('#7f8fb0', 'M8 14h12v4H8zM28 14h12v4H28z') + '<ellipse cx="11" cy="12" rx="10" ry="3" fill="#8fd2ff"/><ellipse cx="37" cy="12" rx="10" ry="3" fill="#8fd2ff"/><circle cx="24" cy="25" r="5" fill="#25d6f0"/>' + F('#46506a', 'M22 34h4v9h-4z')),
  mortar: P(F('#55873f', 'M8 34L28 8l10 8-18 25z') + F('#2a2e3b', 'M4 38h34v6H4z') + '<circle cx="38" cy="8" r="6" fill="#ff7a2e"/>'), storm: P(F('#8f96c8', 'M12 20a9 9 0 0 1 4-15 11 11 0 0 1 19 3 8 8 0 0 1 1 15H14z') + F('#ffe04a', 'M26 20l-11 15h7l-3 12 13-17h-8l5-10z')),
  mine: P('<ellipse cx="24" cy="32" rx="19" ry="10" fill="#3a4156"/><ellipse cx="24" cy="28" rx="19" ry="10" fill="#5b6684"/><circle cx="24" cy="23" r="7" fill="#ff3a2a"/><circle cx="22" cy="21" r="2" fill="#fff"/>'), saw: P(F('#cfd9e6', 'M24 2l5 7 8-3 0 9 9 2-5 7 5 7-9 2 0 9-8-3-5 7-5-7-8 3 0-9-9-2 5-7-5-7 9-2 0-9 8 3z') + '<circle cx="24" cy="24" r="8" fill="#ff5a3a"/>'),
  frost: P('<circle cx="24" cy="24" r="21" fill="#2f86c8"/><path d="M24 7v34M9 15l30 18M9 33l30-18M19 10l5 5 5-5M19 38l5-5 5 5" stroke="#e8fbff" stroke-width="4" fill="none" stroke-linecap="round"/>'), medic: P('<rect x="5" y="11" width="38" height="31" rx="6" fill="#f4f7fc"/>' + F('#9fb0c8', 'M17 11V5h14v6h-4V9h-6v2z') + F('#f0384e', 'M21 17h7v6h6v7h-6v6h-7v-6h-6v-7h6z')),
  gate: P(F('#1f86f2', 'M4 12h40v18H4z') + F('#eaf4ff', 'M4 8h4v36H4zM40 8h4v36h-4z') + F('#fff', 'M22 14h4v5h5v4h-5v5h-4v-5h-5v-4h5z')),
  pierce: P(F('#8ce8ff', 'M4 20h26v-8l15 12-15 12v-8H4z')), boom: P('<circle cx="22" cy="28" r="15" fill="#363a4c"/>' + F('#ffb52e', 'M32 14l4-9 3 6 6 0-5 5 2 6-6-3z')),
  skill: P(F('#ffe04a', 'M28 2L9 27h12l-3 19 21-27H26z')), chisel: P(F('#c08a58', 'M8 40L26 20l5 5L12 44z') + F('#b9c6d8', 'M22 12l8-8 14 14-8 8z')), slow: P(F('#9beaff', 'M22 3h4v42h-4z') + '<path d="M6 13l36 22M6 35l36-22" stroke="#9beaff" stroke-width="4"/>'),
  giant: P(F('#d98d78', 'M10 20c0-12 28-12 28 0v14c0 10-28 10-28 0z') + F('#e9f7ff', 'M10 18L3 6l13 6zM38 18l7-12-13 6z') + '<circle cx="18" cy="25" r="3" fill="#201018"/><circle cx="30" cy="25" r="3" fill="#201018"/>'),
  gear: P(F('#dfe9f8', 'M20 3h8l1 6 5 2 5-3 6 6-4 5 2 5 5 1v0l-5 7-5 0-3 5 2 5-7 4-4-4h-5l-4 4-7-4 2-5-3-5-6-1v-8l6-1 2-5-3-5 6-6 5 3 5-2z') + '<circle cx="24" cy="24" r="7" fill="#29406b"/>'),
  pause: P(F('#fff', 'M12 8h8v32h-8zM28 8h8v32h-8z')), back: P('<path d="M31 8L15 24l16 16" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'), next: P('<path d="M17 8l16 16-16 16" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'),
  lock: P(F('#c3cfe2', 'M10 22h28v22H10z') + '<path d="M15 22v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#c3cfe2" stroke-width="5"/>'), check: P('<path d="M8 25l11 11 21-24" fill="none" stroke="#7dff8a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'),
  up: P(F('#7dff8a', 'M24 4l18 20H31v20H17V24H6z')), hero: P(F('#ffcf33', 'M5 14l10 9 9-16 9 16 10-9-4 26H9z') + '<circle cx="24" cy="31" r="4" fill="#e5483a"/>'),
  gun: P(F('#9fb2cf', 'M3 16h34v-3h5v13H29l-3 5h-7v11H9V29H3z') + F('#ffcf33', 'M8 18h14v4H8z')), skull: P(F('#fff', 'M24 4c12 0 18 8 18 17 0 6-3 9-7 11v8H13v-8c-4-2-7-5-7-11C6 12 12 4 24 4z') + '<circle cx="16" cy="22" r="5" fill="#3a1830"/><circle cx="32" cy="22" r="5" fill="#3a1830"/><path d="M20 34v6M28 34v6" stroke="#3a1830" stroke-width="3"/>'),
  endless: P('<path d="M14 15c-14 0-14 18 0 18 9 0 11-18 20-18 14 0 14 18 0 18-9 0-11-18-20-18z" fill="none" stroke="#ff8a5a" stroke-width="7"/>'),
  list: P(F('#fff', 'M8 4h32v40H8z') + F('#2f8df5', 'M20 12h14v4H20zM20 22h14v4H20zM20 32h14v4H20z') + F('#35c26a', 'M12 11h5v5h-5zM12 21h5v5h-5zM12 31h5v5h-5z')), gift: P(F('#ff5f8f', 'M5 16h38v9H5zM8 27h32v17H8z') + F('#ffe04a', 'M21 16h6v28h-6zM23 15c-14 0-12-14-3-10 3 2 4 6 4 6s1-4 4-6c9-4 11 10-3 10z')),
  chest: P(F('#8a4d22', 'M4 22h40v20H4z') + F('#b9692d', 'M4 20c0-18 40-18 40 0v4H4z') + F('#ffcf33', 'M4 21h40v4H4zM20 17h8v13h-8zM4 8h0zM8 9h4v33H8zM36 9h4v33h-4z')), sound: P(F('#fff', 'M5 17h9L26 6v36L14 31H5z') + '<path d="M32 15c5 5 5 13 0 18M37 9c9 9 9 21 0 30" fill="none" stroke="#fff" stroke-width="4"/>'), music: P(F('#fff', 'M16 8l24-5v29a7 6 0 1 1-5-6V13l-14 3v20a7 6 0 1 1-5-6z')), play: P(F('#fff', 'M12 5l30 19-30 19z')), home: P(F('#fff', 'M24 4l21 19h-6v20H28V30h-8v13H9V23H3z')), retry: P('<path d="M39 24a15 15 0 1 1-5-11" fill="none" stroke="#fff" stroke-width="6"/>' + F('#fff', 'M28 14h15V1z')), trophy: P(F('#ffcf33', 'M12 4h24v14c0 14-24 14-24 0zM21 28h6v8h-6zM13 36h22v8H13z') + '<path d="M12 9H4c0 9 4 12 9 13M36 9h8c0 9-4 12-9 13" fill="none" stroke="#ffcf33" stroke-width="4"/>'),
};
export const fmt = n => { n = Math.floor(n); return n >= 1e9 ? (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : String(n); };
const coin = n => `<i class="ic">${ICON.coin}</i><b>${fmt(n)}</b>`;

export class UI {
  constructor(view, api) {
    this.view = view; this.api = api; this.page = null; this.sel = 1; this.open = null;
    document.querySelectorAll('[data-i]').forEach(e => { e.insertAdjacentHTML('afterbegin', `<i class="ic">${ICON[e.dataset.i]}</i>`); });
    const tap = (id, f) => $(id).addEventListener('click', e => { unlock(); sfx.click(); buzz('tick'); f(e); });
    tap('play', () => api.start(this.sel)); tap('wprev', () => this.turn(-1)); tap('wnext', () => this.turn(1));
    for (const t of ['upgrades', 'heroes', 'arsenal', 'endless', 'missions', 'daily', 'chest', 'settings']) tap('n-' + t, () => this.sheet(t));
    tap('close', () => this.sheet(null)); tap('pause', () => api.pause(true)); tap('resume', () => api.pause(false)); tap('quit', () => { api.pause(false); api.home(); });
    $('skill').addEventListener('pointerdown', e => { e.stopPropagation(); unlock(); api.skill(); });
    $('sheetBody').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; unlock(); this.act(b.dataset.a, b.dataset.v, b); });
    $('result').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; unlock(); sfx.click(); api.after(b.dataset.a); });
    $('perks').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; sfx.power(); buzz('success'); if (performance.now() < this.lockT) return; $('perks').hidden = true; api.perk(b.dataset.p, b.dataset.e === '1'); });
    $('path').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b || b.classList.contains('locked')) { if (b) sfx.no(); return; } unlock(); sfx.click(); this.sel = +b.dataset.l; this.home(); });
  }
  face(key, cls = '') { return `<span class="face ${cls}" data-face="${key}"></span>`; }
  faces(root) { root.querySelectorAll('[data-face]').forEach(e => { if (e.firstChild) return; const s = this.view.portrait(e.dataset.face), c = document.createElement('canvas'); c.width = c.height = s.width; c.getContext('2d').drawImage(s, 0, 0); e.appendChild(c); }); }
  money() { $('coins').textContent = fmt(S.coins); $('stars').textContent = Sv.starTotal(); $('sheetCoins').textContent = fmt(S.coins); }

  // ---- home ----
  turn(d) { const max = Math.ceil(S.level / 10) + 1; this.page = Math.max(0, Math.min(max - 1, this.page + d)); this.home(true); }
  showHome() { this.sel = S.level; this.page = Math.floor((S.level - 1) / 10); $('home').hidden = false; $('hud').hidden = $('result').hidden = true; this.sheet(null); this.home(); }
  home(keepPage) {
    if (!keepPage) this.page = Math.floor((this.sel - 1) / 10);
    const p = this.page, W = WORLDS[p % 8], night = p >= 8, wl = p * 10; this.money(); this.api.preview(p % 8);
    $('wname').textContent = W.name; $('wnum').textContent = night ? 'Nightmare ' + (p - 7) : 'World ' + (p + 1); $('wprev').style.visibility = p ? '' : 'hidden'; $('wnext').style.visibility = wl + 10 < S.level + 10 ? '' : 'hidden';
    let h = ''; for (let i = 1; i <= 10; i++) { const L = wl + i, st = Sv.starsOf(L), lock = L > S.level; h += `<button class="node ${lock ? 'locked' : ''} ${L === this.sel ? 'sel' : ''} ${i === 10 ? 'boss' : ''}" data-l="${L}" aria-label="Level ${L}"><span>${i === 10 ? ICON.skull : lock ? ICON.lock : L}</span><em>${[1, 2, 3].map(k => `<i class="${k <= st ? 'on' : ''}">${ICON.star}</i>`).join('')}</em></button>`; } $('path').innerHTML = h;
    $('playL').textContent = 'Level ' + this.sel;
    const dot = (id, on) => $('n-' + id).classList.toggle('dot', !!on);
    dot('upgrades', UPGRADES.some(Sv.canBuy)); dot('heroes', HEROES.some((q, i) => Sv.heroOpen(i) && Sv.cardReady('h', q.id))); dot('arsenal', WEAPONS.some(w => Sv.cardReady('w', w.id))); dot('missions', S.missions.some(m => Sv.missionInfo(m).done)); dot('daily', Sv.dailyReady()); dot('chest', S.chests > 0); $('chestN').textContent = S.chests || ''; 
    $('n-endless').classList.toggle('locked', S.level < 6); $('n-chest').classList.toggle('ready', S.chests > 0);
    const early = S.level < 3; for (const id of ['n-missions', 'n-daily', 'n-chest']) $(id).hidden = early;
  }

  // ---- sheets ----
  sheet(t) {
    if (t === 'endless' && S.level < 6) { sfx.no(); this.toast('Reach level 6 to unlock'); return; }
    this.open = t; $('sheet').hidden = !t; if (!t) { if (!$('home').hidden) this.home(true); return; }
    $('sheetT').textContent = { upgrades: 'Upgrades', heroes: 'Heroes', arsenal: 'Arsenal', endless: 'Last Stand', missions: 'Missions', daily: 'Daily Gift', chest: 'Chests', settings: 'Settings' }[t];
    $('sheetBody').scrollTop = 0; this.heroTab = 'heroes'; this.fill();
  }
  fill() {
    const b = $('sheetBody'), t = this.open, y = b.scrollTop; this.money(); let h = '';
    if (t === 'upgrades') h = '<div class="grid2">' + UPGRADES.map(u => { const l = S.up[u.id] || 0, max = l >= u.max, c = upCost(u, l); return `<button class="card up ${!max && S.coins >= c ? '' : 'poor'}" data-a="up" data-v="${u.id}"><i class="ic big">${ICON[u.id]}</i><h3>${u.name}</h3><p>${u.show(l)}${max ? '' : `<u>${u.show(l + 1)}</u>`}</p><span class="price">${max ? 'MAX' : coin(c)}</span><small>Lv ${l + 1}</small></button>`; }).join('') + '</div>';
    if (t === 'heroes') {
      h = `<div class="tabs"><button data-a="tab" data-v="heroes" class="${this.heroTab === 'heroes' ? 'on' : ''}">Heroes</button><button data-a="tab" data-v="uniforms" class="${this.heroTab === 'uniforms' ? 'on' : ''}">Uniforms</button></div>`;
      if (this.heroTab === 'heroes') h += HEROES.map((q, i) => { const open = Sv.heroOpen(i), [l, n] = S.h[q.id] || [1, 0], need = cardsNeed(l), ps = heroPassive(q, l), ptxt = q.passive === 'men' ? '+' + Math.round(ps) : '+' + Math.round(ps * 100) + '%'; return `<div class="card row ${open ? '' : 'shut'} ${S.hero === i ? 'eq' : ''}">${this.face('hero:' + i)}<div class="info"><h3>${q.name}${open ? `<small>Lv ${l}</small>` : ''}</h3><p><b>${q.skill}</b> ${q.text}</p>${open ? `<p class="pas">${q.pt} ${ptxt}</p><div class="bar"><i style="width:${Math.min(100, n / need * 100)}%"></i><span>${n}/${need}</span></div>` : ''}</div><div class="acts">${open ? (S.hero === i ? `<span class="tick">${ICON.check}</span>` : `<button class="btn blue" data-a="equip" data-v="${i}">Pick</button>`) + (n >= need ? `<button class="btn ${S.coins >= cardsCost(l) ? 'green' : 'grey'}" data-a="lvh" data-v="${q.id}">${coin(cardsCost(l))}</button>` : '') : `<span class="lk"><i class="ic">${ICON.lock}</i>Beat ${q.unlock}</span>`}</div></div>`; }).join('');
      else h += '<div class="grid2">' + UNIFORMS.map((u, i) => { const ok = Sv.starTotal() >= u.stars; return `<button class="card uni ${S.uniform === i ? 'eq' : ''} ${ok ? '' : 'shut'}" data-a="uni" data-v="${i}">${this.face('uniform:' + i)}<h3>${u.name}</h3>${ok ? '' : `<span class="lk"><i class="ic st">${ICON.star}</i>${u.stars}</span>`}</button>`; }).join('') + '</div>';
    }
    if (t === 'arsenal') h = '<div class="grid2">' + WEAPONS.map(w => { const [l, n] = S.w[w.id] || [1, 0], need = cardsNeed(l), rdy = n >= need, seen = w.id === 'pistol' || S.seen['w' + w.id]; return `<div class="card wpn ${seen ? '' : 'shut'}">${this.face('weapon:' + w.id)}<h3>${w.name}</h3><p>${Math.round(w.power * weaponMul(l) * 10)} dmg${rdy ? `<u>${Math.round(w.power * weaponMul(l + 1) * 10)}</u>` : ''}</p><div class="bar"><i style="width:${Math.min(100, n / need * 100)}%"></i><span>${n}/${need}</span></div>${rdy ? `<button class="btn ${S.coins >= cardsCost(l) ? 'green' : 'grey'}" data-a="lvw" data-v="${w.id}">${coin(cardsCost(l))}</button>` : ''}<small>Lv ${l}</small></div>`; }).join('') + '</div>';
    if (t === 'missions') h = S.missions.map((m, k) => { const q = Sv.missionInfo(m); return `<div class="card row mis"><div class="info"><h3>${q.text}</h3><div class="bar"><i style="width:${Math.min(100, m.p / q.goal * 100)}%"></i><span>${fmt(Math.min(m.p, q.goal))}/${fmt(q.goal)}</span></div></div><button class="btn ${q.done ? 'green' : 'grey'}" data-a="mis" data-v="${k}">${coin(q.coins)}</button></div>`; }).join('') + `<div class="card row mis"><i class="ic big">${ICON.chest}</i><div class="info"><h3>Claim 3 missions</h3><div class="pips">${[0, 1, 2].map(i => `<i class="${i < S.claimed % 3 ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
    if (t === 'daily') { const r = Sv.dailyReady(), cur = S.dayN % 7; h = '<div class="days">' + DAILY.map((d, i) => `<button class="card day ${i < cur || (!r && cur === 0) ? 'got' : ''} ${r && i === cur ? 'now' : ''}" data-a="day" data-v="${i}"><h3>Day ${i + 1}</h3><i class="ic big">${d.chest ? ICON.chest : ICON.coin}</i><p>${[d.chest ? '×' + d.chest : '', d.coins ? fmt(d.coins) : ''].filter(Boolean).join(' + ')}</p></button>`).join('') + '</div>' + (r ? `<button class="btn green wide" data-a="day" data-v="${cur}">Claim</button>` : ''); }
    if (t === 'chest') h = `<div class="chestbox"><button id="bigchest" class="${S.chests ? 'ready' : ''}" data-a="chest" aria-label="Open chest"><i>${ICON.chest}</i></button><div id="loot"></div>${S.chests ? `<button class="btn green wide" data-a="chest">Open <b>×${S.chests}</b></button>` : `<p class="hint">Next chest at <i class="ic st">${ICON.star}</i> ${(S.chestStars + 1) * 10}</p>`}</div>`;
    if (t === 'endless') h = `<div class="chestbox"><div class="crest"><i class="ic">${ICON.trophy}</i><div><h2>Wave ${S.wave || 0}</h2><p>${fmt(S.score)} defeated</p></div></div><button class="btn red wide" data-a="endless"><i class="ic">${ICON.play}</i>Start</button><div id="board" class="board"></div></div>`;
    if (t === 'settings') h = `<div class="chestbox"><button class="btn wide ${S.mus ? 'blue' : 'grey'}" data-a="mus"><i class="ic">${ICON.music}</i>Music ${S.mus ? 'on' : 'off'}</button><button class="btn wide ${S.sfx ? 'blue' : 'grey'}" data-a="sfx"><i class="ic">${ICON.sound}</i>Sound ${S.sfx ? 'on' : 'off'}</button></div>`;
    b.innerHTML = h; this.faces(b); b.scrollTop = y; if (t === 'endless') this.board();
  }
  async board() { try { const r = await lib.getTopNEntriesFromLeaderboard(8); const b = $('board'); if (!b || !r || !r.entries) return; b.textContent = ''; r.entries.forEach((e, i) => { const d = document.createElement('div'); d.className = r.userRank === i + 1 ? 'me' : ''; for (const s of [i + 1, e.username, fmt(e.score)]) { const q = document.createElement('span'); q.textContent = s; d.appendChild(q); } b.appendChild(d); }); } catch (e) { /* offline or signed out */ } }
  act(a, v, el) {
    let ok = true; const good = () => { sfx.buy(); buzz('tap'); };
    if (a === 'up') { ok = Sv.buy(UPGRADES.find(u => u.id === v)); if (ok) good(); }
    else if (a === 'tab') { this.heroTab = v; sfx.click(); }
    else if (a === 'equip') { S.hero = +v; Sv.save(); good(); }
    else if (a === 'lvh') { ok = Sv.levelCard('h', v); if (ok) good(); } else if (a === 'lvw') { ok = Sv.levelCard('w', v); if (ok) good(); }
    else if (a === 'uni') { ok = Sv.starTotal() >= UNIFORMS[+v].stars; if (ok) { S.uniform = +v; this.view.setUniform(+v); Sv.save(); good(); } }
    else if (a === 'mis') { const r = Sv.claimMission(+v); ok = !!r; if (r) { good(); if (r.chest) this.toast('Chest earned'); } }
    else if (a === 'day') { ok = Sv.dailyReady() && +v === S.dayN % 7 && !!Sv.claimDaily(); if (ok) { good(); sfx.coin(); } }
    else if (a === 'chest') { const r = Sv.openChest(); ok = !!r; if (r) { sfx.unlock(); buzz('success'); this.fill(); $('bigchest').classList.add('pop'); $('loot').innerHTML = r.map((q, i) => `<div class="card loot" style="animation-delay:${.15 + i * .13}s">${q.k === 'coins' ? `<i class="ic big">${ICON.coin}</i>` : this.face((q.k === 'w' ? 'weapon:' : 'hero:') + (q.k === 'w' ? q.id : HEROES.findIndex(h => h.id === q.id)))}<b>${q.k === 'coins' ? '+' : '×'}${fmt(q.n)}</b></div>`).join(''); this.faces($('loot')); return; } }
    else if (a === 'endless') { sfx.click(); this.sheet(null); this.api.endless(); return; }
    else if (a === 'mus' || a === 'sfx') { S[a] = S[a] ? 0 : 1; sync(); sfx.click(); Sv.save(); }
    if (!ok) { sfx.no(); el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return; }
    this.fill();
  }

  // ---- battle ----
  battle(sim) {
    $('home').hidden = $('result').hidden = $('perks').hidden = true; $('hud').hidden = false; this.sheet(null); $('bossbar').hidden = true; $('hint').hidden = sim.level.L !== 1 || sim.endless || !!S.seen.drag;
    $('lvl').textContent = sim.endless ? 'Wave ' + sim.wave : 'Level ' + sim.level.L; $('skillFace').textContent = ''; const s = this.view.portrait('hero:' + sim.stats.hero), c = document.createElement('canvas'); c.width = c.height = s.width; c.getContext('2d').drawImage(s, 0, 0); $('skillFace').appendChild(c);
    $('waves').innerHTML = sim.level.waves > 1 ? Array.from({ length: sim.level.waves }, (q, i) => `<i style="left:${(i + 1) / sim.level.waves * 100}%"></i>`).join('') : ''; this.build(sim);
    $('skill').hidden = !sim.endless && sim.level.L < 2; this.cache = {};
  }
  set(k, v, f) { if (this.cache[k] !== v) { this.cache[k] = v; f(v); } }
  tick(sim) {
    this.set('p', Math.round(Math.min(1, sim.levelKills / sim.level.total) * 200) / 2, v => { $('prog').style.width = v + '%'; }); this.set('c', fmt(sim.coins), v => { $('gain').textContent = v; });
    if (!sim.endless) { const a = sim.ranks ? sim.rankAt(sim.ranks) : 0, b = sim.rankAt(sim.ranks + 1), full = sim.ranks >= sim.level.picks; this.set('r', full ? 100 : Math.round((sim.levelKills - a) / (b - a) * 100), v => { $('rankp').style.width = v + '%'; }); } this.set('rh', !!sim.endless, v => { $('rank').hidden = v; });
    this.set('s', Math.round(sim.skillCharge * 60), v => { $('charge').style.strokeDashoffset = 352 * (1 - v / 60); $('skill').classList.toggle('ready', v >= 60); });
    const b = sim.boss; this.set('b', !!b, v => { $('bossbar').hidden = !v; if (v) $('bossname').textContent = b.name; }); if (b) this.set('bh', Math.max(0, Math.round(b.hp / b.max * 200) / 2), v => { $('bosshp').style.width = v + '%'; });
  }
  banner(title, sub, face, cls = '') { const b = $('banner'); b.className = 'show ' + cls; b.innerHTML = (face ? this.face(face) : '') + `<div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`; this.faces(b); clearTimeout(this.bt); this.bt = setTimeout(() => { b.className = ''; }, cls === 'enemy' ? 2100 : 1700); }
  wave(n, of) { this.banner(n === of ? 'Final Wave' : `Wave ${n}`, '', '', 'enemy'); }
  // picks collected so far, shown under the level bar
  build(sim) { $('build').innerHTML = PERKS.filter(p => sim.perks[p.id]).sort((a, b) => (b.g || 0) - (a.g || 0)).map(p => `<span class="${sim.perks[p.id] >= 5 ? 'maxed' : ''}"><i class="ic">${ICON[p.id]}</i><b>${sim.perks[p.id]}</b></span>`).join(''); }
  toast(t) { const e = $('toast'); e.textContent = t; e.className = 'show'; clearTimeout(this.tt); this.tt = setTimeout(() => { e.className = ''; }, 1700); }
  perkPick(sim) {
    const list = sim.choices(), endless = sim.state === 'wave'; this.lockT = performance.now() + 380; $('perkT').textContent = endless ? `Wave ${sim.wave} cleared` : 'Rank Up!';
    $('perkList').innerHTML = list.map((c, i) => { const p = PERKS.find(q => q.id === c.id), l = sim.perks[p.id] || 0, to = Math.min(5, l + (c.epic ? 2 : 1)), mx = to === 5; return `<button class="card perk ${p.g ? 'gadget' : ''} ${c.epic ? 'epic' : ''} ${mx ? 'ultra' : ''}" data-p="${p.id}" data-e="${c.epic ? 1 : 0}" style="animation-delay:${i * .08}s"><i class="ic big">${ICON[p.id]}</i><div><h3>${p.name}</h3><p>${mx ? p.max : p.text}</p><div class="pips5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= l ? 'on' : k <= to ? 'nw' : ''}"></i>`).join('')}</div></div>${mx ? '<small>MAX</small>' : c.epic ? '<small>EPIC</small>' : !l ? '<small>NEW</small>' : ''}</button>`; }).join(''); $('perks').hidden = false;
  }
  result(r) {
    const e = $('result'); $('hud').hidden = true; e.hidden = false; e.className = 'layer ' + (r.win ? 'win' : r.endless ? 'end' : 'lost');
    const btn = (a, c, t, i) => `<button class="btn ${c}" data-a="${a}"><i class="ic">${ICON[i]}</i>${t}</button>`;
    e.innerHTML = `<div class="box"><h1>${r.endless ? 'Wave ' + r.wave : r.win ? 'Victory!' : 'Overrun'}</h1>` + (r.win ? `<div class="st3">${[1, 2, 3].map(k => `<i class="${k <= r.stars ? 'on' : ''}" style="animation-delay:${.25 + k * .22}s">${ICON.star}</i>`).join('')}</div><p class="sub">${r.revived ? 'Skip Second Wind for more stars' : r.stars < 3 ? `${r.men} soldiers left, 3 stars at ${r.need}` : `${r.men} soldiers left`}</p>` + (r.streak > 1 ? `<p class="sub hot">Win streak ×${r.streak}: +${(r.streak - 1) * 10}% coins</p>` : '') : r.endless ? `<p class="sub">${r.best ? 'New best! ' : ''}${fmt(r.kills)} defeated</p>` : `<div class="bar huge"><i style="width:${r.pct}%"></i><span>${r.pct}%</span></div>`) + `<div class="gain"><i class="ic">${ICON.coin}</i><b id="count">0</b>${r.chests ? `<span><i class="ic">${ICON.chest}</i>×${r.chests}</span>` : ''}</div>` + (r.hero !== undefined ? `<div class="card row newhero">${this.face('hero:' + r.hero)}<div class="info"><h3>${HEROES[r.hero].name} joins you</h3><p>${HEROES[r.hero].skill}</p></div></div>` : '') + (r.endless ? '' : this.goal()) + '<div class="btns">' + (r.win ? btn('next', 'green', 'Next', 'play') + btn('home', 'blue', 'Base', 'home') : btn('upgrade', 'green', 'Upgrade', 'up') + btn('retry', 'blue', 'Retry', 'retry')) + '</div></div>';
    this.faces(e); if (r.win) for (let k = 0; k < r.stars; k++) setTimeout(() => { if (!e.hidden) { sfx.star(k); buzz('tap'); } }, 480 + k * 220);
    const t0 = performance.now(), roll = () => { const c = $('count'); if (!c) return; const k = Math.min(1, (performance.now() - t0 - 300) / 900); c.textContent = '+' + fmt(r.coins * Math.max(0, k)); if (k < 1) { requestAnimationFrame(roll); if (k > 0) sfx.coin(); } }; roll();
  }
  // always show what is just ahead
  goal() { const L = S.level, h = HEROES.findIndex((q, i) => i && !Sv.heroOpen(i)), boss = Math.ceil(L / 10) * 10, useH = h > 0 && HEROES[h].unlock <= boss + 5, at = useH ? HEROES[h].unlock : boss, from = useH ? HEROES[h - 1].unlock : boss - 10, left = at - L + 1, k = Math.max(4, Math.min(100, (L - 1 - from) / (at - from) * 100)); return `<div class="card row goal">${this.face(useH ? 'hero:' + h : 'boss:' + Math.floor((boss - 1) / 10) % 8)}<div class="info"><h3>${useH ? HEROES[h].name + ' joins' : WORLDS[Math.floor((boss - 1) / 10) % 8].boss} ${left > 1 ? `in ${left} levels` : useH ? 'after this level' : 'is next'}</h3><div class="bar"><i style="width:${k}%"></i></div></div></div>`; }
  paused(on) { $('pausebox').hidden = !on; }
}
