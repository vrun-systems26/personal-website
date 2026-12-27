// The only live graphics on the page: one small WebGL strip below the horizon.
//  - reflections: the scene was also rendered from a camera mirrored under the water; waves bend where we look into it
//  - swell: two drifting layers of a small precomputed wave texture
//  - ripples: a real 2-D wave equation on a 128 x 192 grid, stepped on the CPU (about 0.1 ms), pushed by the cursor and boats
//  - fresnel, sun glitter and body colour are evaluated once per pixel; there is no ray marching and no 3-D library
const AT = new URL(".", import.meta.url).href;   // pictures sit next to this file, wherever the page itself is
const VS = "#version 300 es\nout vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(v*2.-1.,0,1);}";
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 O;
uniform sampler2D uMask,uHaze,uRefl,uWave,uRip,uUnder,uCau; uniform float uWs,uK; uniform vec4 uFr,uRf,uGr; uniform vec3 uSun,uSunC,uSea,uWb,uG; uniform float uEye,uT,uPx,uChop;
vec3 dec(vec3 c){ c*=c; return c/max(1.-c,.004); }
vec3 film(vec3 x){ x*=uWb; mat3 M=mat3(.842479,.0423283,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879142);
  vec3 a=clamp((log2(max(M*x,1e-10))+12.47393)/16.5,0.,1.),b=a*a,c=b*b; a=15.5*c*b-40.14*c*a+31.96*c-6.868*b*a+.4298*b+.1191*a-.00232;
  a=pow(max(a,0.),vec3(uG.z)); float l=dot(a,vec3(.2126,.7152,.0722)); a=l+(a-l)*uG.y;
  return clamp(mat3(1.196879,-.0528969,-.0529716,-.0980209,1.151903,-.0980435,-.0990297,-.0989612,1.151074)*a,0.,1.); }
float h1(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){
  vec4 m=texture(uMask,vec2(v.x,1.-v.y)); if(m.r<.004){ O=vec4(0); return; }
  vec2 t=vec2(mix(uFr.x,uFr.z,v.x),mix(uFr.y,0.,v.y)); t.y=min(t.y,-.0006); vec3 d=normalize(vec3(t,1.)); float r=uEye/-t.y; vec2 p=vec2(t.x,1.)*r;
  float foot=r*uPx;                                                      // how much water one pixel covers
  vec2 pw=p*uWs; vec2 g1=pw*1.05+uT*vec2(.010,-.020), g2=mat2(.86,-.51,.51,.86)*pw*3.1+uT*vec2(-.021,-.034), g3=mat2(.6,.8,-.8,.6)*pw*8.3+uT*vec2(.05,-.07);
  vec3 a=texture(uWave,g1).rgb, b=texture(uWave,g2).rgb, c=texture(uWave,g3).rgb;
  float gust=.62+.75*smoothstep(.25,.8,texture(uWave,pw*.11+uT*.002).b*1.6+texture(uWave,pw*.037+.3).r*.6);
  vec2 s=(a.xy-.5)*6.*.052+(mat2(.86,.51,-.51,.86)*(b.xy-.5))*6.*.050+(mat2(.6,-.8,.8,.6)*(c.xy-.5))*6.*.040;
  vec3 q=vec3((a.xy-.5)*6.,a.b*9.),q2=vec3((b.xy-.5)*6.,b.b*9.),q3=vec3((c.xy-.5)*6.,c.b*9.);
  float lost=max(q.z-dot(q.xy,q.xy),0.)*.0027+max(q2.z-dot(q2.xy,q2.xy),0.)*.0025+max(q3.z-dot(q3.xy,q3.xy),0.)*.0016; // waves too small to see become roughness
  s*=gust*uChop; float var=lost*gust*gust*uChop*uChop+.00025;
  vec2 gu=vec2((atan(t.x)-uGr.x)/uGr.z,(log(length(p))-uGr.y)/uGr.w); vec2 rp=texture(uRip,gu).rg-.502; float an=atan(t.x); s+=mat2(cos(an),-sin(an),sin(an),cos(an))*rp*1.5;
  vec3 n=normalize(vec3(-s.x,1.,-s.y)); float sg=sqrt(var); float nv=max(dot(n,-d),.02);
  float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5));
  vec3 R=reflect(d,n); R.y=abs(R.y)+sg*.25; vec2 ru=(R.xy/max(R.z,.15)-uRf.xy)/(uRf.zw-uRf.xy); ru.y=1.-ru.y;
  float bl=sg*1.5/(uRf.w-uRf.y); vec3 e=dec(textureGrad(uRefl,ru,vec2(bl*.10,0),vec2(0,bl)).rgb);
  vec3 h=normalize(uSun-d); vec2 z=h.xz/h.y+s; float v2=var*.62+.00045; float D=exp(-.5*dot(z,z)/v2)/(6.2832*v2);
  float fh=.02+.98*pow(1.-max(dot(h,-d),0.),5.); vec3 sun=uSunC*min(D*fh/(4.*pow(h.y,4.)*max(nv,.06)),3.6);
  vec3 body=uSea*(.75+1.6*max(0.,s.y*3.)+.4*gust);
#ifdef CLEAR
  vec2 pf=p+(s+rp*2.)*.55; vec2 uf=vec2(pf.x/pf.y,-uEye/pf.y); uf=vec2((uf.x-uFr.x)/(uFr.z-uFr.x),uf.y/uFr.y);                       // look through the bent surface at the bed
  float c1=texture(uCau,pf*.235+uT*vec2(.011,.016)).r, c2=texture(uCau,pf.yx*.198-uT*vec2(.014,.009)+.37).r; float ca=min(c1,c2)*uK; // moving light on the bottom
  body=dec(texture(uUnder,uf).rgb)*(.70+3.4*ca*ca*exp(-foot*9.)+rp.x*1.5);
#endif
  vec3 w=mix(body,e,F)+sun;
  w=mix(w,vec3(.36,.33,.29)*(.5+.5*e),m.g*smoothstep(.35,.95,m.g*.75+b.b*.8+.12*sin(uT*.8+p.y*9.))*.55);   // thin foam where water meets rock
  vec3 o=film(dec(texture(uHaze,vec2(v.x,1.-v.y)).rgb)+m.b*w);
  vec2 k=gl_FragCoord.xy; float weave=h1(k)-.5; o+=weave*.022*(.35+dot(o,vec3(.3)));   // the same canvas grain as the painting
  O=vec4(o,1)*m.r; }`;

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
// load a picture, trying again a few times if the connection drops
export const pic = (src, n = 0) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => (n < 4 ? setTimeout(() => pic(src, n + 1).then(ok, no), 250 * 2 ** n) : no(new Error(src + " did not load"))); i.src = src; });

export async function water(canvas, scene, meta, frame) {
  const F = meta.frames[frame], g = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  if (!g) return null;
  const P = `${AT}plates/${scene}-${frame}-`, [mask, haze, refl, wave] = await Promise.all([pic(P + "mask.webp"), pic(P + "haze.png"), pic(P + "refl.webp"), pic(AT + "plates/waves.png")]);
  const p = g.createProgram();
  const clear = !!meta.caustic, [under, cau] = clear ? await Promise.all([pic(P + "under.webp"), pic(AT + "plates/caustic.webp")]) : [];
  for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, clear ? FS.replace("precision", "#define CLEAR\nprecision") : FS]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); }
  g.linkProgram(p); g.useProgram(p);
  const U = (n) => g.getUniformLocation(p, n), an = g.getExtension("EXT_texture_filter_anisotropic");
  const tex = (i, n, im, mip, wrap, aniso) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.uniform1i(U(n), i);
    if (im) g.texImage2D(g.TEXTURE_2D, 0, g.RGB8, g.RGB, g.UNSIGNED_BYTE, im);
    if (mip) g.generateMipmap(g.TEXTURE_2D);
    const w = wrap ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); if (aniso && an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, aniso); };
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
  tex(0, "uMask", mask); tex(1, "uHaze", haze); tex(2, "uRefl", refl, 1, 0, 8); tex(3, "uWave", wave, 1, 1, 4); tex(4, "uRip", null); if (clear) { tex(5, "uUnder", under, 1); tex(6, "uCau", cau, 1, 1, 4); g.uniform1f(U("uK"), meta.caustic); }

  // ---- ripples. The grid is log-polar around the viewer: the map is conformal, so the plain wave equation still holds,
  // and every cell covers about the same number of screen pixels near and far.
  const [GW, GH, th0, r0, dr] = F.grid, N = GW * GH; let A = new Float32Array(N), B = new Float32Array(N); const up = new Uint8Array(N * 2).fill(128), bits = b64(F.solid), wet = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = i % GW, y = (i / GW) | 0, e = Math.min(x, GW - 1 - x, y, GH - 1 - y); wet[i] = bits[i >> 3] >> (7 - (i & 7)) & 1 ? 0 : .9 + .088 * Math.min(1, e / 9); }
  g.activeTexture(g.TEXTURE4); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.RG8, GW, GH, 0, g.RG, g.UNSIGNED_BYTE, up);
  let calm = 0;
  const cell = (x, z) => [(Math.atan2(x, z) - th0) / dr, (Math.log(Math.hypot(x, z)) - r0) / dr];
  const push = (x, z, amp, rad = 1.6) => { const [cx, cy] = cell(x, z); calm = 0; for (let j = Math.max(1, cy - 4 | 0); j < Math.min(GH - 1, cy + 5); j++) for (let i = Math.max(1, cx - 4 | 0); i < Math.min(GW - 1, cx + 5); i++) { const q = (i - cx) ** 2 + (j - cy) ** 2; A[j * GW + i] += amp * Math.exp(-q / (rad * rad)); } };
  const at = (x, z) => { const [cx, cy] = cell(x, z), i = Math.max(1, Math.min(GW - 2, cx | 0)), j = Math.max(1, Math.min(GH - 2, cy | 0)), k = j * GW + i; return [A[k], A[k + 1] - A[k - 1]]; };
  function step() {
    if (calm > 90) return; let e = 0;
    for (let s = 0; s < 2; s++) { for (let j = 1; j < GH - 1; j++) for (let k = j * GW + 1, z = k + GW - 2; k < z; k++) B[k] = ((A[k - 1] + A[k + 1] + A[k - GW] + A[k + GW]) * .5 - B[k]) * wet[k]; const t = A; A = B; B = t; }
    for (let j = 1; j < GH - 1; j++) for (let k = j * GW + 1, z = k + GW - 2; k < z; k++) { const dx = A[k + 1] - A[k - 1], dy = A[k + GW] - A[k - GW]; const u = dx * 127, w = dy * 127; up[k * 2] = u > 127 ? 255 : u < -128 ? 0 : 128 + u; up[k * 2 + 1] = w > 127 ? 255 : w < -128 ? 0 : 128 + w; const q = u < 0 ? -u : u; if (q > e) e = q; }
    calm = e < 1 ? calm + 1 : 0; g.activeTexture(g.TEXTURE4); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, GW, GH, g.RG, g.UNSIGNED_BYTE, up);
  }
  const [x0, y0, x1] = F.frame;
  g.uniform4f(U("uFr"), ...F.frame); g.uniform4f(U("uRf"), ...F.refl); g.uniform4f(U("uGr"), th0, r0, GW * dr, GH * dr); g.uniform3f(U("uSun"), ...meta.sun); g.uniform3f(U("uSunC"), ...meta.sunC); g.uniform3f(U("uSea"), ...meta.sea);
  g.uniform3f(U("uWb"), ...meta.wb); g.uniform3f(U("uG"), 1, meta.sat, meta.con); g.uniform1f(U("uEye"), meta.eye); g.uniform1f(U("uChop"), meta.chop ?? 1); g.uniform1f(U("uWs"), meta.scale ?? 1);
  return {
    size(w) { const h = Math.round(w * -y0 / (x1 - x0)); if (canvas.width !== w) { canvas.width = w; canvas.height = h; } g.viewport(0, 0, w, h); g.uniform1f(U("uPx"), (x1 - x0) / w); },
    draw(t) { step(); g.uniform1f(U("uT"), t); g.drawArrays(g.TRIANGLES, 0, 3); },
    push, at, gl: g,
  };
}

// the waterfall: streaks that obey gravity (time to fall a height h is sqrt(2h/g), so they stretch and speed up on the way down)
export async function fall(canvas, scene, frame) {
  const g = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, powerPreference: "low-power" }); if (!g) return null;
  const [m, s] = await Promise.all([pic(`${AT}plates/${scene}-${frame}-fall.webp`), pic(AT + "plates/streak.webp")]); canvas.width = 192; canvas.height = Math.round(192 * m.height / m.width);
  const p = g.createProgram(), F = `#version 300 es
precision highp float; in vec2 v; out vec4 O; uniform sampler2D uM,uS; uniform float uT;
void main(){ vec2 u=vec2(v.x,1.-v.y); float c=texture(uM,u).r; float h=u.y+.03, f=sqrt(h)*1.55; float x=u.x+.012*sin(u.y*9.+uT*1.3)*u.y;
  float a=texture(uS,vec2(x*1.1,f*.9-uT*.62)).r, b=texture(uS,vec2(x*2.3+.4,f*1.25-uT*.80)).r; float k=a*.62+b*.5;
  float lit=smoothstep(.44,.86,k), dk=smoothstep(.48,.20,k); float al=c*(lit*.62+dk*.34); vec3 col=mix(vec3(.42,.46,.46),vec3(.96,.98,.98),lit/(lit+dk+1e-3));
  float sp=smoothstep(.70,1.,u.y)*smoothstep(.5,.12,abs(u.x-.5))*smoothstep(1.,.93,u.y); float n=texture(uS,vec2(u.x*.5+.1*sin(uT*.2),u.y*.35+uT*.05)).r*texture(uS,vec2(u.x*.7-uT*.02,u.y*.2+uT*.08)).r; float ms=sp*n*.95; al=al*(1.-ms)+ms; col=mix(col,vec3(.87,.90,.89),ms/max(al,.01));
  O=vec4(col*al,al); }`;
  for (const [k, q] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, F]]) { const x = g.createShader(k); g.shaderSource(x, q); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); } g.linkProgram(p); g.useProgram(p);
  [[m, "uM", g.CLAMP_TO_EDGE], [s, "uS", g.REPEAT]].forEach(([im, n, w], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGB8, g.RGB, g.UNSIGNED_BYTE, im); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w); g.uniform1i(g.getUniformLocation(p, n), i); });
  const T = g.getUniformLocation(p, "uT"); g.viewport(0, 0, canvas.width, canvas.height); return { gl: g, draw(t) { g.uniform1f(T, t % 1000); g.drawArrays(g.TRIANGLES, 0, 3); } };
}
