import { water, pic } from "./water.js";
import { PAGES } from "./content.js";
import { birds } from "./birds.js";
const AT = new URL(".", import.meta.url).href;   // pictures sit next to this file, wherever the page itself is
const $ = (s) => document.querySelector(s), view = $("#view"), stage = $("#stage"), plate = $("#plate"), marks = $("#marks"), page = $("#page"), sky = $("#sky"), sheet = $("#sheet");
const still = matchMedia("(prefers-reduced-motion: reduce)"), Q = new URLSearchParams(location.search), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const where = () => { const p = location.hash.replace("index-cabinet", "index").split(/[#/]+/); return PAGES.find((q) => p.includes(q.id)) || null; };   // older links such as #/bay/index still work

const N = PAGES.length, BAY = 2 * Math.PI / N, RC = 2.45, ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"], WIDE = ROMAN.map((r) => [...r].reduce((w, l) => w + (l === "I" ? .333 : .722), 0));                                                       // nine pillars, one for each page, standing 2.45 units from the middle
let cur = null, sea = $("#sea"), meta, frame, F, W, H, X, Y, sim, flock, els = [];

// ---- pictures and measurements for one window shape
const kept = {}, tall = () => innerWidth / innerHeight < .85 ? "tall" : "wide";
const get = (u, n = 0) => fetch(u).then((r) => r.json()).catch((e) => { if (n > 3) throw e; return wait(250 * 2 ** n).then(() => get(u, n + 1)); });
async function pack(f = tall()) { return (kept[f] ||= (async () => { const m = await get(`${AT}plates/river.json`), bg = await pic(`${AT}plates/river-${f}.webp`); return { meta: m, bg }; })().catch((e) => { delete kept[f]; throw e; })); }

// ---- layout. shape() says where a scene sits in the window; aim() is the camera, a single CSS transform
function shape(Fr) { const vw = innerWidth, vh = innerHeight, [x0, y0, x1, y1] = Fr.frame, ar = (x1 - x0) / (y1 - y0), w = Math.max(vw, vh * ar), h = w / ar; return [w, h, Math.min(0, (vw - w) / 2), (vh - h) * (tall() === "tall" ? .74 : .62)]; }
function aim(Fr, [w, h, x, y], pg) { // with a page open the temple moves to the free side of the window
  if (!pg) return [1, x, y]; const ph = tall() === "tall", s = ph ? 1.02 : 1.2, [x0, y0, x1, y1] = Fr.frame, cx = -x0 / (x1 - x0) * w, cy = (y1 - .02) / (y1 - y0) * h;
  return [s, Math.min(0, Math.max(innerWidth * (ph ? 1 : .62) - w * s, innerWidth * (ph ? .5 : .265) - cx * s)), Math.min(0, Math.max(innerHeight * (ph ? .5 : 1) - h * s, innerHeight * (ph ? .20 : .52) - cy * s))];
}
function camera() { const [s, x, y] = aim(F, [W, H, X, Y], cur); stage.style.transform = `translate(${x}px,${y}px) scale(${s})`; }
function layout() {
  [W, H, X, Y] = shape(F); stage.style.width = W + "px"; stage.style.height = H + "px"; seen = NaN; pillars(); camera(); quality(); flock?.size(W);
}
// each pillar on the near side has an invisible target as wide as its whole bay, so a finger does not have to be exact
let seen = NaN;
function pillars() {
  if (Math.abs(st.th - seen) < 1e-4) return; seen = st.th; if (flock) { flock.turned(); if (still.matches) flock.draw(); } const [x0, y0, x1, y1] = F.frame, u = W / (x1 - x0), v = H / (y1 - y0);
  for (const e of els) { const a = st.th + e.i * BAY, c = Math.cos(a), z = F.zc - RC * c, hw = Math.max(22, RC * BAY * .5 * Math.max(c, 0) / z * u), cx = (RC * Math.sin(a) / z - x0) * u, t = (y1 - (5.0 - meta.eye) / z) * v, b = (y1 - (.35 - meta.eye) / z) * v;
    e.a.style.cssText = `left:${(cx - hw).toFixed(1)}px;top:${t.toFixed(1)}px;width:${(hw * 2).toFixed(1)}px;height:${(b - t).toFixed(1)}px;z-index:${Math.round(c * 9) + 9}${c < .2 ? ";pointer-events:none" : ""}`;
    const k = z - .27, f = Math.max(0, Math.min(1, (c - .3) / .25)), q = Math.max(.245 * v / k, 12.5), fit = Math.min(1, .40 * u / k / (WIDE[e.i] * q));          // its number, cut into the middle of the shaft; wide ones are cut narrower
    e.n.style.cssText = `font-size:${q.toFixed(2)}px;opacity:${f.toFixed(2)};transform:translate(${hw.toFixed(1)}px,${((y1 - (3.2 - meta.eye) / k) * v - t).toFixed(1)}px) translate(-50%,-50%) scaleX(${fit.toFixed(3)})`; }
}
async function build(kit) { // puts the scene on the page
  meta = kit.meta; frame = tall(); F = meta.frames[frame]; plate.src = kit.bg.src; view.classList.remove("live");
  const old = sim?.gl; sim = null; const fresh = sea.cloneNode(); sea.replaceWith(fresh); sea = fresh; old?.getExtension("WEBGL_lose_context")?.loseContext();
  sea.style.height = (F.top - F.frame[1]) / (F.frame[3] - F.frame[1]) * 100 + "%"; sky.style.height = (F.frame[3] - F.sky) / (F.frame[3] - F.frame[1]) * 100 + "%"; flock = null; sky.width = 1;
  if (!els.length) els = PAGES.map((p, i) => { const a = document.createElement("a"); a.className = "mark"; a.href = "#/" + p.id; a.setAttribute("aria-label", p.name); a.draggable = false; const n = document.createElement("i"); n.textContent = ROMAN[i]; n.ariaHidden = "true"; a.append(n); marks.append(a); const e = { p, a, n, i, hot: 0, over: false };
    a.addEventListener("pointerenter", (ev) => { e.over = ev.pointerType === "mouse"; wake(); }); a.addEventListener("pointerleave", () => { e.over = false; wake(); }); a.addEventListener("focus", () => { if (a.matches(":focus-visible") && !cur) face(i); }); return e; });
  layout(); document.querySelectorAll(".mist").forEach((m) => (m.src = `${AT}plates/mist-river.webp`));
  const mine = F; if (!Q.has("still") && Q.get("birds") !== "0") birds(sky, meta, frame, () => st.th).then((b) => { if (b && mine === F) { flock = b; b.size(W); wake(); } }).catch((e) => console.warn("birds off:", e.message));
  return water(sea, "river", meta, frame).then((s) => { if (mine !== F) return; if (!s) { if (!shown) { st.th = 0; pillars(); } return; } sim = s; quality(); if (!Q.has("still")) { paint(0); view.classList.add("live"); wake(); if (!shown && !cur && !still.matches) setTimeout(() => { if (!cur && !shown) face(0, .35); }, 900); } }).catch((e) => { if (!sim && !shown) { st.th = 0; pillars(); } console.warn("water off:", e.message); });
}

// ---- pages
const shot = ([n, alt]) => `<img src="${AT}photos/${n}.webp" alt="${alt}" loading="lazy" decoding="async">`, out = ([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
function body(p) {
  if (p.pics) return `<p class="say">${p.say}</p><div class="pics">${p.pics.map(shot).join("")}</div><dl>${p.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl><p class="out">${p.links.map(out).join("")}</p>`;
  if (p.cards) return `<ul class="cards n${p.cards.length}">${p.cards.map(([n, t, im, u, l]) => `<li>${shot([im, ""])}<div><h3>${n}</h3><p>${t}</p>${u ? out([l || "Code", u]).replace("<a ", `<a aria-label="${n}: ${l || "Code"}" `) : ""}</div></li>`).join("")}</ul>`;
  if (p.rows) return `<ul class="rows">${p.rows.map(([n, t, u]) => `<li><h3>${u ? out([n, u]) : n}</h3><p>${t}</p></li>`).join("")}</ul>`;
  return `<ul class="rows won">${p.awards.map(([a, n, t]) => `<li><b>${a}</b><span>${n}</span><em>${t}</em></li>`).join("")}</ul>`;
}
function show() {
  const pg = where(), was = document.activeElement, n = N; cur = pg;
  if (pg && sheet.dataset.id !== pg.id) { const i = PAGES.indexOf(pg), a = PAGES[(i + n - 1) % n], b = PAGES[(i + 1) % n], h = "#"; sheet.dataset.id = pg.id; sheet.innerHTML = `<h2>${pg.name}</h2>${body(pg)}<nav class="go" aria-label="Pages"><a href="${h}/">Back</a><a href="${h}/${a.id}">Previous: ${a.name}</a><a href="${h}/${b.id}">Next: ${b.name}</a></nav>`; sheet.scrollTop = 0; }
  page.hidden = !pg; view.classList.toggle("open", !!pg); els.forEach((e) => e.a.classList.toggle("on", e.p === pg)); document.title = (pg ? pg.name + " · " : "") + "Varun Chilukuri";
  camera(); quality(); wake(); if (pg) face(PAGES.indexOf(pg)); if (pg) sheet.focus({ preventScroll: true }); else if (was === sheet || sheet.contains(was)) els[here()]?.a.focus({ preventScroll: true });
}

// ---- clock: capped at 24 fps, asleep when the tab is hidden or unfocused, and it settles after a minute of no input
let T = 0, last = 0, raf = 0, touched = performance.now(), res = 1, slow = 0; const FPS = 24; let quick = 0;
function quality() { sim?.size(Math.round(Math.min(cur ? 1920 : 1600, innerWidth * Math.min(devicePixelRatio, 2) * (W / innerWidth) * (cur ? 1.3 : 1)) * res)); if (sim && !Q.has("still")) sim.draw(T, st); }   // a resized canvas is empty until drawn, and the clock may be asleep
// st: temple angle and speed, and where the warm light falls
const st = { th: 0, om: 0, hot: new Float32Array(6) }, rest = { th: 0, hot: new Float32Array(6) }; let fish = 3, goal = 0, pull = 1, held = false, shown = false;
const here = () => ((Math.round(-st.th / BAY) % N) + N) % N;   // here(): the pillar nearest the front
function face(i, soft = 1) { shown = true; const n = -st.th / BAY; goal = Math.round((n - i) / N) * N + i; if (Math.abs(goal - n) > N / 2) goal += goal > n ? -N : N; pull = soft; if (still.matches || !sim) { st.th = -goal * BAY; if (F) { pillars(); sim?.draw(T, st); } } wake(); }   // turn the short way round to a pillar
function paint(dt) {
  T += dt;
  if (!held) { // let go: it runs on, slows, and comes to rest with a pillar at the front
    if (goal === null) { st.om *= Math.exp(-1.5 * dt); if (Math.abs(st.om) < 1.1) { goal = Math.round(-(st.th + st.om * .32) / BAY); pull = 1; } }
    if (goal !== null) st.om += ((-goal * BAY - st.th) * 15 * pull - st.om * 6.4 * Math.sqrt(pull)) * dt;
    st.th += st.om * dt; if (goal !== null && Math.abs(st.om) < 4e-4 && Math.abs(st.th + goal * BAY) < 4e-4) { st.th = -goal * BAY; st.om = 0; }
  }
  const at = here();
  if (sim && dt) { // a slow swirl round the steps, and now and then a fish touches the surface
    if (Math.abs(st.om) > .02) for (let i = -2; i < 3; i++) { const a = i * .55 + (st.th % .2); sim.push(3.42 * Math.sin(a), F.zc - 3.42 * Math.cos(a), Math.max(-.05, Math.min(.05, st.om * .03)) * (i % 2 ? 1 : -1), 1.1); }
    if ((fish -= dt) < 0) { const near = Math.random() < .6, z = near ? F.zc * (.42 + .25 * Math.random()) : F.zc * (1.3 + .5 * Math.random()), x = (Math.random() - .5) * z * (F.frame[2] * 1.1); sim.push(x, z, -.38, 1.25); fish = 2.5 + 5 * Math.random(); }
  }
  if (Math.abs(st.om) > 2.6) flock?.startle();
  let o = -1; els.forEach((e, i) => { e.hot += ((e.over && !cur ? 1 : 0) - e.hot) * Math.min(1, dt * 9); if (e.hot > .02 && (o < 0 || e.hot > els[o].hot)) o = i; });
  [[at, .55], [o, o < 0 ? 0 : els[o].hot * .75]].forEach(([i, g], q) => { const a = st.th + i * BAY; st.hot.set([RC * Math.sin(a), F.zc - RC * Math.cos(a), g], q * 3); });
  pillars(); sim?.draw(T, st);
}
function loop(now) {
  raf = 0; if (document.hidden || !document.hasFocus() && !Q.has("run") || still.matches) return;
  const idle = (now - touched) / 1000, ease = idle < 60 ? 1 : Math.max(0, 1 - (idle - 60) / 4);
  raf = requestAnimationFrame(loop); const d = now - last; if (held || Math.abs(st.om) > .03) quick = now; if (d < 1000 / (now - quick < 300 ? 60 : FPS) - 3) return;   // smooth while the temple turns, calm otherwise
  const air = flock?.tick(Math.min(.06, d / 1000), idle > 50); if (!ease) { last = now; if (!air) { cancelAnimationFrame(raf); raf = 0; } return; }                      // birds move on the same frames as the water; one in the air still finishes its flight
  if (d < 400) { slow = slow * .95 + (d > 62 ? .05 : 0); if (slow > .45 && res > .5) { res -= .25; slow = 0; quality(); } }   // struggling? draw fewer water pixels
  last = now; paint(Math.min(.06, d / 1000) * ease);
}
function wake() { touched = performance.now(); if (!raf && F && !Q.has("still")) { last = touched; raf = requestAnimationFrame(loop); } }
let px = null;
view.addEventListener("pointermove", (e) => {
  wake(); if (!sim || e.target.closest("#sheet")) return; const r = sea.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height; if (v < .02 || v > 1) { px = null; return; }
  const z = meta.eye / (v * -F.frame[1]), x = (F.frame[0] + u * (F.frame[2] - F.frame[0])) * z; if (z > meta.eye * 24) return;
  if (px) { const n = Math.min(6, 1 + Math.hypot(e.clientX - px[2], e.clientY - px[3]) / 14 | 0); for (let i = 1; i <= n; i++) sim.push(px[0] + (x - px[0]) * i / n, px[1] + (z - px[1]) * i / n, .045 / n * Math.min(3, n)); } px = [x, z, e.clientX, e.clientY];
}, { passive: true });
view.addEventListener("pointerdown", () => { if (px && sim) sim.push(px[0], px[1], -.5, 2.2); wake(); });
// with a page open, a click on any empty space (scenery, mist, gaps between words) goes back to the place
const onWords = (e) => { for (const n of e.target.childNodes) if (n.nodeType === 3 && n.data.trim()) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (e.clientX >= q.left - 4 && e.clientX <= q.right + 4 && e.clientY >= q.top && e.clientY <= q.bottom) return true; } return false; };
let press = [0, 0]; view.addEventListener("pointerdown", (e) => (press = [e.clientX, e.clientY]), true);
view.addEventListener("click", (e) => { if (!cur || e.target.closest("a,img:not(.mist):not(#plate)") || onWords(e) || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 8 || !getSelection().isCollapsed) return; location.hash = "#/"; });
// ---- turning: drag anywhere on the scene with a finger or the mouse, scroll, or use the arrow keys
let grip = null, swung = 0;
view.addEventListener("pointerdown", (e) => { if (cur || !F || e.button || e.target.closest("#foot") || grip) return; grip = { id: e.pointerId, x: e.clientX, x0: e.clientX, t: performance.now(), v: 0, on: false, far: e.pointerType === "mouse" ? 5 : 9 }; });
addEventListener("pointermove", (e) => {
  if (!grip || e.pointerId !== grip.id) return; if (!grip.on) { if (Math.abs(e.clientX - grip.x0) < grip.far) return; grip.on = held = shown = true; grip.x = e.clientX; goal = null; st.om = 0; view.classList.add("turning"); return; }
  const now = performance.now(), d = (e.clientX - grip.x) * 1.12 / (W / (F.frame[2] - F.frame[0]) / (F.zc - RC) * RC), dt = Math.max(1, now - grip.t) / 1000; grip.x = e.clientX; grip.t = now; st.th += d; grip.v += (d / dt - grip.v) * Math.min(1, dt * 22); st.om = Math.max(-7, Math.min(7, grip.v)); wake(); if (still.matches) { pillars(); sim?.draw(T, st); }
});
const drop = (e) => { if (!grip || e.pointerId !== grip.id) return; if (grip.on) { swung = performance.now(); held = false; if (swung - grip.t > 90) st.om = 0; goal = null; if (still.matches) face(here()); view.classList.remove("turning"); wake(); } grip = null; };
addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
view.addEventListener("click", (e) => { if (performance.now() - swung < 80) { e.preventDefault(); e.stopPropagation(); } }, true);        // the end of a drag is not a click
view.addEventListener("dragstart", (e) => e.preventDefault());
view.addEventListener("wheel", (e) => { if (cur || !F || e.ctrlKey) return; e.preventDefault(); shown = true; const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1); goal = null; st.om = Math.max(-4.5, Math.min(4.5, st.om - d * .011)); wake(); if (still.matches) face(here() + Math.sign(d)); }, { passive: false });
["focus", "visibilitychange"].forEach((e) => addEventListener(e, wake)); document.addEventListener("visibilitychange", wake);

addEventListener("keydown", (e) => { if (e.key === "Escape" && cur) location.hash = "#/"; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && cur) location.hash = "#/" + PAGES[(PAGES.indexOf(cur) + d + N) % N].id; else if (d && F) { const i = ((goal ?? here()) + d + N * 9) % N; if (marks.contains(document.activeElement)) els[i].a.focus({ preventScroll: true }); face(i); } });
addEventListener("resize", async () => { if (!F) return; if (tall() !== frame) { const f = tall(), k = await pack(f); if (f === tall() && f !== frame) await build(k); } layout(); wake(); });
addEventListener("hashchange", show);
cur = where(); if (!cur && !still.matches && !Q.has("still")) st.th = BAY;   // it opens one pillar early and turns to I
await pack().then(build).catch((e) => console.warn("scene:", e.message)); show();
window.__water = { get sim() { return sim; }, get sea() { return sea; }, F: () => F, get marks() { return els; }, get flock() { return flock; }, st, rest, face, here, get goal() { return goal; } };
