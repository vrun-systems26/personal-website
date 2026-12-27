import { water, pic } from "./water.js";
import { PAGES } from "./content.js";
const AT = new URL(".", import.meta.url).href;   // pictures sit next to this file, wherever the page itself is
const $ = (s) => document.querySelector(s), view = $("#view"), stage = $("#stage"), plate = $("#plate"), marks = $("#marks"), page = $("#page"), sheet = $("#sheet");
const still = matchMedia("(prefers-reduced-motion: reduce)"), Q = new URLSearchParams(location.search), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const where = () => { const p = location.hash.replace("index-cabinet", "index").split(/[#/]+/); return PAGES.find((q) => p.includes(q.id)) || null; };   // older links such as #/bay/index still work

let cur = null, sea = $("#sea"), meta, frame, F, W, H, X, Y, sim, els = [], fleet = [];
$("#row").innerHTML = PAGES.map((p) => `<a href="#/${p.id}">${p.name}</a>`).join("");

// ---- pictures and measurements for one window shape
const kept = {}, tall = () => innerWidth / innerHeight < .85 ? "tall" : "wide";
const get = (u, n = 0) => fetch(u).then((r) => r.json()).catch((e) => { if (n > 3) throw e; return wait(250 * 2 ** n).then(() => get(u, n + 1)); });
async function pack(f = tall()) { return (kept[f] ||= (async () => { const m = await get(`${AT}plates/river.json`), [bg, boats] = await Promise.all([pic(`${AT}plates/river-${f}.webp`), pic(`${AT}plates/river-${f}-boats.webp`)]); return { meta: m, bg, boats }; })().catch((e) => { delete kept[f]; throw e; })); }

// ---- layout. shape() says where a scene sits in the window; aim() is the camera, a single CSS transform
function shape(Fr) { const vw = innerWidth, vh = innerHeight, [x0, y0, x1, y1] = Fr.frame, ar = (x1 - x0) / (y1 - y0), w = Math.max(vw, vh * ar), h = w / ar; return [w, h, Math.min(0, (vw - w) / 2), tall() === "tall" ? (vh - h) * .86 : vh - h]; }
function aim(Fr, [w, h, x, y], pg) {
  const b = pg && Fr.boats[PAGES.indexOf(pg)]; if (!b) return [1, x, y];
  const ph = tall() === "tall", s = ph ? 1.35 : 1.5, cx = (b.box[0] + b.box[2] / 2) * w, cy = (b.box[1] + b.box[3] * .6) * h;
  return [s, Math.min(0, Math.max(innerWidth * (ph ? 1 : .62) - w * s, innerWidth * (ph ? .5 : .25) - cx * s)), Math.min(0, Math.max(innerHeight * (ph ? .6 : 1) - h * s, innerHeight * (ph ? .23 : .60) - cy * s))];
}
function camera() { const [s, x, y] = aim(F, [W, H, X, Y], cur); stage.style.transform = `translate(${x}px,${y}px) scale(${s})`; }
function layout() {
  [W, H, X, Y] = shape(F); stage.style.width = W + "px"; stage.style.height = H + "px"; marks.style.setProperty("--fs", (frame === "tall" ? Math.max(15, Math.min(20, innerWidth * .024)) : Math.max(15, Math.min(21, W * .0118))) + "px");
  view.classList.toggle("crop", els.some((e) => { const l = X + (e.b.box[0] + e.b.box[2] / 2) * W; return l < 34 || l > innerWidth - 34; })); camera(); quality();
}
async function build(kit) { // puts the scene on the page
  meta = kit.meta; frame = tall(); F = meta.frames[frame]; plate.src = kit.bg.src; view.classList.remove("live");
  const old = sim?.gl; sim = null; const fresh = sea.cloneNode(); sea.replaceWith(fresh); sea = fresh; old?.getExtension("WEBGL_lose_context")?.loseContext();
  sea.style.height = (1 - F.hz) * 100 + "%"; marks.innerHTML = "";
  els = PAGES.map((p, i) => {
    const b = F.boats[i], a = document.createElement("a"); a.className = "mark" + (p === cur ? " on" : ""); a.href = "#/" + p.id; a.innerHTML = `<i></i><b>${p.name}</b>`;
    const [l, t, w, h] = b.box; a.style.cssText = `left:${l * 100}%;top:${t * 100}%;width:${w * 100}%;height:${h * 100}%`; const im = a.firstChild;
    const [ax, ay, aw, ah] = b.at, [AW, AH] = F.atlas; im.style.cssText = `background-image:url(${kit.boats.src});background-size:${AW / aw * 100}% ${AH / ah * 100}%;background-position:${ax / (AW - aw) * 100}% ${ay / (AH - ah) * 100}%`;   // only seen without WebGL
    marks.append(a); const e = { p, a, b, x: 0, y: 0, v: 0, r: 0, w: 0, ph: i * 1.7 };
    a.addEventListener("pointerenter", () => { e.w += (i % 2 ? 1 : -1) * .05; e.v -= .05; wake(); }); return e;
  });
  fleet = els; layout(); document.querySelectorAll(".mist").forEach((m) => (m.src = `${AT}plates/mist-river.webp`));
  const mine = F; return water(sea, "river", meta, frame).then((s) => { if (mine !== F || !s) return; sim = s; quality(); if (!Q.has("still")) { paint(0); view.classList.add("live"); wake(); } }).catch((e) => console.warn("water off:", e.message));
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
  const pg = where(), was = document.activeElement, n = PAGES.length; cur = pg;
  if (pg && sheet.dataset.id !== pg.id) { const i = PAGES.indexOf(pg), a = PAGES[(i + n - 1) % n], b = PAGES[(i + 1) % n], h = "#"; sheet.dataset.id = pg.id; sheet.innerHTML = `<h2>${pg.name}</h2>${body(pg)}<nav class="go" aria-label="Pages"><a href="${h}/">Back</a><a href="${h}/${a.id}">Previous: ${a.name}</a><a href="${h}/${b.id}">Next: ${b.name}</a></nav>`; sheet.scrollTop = 0; }
  page.hidden = !pg; view.classList.toggle("open", !!pg); els.forEach((e) => e.a.classList.toggle("on", e.p === pg)); document.title = (pg ? pg.name + " · " : "") + "Varun Chilukuri";
  camera(); quality(); wake(); if (pg) sheet.focus({ preventScroll: true }); else if (was === sheet || sheet.contains(was)) els[0]?.a.focus({ preventScroll: true });
}

// ---- clock: capped at 24 fps, asleep when the tab is hidden or unfocused, and it settles after a minute of no input
let T = 0, last = 0, raf = 0, touched = performance.now(), res = 1, slow = 0; const FPS = 24;
function quality() { sim?.size(Math.round(Math.min(cur ? 1920 : 1600, innerWidth * Math.min(devicePixelRatio, 2) * (W / innerWidth) * (cur ? 1.3 : 1)) * res)); if (sim && !Q.has("still")) sim.draw(T, fleet); }   // a resized canvas is empty until drawn, and the clock may be asleep
function paint(dt) {
  T += dt;
  for (const e of els) { // each boat is a damped spring: the swell and passing rings lift and roll it, and its own motion sends rings out
    const { x, z, a, s } = e.b, [h, sl] = sim ? sim.at(x + e.x, z) : [0, 0], k = s / 11, was = e.x;
    const ty = (.026 * Math.sin(T * 1.05 + x * 1.1 + z * .7) + .014 * Math.sin(T * .63 - x * .6 + e.ph)) * k + h * .22, tr = .020 * Math.sin(T * .83 + z + e.ph) + .010 * Math.sin(T * 1.41 + x * 2.) + sl * .5;
    e.v += ((ty - e.y) * 9 - e.v * 2.4) * dt; e.y = Math.max(-.09, Math.min(.09, e.y + e.v * dt)); e.w += ((tr - e.r) * 7 - e.w * 1.5) * dt; e.r = Math.max(-.10, Math.min(.10, e.r + e.w * dt));
    e.x = k * (.10 * Math.sin(T * .31 + e.ph) + .05 * Math.sin(T * .17 + e.ph * 3.));                                                       // pulls gently on its mooring
    const u = F.frame[2] - F.frame[0]; e.a.style.transform = `translate(${(e.x / z / u * W).toFixed(1)}px,${(-e.y / z / u * W).toFixed(1)}px)`;
    if (sim && dt) { const c = Math.cos(a), n = Math.sin(a), go = (e.x - was) / dt, L = .102 * s; for (const [q, m] of [[-1, 0], [1, 0], [-.45, 1], [.45, 1]]) { const lx = q * L, lz = m * -.036 * s; sim.push(x + e.x + c * lx + n * lz, z - n * lx + c * lz, (-e.v * .55 - e.w * q * .16 * k + go * q * c * .5) * dt * 9, 1.2); } }
  }
  sim?.draw(T, fleet);
}
function loop(now) {
  raf = 0; if (document.hidden || !document.hasFocus() && !Q.has("run") || still.matches) return;
  const idle = (now - touched) / 1000, ease = idle < 60 ? 1 : Math.max(0, 1 - (idle - 60) / 4); if (!ease) return;
  raf = requestAnimationFrame(loop); const d = now - last; if (d < 1000 / FPS - 3) return;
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
["focus", "visibilitychange"].forEach((e) => addEventListener(e, wake)); document.addEventListener("visibilitychange", wake);

addEventListener("keydown", (e) => { if (e.key === "Escape" && cur) location.hash = "#/"; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && cur) location.hash = "#/" + PAGES[(PAGES.indexOf(cur) + d + PAGES.length) % PAGES.length].id; });
addEventListener("resize", async () => { if (!F) return; if (tall() !== frame) { const f = tall(), k = await pack(f); if (f === tall() && f !== frame) await build(k); } layout(); wake(); });
addEventListener("hashchange", show);
cur = where(); await pack().then(build).catch((e) => console.warn("scene:", e.message)); show();
window.__water = { get sim() { return sim; }, get sea() { return sea; }, F: () => F, get boats() { return els; } };
