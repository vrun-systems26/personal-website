// White storks: resting on the temple, the ruins and the Parthenon, and now and then flying from one to another.
// A resting bird costs nothing, because nothing is redrawn until one of them moves. Plain 2-D canvas, pre-rendered pictures of one wingbeat.
import { pic } from "./water.js";
const AT = new URL(".", import.meta.url).href, YAW = [-.6, .1, .7, 1.3], rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.random() * l.length | 0], mix = (a, b, k) => a + (b - a) * k;

export async function birds(canvas, meta, frame, theta) {
  const g = canvas.getContext("2d"); if (!g) return null;
  const F = meta.frames[frame], S = meta.stork, [fly, stand, near] = await Promise.all([pic(AT + "plates/stork-fly.webp"), pic(AT + "plates/stork-stand.webp"), pic(`${AT}plates/river-${frame}-near.webp`)]);
  const [x0, , x1, y1] = F.frame, yb = F.sky, eye = meta.eye, zc = F.zc; let px = 1, dirty = true, next = 2.2, boxes = [];
  // where a bird can stand: on the pine cone, on the cornice (it rides round with the temple), and on the ruins around
  const perches = [{ p: () => [0, 6.6, zc], temple: true }, { p: () => { const a = theta() + .55; return [2.5 * Math.sin(a), 5.0, zc - 2.5 * Math.cos(a)]; }, temple: true, rim: true }, ...F.perch.map(([x, y, z]) => ({ p: () => [x, y, z] }))];
  const start = [0, 1, 2, 3, 5].filter((i) => i < perches.length), all = start.slice(0, frame === "tall" ? 4 : 5).map((at, i) => ({ at, fly: null, pose: i % 3, turn: rnd(3, 8), flip: i % 2 === 1, side: i % 2 }));
  const free = () => perches.map((_, i) => i).filter((i) => !all.some((b) => b.at === i));
  function go(b, away) { // take off for another perch
    let l = free(); if (away) l = l.filter((i) => !perches[i].temple); if (!l.length) return false; const to = pick(l), A = perches[b.at].p(), B = perches[to].p(), d = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), up = Math.min(3.2, 1 + d * .09), k = rnd(-.10, .10) * d;
    b.fly = { A, C: [mix(A[0], B[0], .22) + k, Math.max(A[1], mix(A[1], B[1], .22)) + up, mix(A[2], B[2], .22)], D: [mix(A[0], B[0], .80) + k, Math.max(B[1], mix(A[1], B[1], .8)) + up * .75, mix(A[2], B[2], .80)], t: 0, T: Math.max(2.4, d / (4.6 + d * .055)), ph: 0, beat: rnd(2.5, 2.9), glide: 0, left: rnd(7, 11) }; b.at = to; return true; }
  function where(b) { if (!b.fly) return perches[b.at].p(); const { A, C, D, t } = b.fly, B = perches[b.at].p(), s = mix(t, t * t * (3 - 2 * t), .55), r = 1 - s; return [0, 1, 2].map((i) => r * r * r * A[i] + 3 * r * r * s * C[i] + 3 * r * s * s * D[i] + s * s * s * B[i]); }
  function put(b) { // draw one bird; gives back the box it covers
    const P = where(b), u = px / P[2], sx = (P[0] / P[2] - x0) * px, sy = (y1 - (P[1] - eye) / P[2]) * px; g.save(); let w, h, im, c, r, ox, oy, rot = 0, flip;
    if (b.fly) { const Q = b.fly.was || P, v = [P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]]; b.fly.was = P; if (Math.abs(v[0]) + Math.abs(v[2]) > 1e-6) { b.vx = mix(b.vx ?? v[0], v[0], .3); b.vz = mix(b.vz ?? v[2], v[2], .3); b.vy = mix(b.vy ?? v[1], v[1], .3); }
      const yaw = Math.atan2(b.vz || 0, Math.abs(b.vx || 1e-6)); r = 0; YAW.forEach((y, i) => { if (Math.abs(y - yaw) < Math.abs(YAW[r] - yaw)) r = i; }); flip = (b.vx || 0) < 0; b.flip = flip; const t = b.fly.t, flare = Math.max(0, (t - .86) / .14); rot = -Math.max(-.35, Math.min(.5, Math.atan2(b.vy || 0, Math.hypot(b.vx || 1e-6, b.vz || 0)) * .6 + flare * .45));
      c = b.fly.glide > 0 ? 16 : (b.fly.ph * 16 | 0) % 16; const q = S.fly; im = fly; w = (q.box[2] - q.box[0]) * u; h = (q.box[3] - q.box[1]) * u; ox = -q.box[0] * u; oy = q.box[3] * u; const lift = .24 * Math.min(1, t * 12, (1 - t) * 12) + .16 * Math.max(0, 1 - Math.min(t, 1 - t) * 12); g.translate(sx, sy - lift * u); }
    else { const q = S.stand; im = stand; c = b.pose; r = b.side; w = (q.box[2] - q.box[0]) * u; h = (q.box[3] - q.box[1]) * u; ox = -q.box[0] * u; oy = q.box[3] * u; flip = b.flip; g.translate(sx, sy); }
    const q = b.fly ? S.fly : S.stand, cw = im.width / q.cols, ch = im.height / q.rows; g.scale(flip ? -1 : 1, 1); g.rotate(rot); g.imageSmoothingQuality = "high"; g.drawImage(im, c * cw, r * ch, cw, ch, -ox, -oy, w, h); g.restore();
    const R = Math.max(w, h) * .85 + 3; return [sx - R, sy - R * 1.1, R * 2, R * 2]; }
  function draw() {
    dirty = false; for (const b of boxes) g.clearRect(...b); boxes = []; const far = all.filter((b) => where(b)[2] > zc + .05), close = all.filter((b) => !far.includes(b)); far.sort((a, b) => where(b)[2] - where(a)[2]);
    far.forEach((b) => boxes.push(put(b))); g.globalCompositeOperation = "destination-out"; const kx = near.width / canvas.width, ky = near.height / canvas.height;      // whatever stands in front hides them
    for (const [x, y, w, h] of boxes) { const l = Math.max(0, x), t = Math.max(0, y), r = Math.min(canvas.width, x + w), d = Math.min(canvas.height, y + h); if (r > l && d > t) { g.save(); g.beginPath(); g.rect(l, t, r - l, d - t); g.clip(); g.drawImage(near, l * kx, t * ky, (r - l) * kx, (d - t) * ky, l, t, r - l, d - t); g.restore(); } }
    g.globalCompositeOperation = "source-over"; close.forEach((b) => boxes.push(put(b))); }
  return {
    size(w) { const s = Math.min(1, 1920 / (w * Math.min(devicePixelRatio, 2))) * Math.min(devicePixelRatio, 2), cw = Math.round(w * s), ch = Math.round(cw * (y1 - yb) / (x1 - x0)); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; boxes = []; } px = cw / (x1 - x0); draw(); },
    turned() { if (all.some((b) => !b.fly && perches[b.at].rim)) dirty = true; },
    startle() { for (const b of all) if (!b.fly && perches[b.at].temple && go(b, true)) dirty = true; },              // spin it fast and they leave
    tick(dt, calm) { // returns true while a bird is in the air
      if (!calm && (next -= dt) < 0) { const r = all.filter((b) => !b.fly); if (r.length && all.length - r.length < 2) go(pick(r)); next = rnd(6, 13); }
      let air = false; for (const b of all) { const f = b.fly;
        if (f) { air = true; f.t += dt / f.T; if (f.t >= 1) { b.fly = null; b.vx = b.vy = b.vz = undefined; b.pose = 1; b.side = Math.random() * 2 | 0; b.turn = rnd(1.5, 4); dirty = true; continue; }
          if (f.glide > 0) { f.glide -= dt; if (f.t > .84) f.glide = 0; if (f.glide <= 0) { f.ph = .5; f.left = rnd(6, 10); } } else { const was = f.ph; f.ph += dt * f.beat * (f.t < .1 || f.t > .88 ? 1.25 : 1); f.left -= f.ph - was; if (f.left < 0 && f.t > .15 && f.t < .7 && was % 1 < .5 && f.ph % 1 >= .5) f.glide = rnd(.7, 1.5); } }
        else if (!calm && (b.turn -= dt) < 0) { b.pose = pick([0, 0, 1, 2].filter((p) => p !== b.pose)); if (Math.random() < .2) b.flip = !b.flip; b.turn = rnd(3, 9); dirty = true; } }
      if (air || dirty) draw(); return air; },
    get all() { return all; }, go, draw,
  };
}
