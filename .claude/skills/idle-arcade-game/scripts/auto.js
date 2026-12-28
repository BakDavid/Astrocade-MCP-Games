// Test helpers for a page opened through serve.mjs.
// auto(60, 1): the bot plays 60 seconds and draws only the last one. until(sim => sim.open(1)): plays until that is true.
window.auto = (sec, draw = 1.5) => {
  const c = __pc, dt = 1 / 25, go = () => { const s = c.sim, g = s.guide(), w = s.route(g.at), dx = w[0] - s.p.x, dz = w[1] - s.p.z, d = Math.hypot(dx, dz) || 1, stay = w === g.at && g.k !== 'fish' && d < .5; s.step(dt, stay ? 0 : dx / d, stay ? 0 : dz / d); };
  for (let t = 0; t < sec - draw; t += dt) go(); c.view.fly = []; c.view.bits = []; c.view.snap = true;
  for (let t = 0; t < draw; t += dt) { go(); c.view.draw(dt, c.sim.guide(), false); c.UI.hud(c.sim, c.view, dt); }
  return [c.sim.t | 0, c.P.S.cash | 0, c.sim.guide().k, c.sim.st.b.join('')];
};
window.until = (f, max = 900) => { let t = 0; while (t < max && !f(__pc.sim)) { auto(1, 0); t++; } auto(.5, .5); return t; };
