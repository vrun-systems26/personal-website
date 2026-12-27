import { water, fall, pic } from "./water.js";
import { ripple } from "./ripple.js";
import { PLACES, PAGES } from "./content.js";
const AT = new URL(".", import.meta.url).href;   // pictures sit next to this file, wherever the page itself is
const $ = (s) => document.querySelector(s), view = $("#view"), stage = $("#stage"), plate = $("#plate"), marks = $("#marks"), page = $("#page"), sheet = $("#sheet"), route = $("#route"), root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)"), Q = new URLSearchParams(location.search), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const START = PLACES.find((p) => p.scene === Q.get("scene")) || PLACES[0];
const where = () => { const p = location.hash.replace(/^#\/?/, "").replace("index-cabinet", "index").split("/"), a = PLACES.find((q) => q.id === p[0]) || (!p[0] && START); return [a, PAGES.find((q) => q.id === p[a ? 1 : 0]) || null]; };

let place = where()[0] || START, cur = null;
let sea = $("#sea"), meta, frame, F, W, H, X, Y, sim, drop, els = [];

// ---- the route under the name
route.innerHTML = PLACES.map((p) => `<li><a href="#/${p.id}" aria-label="${p.aria}"><b>${p.name}</b><b class="s">${p.short}</b><small>${p.note}</small></a></li>`).join("") + "<i></i>";
function mark() { route.querySelectorAll("a").forEach((a, i) => { const on = PLACES[i] === place; on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); if (on) route.style.setProperty("--at", a.parentNode.offsetLeft + "px"); }); $("#note").textContent = place.note; $("#row").innerHTML = PAGES.map((p) => `<a href="#/${place.id}/${p.id}">${p.name}</a>`).join(""); }

// ---- everything one place needs. Kept once loaded, so going back is instant
const kept = {}, tall = () => innerWidth / innerHeight < .85 ? "tall" : "wide";
const get = (u, n = 0) => fetch(u).then((r) => r.json()).catch((e) => { if (n > 3) throw e; return wait(250 * 2 ** n).then(() => get(u, n + 1)); });
async function pack(p, f = tall()) { return (kept[p.scene + f] ||= (async () => { const m = await get(`${AT}plates/${p.scene}.json`), [bg, boats] = await Promise.all([pic(`${AT}plates/${p.scene}-${f}.webp`), m.frames[f].atlas && pic(`${AT}plates/${p.scene}-${f}-boats.webp`)]); return { meta: m, bg, boats }; })().catch((e) => { delete kept[p.scene + f]; throw e; })); }

// ---- layout. shape() says where a scene sits in the window; aim() is the camera, a single CSS transform
function shape(Fr) { const vw = innerWidth, vh = innerHeight, [x0, y0, x1, y1] = Fr.frame, ar = (x1 - x0) / (y1 - y0), w = Math.max(vw, vh * ar), h = w / ar; return [w, h, Math.min(0, (vw - w) / 2), tall() === "tall" ? vh - h : (vh - h) * .55]; }
function aim(Fr, [w, h, x, y], pg) {
  const b = pg && Fr.boats[PAGES.indexOf(pg)]; if (!b) return [1, x, y];
  const ph = tall() === "tall", s = ph ? 1.35 : 1.5, cx = (b.box[0] + b.box[2] / 2) * w, cy = (b.box[1] + b.box[3] * .6) * h;
  return [s, Math.min(0, Math.max(innerWidth * (ph ? 1 : .62) - w * s, innerWidth * (ph ? .5 : .25) - cx * s)), Math.min(0, Math.max(innerHeight * (ph ? .6 : 1) - h * s, innerHeight * (ph ? .23 : .60) - cy * s))];
}
function camera() { const [s, x, y] = aim(F, [W, H, X, Y], cur); stage.style.transform = `translate(${x}px,${y}px) scale(${s})`; }
function layout() {
  [W, H, X, Y] = shape(F); stage.style.width = W + "px"; stage.style.height = H + "px"; marks.style.setProperty("--fs", (frame === "tall" ? Math.max(15, Math.min(20, innerWidth * .024)) : Math.max(15, Math.min(21, W * .0118))) + "px");
  view.classList.toggle("crop", els.some((e) => { const l = X + (e.b.box[0] + e.b.box[2] / 2) * W; return l < 34 || l > innerWidth - 34; })); camera(); quality(); mark();
}
async function build(kit) { // puts a loaded place on the page
  meta = kit.meta; frame = tall(); F = meta.frames[frame]; root.dataset.scene = place.scene; plate.src = kit.bg.src;
  const old = sim?.gl, od = drop?.gl; sim = drop = null; const fresh = sea.cloneNode(); sea.replaceWith(fresh); sea = fresh; $("#fall")?.remove(); for (const g of [old, od]) g?.getExtension("WEBGL_lose_context")?.loseContext();
  sea.style.height = (1 - F.hz) * 100 + "%"; marks.innerHTML = "";
  els = PAGES.map((p, i) => {
    const b = F.boats[i], a = document.createElement("a"); a.className = "mark" + (b.at ? "" : " stone") + (p === cur ? " on" : ""); a.href = `#/${place.id}/${p.id}`; a.innerHTML = `<i></i><b>${p.name}</b>`;
    const [l, t, w, h] = b.box; a.style.cssText = `left:${l * 100}%;top:${t * 100}%;width:${w * 100}%;height:${h * 100}%`; const im = a.firstChild;
    if (b.at) { const [ax, ay, aw, ah] = b.at, [AW, AH] = F.atlas; im.style.cssText = `background-image:url(${kit.boats.src});background-size:${AW / aw * 100}% ${AH / ah * 100}%;background-position:${ax / (AW - aw) * 100}% ${AH > ah ? ay / (AH - ah) * 100 : 0}%`; }
    marks.append(a); const e = { p, a, im, b, y: 0, v: 0, r: 0, w: 0, ph: i * 1.7 };
    a.addEventListener("pointerenter", () => { e.w += (i % 2 ? 1 : -1) * 2.6; sim?.push(b.x, b.z - .03, .10); wake(); }); return e;
  });
  layout(); document.querySelectorAll(".mist").forEach((m) => (m.src = `${AT}plates/mist-${place.scene}.webp`));
  const mine = F, live = [water(sea, place.scene, meta, frame).then((s) => { if (mine !== F) return; sim = s; quality(); if (!Q.has("still")) { paint(0); wake(); } }).catch((e) => console.warn("water off:", e.message))];
  if (F.fall) { const c = document.createElement("canvas"); c.id = "fall"; c.setAttribute("aria-hidden", "true"); const [l, t, w, h] = F.fall; c.style.cssText = `position:absolute;left:${l * 100}%;top:${t * 100}%;width:${w * 100}%;height:${h * 100}%`; sea.before(c); live.push(fall(c, place.scene, frame).then((d) => { if (mine === F && !Q.has("still")) (drop = d)?.draw(0); }).catch((e) => console.warn("fall off:", e.message))); }
  return Promise.all(live);
}

// ---- travelling
function snap(kit, Fr, pg, live) { // the window as one flat picture, for the ripple to bend
  const k = Math.min(1, 1280 / Math.max(innerWidth, innerHeight)), c = document.createElement("canvas"), g = c.getContext("2d"), sh = shape(Fr), [w, h] = sh, [s, x, y] = aim(Fr, sh, pg); c.width = Math.round(innerWidth * k); c.height = Math.round(innerHeight * k);
  g.setTransform(k * s, 0, 0, k * s, k * x, k * y); g.imageSmoothingQuality = "high"; g.drawImage(kit.bg, 0, 0, w, h);
  if (live && sim) { sim.draw(T); g.drawImage(sea, 0, Fr.hz * h, w, (1 - Fr.hz) * h); if (drop) { drop.draw(T); const [a, b, cw, ch] = Fr.fall; g.drawImage($("#fall"), a * w, b * h, cw * w, ch * h); } }
  if (kit.boats) Fr.boats.forEach((b, i) => { const [l, t, bw, bh] = b.box, e = live && els[i]; g.save(); g.translate((l + bw / 2) * w, (t + bh * .9) * h - (e ? e.y / b.z / (Fr.frame[2] - Fr.frame[0]) * w : 0)); if (e) g.rotate(e.r * Math.PI / 180); g.drawImage(kit.boats, ...b.at, -bw / 2 * w, -bh * .9 * h, bw * w, bh * h); g.restore(); });
  return c;
}
let busy = false, from = [.5, .72];
async function travel() {
  if (busy) return; busy = true; const [to, pg] = where();
  try {
    const f = tall(), leaving = kept[place.scene + f]; view.classList.add("away"); const old = place; place = to; mark();
    const [kit] = await Promise.all([pack(to, f), wait(still.matches ? 0 : 260)]), here = await leaving; let r = null; const c = document.createElement("canvas"); c.id = "trip";
    if (!still.matches && here && F === here.meta.frames[f]) try { r = ripple(c, snap(here, F, cur, true), snap(kit, kit.meta.frames[f], pg), from); } catch (e) { console.warn("ripple off:", e.message); }
    if (r) stage.after(c); else if (!still.matches) { view.classList.add("dip"); await wait(300); }
    cur = pg; stage.style.transition = "none"; const ready = build(kit); stage.offsetWidth; stage.style.transition = ""; await Promise.race([ready, wait(900)]);
    if (r) { await r.run(); c.classList.add("gone"); setTimeout(() => { c.remove(); r.end(); }, 420); }
  } catch (e) { console.warn("could not travel:", e.message); place = PLACES.find((p) => p.scene === root.dataset.scene) || place; history.replaceState(null, "", "#/" + place.id); mark(); }
  view.classList.remove("away", "dip"); busy = false; from = [.5, .72]; const [next] = where(); if (next && next !== place && root.dataset.scene === place.scene && next !== to) return travel(); show(); ahead();
}
// fetch the next stop quietly once this one has settled, so the first trip does not have to wait
const ahead = () => { if (!navigator.connection?.saveData && !Q.has("still")) setTimeout(() => { const n = PLACES[PLACES.indexOf(place) + 1] || PLACES[1]; (window.requestIdleCallback || setTimeout)(() => pack(n).catch(() => 0)); }, 2500); };
route.addEventListener("pointerover", (e) => { const i = [...route.children].indexOf(e.target.closest("li")); if (i >= 0 && PLACES[i]) pack(PLACES[i]).catch(() => 0); });
route.addEventListener("click", (e) => { const a = e.target.closest("a"); if (a) { const r = a.getBoundingClientRect(); from = [(r.left + 7) / innerWidth, (r.top + 7) / innerHeight]; } });
const step = (d) => { const p = PLACES[PLACES.indexOf(place) + d]; if (p) { from = [d > 0 ? .8 : .2, .7]; location.hash = "#/" + p.id; } };

// ---- pages
const shot = ([n, alt]) => `<img src="${AT}photos/${n}.webp" alt="${alt}" loading="lazy" decoding="async">`, out = ([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
function body(p) {
  if (p.pics) return `<p class="say">${p.say}</p><div class="pics">${p.pics.map(shot).join("")}</div><dl>${p.facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl><p class="out">${p.links.map(out).join("")}</p>`;
  if (p.cards) return `<ul class="cards n${p.cards.length}">${p.cards.map(([n, t, im, u, l]) => `<li>${shot([im, ""])}<div><h3>${n}</h3><p>${t}</p>${u ? out([l || "Code", u]).replace("<a ", `<a aria-label="${n}: ${l || "Code"}" `) : ""}</div></li>`).join("")}</ul>`;
  if (p.rows) return `<ul class="rows">${p.rows.map(([n, t, u]) => `<li><h3>${u ? out([n, u]) : n}</h3><p>${t}</p></li>`).join("")}</ul>`;
  return `<ul class="rows won">${p.awards.map(([a, n, t]) => `<li><b>${a}</b><span>${n}</span><em>${t}</em></li>`).join("")}</ul>`;
}
function show() {
  const [, pg] = where(), was = document.activeElement, n = PAGES.length; cur = pg;
  if (pg && sheet.dataset.id !== pg.id + place.id) { const i = PAGES.indexOf(pg), a = PAGES[(i + n - 1) % n], b = PAGES[(i + 1) % n], h = `#/${place.id}`; sheet.dataset.id = pg.id + place.id; sheet.innerHTML = `<h2>${pg.name}</h2>${body(pg)}<nav class="go" aria-label="Pages"><a href="${h}">Back to ${place.short}</a><a href="${h}/${a.id}">Previous: ${a.name}</a><a href="${h}/${b.id}">Next: ${b.name}</a></nav>`; sheet.scrollTop = 0; }
  page.hidden = !pg; view.classList.toggle("open", !!pg); els.forEach((e) => e.a.classList.toggle("on", e.p === pg)); document.title = (pg ? pg.name + " · " : "") + "Varun Chilukuri";
  camera(); wake(); if (pg) sheet.focus({ preventScroll: true }); else if (was === sheet || sheet.contains(was)) els[0]?.a.focus({ preventScroll: true });
}

// ---- clock: capped at 24 fps, asleep when the tab is hidden or unfocused, and it settles after a minute of no input
let T = 0, last = 0, raf = 0, touched = performance.now(), res = 1, slow = 0; const FPS = 24;
function quality() { sim?.size(Math.round(Math.min(1280, innerWidth * Math.min(devicePixelRatio, 1.25) * (W / innerWidth)) * res)); }
function paint(dt) {
  T += dt; sim?.draw(T); drop?.draw(T); const unit = meta.unit ?? 1;
  if (F.fall && sim) { const z = Math.exp(F.grid[3] + F.grid[4] * F.grid[1]) * .93, x = (F.frame[0] + (F.fall[0] + F.fall[2] / 2) * (F.frame[2] - F.frame[0])) * z; for (let i = 0; i < 3; i++) sim.push(x + (Math.random() - .5) * z * .15, z * (.97 + Math.random() * .04), (Math.random() - .45) * .42, 1.5); }   // the fall lands and sends rings across the pool
  if (F.atlas) for (const e of els) { // each boat is a damped spring riding the swell; ripples and its own motion feed each other
    const { x, z } = e.b, [h, sl] = sim ? sim.at(x, z) : [0, 0], amp = meta.swell ?? 1;
    const ty = ((Math.sin(T * 1.15 + x * 2.1 + z * 1.3) * .5 + Math.sin(T * .71 - x * 1.2 + e.ph) * .5) * .010 * amp + h * .05) * unit, tr = (Math.sin(T * .93 + z * 2. + e.ph) * 1.1 + Math.sin(T * 1.57 + x * 3.) * .5) * amp + sl * 60;
    e.v += ((ty - e.y) * 9 - e.v * 2.2) * dt; e.y += e.v * dt; e.w += ((tr - e.r) * 7 - e.w * 1.5) * dt; e.r += e.w * dt; e.r = Math.max(-7, Math.min(7, e.r));
    e.im.style.transform = `translateY(${(-e.y / z / (F.frame[2] - F.frame[0]) * W).toFixed(2)}px) rotate(${e.r.toFixed(2)}deg)`;
    if (sim && Math.abs(e.v) > .004 * unit) sim.push(x, z - .02, e.v * .10 / unit, 1.3);
  }
}
function loop(now) {
  raf = 0; if (document.hidden || !document.hasFocus() && !Q.has("run") || still.matches) return;
  const idle = (now - touched) / 1000, ease = idle < 60 ? 1 : Math.max(0, 1 - (idle - 60) / 4); if (!ease) return;
  raf = requestAnimationFrame(loop); const d = now - last; if (d < 1000 / FPS - 3 || $("#trip:not(.gone)")) return;                                   // the trip has the GPU to itself
  if (d < 400) { slow = slow * .95 + (d > 62 ? .05 : 0); if (slow > .45 && res > .5) { res -= .25; slow = 0; quality(); } }   // struggling? draw fewer water pixels
  last = now; paint(Math.min(.06, d / 1000) * ease);
}
function wake() { touched = performance.now(); if (!raf && F && !Q.has("still")) { last = touched; raf = requestAnimationFrame(loop); } }
let px = null, down = null;
view.addEventListener("pointermove", (e) => {
  wake(); if (!sim || e.target.closest("#sheet")) return; const r = sea.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height; if (v < .02 || v > 1) { px = null; return; }
  const z = meta.eye / (v * -F.frame[1]), x = (F.frame[0] + u * (F.frame[2] - F.frame[0])) * z; if (z > meta.eye * 24) return;
  if (px) { const n = Math.min(6, 1 + Math.hypot(e.clientX - px[2], e.clientY - px[3]) / 14 | 0); for (let i = 1; i <= n; i++) sim.push(px[0] + (x - px[0]) * i / n, px[1] + (z - px[1]) * i / n, .045 / n * Math.min(3, n)); } px = [x, z, e.clientX, e.clientY];
}, { passive: true });
view.addEventListener("pointerdown", (e) => { down = e.target.closest("#sheet") ? null : [e.clientX, e.clientY]; if (px && sim) sim.push(px[0], px[1], -.5, 2.2); wake(); });
view.addEventListener("pointerup", (e) => { if (!down || cur || e.pointerType === "mouse") return; const dx = e.clientX - down[0], dy = e.clientY - down[1]; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1); });   // swipe between places
// with a page open, a click on any empty space (scenery, mist, gaps between words) goes back to the place
const onWords = (e) => { for (const n of e.target.childNodes) if (n.nodeType === 3 && n.data.trim()) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (e.clientX >= q.left - 4 && e.clientX <= q.right + 4 && e.clientY >= q.top && e.clientY <= q.bottom) return true; } return false; };
let press = [0, 0]; view.addEventListener("pointerdown", (e) => (press = [e.clientX, e.clientY]), true);
view.addEventListener("click", (e) => { if (!cur || busy || e.target.closest("a,img:not(.mist):not(#plate)") || onWords(e) || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 8 || !getSelection().isCollapsed) return; location.hash = "#/" + place.id; });
["focus", "visibilitychange"].forEach((e) => addEventListener(e, wake)); document.addEventListener("visibilitychange", wake);

const go = () => { const [p] = where(); p && p !== place ? travel() : show(); };
addEventListener("keydown", (e) => { if (busy) return; if (e.key === "Escape" && cur) location.hash = "#/" + place.id; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) cur ? (location.hash = `#/${place.id}/${PAGES[(PAGES.indexOf(cur) + d + PAGES.length) % PAGES.length].id}`) : step(d); });
addEventListener("resize", async () => { if (!F || busy) return; if (tall() !== frame) { const f = tall(), k = await pack(place, f); if (f === tall() && f !== frame) await build(k); } layout(); wake(); });
addEventListener("hashchange", go); document.fonts?.ready.then(() => F && mark()); mark();
await build(await pack(place)).catch(() => 0) ?? 0; show(); ahead();
window.__water = { get sim() { return sim; }, get sea() { return sea; }, F: () => F, get busy() { return busy; } };
