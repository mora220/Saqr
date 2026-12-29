// صقر ثلاثي الأبعاد: عرض حي + صور ثابتة سريعة للشبكات. window.F3
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, BufferAttribute, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, Color, Vector3, Vector2, DirectionalLight, HemisphereLight,
  SphereGeometry, TorusGeometry, CylinderGeometry, ConeGeometry, BoxGeometry, PlaneGeometry, LatheGeometry, TubeGeometry, ExtrudeGeometry, CircleGeometry, Shape, CatmullRomCurve3, CanvasTexture, SRGBColorSpace, RepeatWrapping, PMREMGenerator,
  PCFShadowMap, NeutralToneMapping, DoubleSide, BackSide, MathUtils } from "three";
import META from "./falcon.json";

const GEO = {}, C = h => new Color(h), clamp = MathUtils.clamp, lerp = MathUtils.lerp, PI = Math.PI;
const mix = (a, b, t) => C(a).lerp(C(b), t);
function loadGeo(buf) {
  for (const [k, m] of Object.entries(META)) {
    const g = new BufferGeometry(), q = new Uint16Array(buf, m.o, m.v * 4), n = new Int8Array(buf, m.o + m.v * 8, m.v * 4), ix = new Uint16Array(buf, m.o + m.v * 12, m.t * 3);
    const P = new Float32Array(m.v * 3), N = new Float32Array(m.v * 3), A = new Float32Array(m.v);
    for (let i = 0; i < m.v; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = q[i * 4 + j] / 65535 * m.s + m.min[j]; N[i * 3 + j] = n[i * 4 + j] / 127; } A[i] = q[i * 4 + 3] / 65535; }
    g.setAttribute("position", new BufferAttribute(P, 3)); g.setAttribute("normal", new BufferAttribute(N, 3)); g.setAttribute("ao", new BufferAttribute(A, 1)); g.setIndex(new BufferAttribute(new Uint16Array(ix), 1)); g.computeBoundingSphere(); GEO[k] = g;
  }
}
/* ---------- feathers: one physical material, colour zones painted by formulas in rest space (crisp at any size) ---------- */
const ZONES = {
  body: `
    float x=abs(vP.x), fr=smoothstep(.02,.16,vP.z);
    float chest=1.-smoothstep(.92,1.05,length(vec2(vP.x/(.27+.12*smoothstep(.3,.9,vP.y)),(vP.y-.58)/.47)));
    float cheek=1.-smoothstep(.92,1.04,length(vec2(vP.x/.60,(vP.y-1.075)/.215)));
    float nose=1.-smoothstep(.8,1.05,length(vec2(vP.x/.12,(vP.y-1.30)/.085)));
    float cr=max(chest,max(cheek,nose*.9))*fr;
    float my=clamp((1.27-vP.y)/.36,0.,1.); float mx=x-.315-.085*my-.05*my*my; float mal=(1.-smoothstep(.80,1.06,abs(mx)/(.088*(1.-my*.72))))*smoothstep(1.32,1.24,vP.y)*smoothstep(.90,.93,vP.y)*fr;
    float side=smoothstep(.475,.52,x)*smoothstep(1.02,1.10,vP.y)*fr; cr*=1.-side*.85;
    float hood=smoothstep(1.16,1.26,vP.y);
    vec2 g=vec2(vP.x/.150,vP.y/.098); float r=floor(g.y); g.x+=mod(r,2.)*.5; vec2 f=fract(g)-.5; float dart=1.-smoothstep(.085,.13,abs(f.y+.10-abs(f.x)*.9)+max(0.,abs(f.x)-.20)*2.);
    dart*=chest*fr*smoothstep(.86,.76,vP.y)*smoothstep(.16,.24,vP.y);
    col=mix(col,uDark,hood*.30*(1.-smoothstep(1.5,1.7,vP.y)*.4)); col=mix(col,uCream,cr); col=mix(col,uDark,mal); col=mix(col,uDark,dart*.72);
    col=mix(col,vec3(1.,.42,.45),.38*uBlush*(1.-smoothstep(.2,1.,length(vec2((x-.215)/.085,(vP.y-1.06)/.055))))*fr);`,
  chick: `
    float x=abs(vP.x), fr=smoothstep(.02,.20,vP.z);
    float face=1.-smoothstep(.90,1.08,length(vec2((x-.20)/.36,(vP.y-1.04)/.30))); float chest=1.-smoothstep(.85,1.1,length(vec2(vP.x/.34,(vP.y-.50)/.34)));
    col=mix(col,uLight,.35); col=mix(col,uCream,max(face,chest)*fr);
    col=mix(col,vec3(1.,.40,.44),.42*uBlush*(1.-smoothstep(.2,1.,length(vec2((x-.40)/.115,(vP.y-.90)/.07))))*fr);`,
  wing: `
    float t=clamp(-vP.y/.8,0.,1.); col=mix(col,uDark,.16+.74*smoothstep(.52,.92,t)); float e=smoothstep(.035,.0,abs(vP.y+.33+.10*cos(vP.z*9.)))*.55; col=mix(col,uLight,e);
    float e2=smoothstep(.03,.0,abs(vP.y+.14+.07*cos(vP.z*11.+.6)))*.45; col=mix(col,uLight,e2);`,
  tail: `float b=smoothstep(.018,.0,abs(vP.z+.66)-.035); col=mix(uDark,uCream,b*.8);`,
  stub: `col=mix(col,uDark,.12*smoothstep(-.1,-.35,vP.y));`,
  beak: `col=mix(uMain,uDark,smoothstep(.105,.165,vP.z+.35*(.05-vP.y))); vec2 n=vec2(abs(vP.x)-.072,vP.y-.075); col=mix(col,uDark,(1.-smoothstep(.013,.021,length(n)))*step(.05,vP.z));`,
  flat: ``
};
const SKIN = { "": ``, ice: `float f=fract(sin(dot(floor(vP*26.),vec3(12.9,78.2,37.7)))*43758.5); col=mix(col,vec3(.93,.985,1.),smoothstep(.2,1.5,vP.y)*.6); emi+=vec3(.55,.85,1.)*step(.972,f)*.9;`,
  galaxy: `float s1=sin(vP.x*4.+vP.y*3.+sin(vP.z*5.)*1.4)*.5+.5; vec3 g1=mix(vec3(.028,.012,.13),vec3(.20,.035,.42),s1); col=mix(g1,vec3(.62,.09,.50),smoothstep(.72,1.,sin(vP.y*4.-vP.x*5.)*.5+.5)*.6); vec3 cl=floor(vP*30.); float f=fract(sin(dot(cl,vec3(12.9,78.2,37.7)))*43758.5); float ds=length(fract(vP*30.)-.5); emi+=vec3(1.,.95,.8)*step(.93,f)*smoothstep(.34,.1,ds)*1.6;`,
  rainbow: `float h=fract(.96-(vP.y+uOff)*.46); col=pow(clamp(abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.),vec3(1.25))*.80+.10;` };
function feather(zone, pal, skin = "", o = {}) {
  const M = new MeshPhysicalMaterial({ roughness: o.rough ?? .62, metalness: o.metal ?? 0, sheen: o.sheen ?? .5, sheenRoughness: .5, sheenColor: C(pal.light), clearcoat: o.coat ?? 0, clearcoatRoughness: .35, envMapIntensity: o.env ?? 1 });
  const u = { uMain: { value: C(pal.main) }, uDark: { value: C(pal.dark) }, uLight: { value: C(pal.light) }, uCream: { value: C(pal.cream) }, uBlush: { value: pal.blush ?? 1 }, uHat: o.hat || { value: 9 }, uOff: { value: o.off || 0 }, uHead: o.head || { value: new Vector3() }, uNeck: { value: o.neck ?? 99 } };
  M.userData.u = u;
  M.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute float ao; varying float vAO; varying vec3 vP; uniform float uHat,uNeck; uniform vec3 uHead;
      mat3 rotH(vec3 a,float w){ a*=w; float cx=cos(a.x),sx=sin(a.x),cy=cos(a.y),sy=sin(a.y),cz=cos(a.z),sz=sin(a.z);
        return mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx)*mat3(cz,sz,0.,-sz,cz,0.,0.,0.,1.); }`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
      vP=position; vAO=ao; float hw=smoothstep(uNeck-.16,uNeck+.12,position.y); mat3 hr=rotH(uHead,hw); objectNormal=hr*objectNormal;`)
      .replace("#include <begin_vertex>", `vec3 transformed=position; if(transformed.y>uHat) transformed.y=uHat+(transformed.y-uHat)*.06; if(hw>0.) transformed=hr*(transformed-vec3(0.,uNeck,0.))+vec3(0.,uNeck,0.);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying float vAO; varying vec3 vP; uniform vec3 uMain,uDark,uLight,uCream; uniform float uBlush,uOff;`)
      .replace("#include <color_fragment>", `vec3 col=uMain; vec3 emi=vec3(0.); ${skin && zone !== "beak" && zone !== "flat" ? "{" + SKIN[skin] + "}" : ""} ${ZONES[zone]} diffuseColor.rgb=col*mix(vec3(.50,.42,.50),vec3(1.),vAO);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      totalEmissiveRadiance+=emi*(1.-step(.99,0.));`); };
  M.customProgramCacheKey = () => zone + "|" + skin; return M;
}
const std = (c, o = {}) => new MeshStandardMaterial({ color: c, roughness: .6, ...o });
const gold = () => std("#ffc233", { metalness: .55, roughness: .22, envMapIntensity: 1.6, emissive: "#8a4c00", emissiveIntensity: .35 });
const mesh = (g, m, p, r, s) => { const x = new Mesh(g, m); if (p) x.position.set(...p); if (r) x.rotation.set(...r); if (s) Array.isArray(s) ? x.scale.set(...s) : x.scale.setScalar(s); return x; };
const grp = (...a) => { const g = new Group(); g.add(...a); return g; };
/* ---------- textures drawn in code ---------- */
const TX = {}, W = typeof document === "undefined", canv = (w, h) => { if (W) return new OffscreenCanvas(w, h); const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
function tex(k, w, h, fn, rep) { if (TX[k]) return TX[k]; const c = canv(w, h); fn(c.getContext("2d"), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...rep); } return TX[k] = t; }
const sadu = (g, w, h) => { const r = h / 16, R = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x * r, y * r, a * r, b * r); }; R("#a3162b", 0, 0, w / r, 16);
  R("#14121c", 0, 0, w / r, 2); R("#14121c", 0, 14, w / r, 2); R("#fff4dc", 0, 2, w / r, 1); R("#fff4dc", 0, 13, w / r, 1);
  for (let x = 0; x < w / r; x += 12) { for (let i = 0; i < 5; i++) { R("#fff4dc", x + 1 + i, 7.5 - i, 10 - 2 * i, 1 + 2 * i); } for (let i = 0; i < 3; i++) R("#14121c", x + 3 + i, 7.5 - i, 6 - 2 * i, 1 + 2 * i); R("#f7a81b", x + 5.5, 7.5, 1, 1); R("#f7a81b", x - .5, 4, 1, 2); R("#f7a81b", x - .5, 10, 1, 2); } };
const shemaghTex = (g, w) => { g.fillStyle = "#fbfaf7"; g.fillRect(0, 0, w, w); g.fillStyle = "#c4182c"; const n = 8, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) { g.save(); g.translate((i + .5) * s, (j + .5) * s); g.beginPath(); for (let k = 0; k < 4; k++) { g.rotate(PI / 2); g.rect(-s * .5, -s * .12, s, s * .24); } g.fill(); g.fillRect(-s * .3, -s * .3, s * .6, s * .6); g.restore(); } };
/* ---------- accessories (authored on the adult's head) ---------- */
const HC = [0, 1.32, .02], HR = [.565, .44, .55];
const dome = (k, th, m, dy = 0) => mesh(new SphereGeometry(1, 48, 24, 0, PI * 2, 0, th), m, [HC[0], HC[1] + dy, HC[2]], null, [HR[0] * k, HR[1] * k, HR[2] * k]);
const ringAt = (y, tube, m, k = 1.02, sy = 1) => { const f = Math.sqrt(Math.max(0, 1 - ((y - HC[1]) / HR[1]) ** 2)); const t = mesh(new TorusGeometry(1, tube, 12, 64), m, [0, y, HC[2]], [PI / 2, 0, 0], [HR[0] * f * k, HR[2] * f * k, sy]); return t; };
const shapeStar = (R, r, n = 5) => { const s = new Shape(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n + PI / 2, q = i % 2 ? r : R; s[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
const ext = (s, d, b = .012) => new ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 20 });
const tube = (pts, r, m, seg = 32) => new Mesh(new TubeGeometry(new CatmullRomCurve3(pts.map(p => new Vector3(...p))), seg, r, 10), m);
const EYE = { x: .245, y: 1.31, z: .435 };
const ACC = {
  cap: () => { const m = std("#ef3e4a", { roughness: .75 }), s = new Shape(); s.absellipse(0, 0, .40, .36, 0, PI, false); const b = mesh(ext(s, .012, .014), std("#c92634", { roughness: .7 }), [0, 1.575, .37], [PI / 2 - .16, 0, 0]);
    return { g: grp(dome(1.075, 1.10, m, .045), b, mesh(new SphereGeometry(.045, 16, 12), std("#fff"), [0, 1.855, .02], null, [1, .6, 1]), mesh(ext(shapeStar(.10, .045), .012, .008), std("#fff"), [0, 1.70, .44], [-.80, 0, 0])), hat: 1.72 }; },
  grad: () => { const m = std("#241c38", { roughness: .7 }), t = std("#ffc233", { roughness: .5 }); const b = mesh(new BoxGeometry(.98, .035, .98), m, [0, 1.85, 0], [0, PI / 4, 0]);
    return { g: grp(dome(1.075, 1.05, m, .03), b, mesh(new SphereGeometry(.032, 12, 8), t, [0, 1.915, 0]), tube([[0, 1.912, 0], [.3, 1.915, .14], [.52, 1.90, .24], [.565, 1.80, .265], [.57, 1.66, .27]], .012, t), mesh(new CylinderGeometry(.03, .052, .17, 14), t, [.57, 1.585, .27])), hat: 1.72 }; },
  headband: () => { const m = std("#ef3e4a", { roughness: .8 }); return { g: grp(ringAt(1.60, .055, m, 1.03, 1.7), mesh(ext(shapeStar(.09, .04), .02, .006), std("#fff"), [0, 1.615, .505], [-.45, 0, 0]), mesh(new BoxGeometry(.09, .34, .03), m, [.10, 1.44, -.55], [.35, 0, .35]), mesh(new BoxGeometry(.09, .30, .03), m, [-.06, 1.45, -.55], [.35, 0, -.25])) }; },
  shemagh: () => { const t = tex("shm", 512, 512, shemaghTex, [9, 5]), m = std("#fff", { map: t, side: DoubleSide, roughness: .85 }); const nu = 72, nv = 26, P = [], U = [], I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, u = i / nu, open = lerp(0, 1.02, clamp((v - .35) / .17, 0, 1)), a = open + (PI * 2 - open * 2) * u, front = Math.cos(a); let x, y, z;
      if (v < .45) { const th = v / .45 * 1.30; x = Math.sin(a) * Math.sin(th) * HR[0] * 1.13; z = Math.cos(a) * Math.sin(th) * HR[2] * 1.12 + HC[2]; y = HC[1] + Math.cos(th) * HR[1] * 1.10; }
      else { const d = (v - .45) / .55, L = lerp(.62, .92, clamp(-front * .5 + .5, 0, 1)), fold = Math.sin(a * 9) * .022 * d, w = 1.105 + .30 * d * d + .06 * d + fold; x = Math.sin(a) * HR[0] * w; z = Math.cos(a) * HR[2] * w + HC[2] - .05 * d; y = HC[1] + Math.cos(1.30) * HR[1] * 1.10 - d * L; }
      P.push(x, y, z); U.push(u, v); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(P), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals();
    const k = std("#15131c", { roughness: .55 }); return { g: grp(new Mesh(g, m), ringAt(1.655, .062, k, 1.19, 1.0), ringAt(1.70, .068, k, 1.24, 1.0)), hat: 1.70 }; },
  party: () => { const t = tex("party", 256, 256, (g, w) => { g.fillStyle = "#7a4dff"; g.fillRect(0, 0, w, w); g.fillStyle = "#ffd02e"; for (let i = -2; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 48); g.lineTo(w, i * 48 + 48); g.lineTo(w, i * 48 + 72); g.lineTo(0, i * 48 + 24); g.fill(); } }); return { g: grp(mesh(new ConeGeometry(.27, .56, 40, 1), std("#fff", { map: t, roughness: .5 }), [.05, 2.0, 0], [0, 0, -.12]), mesh(new SphereGeometry(.075, 16, 12), std("#ff5a7a", { roughness: 1 }), [.085, 2.29, 0])), hat: 1.74 }; },
  chef: () => { const m = std("#ffffff", { roughness: .9 }), b = [mesh(new CylinderGeometry(.40, .385, .26, 40), m, [0, 1.79, .0]), mesh(new SphereGeometry(.30, 24, 18), m, [0, 2.06, 0], null, [1, .75, 1])]; for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; b.push(mesh(new SphereGeometry(.20, 20, 14), m, [Math.sin(a) * .27, 2.0, Math.cos(a) * .27], null, [1, .85, 1])); } return { g: grp(...b), hat: 1.70 }; },
  pilot: () => { const l = std("#7a4320", { roughness: .55 }), d = std("#3c2212"), g = std("#9fe3ff", { roughness: .08, metalness: .3 }); const E = s => grp(mesh(new TorusGeometry(.135, .035, 12, 32), gold(), [s * .165, 1.64, .50], [-.55, s * .28, 0]), mesh(new SphereGeometry(.132, 24, 12, 0, PI * 2, 0, .9), g, [s * .163, 1.60, .455], [PI / 2 - .55, 0, -s * .28], [1.2, .55, 1.2]));
    return { g: grp(dome(1.075, 1.15, l, .03), ringAt(1.60, .03, d, 1.06, 2.2), E(1), E(-1), mesh(new SphereGeometry(.15, 20, 14), l, [.55, 1.28, -.02], null, [.45, 1.3, 1]), mesh(new SphereGeometry(.15, 20, 14), l, [-.55, 1.28, -.02], null, [.45, 1.3, 1])), hat: 1.74 }; },
  wizard: () => { const t = tex("wiz", 256, 256, (g, w) => { g.fillStyle = "#3a2a9c"; g.fillRect(0, 0, w, w); g.fillStyle = "#ffd84d"; for (let i = 0; i < 14; i++) { const x = (i * 97) % w, y = (i * 61 + 20) % w, r = 6 + i % 3 * 4; g.save(); g.translate(x, y); g.beginPath(); for (let k = 0; k < 10; k++) { g.rotate(PI / 5); g.lineTo(0, k % 2 ? r * .45 : r); } g.fill(); g.restore(); } }, [2, 1]);
    const m = std("#fff", { map: t, roughness: .8 }), pts = []; for (let i = 0; i <= 20; i++) { const v = i / 20; pts.push(new Vector2(lerp(.40, .012, Math.pow(v, .82)), v * .74)); } const G = new LatheGeometry(pts, 40), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .74; p.setX(i, p.getX(i) + y * y * .17); p.setZ(i, p.getZ(i) - y * y * .10); } G.computeVertexNormals();
    return { g: grp(mesh(G, m, [0, 1.655, 0]), mesh(new CylinderGeometry(.66, .68, .035, 48), std("#33258a", { roughness: .8 }), [0, 1.65, .02]), mesh(new TorusGeometry(.395, .035, 10, 40), std("#ffc233"), [0, 1.69, 0], [PI / 2, 0, 0], [1, 1, 1.6])), hat: 1.68 }; },
  astro: () => ({ g: grp(mesh(new SphereGeometry(.80, 48, 32), new MeshPhysicalMaterial({ color: "#dff4ff", roughness: .03, metalness: 0, transparent: true, opacity: .20, envMapIntensity: 3, clearcoat: 1, depthWrite: false }), [0, 1.40, .03]), mesh(new TorusGeometry(.60, .075, 14, 56), std("#f4f6fb", { roughness: .35 }), [0, .88, .02], [PI / 2, 0, 0]), mesh(new TorusGeometry(.60, .03, 10, 56), std("#ff7a2f"), [0, .97, .02], [PI / 2, 0, 0])) }),
  antenna: () => { const k = std("#241c38"), b = std("#37d67a", { emissive: "#1a9c50", emissiveIntensity: .7, roughness: .3 }); const S = s => { const p = []; for (let i = 0; i <= 60; i++) { const v = i / 60; p.push([s * (.20 + .14 * v) + Math.cos(v * 40) * .03, 1.76 + v * .38, Math.sin(v * 40) * .03]); } return grp(tube(p, .012, k, 160), mesh(new SphereGeometry(.085, 20, 14), b, [s * .35, 2.2, 0])); }; return { g: grp(ringBand(k), S(1), S(-1)), hat: 1.80 }; },
  flower: () => { const m = std("#ff6fb0", { roughness: .7 }), a = []; for (let i = 0; i < 6; i++) { const t = i / 6 * PI * 2; a.push(mesh(new SphereGeometry(.085, 18, 12), m, [Math.cos(t) * .10, Math.sin(t) * .10, 0], [0, 0, t], [1.1, .72, .42])); } a.push(mesh(new SphereGeometry(.065, 18, 12), std("#ffd02e"), [0, 0, .03], null, [1, 1, .7])); const g = grp(...a); g.position.set(.40, 1.66, .30); g.rotation.set(-.55, .75, 0); g.scale.setScalar(1.25); return { g }; },
  headphones: () => { const w = std("#ffffff", { roughness: .35 }), c = std("#13b5a6", { roughness: .35 }), a = new TorusGeometry(1, .06, 14, 56, PI); const S = s => grp(mesh(new CylinderGeometry(.19, .19, .12, 36), c, [s * .60, 1.32, .02], [0, 0, PI / 2]), mesh(new TorusGeometry(.15, .05, 12, 36), std("#2b2440"), [s * .555, 1.32, .02], [0, PI / 2, 0]), mesh(new CylinderGeometry(.10, .10, .13, 30), w, [s * .61, 1.32, .02], [0, 0, PI / 2])); return { g: grp(mesh(a, w, [0, 1.33, .02], null, [.62, .51, 1]), S(1), S(-1)), hat: 1.79 }; },
  glasses: () => ({ g: specs("#2b2440", new MeshPhysicalMaterial({ color: "#fff", transparent: true, opacity: .12, roughness: .05, envMapIntensity: 2, depthWrite: false })) }),
  sun: () => ({ g: specs("#15131c", new MeshPhysicalMaterial({ color: "#1b1430", roughness: .08, metalness: .2, transparent: true, opacity: .93, envMapIntensity: 1.8, clearcoat: 1 })) }),
  hero: () => { const m = std("#ef3e4a", { roughness: .55, side: DoubleSide }); const R = s => mesh(new TorusGeometry(.205, .062, 12, 40), m, [s * .262, 1.345, .515], [0, s * .36, s * -.25], [1.12, .98, .55]); return { g: grp(R(1), R(-1), ringAt(1.36, .055, m, 1.0, 1.6), mesh(new SphereGeometry(.08, 16, 12), m, [0, 1.36, .565], null, [1.4, 1, .5]), mesh(new BoxGeometry(.08, .34, .025), m, [.10, 1.2, -.60], [.3, 0, .4]), mesh(new BoxGeometry(.08, .30, .025), m, [-.05, 1.2, -.60], [.3, 0, -.3])) }; },
  bow: () => { const g = ribbon("#ff4f93", .30); g.position.set(-.30, 1.76, .26); g.rotation.set(-.35, -.35, .35); return { g }; },
  bowtie: () => { const g = ribbon("#3a5bff", .25); g.position.set(0, .905, .535); g.rotation.x = -.12; return { g }; },
  scarf: () => { const t = tex("sadu3", 1024, 128, sadu, [4, 1]); t.offset.y = .5; const m = std("#fff", { map: t, roughness: .95 }), a = mesh(new TorusGeometry(.44, .115, 16, 64), m, [0, .925, .03], [PI / 2 + .06, 0, 0], [1.10, 1, .92]); const t2 = tex("sadu2", 128, 512, (g, w, h) => { g.save(); g.translate(w, 0); g.rotate(PI / 2); sadu(g, h, w); g.restore(); }); const b = mesh(new BoxGeometry(.20, .46, .05), std("#fff", { map: t2, roughness: .95 }), [.22, .66, .53], [-.10, .25, .10]); return { g: grp(a, b, mesh(new SphereGeometry(.10, 16, 12), std("#a3162b", { roughness: .95 }), [.20, .88, .53], null, [1.1, .8, .8])) }; },
  medal: () => { const r = std("#e2342f"), G = gold(); return { g: grp(tube([[-.33, 1.0, .40], [-.18, .84, .55], [0, .70, .585]], .032, r), tube([[.33, 1.0, .40], [.18, .84, .55], [0, .70, .585]], .032, r), mesh(new CylinderGeometry(.145, .145, .045, 40), G, [0, .60, .575], [PI / 2 - .06, 0, 0]), mesh(ext(shapeStar(.085, .038), .012, .006), std("#fff3c0", { metalness: .7, roughness: .3 }), [0, .60, .60], [-.06, 0, 0])) }; },
  star: () => ({ g: grp(mesh(ext(shapeStar(.15, .068), .035, .018), gold(), [.21, .80, .50], [-.15, .32, .15])) }),
  crown: () => { const s = new Shape(), n = 5, R = .335, W = 2 * PI * R, h = .30; s.moveTo(0, 0); s.lineTo(W, 0); for (let i = n; i > 0; i--) { s.lineTo((i) / n * W, .15); s.lineTo((i - .5) / n * W, h); } s.lineTo(0, .15); s.closePath(); const G = new ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 1, steps: 1 }); const sub = split(split(split(G))), p = sub.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / W * PI * 2 + PI / n, r = R + p.getZ(i) + p.getY(i) * .16; p.setXYZ(i, Math.sin(a) * r, p.getY(i), Math.cos(a) * r); } sub.computeVertexNormals();
    const a = [mesh(sub, gold()), mesh(new TorusGeometry(R + .02, .028, 10, 48), gold(), [0, .02, 0], [PI / 2, 0, 0])], J = ["#e2342f", "#1fb879", "#2d7bff"]; for (let i = 0; i < n; i++) { const t = i / n * PI * 2; a.push(mesh(new SphereGeometry(.036, 16, 12), std(J[i % 3], { roughness: .1, metalness: .2 }), [Math.sin(t) * (R + .045), .085, Math.cos(t) * (R + .045)]), mesh(new SphereGeometry(.030, 14, 10), gold(), [Math.sin(t) * (R + .075), h + .02, Math.cos(t) * (R + .075)])); } const g = grp(...a); g.position.set(0, 1.665, .02); g.rotation.x = -.04; return { g, hat: 1.70 }; }
};
const ringBand = m => ringAt(1.66, .03, m, 1.05, 1.4);
function split(g) { const p = g.attributes.position, o = []; const v = i => [p.getX(i), p.getY(i), p.getZ(i)], md = (a, b) => a.map((x, i) => (x + b[i]) / 2); for (let i = 0; i < p.count; i += 3) { const a = v(i), b = v(i + 1), c = v(i + 2), ab = md(a, b), bc = md(b, c), ca = md(c, a); o.push(...a, ...ab, ...ca, ...ab, ...b, ...bc, ...ca, ...bc, ...c, ...ab, ...bc, ...ca); } const n = new BufferGeometry(); n.setAttribute("position", new BufferAttribute(new Float32Array(o), 3)); n.computeVertexNormals(); return n; }
function specs(c, lens) { const m = std(c, { roughness: .3 }), S = s => { const g = grp(mesh(new TorusGeometry(.20, .03, 12, 48), m), mesh(new CircleGeometry(.195, 40), lens, [0, 0, .005])); g.position.set(s * .262, 1.345, .64); g.rotation.y = s * .16; return g; }; return grp(S(1), S(-1), tube([[-.075, 1.37, .665], [0, 1.395, .685], [.075, 1.37, .665]], .022, m, 12), tube([[.455, 1.37, .60], [.535, 1.36, .34], [.55, 1.35, .05]], .02, m), tube([[-.455, 1.37, .60], [-.535, 1.36, .34], [-.55, 1.35, .05]], .02, m)); }
function ribbon(c, w) { const m = std(c, { roughness: .55 }), L = s => { const h = new Shape(); h.moveTo(0, 0); h.bezierCurveTo(w * .4, w * .5, w * 1.1, w * .75, w * 1.0, w * .05); h.bezierCurveTo(w * 1.1, -w * .75, w * .4, -w * .5, 0, 0); return mesh(ext(h, .04, .022), m, [0, 0, 0], null, [s, 1, 1]); }; return grp(L(1), L(-1), mesh(new SphereGeometry(w * .24, 18, 14), std(mix(c, "#000", .22)), [0, 0, .035], null, [1, 1.1, .8])); }

/* ---------- the falcon ---------- */
const hexOf = b => b && b[0] === "*" ? ({ ice: "#7cc8f2", galaxy: "#3b2a7a", rainbow: "#ff8a3d" })[b.slice(1)] || "#9a6235" : b || "#9a6235";
export class Falcon {
  constructor(o) {
    this.o = o; const g = this.g = new Group(), kid = this.kid = o.idx === 0, golden = o.idx >= 3, skin = o.body && o.body[0] === "*" ? o.body.slice(1) : "", base = hexOf(o.body), gild = golden && !skin && !o.keep;
    const hsl = {}; C(base).getHSL(hsl); const main = gild ? "#ffb515" : new Color().setHSL(hsl.h, clamp(hsl.s * 1.12, 0, 1), clamp(hsl.l * 1.03, .2, .62)), dark = gild ? C("#8a4a06") : mix(main, "#1a1030", .62), light = mix(main, "#fff", .45), cream = gild ? "#fff0c2" : skin === "galaxy" ? "#d9ccff" : "#fff3e0";
    const pal = this.pal = { main, dark, light, cream, blush: 1 }; this.hatU = { value: 9 }; this.headU = { value: new Vector3() }; this.neck = kid ? .80 : .98;
    const F = (z, x = {}) => feather(z, pal, skin, { hat: this.hatU, ...(gild ? { metal: .28, rough: .40, coat: .5, env: 1.25, sheen: .1 } : {}), ...x });
    this.root = new Group(); g.add(this.root); const R = this.root;
    R.add(this.body = new Mesh(GEO[kid ? "chick" : "body"], F(kid ? "chick" : "body", { head: this.headU, neck: this.neck })));
    this.head = new Group(); this.head.position.y = this.neck; R.add(this.head); const H = this.H = new Group(); H.position.y = -this.neck; this.head.add(H);
    if (!kid) { this.tail = new Mesh(GEO.tail, F("tail")); R.add(this.tail); }
    this.wings = [1, -1].map(s => { const p = new Group(); p.position.set(s * (kid ? .455 : .50), kid ? .70 : .92, kid ? .02 : .04); p.scale.x = s; const m = new Mesh(GEO[kid ? "stub" : "wing"], F(kid ? "stub" : "wing", { off: .9 })); p.add(m); R.add(p); return p; });
    const fm = feather("flat", { ...pal, main: "#ffb01f" }, "", { rough: .5, sheen: 0 }), cm = std("#2b2233", { roughness: .35 }); this.feet = new Group(); g.add(this.feet); if (!kid) for (const s of [1, -1]) { const f = grp(new Mesh(GEO.foot, fm), new Mesh(GEO.claw, cm)); f.position.set(s * .205, 0, .07); f.rotation.y = s * .22; this.feet.add(f); }
    // beak
    const bm = feather("beak", { main: "#ffb928", dark: kid ? "#e08a1a" : "#2f2a44", light: "#fff", cream: "#fff" }, "", { rough: .32, sheen: 0, coat: .6 }); this.beak = new Group(); this.beak.position.set(0, kid ? .945 : 1.195, kid ? .565 : .575); this.beak.scale.setScalar(kid ? .70 : .90); H.add(this.beak); this.beak.add(new Mesh(GEO.beak, bm));
    this.jaw = grp(new Mesh(GEO.jaw, feather("flat", { ...pal, main: "#f29b12" }, "", { rough: .4, sheen: 0 })), mesh(new SphereGeometry(.05, 14, 10), std("#f0577a", { roughness: .4 }), [0, -.045, .10], null, [1, .5, 1.5])); this.beak.add(this.jaw);
    // eyes
    const E = this.E = kid ? { x: .25, y: 1.10, z: .43, r: .178 } : { ...EYE, r: .168 }; this.eyes = [1, -1].map(s => { const e = new Group(); e.position.set(s * E.x, E.y, E.z); e.rotation.y = s * .30; H.add(e);
      const ball = new Mesh(new SphereGeometry(E.r, 40, 28), eyeMat()), lidM = feather("flat", { ...pal, main: kid ? mix(main, light, .35) : skin === "galaxy" ? "#4a2a9a" : main }, "", { rough: .6 }); const lid = mesh(new SphereGeometry(E.r * 1.045, 36, 18, 0, PI * 2, 0, PI / 2), lidM), low = mesh(new SphereGeometry(E.r * 1.04, 36, 18, 0, PI * 2, 0, PI / 2), lidM);
      const ring = mesh(new TorusGeometry(E.r * .99, .021, 14, 48), std(kid ? "#ffd05a" : "#ffc02e", { roughness: .45 }), [0, 0, .035]); const arc = mesh(new TorusGeometry(E.r * .60, .026, 12, 28, PI), std("#241a2e", { roughness: .4 }), [0, -.045, E.r * .93]), cover = mesh(new SphereGeometry(E.r * 1.05, 36, 24), lidM);
      const h1 = mesh(new SphereGeometry(E.r * .20, 16, 12), new MeshBasicMaterial({ color: "#fff", toneMapped: false }), [-E.r * .30 + (s < 0 ? E.r * .05 : -E.r * .05), E.r * .36, E.r * .86], null, [1, 1.12, .5]), h2 = mesh(new SphereGeometry(E.r * .095, 12, 10), h1.material, [E.r * .30, -E.r * .30, E.r * .89], null, [1, 1, .5]);
      e.add(ball, lid, low, ring, arc, cover, h1, h2); return { e, ball, lid, low, ring, arc, cover, h1, h2, s }; });
    if (kid) { const sm = std("#fffaf0", { roughness: .45, side: DoubleSide }); const sh = new Mesh(GEO.shell, sm); sh.position.y = -.0; this.shell = sh; g.add(sh); R.position.y = .10; for (const [x, y, z, r] of [[.3, .2, .47, .045], [-.22, .13, .5, .035], [-.42, .27, .35, .05], [.05, .09, .52, .028]]) { const d = mesh(new SphereGeometry(r, 14, 10), std(light, { roughness: .6 }), [x, y, z], null, [1, 1, .35]); d.lookAt(x * 3, y * 1.2, z * 3); sh.add(d); } }
    // rank: a woven Sadu collar from "صقر جارح" up, a crown for the golden falcon
    if (o.idx >= 2 && !["scarf", "medal", "bowtie", "astro"].includes(o.acc)) { const pts = [[.462, -.075], [.492, -.05], [.505, 0], [.500, .05], [.478, .075]].map(a => new Vector2(...a)); const c = mesh(new LatheGeometry(pts, 72), std("#fff", { map: tex("sadu", 1024, 128, sadu, [4, 1]), roughness: .9, side: DoubleSide }), [0, .915, .025], [.05, 0, 0], [1.05, 1, .985]); R.add(c, mesh(new CylinderGeometry(.06, .06, .03, 28), gold(), [0, .895, .53], [PI / 2 - .1, 0, 0])); }
    const add = k => { if (!ACC[k]) return; const a = ACC[k](), body = ["scarf", "medal", "bowtie", "star"].includes(k); if (kid) { if (body) a.g.position.y -= .17; else { const w = grp(a.g); w.scale.set(1.11, 1.10, 1.06); w.position.y = -.355; a.g = w; } } (body ? R : H).add(a.g); if (a.hat) this.hatU.value = Math.min(this.hatU.value, kid ? 1.545 : a.hat); };
    if (o.acc && o.acc !== "none") add(o.acc); const HAT = ["cap", "grad", "shemagh", "party", "chef", "pilot", "wizard", "astro", "antenna", "headphones"]; if (golden && !HAT.includes(o.acc)) add("crown");
    g.traverse(m => { if (m.isMesh) { m.castShadow = !(m.material.transparent); m.receiveShadow = m.castShadow; } });
    this.st = { hx: 0, hy: 0, hz: 0, w: 0, wf: 0, jaw: 0, lid: .08, low: 0, happy: 0, gx: 0, gy: 0, y: 0, sq: 0, tilt: 0, tail: 0, wide: 1, lean: 0 }; this.pose(o.mood || "idle"); this.apply();
  }
  pose(m) { const s = this.st; Object.assign(s, { hx: 0, hy: 0, hz: 0, w: .0, wf: 0, jaw: 0, lid: .08, low: 0, happy: 0, gx: 0, gy: 0, y: 0, sq: 0, tilt: 0, tail: 0, wide: 1, lean: 0 });
    if (m === "happy") Object.assign(s, { happy: 1, w: 2.45, jaw: .40, hz: .07, hx: -.06, sq: .02 });
    else if (m === "sad") Object.assign(s, { lid: .62, hx: .20, w: -.05, gy: -.35, jaw: 0, sq: -.04 });
    else if (m === "alarm") Object.assign(s, { lid: -.1, wide: 1.1, w: .55, jaw: .55, sq: .05 });
    else if (m === "blink") s.lid = 1.02; }
  apply() { const s = this.st, R = this.root, k = this.kid; this.headU.value.set(s.hx, s.hy, s.hz); this.head.rotation.set(s.hx, s.hy, s.hz, "YXZ"); R.position.y = (k ? .10 : 0) + s.y; const q = 1 + s.sq; R.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); R.rotation.z = s.tilt; R.rotation.x = s.lean;
    this.wings.forEach((w, i) => { const sg = i ? -1 : 1, a = s.w; w.rotation.set(-a * .12, a > 0 ? -sg * a * .22 : 0, sg * (.10 + a)); }); if (this.tail) this.tail.rotation.x = s.tail; this.jaw.rotation.x = s.jaw; this.jaw.visible = s.jaw > .02; this.feet.position.y = Math.max(0, s.y);
    for (const e of this.eyes) { const h = s.happy > .5; e.arc.visible = e.cover.visible = h; e.ball.visible = e.h1.visible = e.h2.visible = !h; e.ring.visible = true; e.lid.visible = !h; e.low.visible = !h && s.low > .01; e.lid.rotation.x = lerp(-1.02, .62, s.lid); e.lid.rotation.z = e.s * (k ? -.10 : .17) * (1 - s.lid); e.low.rotation.x = PI + lerp(.95, -.1, s.low); e.e.scale.setScalar(s.wide); e.ball.rotation.set(-s.gy * .5, s.gx * .5 - e.s * .20, 0); } }
  dispose() { this.g.traverse(m => { if (m.isMesh) { if (!Object.values(GEO).includes(m.geometry)) m.geometry.dispose(); m.material.dispose(); } }); }
}
function eyeMat() { const m = new MeshPhysicalMaterial({ color: "#fff", roughness: .12, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .7 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vE;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvE=normalize(position);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vE;").replace("#include <color_fragment>", `float a=acos(clamp(vE.z,-1.,1.)); vec3 c=vec3(.99,.985,.97); float d=a/.98; vec3 iris=mix(vec3(.36,.15,.035),vec3(.035,.012,.02),smoothstep(-.45,.55,vE.y)); c=mix(iris,c,smoothstep(.965,1.015,d)); c=mix(c,vec3(.012,.006,.014),smoothstep(.10,.0,abs(d-.955))*.8); c=mix(vec3(.010,.005,.012),c,smoothstep(.60,.66,d)); diffuseColor.rgb=c;`); }; m.customProgramCacheKey = () => "eye"; return m; }

/* ---------- studio ---------- */
let FORCE = 0; try { FORCE = !W && localStorage.getItem("saqr.f3force"); } catch (_) {}
let soft = false, wk = null, liveOn = false, disk = null; const DISK = "saqr-f3-1"; let R0 = null, scene, cam, sun, ready = false, failed = false; const PX = 640;
function studio() {
  R0 = new WebGLRenderer({ canvas: canv(PX, PX), antialias: true, alpha: true, powerPreference: "low-power", preserveDrawingBuffer: false }); R0.setPixelRatio(1); R0.setSize(PX, PX, false); R0.toneMapping = NeutralToneMapping; R0.toneMappingExposure = 1.08; { const g = R0.getContext(), x = g.getExtension("WEBGL_debug_renderer_info"); soft = !FORCE && /swiftshader|llvmpipe|software|basic render/i.test(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ""); } R0.shadowMap.enabled = !soft; R0.shadowMap.type = PCFShadowMap; R0.setClearColor(0, 0);
  const env = new Scene(), box = (c, i, p, s) => { const m = new Mesh(new BoxGeometry(...s), new MeshBasicMaterial({ color: C(c).multiplyScalar(i) })); m.position.set(...p); m.lookAt(0, 0, 0); env.add(m); };
  env.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: C("#b9c4dc").multiplyScalar(.62), side: BackSide }))); box("#ffffff", 7, [-5, 7, 5], [5, 5, .1]); box("#ffe2b8", 3.2, [8, 2, 3], [3, 6, .1]); box("#9ec9ff", 3.6, [-7, 1, -5], [4, 7, .1]); box("#ffd6a0", .9, [0, -8, 0], [14, 14, .1]);
  const pm = new PMREMGenerator(R0); scene = new Scene(); scene.environment = pm.fromScene(env, .035).texture; scene.environmentIntensity = .72; pm.dispose();
  sun = new DirectionalLight("#fff3df", 2.3); sun.position.set(-2.2, 4.6, 3.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 2, bottom: -1.6, near: 1, far: 11 }); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.target.position.set(0, .9, 0); scene.add(sun, sun.target);
  const rim = new DirectionalLight("#a8d4ff", 1.7); rim.position.set(3, 2.6, -4); scene.add(rim); scene.add(new HemisphereLight("#e8f1ff", "#ffcf9a", .45));
  const t = tex("shadow", 256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(30,18,50,.55)"); r.addColorStop(.5, "rgba(30,18,50,.22)"); r.addColorStop(1, "rgba(30,18,50,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); }); const sh = mesh(new PlaneGeometry(1.75, 1.35), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), [0, .001, .06], [-PI / 2, 0, 0]); sh.renderOrder = -1; scene.add(sh); scene.userData.sh = sh;
  cam = new PerspectiveCamera(21, 1, .1, 30);
}
function shoot(f, o = {}) { cam.position.set(...(o.cam || [0, 1.55, 7.0])); cam.lookAt(0, o.ly ?? 1.03, 0); cam.fov = o.fov ?? 18.6; cam.aspect = 1; cam.updateProjectionMatrix(); f.g.rotation.y = o.ry ?? 0; const sh = scene.userData.sh; sh.visible = !o.noShadow; const y = f.st.y; sh.scale.setScalar(clamp(1 - y * .5, .4, 1)); sh.material.opacity = clamp(1 - y, .25, 1); scene.add(f.g); R0.render(scene, cam); scene.remove(f.g); return R0.domElement; }
/* ---------- snapshots ---------- */
const URLS = new Map(), Q = [], WAIT = new Map(); let busy = false;
const keyOf = o => [o.idx, o.body, o.acc || "none", o.mood || "idle", o.keep ? 1 : 0, o.v || ""].join("|");
const TALL = { party: 1, chef: 1, antenna: 1, wizard: 1, astro: 1 }, viewOf = o => { const v = VIEW[o.v || ""] || VIEW[""]; return (!o.v || o.v === "p") && (TALL[o.acc] || (o.idx >= 3)) ? { ...v, fov: 20.6, ly: 1.14 } : v; };
const VIEW = { "": { ry: -.30 }, p: { ry: -.30, noShadow: 1 }, front: { ry: 0 }, face: { ry: -.22, ly: 1.36, fov: 12.5 }, bust: { ry: -.42, ly: 1.14, fov: 13.6, noShadow: 1 } };
export function url(o) { return URLS.get(keyOf(o)) || null; }
export function want(o, cb) { const k = keyOf(o), u = URLS.get(k); if (u) { cb(u); return; } if (WAIT.has(k)) { WAIT.get(k).push(cb); return; } WAIT.set(k, [cb]); const go = () => wk ? wk.postMessage({ k, o }) : (Q.push([k, o]), pump()); if (!disk) { go(); return; }
  disk.match("/f3s/" + encodeURIComponent(k)).then(r => r ? r.blob().then(b => done(k, b)) : go(), go); }
function done(k, b) { const u = URL.createObjectURL(b); URLS.set(k, u); (WAIT.get(k) || []).forEach(cb => cb(u)); WAIT.delete(k); if (!WAIT.size) idle.splice(0).forEach(f => f()); }
const cv = canv(320, 320), toBlob = (c, cb) => c.convertToBlob ? c.convertToBlob({ type: "image/webp", quality: .92 }).then(cb) : c.toBlob(cb, "image/webp", .92), nextF = f => W ? setTimeout(f, 0) : requestAnimationFrame(f);
function pump() { if (busy || !ready || !Q.length) return; busy = true; const step = () => { const t0 = performance.now(); const go = () => { const it = Q.shift(); if (!it) { busy = false; return; } const [k, o] = it, f = new Falcon(o), c = shoot(f, viewOf(o)), x = cv.getContext("2d"); x.clearRect(0, 0, 320, 320); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, 320, 320); f.dispose();
    toBlob(cv, b => { W ? postMessage({ k, b }) : (done(k, b), keep(k, b)); performance.now() - t0 < 24 ? go() : nextF(step); }); }; go(); }; nextF(step); }
const keep = (k, b) => disk && disk.put("/f3s/" + encodeURIComponent(k), new Response(b)).catch(() => {});
const idle = []; export const settled = () => new Promise(r => { if (failed || !up || !WAIT.size) r(); else idle.push(r); });
/* ---------- live birds ---------- */
const LIVE = new Set(); let raf = 0, last = 0; const ptr = { x: 0, y: 0, t: 0 }; if (!W) addEventListener("pointermove", e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); }, { passive: true });
const ease = { out: t => 1 - (1 - t) ** 3, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, io: t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2 };
const bump = (t, a, b) => t < a || t > b ? 0 : Math.sin((t - a) / (b - a) * PI);
// each act writes on top of the idle pose; returns false when finished
const ACTS = { hop: { d: 1.0, f: (s, t) => { s.sq = -.16 * bump(t, 0, .22) + .10 * bump(t, .2, .55) - .13 * bump(t, .72, 1); s.y = .42 * bump(t, .2, .75); s.w = 1.5 * bump(t, .15, .85) + .3 * Math.sin(t * 50) * bump(t, .2, .75); if (t > .12 && t < .95) { s.happy = 1; s.jaw = .45; } } },
  spin: { d: 1.25, f: (s, t) => { s.sq = -.18 * bump(t, 0, .2) - .12 * bump(t, .82, 1); s.y = .62 * bump(t, .16, .84); s.ry = PI * 2 * ease.io(clamp((t - .16) / .66, 0, 1)); s.w = 1.7 * bump(t, .1, .9) + .35 * Math.sin(t * 60) * bump(t, .2, .8); if (t > .1) { s.happy = 1; s.jaw = .5; } } },
  flap: { d: 1.3, f: (s, t) => { const e = bump(t, 0, 1) ** .5; s.w = e * (1.05 + .75 * Math.sin(t * 34)); s.y = .10 * e * (1 + Math.sin(t * 34 + 1.6)); s.happy = 1; s.jaw = .4; s.hx = -.1; } },
  no: { d: 1.0, f: (s, t) => { const e = bump(t, 0, 1); s.hy = Math.sin(t * PI * 6) * .34 * e; s.lid = .5; s.hx = .12 * e; } }, sad: { d: 1.8, f: (s, t) => { const e = Math.min(1, t * 5, (1 - t) * 5); s.lid = lerp(s.lid, .62, e); s.hx = .26 * e; s.gy = -.5 * e; s.sq = -.05 * e; } },
  look: { d: 2.0, f: (s, t) => { s.hy += .5 * Math.sin(t * PI * 2) * bump(t, 0, 1); s.hz = .22 * bump(t, .1, .9); } }, wave: { d: 1.5, f: (s, t) => { const e = Math.min(1, t * 5, (1 - t) * 5); s.wave = e * (1.9 + .35 * Math.sin(t * 40)); s.hz = .12 * e; s.happy = t > .1 && t < .9 ? 1 : 0; s.jaw = .35 * e; } } };
export class Live {
  constructor(canvas, o) { this.c = canvas; this.x = canvas.getContext("2d"); this.set(o); this.t = Math.random() * 9; this.nb = 1 + Math.random() * 3; this.bt = 9; this.ry = o.ry ?? -.22; this.sp = 0; this.lx = this.ly = 0; this.acts = []; LIVE.add(this); canvas._f3 = this; openLive();
    const ev = canvas.parentElement || canvas; let d = null; ev.style.touchAction = "pan-y"; ev.addEventListener("pointerdown", e => { d = { x: e.clientX, y: e.clientY, m: 0 }; try { ev.setPointerCapture(e.pointerId); } catch (_) {} }); ev.addEventListener("pointermove", e => { if (!d) return; const dx = e.clientX - d.x; d.m += Math.abs(dx); d.x = e.clientX; if (d.m > 6) { this.ry += dx * .012; this.sp = dx * .012; } }); const up = () => { if (d && d.m <= 6) { this.play(["hop", "spin", "wave", "flap"][Math.floor(Math.random() * 4)]); this.onpoke && this.onpoke(); } d = null; this.held = 0; }; ev.addEventListener("pointerup", up); ev.addEventListener("pointercancel", () => d = null); ev.addEventListener("click", e => { if (this.o.eat !== false) e.stopPropagation(); }); run(); }
  set(o) { this.o = o; const k = keyOf(o); if (k !== this.k) { this.k = k; this.f && this.f.dispose(); this.f = ready ? new Falcon(o) : null; } }
  play(n) { if (ACTS[n]) this.acts = [{ n, t: 0 }]; run(); return this; }
  tick(dt) { if (!this.f) { if (!ready) return; this.f = new Falcon(this.o); } const f = this.f, s = f.st; this.t += dt; f.pose(this.o.mood === "happy" && !this.o.calm ? "idle" : this.o.mood || "idle"); const t = this.t; s.wave = 0; s.ry = 0;
    s.sq = .013 * Math.sin(t * 2.3); s.w += .035 + .03 * Math.sin(t * 2.3 + .5); s.hz += .035 * Math.sin(t * .9); s.hy += .06 * Math.sin(t * .53); s.tail = .06 * Math.sin(t * 1.7);
    const b = this.c.getBoundingClientRect(), fresh = performance.now() - ptr.t < 2600; let tx = Math.sin(t * .41) * .5, ty = Math.sin(t * .33) * .25; if (fresh && b.width) { tx = clamp((ptr.x - b.left - b.width / 2) / 320, -1, 1); ty = clamp(-(ptr.y - b.top - b.height * .4) / 320, -1, 1); } this.lx = lerp(this.lx, tx, Math.min(1, dt * 7)); this.ly = lerp(this.ly, ty, Math.min(1, dt * 7)); if (this.c.parentElement && this.c.parentElement.classList.contains("flap")) { this.hv = (this.hv || 0) + dt; if (this.hv > 5.5 && !this.acts.length) { this.hv = 0; this.play(["flap", "hop", "wave", "look"][Math.floor(Math.random() * 4)]); } } s.gx = this.lx; s.gy = this.ly * .7; s.hy += this.lx * .34 - this.ry * .25; s.hx += -this.ly * .16;
    this.bt += dt; if (this.bt > this.nb) { this.bt = 0; this.nb = Math.random() < .2 ? .28 : 2 + Math.random() * 3.5; } if (this.bt < .15) s.lid = lerp(s.lid, 1.02, Math.sin(this.bt / .15 * PI));
    const a = this.acts[0]; if (a) { a.t += dt / ACTS[a.n].d; if (a.t >= 1) this.acts.shift(); else ACTS[a.n].f(s, a.t); }
    if (this.fly) { s.w = 1.15 + .7 * Math.sin(t * 13); s.y = .16 + .07 * Math.sin(t * 13 + 1.8); s.hx -= .05; }
    if (Math.abs(this.sp) > .0004) { this.ry += this.sp; this.sp *= .94; } else if (this.o.ry !== null) this.ry += (((this.o.ry ?? -.22) - this.ry + PI) % (2 * PI) - PI) * Math.min(1, dt * .8);
    f.apply(); if (s.wave) f.wings[0].rotation.z = s.wave; const dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(48, Math.min(PX, Math.round((b.width || 160) * Math.min(dpr, 1.5)))); if (this.c.width !== w) this.c.width = this.c.height = w; shoot(f, { ry: this.ry + s.ry, ...(this.o.view || (TALL[this.o.acc] || this.o.idx >= 3 ? { fov: 31.8, ly: 1.16 } : { fov: 29.6, ly: 1.05 })), noShadow: this.o.v === "p" }); this.x.clearRect(0, 0, w, w); this.x.imageSmoothingQuality = "high"; this.x.drawImage(R0.domElement, 0, 0, w, w); if (!this.shown) { this.shown = 1; this.c.classList.add("on"); } }
}
const still = W ? { matches: false } : matchMedia("(prefers-reduced-motion:reduce)");
function run() { if (raf || !ready) return; last = performance.now(); let slow = 0; const loop = now => { raf = 0; let any = false; const dt = Math.min(.05, (now - last) / 1000); const vis = []; for (const l of LIVE) { if (!l.c.isConnected) { if (l.seen) { l.f && l.f.dispose(); LIVE.delete(l); } else l.seen = 0; continue; } l.seen = 1; const b = l.c.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight && b.width) vis.push(l); any = true; }
    if (now - last > (vis.length > 3 || slow > 3 ? 30 : 13)) { last = now; if (!document.hidden) { const a = performance.now(); vis.slice(0, 8).forEach(l => { if (!still.matches || !l.shown || l.acts.length) l.tick(dt || .016); }); slow = performance.now() - a > 22 ? slow + 1 : Math.max(0, slow - .2); } } if (any || LIVE.size) raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); }
export const isReady = () => up, bad = () => failed;
let up = false; const fetchGeo = async base => { const r = await fetch(base + "falcon.bin"); if (!r.ok) throw 0; loadGeo(await r.arrayBuffer()); };
// the still pictures are drawn in a worker, so a class of 40 never makes the page stutter; the page itself opens WebGL only for a live bird
const spawn = base => new Promise(res => { if (FORCE || !window.OffscreenCanvas || !window.Worker) return res(null); let w; const t = setTimeout(() => res(null), 9000), no = () => { clearTimeout(t); try { w && w.terminate(); } catch (_) {} res(null); };
  try { w = new Worker(base + "f3.js"); w.onerror = no; w.onmessage = e => { const m = e.data; if (m.up !== undefined) { if (!m.up) return no(); clearTimeout(t); soft = m.soft; res(w); } else { done(m.k, m.b); keep(m.k, m.b); } }; w.postMessage({ init: 1 }); } catch (_) { no(); } });
export async function init(base = "") { try { try { disk = window.caches ? await caches.open(DISK) : null; } catch (_) { disk = null; } wk = await spawn(base); if (!wk) { await fetchGeo(base); studio(); ready = true; } BASE = base; up = true; pump(); run(); dispatchEvent(new Event("f3ready")); } catch (e) { failed = true; idle.splice(0).forEach(f => f()); dispatchEvent(new Event("f3fail")); } return up; }
let BASE = "", opening = null; const openLive = () => opening ||= (async () => { if (!ready) { await fetchGeo(BASE); const s = soft; studio(); soft = s || soft; ready = true; } if (soft) return; run(); })().catch(() => {});
if (W) { self.onmessage = async e => { const m = e.data; if (m.init) { try { await fetchGeo(""); studio(); ready = true; postMessage({ up: true, soft }); } catch (_) { postMessage({ up: false }); } } else { Q.push([m.k, m.o]); pump(); } }; }
else window.F3 = { init, live: () => up && !soft, url, want, settled, isReady, bad, Live, Falcon, shoot, VIEW, _r: () => R0, keyOf };
export { std, mesh, grp, gold, mix, ext, shapeStar, tube, tex, sadu, ACC, GEO, C, ringAt, studio, loadGeo };
export const _s = () => ({ R0, scene, cam, sun });
