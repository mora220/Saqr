"""Sculpts the falcon as signed distance fields, meshes each part, bakes AO, writes src/falcon/falcon.bin + falcon.json
   run:  python3 src/falcon/sculpt.py     (needs numpy, scikit-image, fast-simplification)"""
import json, pathlib, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs

V = lambda *a: np.array(a, dtype=np.float32)
ln = lambda p: np.sqrt((p*p).sum(-1))
def ell(p, c, r):                                   # good approximation of an ellipsoid distance
    q = p - V(*c); r = V(*r); k0 = ln(q/r); k1 = ln(q/(r*r)); return np.where(k1 > 1e-6, k0*(k0-1)/np.maximum(k1, 1e-6), -r.min())
def cap(p, a, b, ra, rb=None):                      # tapered capsule
    rb = ra if rb is None else rb; a, b = V(*a), V(*b); ba = b-a; h = np.clip(((p-a)@ba)/(ba@ba), 0, 1); return ln(p-a-h[..., None]*ba) - (ra+(rb-ra)*h)
def curve(p, pts, rs, k=.02):
    d = None
    for i in range(len(pts)-1):
        e = cap(p, pts[i], pts[i+1], rs[i], rs[i+1]); d = e if d is None else su(d, e, k)
    return d
def su(a, b, k): h = np.clip(.5+.5*(b-a)/k, 0, 1); return b*(1-h)+a*h - k*h*(1-h)
def ss(a, b, k): h = np.clip(.5-.5*(a+b)/k, 0, 1); return a*(1-h)-b*h + k*h*(1-h)      # a minus b
def bez(a, b, c, n=7): a, b, c = map(np.array, (a, b, c)); t = np.linspace(0, 1, n)[:, None]; return (1-t)**2*a+2*t*(1-t)*b+t*t*c
def flat(p, axis, s, c=0):                          # squash an axis: distances get scaled back by the caller's isosurface tolerance
    q = p.copy(); q[..., axis] = (q[..., axis]-c)/s; return q
def sym(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q

# ---------- the adult ----------
def body(p):
    s = sym(p)
    d = ell(p, (0, .55, -.02), (.42, .50, .40))                            # narrow hips
    d = su(d, ell(p, (0, .82, .08), (.50, .36, .43)), .16)                 # broad proud chest and shoulders
    h = ell(p, (0, 1.33, .02), (.565, .46, .55))
    h = su(h, ell(s, (.23, 1.14, .24), (.27, .21, .28)), .14)              # cheeks
    h = su(h, ell(p, (0, 1.22, .40), (.17, .18, .20)), .12)                # muzzle that carries the beak
    d = su(d, h, .15)
    d = su(d, curve(s, bez((.05, 1.45, .53), (.23, 1.565, .555), (.44, 1.51, .32)), np.linspace(.040, .030, 7)), .09)  # stern falcon brow, low at the beak
    d = ss(d, ln(s-V(.245, 1.31, .62))-.165, .08)                          # eye sockets
    for x, y0, L, r in ((0, 1.70, .46, .10), (.13, 1.66, .38, .08)):       # sleek crest swept to the back
        d = su(d, curve(s, bez((x, y0-.06, -.10), (x*1.15, y0+.10, -.30), (x*1.5, y0+.03, -.24-L)), np.linspace(r, .012, 7)), .07)
    for x, y, z, r in ((0, 1.92, -.10, .060), (.10, 1.87, -.16, .045)):     # little tuft
        d = su(d, curve(s, bez((x*.6, 1.72, .0), (x, y-.02, .06), (x*1.7, y, z-.10)), np.linspace(r+.02, .014, 7)), .06)
    d = su(d, curve(s, bez((.19, .20, .02), (.21, .10, .03), (.205, .0, .05)), np.linspace(.19, .085, 7)), .08)          # feathered thighs
    return d
def tail(p):
    d = None
    for x in (0, .13, .25):
        q = sym(p); e = curve(flat(q, 1, 1.0), bez((x*.35, .40, -.30), (x*.7, .24, -.56), (x*1.0, .08, -.92+abs(x)*.30)), np.linspace(.09, .085, 7), .02)
        d = e if d is None else np.minimum(d, e)
    return d
def wing(p):                                         # local space: shoulder at 0, folded wing hangs down (-y) and back (-z); x = outwards
    q = flat(p, 0, .50); d = ell(q, (.07, -.18, .0), (.24, .33, .31))
    F = [((-.02, -.10, .14), (.02, -.44, .19), (-.02, -.66, .08), .15, .08), ((0, -.10, -.02), (.08, -.54, .04), (.0, -.90, -.16), .15, .06), ((.02, -.08, -.12), (.07, -.48, -.16), (.02, -.92, -.44), .13, .045), ((.03, -.05, -.18), (.08, -.36, -.30), (.04, -.74, -.60), .11, .04)]
    for i, (a, b, c, r0, r1) in enumerate(F):
        d = su(d, curve(q, bez(a, b, c), np.linspace(r0, r1, 7), .03), .022)
    d = su(d, ell(q, (.16, -.09, .02), (.19, .21, .23)), .05)              # shoulder cap
    return d*.55
def beak(p):                                          # local space: base at 0, looking +z
    d = ell(p, (0, .02, .0), (.165, .125, .15))
    return su(d, curve(p, bez((0, .055, .07), (0, .085, .33), (0, -.175, .275), 8), [.115, .115, .110, .100, .084, .060, .034, .012], .03), .05)
def jaw(p): return curve(p, bez((0, -.06, .02), (0, -.085, .12), (0, -.085, .175)), np.linspace(.075, .03, 7))
def foot(p):
    d = cap(p, (0, .14, -.02), (0, .045, 0), .055, .06)
    for a in (-.62, 0, .62): d = su(d, curve(p, bez((0, .05, 0), (np.sin(a)*.12, .075, np.cos(a)*.12), (np.sin(a)*.21, .035, np.cos(a)*.21)), np.linspace(.055, .043, 7)), .025)
    return su(d, cap(p, (0, .045, 0), (0, .035, -.13), .05, .036), .02)
def claw(p):
    d = None
    for a in (-.62, 0, .62):
        e = cap(p, (np.sin(a)*.225, .045, np.cos(a)*.225), (np.sin(a)*.275, .008, np.cos(a)*.275), .026, .008); d = e if d is None else np.minimum(d, e)
    return d
# ---------- the chick ----------
def chick(p):
    s = sym(p); d = ell(p, (0, .56, 0), (.50, .50, .46)); h = ell(p, (0, 1.10, .03), (.62, .54, .56)); d = su(d, h, .20)
    d = ss(d, ln(s-V(.25, 1.10, .62))-.17, .09)
    d = su(d, ell(s, (.33, .95, .22), (.24, .22, .26)), .14)
    for a, l in ((-.55, .17), (-.18, .24), (.2, .22), (.58, .15)):        # fluffy tuft
        d = su(d, curve(p, bez((a*.12, 1.58, 0), (a*.25, 1.70, .02), (a*.62, 1.60+l, -.04)), np.linspace(.07, .018, 7)), .05)
    for i in range(9):                                                      # fluff bumps around the collar
        t = i/9*6.283; d = su(d, ln(p-V(np.sin(t)*.44, .76+.03*np.sin(i*2.4), np.cos(t)*.40))-.10, .07)
    return d
def stub(p):                                           # chick's little wing
    q = flat(p, 0, .5); d = ell(q, (.02, -.13, 0), (.13, .20, .16))
    for z, y in ((.06, -.33), (-.03, -.37), (-.12, -.32)): d = su(d, cap(q, (.02, -.15, z*.6), (.03, y, z), .08, .035), .03)
    return d*.6
def shell(p):                                          # half egg shell with a zig-zag rim
    o = ell(p, (0, .44, 0), (.62, .56, .60)); i = ell(p, (0, .46, 0), (.575, .53, .555)); th = np.arctan2(p[..., 0], p[..., 2])
    rim = .40+.085*(np.abs(((th*9/6.2832) % 1)-.5)*4-1); d = np.maximum(o, -i); return np.maximum(d, (p[..., 1]-rim)*.7)

PARTS = {  # fn, bounds, voxel, target triangles
 "body": (body, (-.78, -.12, -.95), (.78, 2.0, .80), .0135, 11000), "tail": (tail, (-.45, -.1, -1.1), (.45, .58, -.1), .013, 1600),
 "wing": (wing, (-.18, -1.15, -.82), (.30, .32, .46), .010, 4200), "beak": (beak, (-.22, -.22, -.18), (.22, .22, .40), .008, 1500), "jaw": (jaw, (-.12, -.2, -.1), (.12, .06, .25), .008, 500),
 "foot": (foot, (-.32, -.05, -.24), (.32, .24, .32), .009, 1500), "claw": (claw, (-.32, -.03, .05), (.32, .1, .34), .006, 420),
 "chick": (chick, (-.78, -.05, -.72), (.78, 2.0, .75), .0135, 8000), "stub": (stub, (-.12, -.5, -.28), (.16, .12, .28), .009, 1300), "shell": (shell, (-.7, -.2, -.7), (.7, .62, .7), .0115, 5200)}

def build(fn, lo, hi, h, tri):
    lo, hi = V(*lo), V(*hi); n = np.ceil((hi-lo)/h).astype(int)+1
    g = np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)], indexing="ij"), -1).astype(np.float32)
    vol = np.concatenate([fn(g[i:i+16]) for i in range(0, len(g), 16)]); v, f, _, _ = marching_cubes(vol, 0, spacing=(h,)*3); v = v.astype(np.float32)+lo
    v, f = fs.simplify(v, f.astype(np.uint32), target_count=tri, agg=3) if len(f) > tri else (v, f)
    v = v.astype(np.float32); e = 1.5e-3
    N = np.stack([fn(v+V(*(e*(j == i) for j in range(3))))-fn(v-V(*(e*(j == i) for j in range(3)))) for i in range(3)], -1); N /= np.maximum(ln(N), 1e-9)[:, None]
    for _ in range(2): v -= np.clip(fn(v), -.01, .01)[:, None]*N*.8                                  # snap back to the true surface
    ao = np.ones(len(v))
    for k in (.03, .07, .13, .22): ao -= np.clip((k-fn(v+N*k))/k, 0, 1)*.24
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; flip = (np.cross(b-a, c-a)*N[f[:, 0]]).sum() < 0
    if flip: f = f[:, ::-1]
    return v, N, np.clip(ao, 0, 1), f

if __name__ == "__main__":
    out = pathlib.Path(__file__).parent; blob = b""; meta = {}
    for name, (fn, lo, hi, h, tri) in PARTS.items():
        v, N, ao, f = build(fn, lo, hi, h, tri); mn, mx = v.min(0), v.max(0); sc = float((mx-mn).max())
        q = np.round((v-mn)/sc*65535).astype("<u2"); q = np.concatenate([q, np.round(ao*65535).astype("<u2")[:, None]], 1)          # xyz + ao
        nq = np.concatenate([np.round(N*127).astype("i1"), np.zeros((len(N), 1), "i1")], 1); meta[name] = {"v": len(v), "t": len(f), "o": len(blob), "min": [round(float(x), 5) for x in mn], "s": round(sc, 6)}
        blob += q.tobytes()+nq.tobytes()+f.astype("<u2").tobytes(); blob += b"\0"*(-len(blob) % 8); print(name, len(v), len(f))
    (out/"falcon.bin").write_bytes(blob); (out/"falcon.json").write_text(json.dumps(meta)); print(len(blob)//1024, "KB")
