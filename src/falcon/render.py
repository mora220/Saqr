"""Renders props, game covers and fallback falcons to src/f3/*.webp.
   Needs: python3 src/falcon/sculpt.py first, playwright + chromium.   run: python3 src/falcon/render.py [names…]"""
import base64, io, pathlib, shutil, subprocess, sys, tempfile, threading, http.server, functools
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]; OUT=ROOT/"src/f3"; OUT.mkdir(exist_ok=True); W=pathlib.Path(tempfile.mkdtemp())
shutil.copy(ROOT/"src/falcon/falcon.bin",W); R=ROOT/"node_modules/@fontsource-variable/rubik/files"
for a,b in(("arabic","ar"),("latin","la")): shutil.copy(R/f"rubik-{a}-wght-normal.woff2",W/f"{b}.woff2")
subprocess.run(["npx","esbuild","src/falcon/props.js","--bundle","--format=iife","--target=es2022","--loader:.json=json",f"--outfile={W}/p.js","--log-level=error"],check=True,cwd=ROOT)
(W/"i.html").write_text('<meta charset=utf8><style>@font-face{font-family:R;src:url(ar.woff2);font-weight:300 900;unicode-range:U+600-6ff}@font-face{font-family:R;src:url(la.woff2);font-weight:300 900;unicode-range:U+0-ff}</style><p style="font:900 20px R">أ5</p><script src=p.js></script>')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=str(W))); threading.Thread(target=srv.serve_forever,daemon=True).start()
BODY=["9a6235","5b6b8c","2e9c9a","7b5cd6","e8833a","e0609a","3fa864","3d8be0","d9534f","46505f"]
def save(d,n,q=86):
    im=Image.open(io.BytesIO(base64.b64decode(d.split(",")[1])))
    if n=="perch": im=im.crop(im.getbbox())
    im.save(OUT/(n+".webp"),"WEBP",quality=q,method=6,alpha_quality=90)
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); q=b.new_page(); q.on("pageerror",lambda e:print("ERR",e))
    q.goto(f"http://127.0.0.1:{srv.server_port}/i.html"); q.evaluate("document.fonts.load('900 20px R','أ5')"); assert q.evaluate("F3.init()")
    only=sys.argv[1:]; P=q.evaluate("PROPS"); C=q.evaluate("COVERS")
    for n in P:
        if not only or n in only: save(q.evaluate("n=>renderProp(n,208,208)",n),n)
    for n in C:
        if not only or "c_"+n in only: save(q.evaluate("n=>renderProp('c:'+n,600,450)",n),"c_"+n,84)
    if not only or "icon" in only:
        im=Image.open(io.BytesIO(base64.b64decode(q.evaluate("renderIcon(2048)").split(",")[1]))).convert("RGBA")
        def mk(n,k,r):                       # size, falcon scale, corner radius (0 = full bleed)
            from PIL import ImageDraw
            N=1024; bg=Image.new("RGBA",(N,N),"#ffc21a"); ImageDraw.Draw(bg).ellipse((-240,700,N+240,1700),fill="#f2a20c"); w=int(N*k); f=im.resize((w,w),Image.LANCZOS); bg.alpha_composite(f,((N-w)//2,N-w)) 
            if r: m=Image.new("L",(N,N),0); ImageDraw.Draw(m).rounded_rectangle((0,0,N,N),r,fill=255); bg.putalpha(m)
            return bg.resize((n,n),Image.LANCZOS)
        I=ROOT/"src/icons"; mk(192,.98,230).save(I/"icon-192.png",optimize=True); mk(512,.98,230).save(I/"icon-512.png",optimize=True); mk(512,.86,0).convert("RGB").save(I/"icon-maskable-512.png",optimize=True); mk(180,.96,0).convert("RGB").save(I/"apple-touch-icon.png",optimize=True)
    if not only or "birds" in only:
        for h in BODY:
            for i in range(4):
                for m in ("idle","happy"):
                    save(q.evaluate("""async o=>{ const u=await new Promise(r=>F3.want(o,r)); const im=new Image(); im.src=u; await im.decode(); const c=document.createElement('canvas'); c.width=c.height=224; const x=c.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(im,0,0,224,224); return c.toDataURL('image/png'); }""",{"idx":i,"body":"#"+h,"mood":m}),f"b{i}-{h}{'-h' if m=='happy' else ''}",80)
    b.close()
print(sum(f.stat().st_size for f in OUT.glob("*.webp"))//1024,"KB",len(list(OUT.glob("*.webp"))))
