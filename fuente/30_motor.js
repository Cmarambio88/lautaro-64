/* ==================== Motor gráfico: WebGL2 con las reglas de Nintendo 64 ====================
   - Imagen de 320x240 con cobertura (MSAA) y color final de 16 bits RGBA 5-5-5-1 con tramado ordenado
   - Texturas de 4 KB como máximo, filtro de 3 puntos, repetición y espejo resueltos en el shader
   - Luz y niebla calculadas por vértice; mezcla de dos texturas; hasta 18 huesos rígidos por modelo */
const ANCHO = 320, ALTO = 240, HUESOS = 18;
/* Un vértice ocupa 32 bytes: posición 3f, uv 2f, color 4b, normal 4b (o desplazamiento), textura 0, textura 1, modo, hueso */
const VB = 32;
const M = { LUZ: 1, DOS: 2, AGUA: 4, BRILLO: 8, CORTE: 16, SINNIEBLA: 32, CARTEL: 64, VIENTO: 128 };
const OJOS = 254, BOCA = 255, CAPAS = 192;

const VS_ESCENA = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
layout(location=0) in vec3 a_pos; layout(location=1) in vec2 a_uv; layout(location=2) in vec4 a_col; layout(location=3) in vec4 a_nor; layout(location=4) in uvec4 a_tex;
uniform mat4 u_vp; uniform vec4 u_h[54]; uniform vec3 u_ojo, u_der, u_arr, u_adelante; uniform vec2 u_niebla; uniform float u_t;
uniform vec3 u_amb, u_dir1, u_col1, u_dir2, u_col2; uniform vec4 u_fuego; uniform ivec2 u_cara; uniform usampler2D u_info;
out vec4 v_col; out vec3 v_luz; out vec2 v_uv; out float v_nie; flat out ivec4 v_capa; flat out ivec4 v_i0; flat out ivec4 v_i1;
void main(){
  int modo=int(a_tex.z), h=int(a_tex.w)*3, c0=int(a_tex.x), decal=0;
  if(c0==254){c0=u_cara.x;decal=1;} else if(c0==255){c0=u_cara.y;decal=1;}
  vec4 p4=vec4(a_pos,1.); vec3 p=vec3(dot(u_h[h],p4),dot(u_h[h+1],p4),dot(u_h[h+2],p4));
  if((modo&64)!=0) p+=(u_der*a_nor.x+vec3(0,1,0)*a_nor.y)*(a_nor.z>.5?8.:2.);
  if((modo&128)!=0){ float a=sin(u_t*1.7+p.x*.9+p.z*.7)*.035+sin(u_t*3.1+p.x*2.1)*.012; float k=max(a_nor.w,0.); p.x+=a*k; p.z+=a*k*.6; }
  v_uv=a_uv; v_luz=vec3(1.); v_col=a_col;
  if((modo&1)!=0){
    vec3 n=normalize(vec3(dot(u_h[h].xyz,a_nor.xyz),dot(u_h[h+1].xyz,a_nor.xyz),dot(u_h[h+2].xyz,a_nor.xyz)));
    v_luz=u_amb+u_col1*max(dot(n,u_dir1),0.)+u_col2*max(dot(n,u_dir2),0.);
    if((modo&8)!=0) v_uv=vec2(dot(n,u_der),-dot(n,u_arr))*.48+.5;
  } else if((modo&192)==0) v_luz+=u_fuego.rgb*max(a_nor.w,0.)*u_fuego.w;
  if((modo&4)!=0) v_uv+=vec2(u_t*.035,u_t*.05);
  gl_Position=u_vp*vec4(p,1.);
  v_nie=(modo&32)!=0?0.:clamp((dot(p-u_ojo,u_adelante)-u_niebla.x)/(u_niebla.y-u_niebla.x),0.,1.);
  v_capa=ivec4(c0,int(a_tex.y),modo,decal);
  v_i0=ivec4(texelFetch(u_info,ivec2(c0,0),0)); v_i1=ivec4(texelFetch(u_info,ivec2(int(a_tex.y),0),0));
}`;
const FS_ESCENA = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
in vec4 v_col; in vec3 v_luz; in vec2 v_uv; in float v_nie; flat in ivec4 v_capa; flat in ivec4 v_i0; flat in ivec4 v_i1;
uniform sampler2DArray u_tex; uniform vec4 u_nieCol, u_tinte; uniform float u_velo, u_t, u_alfa; uniform vec3 u_hora;
out vec4 sal;
int doblar(int i,int s,int m){ if(m==0) return i&(s-1); if(m==1){int j=i&(2*s-1); return j<s?j:2*s-1-j;} return clamp(i,0,s-1); }
/* Filtro de 3 puntos: interpola en el triángulo que contiene la muestra, como el procesador de texturas de la consola */
vec4 tres(int capa,ivec4 inf,vec2 uv){
  vec2 tam=vec2(float(inf.x),float(inf.y)); vec2 dx=dFdx(uv)*tam, dy=dFdy(uv)*tam;
  int lod=0; if(inf.w>0){ float r=max(dot(dx,dx),dot(dy,dy)); lod=clamp(int(floor(.5*log2(max(r,1e-6))+.35)),0,inf.w); }
  ivec2 s=ivec2(inf.x>>lod,inf.y>>lod); vec2 p=uv*vec2(s)-.5; vec2 f=fract(p); ivec2 i=ivec2(floor(p));
  int mx=inf.z&3,my=(inf.z>>2)&3; ivec2 a=ivec2(doblar(i.x,s.x,mx),doblar(i.y,s.y,my)), b=ivec2(doblar(i.x+1,s.x,mx),doblar(i.y+1,s.y,my));
  vec4 c10=texelFetch(u_tex,ivec3(b.x,a.y,capa),lod), c01=texelFetch(u_tex,ivec3(a.x,b.y,capa),lod);
  if(f.x+f.y<1.){ vec4 c00=texelFetch(u_tex,ivec3(a,capa),lod); return c00+f.x*(c10-c00)+f.y*(c01-c00); }
  vec4 c11=texelFetch(u_tex,ivec3(b,capa),lod); return c11+(1.-f.x)*(c01-c11)+(1.-f.y)*(c10-c11);
}
float bayer(vec2 q){ ivec2 p=ivec2(q)&3; int x=p.x^p.y; return (float(((x&1)<<3)|((p.y&1)<<2)|((x&2))|((p.y&2)>>1))+.5)/16.; }
void main(){
  float b=bayer(gl_FragCoord.xy); if(u_velo>0. && b<u_velo) discard;
  int m=v_capa.z; vec4 c=tres(v_capa.x,v_i0,v_uv);
  if((m&2)!=0){ vec4 d=tres(v_capa.y,v_i1,v_uv); c=vec4(mix(c.rgb,d.rgb,v_col.a)*v_col.rgb,1.); }
  else if((m&4)!=0){ vec4 d=tres(v_capa.y,v_i1,v_uv*.61-vec2(u_t*.055,u_t*.02)); c=vec4((c.rgb*.5+d.rgb*.5)*v_col.rgb,v_col.a); }
  else if(v_capa.w==1) c=vec4(mix(v_col.rgb,c.rgb,c.a),1.);
  else { if((m&16)!=0){ if(c.a<.5) discard; c.a=1.; } c*=v_col; }
  c.rgb=min(c.rgb*v_luz,1.); c.rgb=mix(c.rgb,u_tinte.rgb,u_tinte.a); c.rgb=min(mix(c.rgb,u_nieCol.rgb,v_nie)*u_hora,1.); c.a*=u_alfa;
  /* El color se escribe ya en 5 bits por canal, con tramado ordenado de 4x4 */
  sal=vec4(floor(c.rgb*31.+b*.86+.07)/31.,c.a);
}`;
const VS_PLANO = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
/* Deja la imagen en la memoria de 16 bits: 5-5-5-1 */
const FS_MEMORIA = `#version 300 es
precision highp float; precision highp int; uniform sampler2D u_img; out vec4 sal;
float bayer(vec2 q){ ivec2 p=ivec2(q)&3; int x=p.x^p.y; return (float(((x&1)<<3)|((p.y&1)<<2)|((x&2))|((p.y&2)>>1))+.5)/16.; }
void main(){ vec3 c=texelFetch(u_img,ivec2(gl_FragCoord.xy),0).rgb; sal=vec4(floor(c*31.+bayer(gl_FragCoord.xy)*.86+.07)/31.,1.); }`;
/* Salida de video: suaviza bordes según el contraste con los vecinos y, en modo Televisor, mezcla en horizontal */
const FS_VIDEO = `#version 300 es
precision highp float; uniform sampler2D u_img; uniform vec2 u_sal; uniform float u_tv; uniform vec4 u_caja; out vec4 sal;
vec3 px(vec2 p){ return texelFetch(u_img,ivec2(clamp(p,vec2(0.),vec2(319.,239.))),0).rgb; }
vec3 fila(float x,float y){ float i=floor(x-.5),f=fract(x-.5); vec3 a=px(vec2(i-1.,y)),b=px(vec2(i,y)),c=px(vec2(i+1.,y)),d=px(vec2(i+2.,y));
  vec3 l=mix(a,b,.5)*.36+b*.64, r=mix(c,d,.5)*.36+c*.64; return mix(l,r,smoothstep(0.,1.,f)); }
void main(){
  vec2 q=(gl_FragCoord.xy-u_caja.xy)/u_caja.zw; if(q.x<0.||q.y<0.||q.x>=1.||q.y>=1.){sal=vec4(0,0,0,1);return;}
  vec2 p=q*vec2(320.,240.); vec3 c;
  if(u_tv>.5){ float i=floor(p.y-.5),f=fract(p.y-.5); c=mix(fila(p.x,i),fila(p.x,i+1.),smoothstep(.1,.9,f)); c*=1.-.05*(.5+.5*cos(6.2832*p.y)); }
  else { vec2 e=u_caja.zw/vec2(320.,240.), i=floor(p), f=clamp((fract(p)-.5)*e+.5,0.,1.); vec2 s=i-.5+f; vec2 a=floor(s),g=fract(s);
    c=mix(mix(px(a),px(a+vec2(1,0)),g.x),mix(px(a+vec2(0,1)),px(a+vec2(1,1)),g.x),g.y); }
  sal=vec4(c,1.);
}`;

/* ---------- Matrices ---------- */
const v3 = {
  resta: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], suma: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  punto: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  largo: a => Math.hypot(a[0], a[1], a[2]), uni: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const acota = (x, a, b) => x < a ? a : x > b ? b : x;
const mezcla = (a, b, f) => a + (b - a) * f;
const suave = f => { f = acota(f, 0, 1); return f * f * (3 - 2 * f); };
const vuelta = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
function perspectiva(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function multiplica(a, b) { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + f] * b[c * 4 + k]; r[c * 4 + f] = s; } return r; }

/* ---------- Mallas ---------- */
const COL = {};
/* Color "#rrggbb" a [r,g,b] de 0 a 1, multiplicado por k */
function col(c, k = 1) { if (typeof c !== 'string') return k === 1 ? c : c.map((x, i) => i < 3 ? x * k : x); const m = COL[c] || (COL[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)); return k === 1 ? m : m.map(x => x * k); }
class Malla {
  constructor() { this.v = []; this.i = []; this.caras = []; this.pos = [0, 0, 0]; this.giro = 0; this.esc = 1; this.hueso = 0; }
  get n() { return this.v.length; }
  get triangulos() { return this.i.length / 3; }
  /* Coloca lo que sigue en (x,y,z), girado y escalado */
  en(x, y, z, giro = 0, esc = 1) { this.pos = [x, y, z]; this.giro = giro; this.esc = esc; return this; }
  vert(x, y, z, u, v, c, tex, modo, extra = {}) {
    const s = Math.sin(this.giro), k = Math.cos(this.giro), e = this.esc;
    this.v.push({ p: [this.pos[0] + (x * k + z * s) * e, this.pos[1] + y * e, this.pos[2] + (z * k - x * s) * e], u, v, c: [c[0], c[1], c[2], c[3] ?? 1], n: extra.n || [0, 0, 0, extra.w || 0], t0: tex, t1: extra.t1 || 0, m: modo, h: extra.h ?? this.hueso });
    return this.v.length - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  cuad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /* Normales suaves dentro de la pieza que empieza en el vértice v0 / índice i0. Une por posición */
  normales(v0, i0) {
    const suma = new Map(), clave = p => p.map(x => Math.round(x * 2000)).join();
    for (let k = i0; k < this.i.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map(j => this.v[this.i[k + j]].p), n = v3.cruz(v3.resta(b, a), v3.resta(c, a));
      for (const p of [a, b, c]) { const q = clave(p), s = suma.get(q) || [0, 0, 0]; for (let j = 0; j < 3; j++) s[j] += n[j]; suma.set(q, s); }
    }
    for (let k = v0; k < this.v.length; k++) { const w = this.v[k].n[3], n = suma.get(clave(this.v[k].p)); if (n) this.v[k].n = [...v3.uni(n), w]; }
  }
  /* Tubo de anillos {y,x,z,cx,cz,h,c}: brazos, torsos, troncos, cabezas. Se recorre de abajo hacia arriba */
  tubo(lados, anillos, { tex, modo = M.LUZ, ru = 1, rv = 1, desde = 0, arco = Math.PI * 2, tapa0 = false, tapa1 = false, cuadro = 2, dentro = false, forma = null } = {}) {
    const v0 = this.v.length, i0 = this.i.length, cerrado = arco > 6.28, m = lados + 1, y0 = anillos[0].y;
    for (const a of anillos) for (let k = 0; k <= lados; k++) {
      const t = desde + arco * k / lados, s = Math.sin(t), c = Math.cos(t), e = 2 / cuadro, f = q => Math.sign(q) * Math.abs(q) ** e, h = typeof a.h === 'function' ? a.h(s, c) : a.h;
      const g = forma ? forma(s, c, a) : 1, z = c >= 0 ? a.z : (a.zb ?? a.z);
      this.vert((a.cx || 0) + f(s) * a.x * g, a.y, (a.cz || 0) + f(c) * z * g, k / lados * ru, (a.v ?? (a.y - y0) * rv), col(a.c), tex, modo, { h: h ?? this.hueso });
    }
    for (let j = 0; j + 1 < anillos.length; j++) for (let k = 0; k < lados; k++) {
      const a = v0 + j * m + k, b = a + 1, c = b + m, d = a + m, punta1 = anillos[j + 1].x < 1e-4, punta0 = anillos[j].x < 1e-4;
      if (dentro) { if (!punta0) this.tri(a, c, b); if (!punta1) this.tri(a, d, c); } else { if (!punta0) this.tri(a, b, c); if (!punta1) this.tri(a, c, d); }
    }
    this.normales(v0, i0);
    if (cerrado) for (const [si, j, orden] of [[tapa0, 0, 1], [tapa1, anillos.length - 1, 0]]) if (si) {
      const b0 = this.v.length, b1 = this.i.length; for (let k = 0; k < lados; k++) { const o = this.v[v0 + j * m + k]; this.v.push({ ...o, p: [...o.p], n: [0, 0, 0, 0], u: 0.5 + 0.4 * Math.sin(k / lados * 6.283), v: 0.5 + 0.4 * Math.cos(k / lados * 6.283) }); }
      for (let k = 1; k + 1 < lados; k++) orden ? this.tri(b0, b0 + k + 1, b0 + k) : this.tri(b0, b0 + k, b0 + k + 1);
      this.normales(b0, b1);
    }
    return this;
  }
  /* Caja con punta más angosta arriba (k) y colores por cara */
  caja(cx, cy, cz, lx, ly, lz, c, { tex, modo = M.LUZ, h = this.hueso, k = 1, kz = k, rep = 1, abajo = false, gy = 0 } = {}) {
    const x = lx / 2, z = lz / 2, P = [[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z], [-x * k, ly, z * kz], [x * k, ly, z * kz], [x * k, ly, -z * kz], [-x * k, ly, -z * kz]];
    const sg = Math.sin(gy), cg = Math.cos(gy);
    for (const [q, w, t] of [[[0, 1, 5, 4], lx, ly], [[1, 2, 6, 5], lz, ly], [[2, 3, 7, 6], lx, ly], [[3, 0, 4, 7], lz, ly], [[4, 5, 6, 7], lx, lz], ...(abajo ? [[[3, 2, 1, 0], lx, lz]] : [])]) {
      const v0 = this.v.length, i0 = this.i.length;
      q.forEach((j, n) => { const [a, b, d] = P[j]; this.vert(cx + a * cg + d * sg, cy + b, cz + d * cg - a * sg, [0, 1, 1, 0][n] * w * rep, [1, 1, 0, 0][n] * t * rep, col(c), tex, modo, { h }); });
      this.cuad(v0, v0 + 1, v0 + 2, v0 + 3); this.normales(v0, i0);
    }
    return this;
  }
  /* Plano libre de 4 esquinas: abajo-izq, abajo-der, arriba-der, arriba-izq. Dos caras: el motor no descarta reversos en CORTE */
  plano(a, b, c, d, color, tex, modo, { u = [0, 1], v = [1, 0], n = null, w = [0, 0, 0, 0], h = this.hueso } = {}) {
    const v0 = this.v.length, i0 = this.i.length, cc = Array.isArray(color) && Array.isArray(color[0]) ? color : [color, color, color, color].map(x => col(x));
    [a, b, c, d].forEach((p, k) => this.vert(p[0], p[1], p[2], u[k === 1 || k === 2 ? 1 : 0], v[k > 1 ? 1 : 0], cc[k], tex, modo, { h, w: w[k] }));
    this.cuad(v0, v0 + 1, v0 + 2, v0 + 3);
    if (n) for (let k = v0; k < v0 + 4; k++) this.v[k].n = [...n, w[k - v0]]; else this.normales(v0, i0);
    return this;
  }
  /* Cartel que siempre mira a la cámara; (x,y,z) es el centro de la base */
  cartel(x, y, z, ancho, alto, color, tex, { modo = M.CORTE, viento = 0, espejo = false } = {}) {
    const v0 = this.v.length, c = col(color), e = this.esc, g = ancho * e > 3.9 || alto * e > 1.95 ? 4 : 1; espejo = !!espejo;
    for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) this.vert(x, y, z, (a > 0) !== espejo ? 1 : 0, 1 - b, b ? c : c.map((q, i) => i < 3 ? q * 0.72 : q), tex, modo | M.CARTEL | (viento ? M.VIENTO : 0), { n: [a * ancho * e / 4 / g, b * alto * e / 2 / g, g > 1 ? 1 : 0, b * viento] });
    this.cuad(v0, v0 + 1, v0 + 2, v0 + 3);
    return this;
  }
  /* Pinta la luz fija en los vértices, como hacían los escenarios de la época */
  hornear(luz) {
    for (const v of this.v) {
      if (!(v.m & M.LUZ)) { if (v.m & M.CARTEL || v.plana) { const l = luz([0, 1, 0], v.p); v.c = [v.c[0] * l[0], v.c[1] * l[1], v.c[2] * l[2], v.c[3]]; } continue; }
      const l = luz(v.n, v.p); v.c = [v.c[0] * l[0], v.c[1] * l[1], v.c[2] * l[2], v.c[3]]; v.m &= ~M.LUZ; v.n = [0, 0, 0, v.m & M.VIENTO ? v.n[3] : l[3] || 0];
    }
    return this;
  }
  /* Copia más simple para verla de lejos: junta los puntos cercanos del mismo hueso y quita lo que queda plano */
  simple(parte = 0.68, rigor = 0.52) {
    /* Cada hueso tiene su límite: brazos, piernas y cuello nunca se aplastan hasta perder el volumen */
    const caja = new Map(); for (const v of this.v) { const c = caja.get(v.h) || [9, 9, 9, -9, -9, -9]; for (let i = 0; i < 3; i++) { c[i] = Math.min(c[i], v.p[i]); c[i + 3] = Math.max(c[i + 3], v.p[i]); } caja.set(v.h, c); } const limite = new Map([...caja].map(([h, c]) => [h, Math.max(0.024, rigor * [c[3] - c[0], c[4] - c[1], c[5] - c[2]].sort((a, b) => a - b)[0])]));
    /* Primero busca la distancia de unión contando triángulos; recién entonces arma la copia */
    const V = this.v, I = this.i, lim = V.map(v => limite.get(v.h)); let q = null, quedan = I.length, r = 0.024;
    for (; r < 0.2 && quedan > I.length * parte; r += 0.004) {
      const centros = new Map(); quedan = 0; q = V.map((v, j) => { let l = centros.get(v.h); if (!l) centros.set(v.h, l = []); const [x, y, z] = v.p, d = Math.min(r, lim[j]), d2 = d * d; for (const c of l) { const u = c[0] - x, w = c[1] - y, k = c[2] - z; if (u * u + w * w + k * k < d2) return c; } l.push(v.p); return v.p; });
      for (let k = 0; k < I.length; k += 3) if (Malla.vale(q[I[k]], q[I[k + 1]], q[I[k + 2]])) quedan += 3;
    }
    if (!q) return this; const m = new Malla(); m.v = V.map((v, j) => ({ ...v, p: [...q[j]] })); for (let k = 0; k < I.length; k += 3) if (Malla.vale(q[I[k]], q[I[k + 1]], q[I[k + 2]])) m.i.push(I[k], I[k + 1], I[k + 2]);
    return m;
  }
  /* Un triángulo cuenta si conserva superficie */
  static vale(a, b, c) { if (a === b || b === c || a === c) return false; const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2], i = y * w - z * v, j = z * u - x * w, k = x * v - y * u; return i * i + j * j + k * k > 1e-8; }
  bytes() {
    const b = new ArrayBuffer(this.v.length * VB), f = new Float32Array(b), u = new Uint8Array(b), s = new Int8Array(b), q = x => Math.round(acota(x, 0, 1) * 255);
    this.v.forEach((v, k) => {
      const i = k * 8, j = k * VB; f[i] = v.p[0]; f[i + 1] = v.p[1]; f[i + 2] = v.p[2]; f[i + 3] = v.u; f[i + 4] = v.v;
      for (let n = 0; n < 4; n++) { u[j + 20 + n] = q(v.c[n]); s[j + 24 + n] = Math.round(acota(v.n[n] || 0, -1, 1) * 127); }
      u[j + 28] = v.t0; u[j + 29] = v.t1; u[j + 30] = v.m; u[j + 31] = v.h;
    });
    return b;
  }
}

/* ---------- Dispositivo ---------- */
const IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
const gfx = {
  gl: null, tris: 0, dibujos: 0, texturas: [], porNombre: {}, tiempo: 0,
  iniciar(lienzo) {
    const gl = this.gl = lienzo.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    this.lienzo = lienzo;
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('Shader: ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Programa: ' + gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    this.escena = prog(VS_ESCENA, FS_ESCENA); this.memoria = prog(VS_PLANO, FS_MEMORIA); this.video = prog(VS_PLANO, FS_VIDEO);
    const tex2d = (fmt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, ANCHO, ALTO); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return t; };
    const marco = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    this.tImg = tex2d(gl.RGBA8); this.fImg = marco(this.tImg);
    this.t16 = tex2d(gl.RGB5_A1); this.f16 = marco(this.t16);
    const muestras = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.fMs = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fMs);
    for (const [f, a] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, muestras, f, ANCHO, ALTO); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); }
    this.tArr = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tArr); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 4, gl.RGBA8, 64, 64, CAPAS);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.info = new Uint8Array(256 * 4).fill(1); this.tInfo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tInfo); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8UI, 256, 1);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    this.vao0 = gl.createVertexArray();
    this.flujo = this.subir(null, null, 1 << 19); this.copia = new ArrayBuffer(1 << 19); this.idx = gl.createBuffer();
    this.quads = new Uint16Array(6 * 4096 * 3 >> 1); for (let q = 0; q * 6 + 5 < this.quads.length; q++) this.quads.set([0, 1, 2, 0, 2, 3].map(k => q * 4 + k), q * 6);
    gl.bindVertexArray(this.flujo.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.flujo.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.quads, gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.subirTexturas();
    return true;
  },
  subir(datos, indices, reserva = 0) {
    const gl = this.gl, vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, reserva || datos, reserva ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    for (const [n, k, t, norm, o] of [[0, 3, gl.FLOAT, false, 0], [1, 2, gl.FLOAT, false, 12], [2, 4, gl.UNSIGNED_BYTE, true, 20], [3, 4, gl.BYTE, true, 24]]) { gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, k, t, norm, VB, o); }
    gl.enableVertexAttribArray(4); gl.vertexAttribIPointer(4, 4, gl.UNSIGNED_BYTE, VB, 28);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); if (indices) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, vb, ib, n: indices ? indices.length : 0 };
  },
  soltar(o) { if (!o) return; const gl = this.gl; gl.deleteVertexArray(o.vao); gl.deleteBuffer(o.vb); gl.deleteBuffer(o.ib); },
  deMalla(m) { if (m.v.length > 65535) throw new Error('Malla demasiado grande'); return Object.assign(this.subir(m.bytes(), new Uint16Array(m.i)), { malla: m }); },
  subirTexturas() { for (const t of this.texturas) this.subirTextura(t); },
  subirTextura(t) {
    const gl = this.gl; if (!gl) return;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tArr);
    let d = t.datos, w = t.w, h = t.h;
    for (let l = 0; l <= t.mips; l++) {
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, t.capa, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, d);
      if (l < t.mips) { const nw = w >> 1, nh = h >> 1, r = new Uint8Array(nw * nh * 4); for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let c = 0; c < 4; c++) { const i = (y * 2 * w + x * 2) * 4 + c; r[(y * nw + x) * 4 + c] = d[i] + d[i + 4] + d[i + w * 4] + d[i + w * 4 + 4] >> 2; } d = r; w = nw; h = nh; }
    }
    this.info.set([t.w, t.h, t.rx | t.ry << 2, t.mips], t.capa * 4);
    gl.bindTexture(gl.TEXTURE_2D, this.tInfo); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, this.info);
  },
  /* Empieza el cuadro: cámara y ambiente */
  hora: [1, 1, 1],
  empezar(cam, amb, t) {
    const gl = this.gl, u = this.escena.u;
    this.tris = this.dibujos = this.trisUI = 0; this.tiempo = t; this.cam = cam;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fMs); gl.viewport(0, 0, ANCHO, ALTO);
    gl.depthMask(true); gl.clearColor(...amb.niebla, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.escena.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tArr); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tInfo); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.u_tex, 0); gl.uniform1i(u.u_info, 1);
    gl.uniformMatrix4fv(u.u_vp, false, cam.vp); gl.uniform3fv(u.u_ojo, cam.ojo); gl.uniform3fv(u.u_der, cam.der); gl.uniform3fv(u.u_arr, cam.arr); gl.uniform3fv(u.u_adelante, cam.ade);
    gl.uniform2f(u.u_niebla, amb.nieblaDe, amb.nieblaA); gl.uniform4f(u.u_nieCol, ...amb.niebla, 1); gl.uniform1f(u.u_t, t);
    gl.uniform3fv(u.u_amb, amb.ambiente); gl.uniform3fv(u.u_dir1, amb.sol); gl.uniform3fv(u.u_col1, amb.solCol); gl.uniform3fv(u.u_dir2, [0, 1, 0]); gl.uniform3fv(u.u_col2, [0, 0, 0]);
    gl.uniform4f(u.u_fuego, 1, 0.5, 0.18, 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 5.3)); gl.uniform4f(u.u_tinte, 0, 0, 0, 0); gl.uniform1f(u.u_velo, 0); gl.uniform1f(u.u_alfa, 1); gl.uniform3fv(u.u_hora, this.hora); gl.uniform2i(u.u_cara, 0, 0);
    gl.uniform4fv(u.u_h, IDENT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  },
  luz2(dir, c) { const gl = this.gl, u = this.escena.u; gl.uniform3fv(u.u_dir2, dir); gl.uniform3fv(u.u_col2, c); },
  /* Dibuja una malla con sus huesos. op: velo (transparencia por tramado), tinte [r,g,b,a], cara [ojos, boca] */
  modelo(o, huesos = IDENT, { velo = 0, tinte = null, cara = null, dosCaras = false } = {}) {
    const gl = this.gl, u = this.escena.u;
    gl.uniform4fv(u.u_h, huesos); gl.uniform1f(u.u_velo, velo); if (tinte) gl.uniform4fv(u.u_tinte, tinte); if (cara) gl.uniform2i(u.u_cara, cara[0], cara[1]);
    if (dosCaras) gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(o.vao); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0); this.tris += o.n / 3; this.dibujos++;
    if (dosCaras) gl.enable(gl.CULL_FACE);
    if (tinte) gl.uniform4f(u.u_tinte, 0, 0, 0, 0); if (velo) gl.uniform1f(u.u_velo, 0);
  },
  /* Dibuja tramos de una malla fija reuniendo sus índices en una sola llamada */
  tramos(o, lista, velo = 0, base = IDENT) {
    const gl = this.gl, u = this.escena.u; let n = 0; for (const t of lista) n += t[1];
    if (!n) return;
    if (!this.buf || this.buf.length < n) this.buf = new Uint16Array(n * 2);
    let k = 0; for (const [a, c] of lista) { this.buf.set(o.indices.subarray(a, a + c), k); k += c; }
    gl.uniform4fv(u.u_h, base); gl.uniform1f(u.u_velo, velo);
    gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.buf.subarray(0, n), gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); this.tris += n / 3; this.dibujos++;
    if (velo) gl.uniform1f(u.u_velo, 0);
  },
  /* Lote de cuadriláteros sueltos: sombras, marcas, humo e interfaz */
  lote: { n: 0 },
  abrirLote() { this.lote.n = 0; this.lf = this.lf || new Float32Array(this.copia); this.lu = this.lu || new Uint8Array(this.copia); this.ls = this.ls || new Int8Array(this.copia); },
  punto(x, y, z, u, v, r, g, b, a, tex, modo, nx = 0, ny = 0) {
    const k = this.lote.n++, i = k * 8, j = k * VB, f = this.lf, q = this.lu, s = this.ls;
    f[i] = x; f[i + 1] = y; f[i + 2] = z; f[i + 3] = u; f[i + 4] = v; q[j + 20] = r > 1 ? 255 : r * 255; q[j + 21] = g > 1 ? 255 : g * 255; q[j + 22] = b > 1 ? 255 : b * 255; q[j + 23] = a * 255;
    s[j + 24] = nx * 127; s[j + 25] = ny * 127; s[j + 26] = 0; s[j + 27] = 0; q[j + 28] = tex; q[j + 29] = 0; q[j + 30] = modo; q[j + 31] = 0;
  },
  cerrarLote({ profundidad = true, calco = false, ui = false } = {}) {
    const n = this.lote.n; if (!n) return;
    const gl = this.gl, u = this.escena.u;
    if (n * VB > this.copia.byteLength) throw new Error('Lote demasiado grande');
    gl.uniform4fv(u.u_h, IDENT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    if (!profundidad) gl.disable(gl.DEPTH_TEST);
    if (calco) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4); }
    gl.bindVertexArray(this.flujo.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.flujo.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lu.subarray(0, n * VB));
    gl.drawElements(gl.TRIANGLES, n / 4 * 6, gl.UNSIGNED_SHORT, 0); this.tris += n / 2; this.dibujos++; if (ui) this.trisUI += n / 2;
    if (calco) gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE); this.lote.n = 0;
  },
  /* Pasa a coordenadas de pantalla de 320x240 para la interfaz */
  plano2d() {
    const gl = this.gl, u = this.escena.u;
    gl.uniformMatrix4fv(u.u_vp, false, [2 / ANCHO, 0, 0, 0, 0, -2 / ALTO, 0, 0, 0, 0, -0.01, 0, -1, 1, 0, 1]);
    gl.uniform3f(u.u_der, 1, 0, 0); gl.uniform3f(u.u_hora, 1, 1, 1);
  },
  terminar(tv) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fMs); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fImg); gl.blitFramebuffer(0, 0, ANCHO, ALTO, 0, 0, ANCHO, ALTO, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.vao0); gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.f16); gl.useProgram(this.memoria.p); gl.bindTexture(gl.TEXTURE_2D, this.tImg); gl.uniform1i(this.memoria.u.u_img, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); const c = this.lienzo; gl.viewport(0, 0, c.width, c.height); gl.useProgram(this.video.p); gl.bindTexture(gl.TEXTURE_2D, this.t16); gl.uniform1i(this.video.u.u_img, 0);
    const e = Math.min(c.width / ANCHO, c.height / ALTO), w = Math.round(ANCHO * e), h = Math.round(ALTO * e);
    gl.uniform4f(this.video.u.u_caja, Math.floor((c.width - w) / 2), Math.floor((c.height - h) / 2), w, h); gl.uniform1f(this.video.u.u_tv, tv ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  },
  /* Lee la memoria de 16 bits (para las pruebas) */
  leer() { const gl = this.gl, d = new Uint8Array(ANCHO * ALTO * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, this.f16); gl.readPixels(0, 0, ANCHO, ALTO, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; }
};
