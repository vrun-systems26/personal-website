// The trip between two places: a drop lands on the picture, and the ring it sends out turns one place into the other.
// It exists only for the length of the trip (about 1.8 s); nothing of it is left running afterwards.
const VS = "#version 300 es\nout vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(v*2.-1.,0,1);}";
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 O; uniform sampler2D uA,uB; uniform vec2 uC; uniform float uP,uAs,uR;
vec3 soft(sampler2D s,vec2 u,float b){ if(b<.15)return textureLod(s,u,0.).rgb; float l=max(log2(b*2.2),0.); vec3 c=vec3(0); for(int i=0;i<10;i++){ float a=float(i)*2.39996,r=sqrt((float(i)+.5)/10.)*b/1280.; c+=textureLod(s,u+vec2(cos(a),sin(a)*uAs)*r,l).rgb; } return c*.1; }
void main(){
  vec2 q=(v-uC)*vec2(uAs,1.18); float d=length(q)+1e-4, r=uP*(uR+.34)-.02, x=d-r;             // x: distance ahead of the ring
  float env=(x>0.?exp(-x*x*520.):exp(x*3.9))*smoothstep(0.,.05,uP)*(1.-.45*uP)*smoothstep(1.,.86,uP);
  float s=cos(x*46.)*env; vec2 n=q/d/vec2(uAs,1.18);                                             // slope of the water, along the way out
  float a=atan(q.y,q.x), w=x+.012*sin(a*5.+d*9.)+.008*sin(a*11.-d*17.); float m=1.-smoothstep(-.17,.015,w);
  float b=11.*exp(-pow((x+.05)/.12,2.))*smoothstep(0.,.10,uP)*smoothstep(1.,.80,uP)+3.*env; vec2 u=v+n*s*.036;
  vec3 c=m<=0.?soft(uA,u,b):m>=1.?soft(uB,u,b):mix(soft(uA,u,b),soft(uB,u,b),m);
  float l=dot(normalize(vec3(-q/d*s*1.5,1.)),normalize(vec3(.25,.62,.74))); c*=1.+.42*(l-.74)*smoothstep(0.,.2,env); c+=vec3(1.,.97,.9)*.30*pow(max(s*(q.y/d*.75+.35),0.),3.);
  O=vec4(c,1); }`;
export function ripple(canvas, A, B, [cx, cy], ms = 1800) {
  canvas.width = A.width; canvas.height = A.height;
  const g = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" }); if (!g) return null;
  const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const x = g.createShader(k); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); } g.linkProgram(p); g.useProgram(p);
  const U = (n) => g.getUniformLocation(p, n), as = A.width / A.height; g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
  const set = (i, im) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGB8, g.RGB, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.MIRRORED_REPEAT); };
  set(0, A); set(1, B); g.uniform1i(U("uA"), 0); g.uniform1i(U("uB"), 1); g.uniform2f(U("uC"), cx, 1 - cy); g.uniform1f(U("uAs"), as);
  g.uniform1f(U("uR"), Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => Math.hypot((x - cx) * as, (y - cy) * 1.18)))); g.viewport(0, 0, canvas.width, canvas.height);
  const P = U("uP"), draw = (t) => { g.uniform1f(P, t); g.drawArrays(g.TRIANGLES, 0, 3); }; draw(0);
  return { draw, run: () => new Promise((ok) => { let t0 = 0; const f = (t) => { t0 ||= t; const k = Math.min(1, (t - t0) / ms); draw(k < 1 ? .72 * k + .28 * k * k * (3 - 2 * k) : 1); k < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); setTimeout(ok, ms + 1500); }), end: () => g.getExtension("WEBGL_lose_context")?.loseContext() };
}
