// The lucky reels: pictures race past, a clover multiplies luck and spins again, a slime ends the chain.
import { SPECIES, CLOVERS, FINS, SIZES, BANDS, unkey, nameOf, oddsOf, fmt, full } from './data.js';
import { spinTime } from './save.js';
import { fx } from './audio.js';
const $ = i => document.getElementById(i), H = 184, N = 15;
export const cloverSvg = (c, t = '', s = '') => `<svg viewBox="-52 -52 104 104" ${s}><g stroke="#1b1547" stroke-width="9" stroke-linejoin="round" fill="${c}"><path d="M4 8Q10 34 26 44" fill="none" stroke-width="14"/><path d="M4 8Q10 34 26 44" fill="none" stroke="#2a8f34" stroke-width="6"/>${[45, 135, 225, 315].map(a => `<path transform="rotate(${a})" d="M0-3C-9-10-23-18-21-32-19-46-4-46 0-36 4-46 19-46 21-32 23-18 9-10 0-3Z"/>`).join('')}</g><g fill="#fff" opacity=".4">${[45, 135, 225, 315].map(a => `<ellipse transform="rotate(${a})" cx="-9" cy="-33" rx="5" ry="7"/>`).join('')}</g>${t ? `<text y="13" text-anchor="middle" font-size="36" font-family="Lilita One,Arial" fill="#fff" stroke="#1b1547" stroke-width="9" paint-order="stroke">${t}</text>` : ''}</svg>`;
export class Reels {
  constructor(view, emit) { this.v = view; this.emit = emit; this.on = false; this.q = []; }
  tile(o) { if (o.c !== undefined) { const c = CLOVERS[o.c]; return `<div class="tile">${cloverSvg(c[2], 'x' + c[0])}</div>`; } const s = SPECIES[o.s]; return `<div class="tile"><canvas data-p="s:${o.s}:${o.f || 0}"></canvas><i class="o" style="color:${BANDS[s.band][1]}">1 / ${fmt(s.odds)}</i><b class="o">${s.name}</b></div>`; }
  // Pictures that race past: around what this luck can reach, sometimes far above it
  filler(L) { if (Math.random() < .26) return { c: Math.random() < .55 ? 0 : Math.random() < .6 ? 1 : Math.random() < .7 ? 2 : 3 + Math.floor(Math.random() * 3) }; let id = 0; const sc = L * Math.pow(Math.random() + .002, -1.15); while (id < SPECIES.length - 1 && SPECIES[id + 1].odds <= sc) id++; return { s: Math.min(SPECIES.length - 1, id + (Math.random() < .2 ? 1 : 0)) }; }
  start(r, hidden) {
    this.r = r; this.on = true; this.quick = hidden; this.hidden = hidden; this.L = r.L; const box = $('reels'), n = r.reels.length; box.className = 'r' + n; box.innerHTML = r.reels.map(() => '<div class="reel"><div class="strip"></div></div>').join(''); $('mk1').hidden = $('mk2').hidden = box.hidden = !!hidden; $('mult').textContent = ''; $('res').hidden = true;
    this.q = r.reels.map((o, i) => ({ o, i, el: box.children[i].firstChild, step: -1, m: 1, done: 0, wait: 0 })); this.q.forEach(q => this.spin(q)); if (!hidden) fx.roll(r.die); this.end = this.shown = 0; clearTimeout(this.off);
  }
  spin(q) { q.step++; const last = q.step >= q.o.steps.length, u = unkey(q.o.k), land = last ? { s: u.id, f: u.f } : { c: q.o.steps[q.step] }; q.last = last; q.t = 0; q.T = spinTime() * (q.step ? .6 : 1) * (1 + q.i * .18); q.at = 0; q.wait = 0; if (this.hidden) return; let h = ''; for (let j = 0; j < N; j++) h += this.tile(j === N - 2 ? land : j === 1 && q.prev ? q.prev : this.filler(this.L * q.m)); q.prev = land; q.el.innerHTML = h; this.v.paint(q.el); q.el.style.transform = ''; }
  hurry() { if (this.on) this.quick = 1; }
  tick(dt) {
    if (!this.on) return; const sp = this.hidden ? 1 : this.quick ? 3.2 : 1; let busy = 0;
    for (const q of this.q) {
      if (q.done) continue; busy = 1; if (q.wait > 0) { q.wait -= dt * sp; if (q.wait <= 0) this.spin(q); continue; } q.t += dt * sp; const k = Math.min(1, q.t / q.T), e = 1 - Math.pow(1 - k, 3.2), p = e * (N - 3);
      if (!this.hidden) { q.el.style.transform = `translateY(${133 - (p + 1) * H}px)`; if (Math.floor(p + .5) !== q.at) { q.at = Math.floor(p + .5); fx.tick(q.step); } }
      if (k < 1) continue; const el = this.hidden ? null : q.el.children[N - 2]; if (el) el.classList.add('win');
      if (!q.last) { const c = CLOVERS[q.o.steps[q.step]]; q.m *= c[0]; if (!this.hidden) { fx.clover(q.step, c[0] > 5); this.emit('clover', { q, c, n: q.step }); this.fly(q, c); this.mult(); } q.wait = .24; } else { q.done = 1; const s = SPECIES[unkey(q.o.k).id]; if (!this.hidden) { fx.land(s.band); this.emit('landed', q); } }
    }
    if (!busy) { this.end += dt * sp; if (!this.shown && !this.hidden) { this.shown = 1; this.result(); } if (this.end > (this.hidden ? .3 : .75)) { this.on = false; this.shown = 0; this.emit('rolled', this.r); this.off = setTimeout(() => { if (!this.on) this.clear(); }, 900); } }
  }
  clear() { $('reels').hidden = $('mk1').hidden = $('mk2').hidden = true; $('mult').textContent = ''; $('res').hidden = true; }
  mult() { const m = Math.max(...this.q.map(q => q.m)), e = $('mult'); e.textContent = 'LUCK x' + full(m); e.style.color = m >= 1000 ? '#ff8ae2' : m >= 100 ? '#ffc53d' : m >= 20 ? '#5cc8ff' : '#9dff7a'; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  result() { let b = this.q[0]; for (const q of this.q) if (oddsOf(q.o.k) > oddsOf(b.o.k)) b = q; const u = unkey(b.o.k), s = SPECIES[u.id], e = $('res'), c = u.f ? FINS[u.f].c : u.s ? SIZES[u.s].c : BANDS[s.band][1]; $('mult').textContent = ''; e.hidden = false; e.innerHTML = `<span class="O" style="color:${c}">${nameOf(b.o.k)}</span><small class="o">1 in ${full(oddsOf(b.o.k))}</small>${b.o.fresh ? '<span class="badge o" style="margin-top:8px">NEW!</span>' : b.o.join ? '<span class="badge o" style="margin-top:8px;background:#43bb28">JOINS TEAM</span>' : ''}`; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
  // Clovers burst out of the reel
  fly(q, c) { const box = $('fls'); if (box.children.length > 44) return; const  n = c[0] > 5 ? 12 : 7, w = [0, 240, 218, 158][this.q.length], x0 = 360 + (q.i - (this.q.length - 1) / 2) * w; for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.className = 'cfly'; d.innerHTML = cloverSvg(c[2]); box.appendChild(d); const a = i / n * 6.28 + Math.random(), r = 190 + Math.random() * 190, x = x0 + Math.cos(a) * r, y = 411 + Math.sin(a) * r * .8; if (!d.animate) { d.remove(); continue; } d.animate([{ transform: `translate(${x0}px,411px) scale(.3)`, opacity: 1 }, { transform: `translate(${(x0 + x) / 2}px,${(411 + y) / 2 - 40}px) scale(1) rotate(160deg)`, opacity: 1, offset: .4 }, { transform: `translate(${x}px,${y + 90}px) scale(.5) rotate(${300 + Math.random() * 200}deg)`, opacity: 0 }], { duration: 750 + Math.random() * 300, easing: 'ease-out' }).onfinish = () => d.remove(); } }
}
