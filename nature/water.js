// The only live graphics on the page: one WebGL canvas, water below the horizon and the temple standing in it.
//  - reflections: the scene was also rendered from a camera mirrored under the water; waves bend where we look into it
//  - swell: two drifting layers of a small precomputed wave texture
//  - temple: rendered beforehand at a few angles of a turn, each with a depth map. A pixel is carried from the nearest
//    angles to the one we need, so the turn is smooth without any 3-D model. It has a mirror image, a shadow and a moving waterline
//  - ripples: a real 2-D wave equation on a 128 x 192 grid, stepped on the CPU (about 0.1 ms), pushed by the cursor, the temple and fish
//  - fresnel, sun glitter and body colour are evaluated once per pixel; there is no ray marching and no 3-D library
const AT = new URL(".", import.meta.url).href;   // pictures sit next to this file, wherever the page itself is
const VS = "#version 300 es\nout vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(v*2.-1.,0,1);}";
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 O;
uniform sampler2D uMask,uHaze,uRefl,uWave,uRip,uBoat,uNear; uniform float uWs; uniform vec4 uFr,uRf,uGr; uniform vec3 uSun,uSunC,uSea,uWb,uG; uniform float uEye,uT,uPx,uChop;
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
  vec4 ne=texture(uNear,v); vec3 q0=reflect(d,n); vec2 dv=(vec2(q0.x,-q0.y)/max(q0.z,.2)-t)*max(ne.g,.05)*1.5; vec2 bu=v+clamp(dv,-.05,.05)/vec2(uFr.z-uFr.x,-uFr.y);   // near the hull there is little room to bend, further out more
  float sm=(.10+sg)*ne.g*.16/-uFr.y; vec4 bo=vec4(0); for(int i=0;i<6;i++){ float k=float(i)*.4-1.+(h1(gl_FragCoord.xy)-.5)*.16; bo+=texture(uBoat,bu+vec2(0,k*sm)); } bo*=.16667;
  float cover=clamp(bo.a,0.,1.); e=e*(1.-cover)*(1.-.55*ne.r)+dec(bo.rgb/max(bo.a,.02))*cover; F=mix(F,max(F,.55),cover);
  vec3 h=normalize(uSun-d); vec2 z=h.xz/h.y+s; float v2=var*.62+.00045; float D=exp(-.5*dot(z,z)/v2)/(6.2832*v2);
  float fh=.02+.98*pow(1.-max(dot(h,-d),0.),5.); vec3 sun=uSunC*min(D*fh/(4.*pow(h.y,4.)*max(nv,.06)),3.6)*(1.-cover)*(1.-.9*ne.r);
  vec3 body=uSea*(.75+1.6*max(0.,s.y*3.)+.4*gust)*(1.-.7*ne.r);
  vec3 w=mix(body,e,F)+sun; w*=1.-.55*ne.a; w+=e*ne.b*(.35+.65*smoothstep(.35,.7,b.b+rp.y*4.));
  w*=1.-.42*m.g*m.g;                                                     // darker where stems, stones and banks stand in it
  w=mix(w,vec3(.36,.33,.29)*(.5+.5*e),m.g*smoothstep(.35,.95,m.g*.75+b.b*.8+.12*sin(uT*.8+p.y*9.))*.55*min(1.,uChop*1.3));   // thin foam where water meets rock
  vec3 o=film(dec(texture(uHaze,vec2(v.x,1.-v.y)).rgb)+m.b*w);
  vec2 k=gl_FragCoord.xy; float weave=h1(k)-.5; o+=weave*.022*(.35+dot(o,vec3(.3)));   // the same canvas grain as the painting
  O=vec4(o,1)*m.r; }`;

// ---- the temple. t is a direction (tangent units); a frame is a window of directions rendered at one angle of the turn
const BV = `#version 300 es
uniform vec4 uBx,uFv; out vec2 t; void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); t=mix(uBx.xy,uBx.zw,c); vec2 p=(t-uFv.xy)/(uFv.zw-uFv.xy); gl_Position=vec4(p*2.-1.,0,1); }`;
const FLAT = `#version 300 es
precision highp float; in vec2 t; out vec4 O; uniform sampler2D uC; uniform vec4 uA[2],uS[2]; uniform float uW;
vec4 at(int i){ vec4 A=uA[i],S=uS[i]; vec2 u=(t-A.xy)/(A.zw-A.xy); if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)return vec4(0); return texture(uC,S.xy+vec2(u.x,1.-u.y)*S.zw); }
void main(){ O=mix(at(0),at(1),uW); }`;
const TURN = `#version 300 es
precision highp float; in vec2 t; out vec4 O; uniform sampler2D uC,uD; uniform vec4 uA[2],uS[2]; uniform vec3 uG,uHot[2]; uniform float uW,uDl[2],uZc[2],uR,uT;
vec3 spin(vec3 p,float a){ float w=uG.y-p.z,c=cos(a),s=sin(a); return vec3(p.x*c+w*s,p.y,uG.y-(w*c-p.x*s)); }
vec4 look(vec2 q,int i,out vec3 P,out float sure){ sure=1.; vec4 A=uA[i],S=uS[i]; vec2 k=q,u; for(int n=0;n<4;n++){ u=clamp((k-A.xy)/(A.zw-A.xy),.002,.998); float z=uZc[i]+(texture(uD,S.xy+vec2(u.x,1.-u.y)*S.zw).r*2.-1.)*uR; P=spin(vec3(k.x*z,uG.x+k.y*z,z),uDl[i]); if(n==3)break; vec3 Q=spin(vec3(q.x*P.z,uG.x+q.y*P.z,P.z),-uDl[i]); k=vec2(Q.x,Q.y-uG.x)/Q.z; }
  vec2 m=vec2(P.x,P.y-uG.x)/P.z-q; sure=.004+exp(-dot(m,m)*4.e5);                                                     // did this pixel really land where we are looking?
  u=(k-A.xy)/(A.zw-A.xy); if(min(u.x,u.y)<.001||max(u.x,u.y)>.999)return vec4(0); P=vec3(q.x*P.z,uG.x+q.y*P.z,P.z); return texture(uC,S.xy+vec2(u.x,1.-u.y)*S.zw); }
void main(){ vec2 q=t;
  vec3 P0,P1; float s0,s1; vec4 a=look(q,0,P0,s0),b=look(q,1,P1,s1); s0*=1.-uW+.001; s1*=uW+.001; vec4 c=(a*s0+b*s1)/(s0+s1); if(c.a<.004){ O=vec4(0); return; } vec3 P=a.a*s0>b.a*s1?P0:P1;
  { float g=0.; for(int i=0;i<2;i++){ float d=length(P.xz-uHot[i].xy); g+=uHot[i].z*smoothstep(.50,.24,d)*smoothstep(.70,1.1,P.y)*smoothstep(4.35,3.9,P.y); } vec3 f=P-vec3(0,1.9,uG.y); g+=(.10*sin(uT*7.3+sin(uT*3.1)*2.)+.07*sin(uT*12.7))*exp(-dot(f,f)*.22); c.rgb=1.-(1.-c.rgb)/(1.+c.rgb*vec3(1.25,.80,.36)*g); c.rgb=min(c.rgb,vec3(c.a)); }   // light on the pillar you are on, and from the hearth
  float x=P.x,h=P.y;                                                                // height of this bit of stone above the still water
  float w=.013*sin(x*2.7+uT*1.3)+.007*sin(x*6.1-uT*1.9+sin(x*1.7))+.003*sin(x*13.7+uT*3.1+2.*sin(x*3.3)),g=h-w,e=max(fwidth(q.y)*uG.z*1.2,.005);
  float up=smoothstep(-e,e,g); vec3 k=c.rgb*(1.-.50*exp(-max(g,0.)/.05)); k+=c.a*vec3(1.,.86,.62)*.30*exp(-pow((g-.012)/.011,2.))*(.35+.65*sin(x*17.+uT*2.3)*sin(x*7.-uT*1.1));   // wet, with a thin bright line of water against it
  float sub=exp(min(g,0.)/.05)*.5; O=mix(vec4(c.rgb*vec3(.50,.46,.36),c.a)*sub,vec4(k,c.a),up); }`;
const BACK = `#version 300 es
precision highp float; in vec2 t; out vec4 O; uniform sampler2D uC; uniform vec4 uBx; void main(){ vec2 u=(t-uBx.xy)/(uBx.zw-uBx.xy); O=vec4(texture(uC,vec2(u.x,1.-u.y)).rgb,1); }`;
// shadow, distance and contact line on the water around the steps
const NF = `#version 300 es
precision highp float; in vec2 v; out vec4 O; uniform vec4 uFr; uniform vec2 uSd,uTm; uniform float uEye,uSl;
void main(){ vec2 t=vec2(mix(uFr.x,uFr.z,v.x),min(mix(uFr.y,0.,v.y),-.002)); float r=uEye/-t.y; vec2 p=vec2(t.x,1.)*r; vec4 o=vec4(0);
  vec2 m=p-vec2(0,uTm.x); float d=length(m)-3.30; if(d<14.){ float b=dot(m,uSd),D=b*b-dot(m,m)+9.6; float sh=0.; if(b<0.&&D>0.)sh=smoothstep(.80,.30,(-b-sqrt(D))*uSl)*.62;
    for(int i=0;i<9;i++){ float a=uTm.y+float(i)*.6981317; vec2 c=vec2(sin(a),-cos(a))*2.45-m; float L=dot(c,uSd); if(L>0.)sh=max(sh,.40*smoothstep(.30+.02*L,.14-.01*L,abs(c.x*uSd.y-c.y*uSd.x))*smoothstep(4.1,3.6,L*uSl)); }
    o.r=max(sh,.80*exp(-max(d,0.)/.22)); o.b=exp(-pow((d-.035)/.028,2.)); o.a=exp(-max(d,0.)/.10); float zf=uTm.x-sqrt(max(10.9-m.x*m.x,0.)); o.g=smoothstep(3.6,3.0,abs(m.x))*max((zf-p.y)/zf,0.); }
  O=o; }`;

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
// load a picture, trying again a few times if the connection drops
export const pic = (src, n = 0) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => (n < 4 ? setTimeout(() => pic(src, n + 1).then(ok, no), 250 * 2 ** n) : no(new Error(src + " did not load"))); i.src = src; });

export async function water(canvas, scene, meta, frame) {
  const F = meta.frames[frame], g = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "low-power" });
  if (!g) return null;
  const P = `${AT}plates/${scene}-${frame}-`, [mask, haze, refl, wave, back, tc, td, tm] = await Promise.all([pic(P + "mask.webp"), pic(P + "haze.png"), pic(P + "refl.webp"), pic(AT + "plates/waves.png"), ...["back.webp", "temple.webp", "temple-z.png", "temple-m.webp"].map((n) => pic(P + n))]);
  const p = g.createProgram();
  const make = (p, vs, fs) => { for (const [k, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); } g.linkProgram(p); g.useProgram(p); return p; };
  make(p, VS, FS);
  const U = (n) => g.getUniformLocation(p, n), an = g.getExtension("EXT_texture_filter_anisotropic");
  const tex = (i, n, im, mip, wrap, aniso) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.uniform1i(U(n), i);
    if (im) g.texImage2D(g.TEXTURE_2D, 0, g.RGB8, g.RGB, g.UNSIGNED_BYTE, im);
    if (mip) g.generateMipmap(g.TEXTURE_2D);
    const w = wrap ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); if (aniso && an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, aniso); };
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
  tex(0, "uMask", mask); tex(1, "uHaze", haze); tex(2, "uRefl", refl, 1, 0, 8); tex(3, "uWave", wave, 1, 1, 4); tex(4, "uRip", null);

  // ---- temple
  const [x0, y0, x1, y1] = F.frame, top = F.top, zc = F.zc, NG = F.g.n, TAU = 2 * Math.PI, sx = meta.sun[0], sz = meta.sun[2], sl = Math.hypot(sx, sz);
  const plain = (i, im, fmt, pre) => { g.activeTexture(g.TEXTURE0 + i); const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre); im.width ? g.texImage2D(g.TEXTURE_2D, 0, fmt, fmt, g.UNSIGNED_BYTE, im) : g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, im[0], im[1], 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [k, q] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, q); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return x; };
  const big = Math.round(960 * -y0 / (x1 - x0)), small = Math.round(512 * -y0 / (x1 - x0)), fbo = (x) => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, x, 0); return f; };
  const fMir = fbo(plain(5, [960, big])), fNear = fbo(plain(6, [512, small])); g.bindFramebuffer(g.FRAMEBUFFER, null); g.uniform1i(U("uBoat"), 5); g.uniform1i(U("uNear"), 6);
  plain(7, tc, g.RGBA, true); plain(8, td, g.LUMINANCE, false); plain(9, tm, g.RGBA, true); plain(13, back, g.RGB, false);
  const prog = (vs, fs) => { const q = make(g.createProgram(), vs, fs), u = {}, n = g.getProgramParameter(q, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = g.getActiveUniform(q, i).name; u[k.replace("[0]", "")] = g.getUniformLocation(q, k); } return { q, u }; };
  const turn = prog(BV, TURN), flat = prog(BV, FLAT), patch = prog(BV, BACK), near = prog(VS, NF);
  g.uniform4f(near.u.uFr, ...F.frame); g.uniform2f(near.u.uSd, sx / sl, sz / sl); g.uniform1f(near.u.uSl, meta.sun[1] / sl); g.uniform1f(near.u.uEye, meta.eye); g.useProgram(p);
  const mod = (a, b) => ((a % b) + b) % b;
  const cells = (K, i) => [(i % K.cols) / K.cols, (i / K.cols | 0) / K.rows, 1 / K.cols, 1 / K.rows];
  function pose(K, ang, period, n) { const f = mod(ang, period) / period * n, i = Math.floor(f) % n, j = (i + 1) % n, w = f - Math.floor(f), st = period / n; return { i, j, w, d: [w * st, (w - 1) * st] }; }
  function show({ q, u }, K, box, A, o, unit) { g.useProgram(q); g.uniform1i(u.uC, unit); g.uniform4f(u.uBx, ...box); g.uniform4fv(u.uA, A.flat()); g.uniform4fv(u.uS, [...cells(K, o.i), ...cells(K, o.j)]); g.uniform1f(u.uW, o.w); }
  function temple(st, t) { const o = pose(F.g, st.th, TAU / 9, NG), { u } = turn; show(turn, F.g, F.g.box, [F.g.box, F.g.box], o, 7); g.uniform1i(u.uD, 8); g.uniform3f(u.uG, meta.eye, zc, zc - 3.3); g.uniform1fv(u.uDl, o.d); g.uniform1fv(u.uZc, [zc, zc]); g.uniform1f(u.uR, F.g.r); g.uniform1f(u.uT, t); g.uniform3fv(u.uHot, st.hot); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
  function glass(st) { g.useProgram(flat.q); g.uniform4f(flat.u.uFv, x0, y0, x1, 0); show(flat, F.g, F.g.mir, [F.g.mir, F.g.mir], pose(F.g, st.th, TAU / 9, NG), 9); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }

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
  g.uniform4f(U("uFr"), ...F.frame); g.uniform4f(U("uRf"), ...F.refl); g.uniform4f(U("uGr"), th0, r0, GW * dr, GH * dr); g.uniform3f(U("uSun"), ...meta.sun); g.uniform3f(U("uSunC"), ...meta.sunC); g.uniform3f(U("uSea"), ...meta.sea);
  g.uniform3f(U("uWb"), ...meta.wb); g.uniform3f(U("uG"), 1, meta.sat, meta.con); g.uniform1f(U("uEye"), meta.eye); g.uniform1f(U("uChop"), meta.chop ?? 1); g.uniform1f(U("uWs"), meta.scale ?? 1); const TT = U("uT");
  return {
    size(w) { const h = Math.round(w * (top - y0) / (x1 - x0)); if (canvas.width !== w) { canvas.width = w; canvas.height = h; } g.useProgram(p); g.uniform1f(U("uPx"), (x1 - x0) / w); },
    draw(t, st, part = 3) { // part 1: scenery and water, 2: temple, 3: everything
      step(); const cw = canvas.width, ch = canvas.height, lo = Math.round(ch * -y0 / (top - y0)); g.clearColor(0, 0, 0, 0); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
      g.bindFramebuffer(g.FRAMEBUFFER, fMir); g.viewport(0, 0, 960, big); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); glass(st); g.disable(g.BLEND);
      g.bindFramebuffer(g.FRAMEBUFFER, fNear); g.viewport(0, 0, 512, small); g.useProgram(near.q); g.uniform2f(near.u.uTm, zc, st.th); g.drawArrays(g.TRIANGLES, 0, 3);
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, cw, ch); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND);
      if (part === 3) { g.useProgram(patch.q); g.uniform1i(patch.u.uC, 13); g.uniform4f(patch.u.uFv, x0, y0, x1, top); g.uniform4f(patch.u.uBx, ...F.back); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }   // the view behind the temple
      if (part & 1) { g.viewport(0, 0, cw, lo); g.useProgram(p); g.uniform1f(TT, t); g.drawArrays(g.TRIANGLES, 0, 3); g.viewport(0, 0, cw, ch); }
      if (part & 2) { g.useProgram(turn.q); g.uniform4f(turn.u.uFv, x0, y0, x1, top); temple(st, t); }
      g.disable(g.BLEND);
    },
    push, at, gl: g,
  };
}
