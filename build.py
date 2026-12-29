import base64, pathlib
src = pathlib.Path("src/app.html").read_text(encoding="utf-8")
fdir = pathlib.Path("node_modules/@fontsource-variable/rubik/files")
css = ""
for sub, rng in (("arabic","U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC"),("latin","U+0000-00FF, U+2000-206F, U+20AC, U+2122, U+2212")):
    d = base64.b64encode((fdir/f"rubik-{sub}-wght-normal.woff2").read_bytes()).decode()
    css += f"@font-face{{font-family:'Rubik';font-style:normal;font-display:swap;font-weight:300 900;src:url(data:font/woff2;base64,{d}) format('woff2');unicode-range:{rng};}}\n"
gsap = pathlib.Path("node_modules/gsap/dist/gsap.min.js").read_text(encoding="utf-8")
out = src.replace("/*FONTS*/", css).replace("/*SKIN*/", pathlib.Path("src/skin.css").read_text(encoding="utf-8")).replace("/*ICONS*/", pathlib.Path("src/icons.js").read_text(encoding="utf-8")).replace("<script>/*GSAP*/</script>", "<script>"+gsap+"</script>")
pathlib.Path("dist").mkdir(exist_ok=True)
pathlib.Path("dist/index.html").write_text(out, encoding="utf-8")
print(len(out)//1024, "KB")

import subprocess
subprocess.run(["npx","esbuild","src/cloud.js","--bundle","--format=esm","--minify","--target=es2020","--outfile=dist/cloud.js"],check=True)
subprocess.run(["npx","esbuild","src/sw.js","--bundle","--format=iife","--minify","--target=es2020","--outfile=dist/sw.js"],check=True)
import shutil
for f in ("manifest.webmanifest",): shutil.copy("src/"+f,"dist/"+f)
pathlib.Path("dist/icons").mkdir(exist_ok=True)
for f in pathlib.Path("src/icons").glob("*.png"): shutil.copy(f,"dist/icons/"+f.name)
pathlib.Path("dist/emoji").mkdir(exist_ok=True)
for f in pathlib.Path("src/emoji").glob("*"):
    if f.suffix in (".svg",".txt"): shutil.copy(f,"dist/emoji/"+f.name)
shutil.copy("node_modules/lottie-web/build/player/lottie_light.min.js","dist/lottie.js")
pathlib.Path("dist/sfx").mkdir(exist_ok=True)
for f in pathlib.Path("src/sfx").glob("*"): shutil.copy(f,"dist/sfx/"+f.name)
pathlib.Path("dist/lottie").mkdir(exist_ok=True)
for f in pathlib.Path("src/lottie").glob("*.json"): shutil.copy(f,"dist/lottie/"+f.name)
pathlib.Path("dist/lottie/emo").mkdir(exist_ok=True)
for f in pathlib.Path("src/lottie/emo").glob("*.json"): shutil.copy(f,"dist/lottie/emo/"+f.name)
subprocess.run(["npx","esbuild","node_modules/qrcode-generator/dist/qrcode.js","--minify","--outfile=dist/qr.js"],check=True)
# صقرقر: card scanner (js-aruco2, MIT) + ARUCO_MIP_25h7 dictionary (BSD) — loaded lazily
plk = "(function(){\n" + "".join(pathlib.Path("src/vendor/aruco/"+f).read_text(encoding="utf-8")+"\n" for f in ("cv.js","aruco.js","aruco_mip_25h7.js")) + "}).call(window);\n"
pathlib.Path("dist/plk.src.js").write_text(plk, encoding="utf-8")
subprocess.run(["npx","esbuild","dist/plk.src.js","--minify","--legal-comments=none","--banner:js=/* js-aruco2 (MIT) Damiano Falcioni & Juan Mellado; ARUCO_MIP_25h7 dictionary (BSD) Rafael Munoz Salinas. Licenses: plk-LICENSE.txt */","--outfile=dist/plk.js"],check=True)
pathlib.Path("dist/plk.src.js").unlink()
import re as _re
_dic = pathlib.Path("src/vendor/aruco/aruco_mip_25h7.js").read_text(encoding="utf-8")
pathlib.Path("dist/plk-LICENSE.txt").write_text("js-aruco2\n"+pathlib.Path("src/vendor/aruco/LICENSE.txt").read_text(encoding="utf-8")+"\n\nARUCO_MIP_25h7 dictionary\n"+_re.search(r"/\*\*?(.*?)\*/",_dic,_re.S).group(1), encoding="utf-8")
# استيراد نور: SheetJS (Apache-2.0) — بيتحمّل وقت الحاجة بس
shutil.copy("src/vendor/xlsx/xlsx.full.min.js", "dist/xlsx.js")
shutil.copy("src/vendor/xlsx/LICENSE", "dist/xlsx-LICENSE.txt")

# صفحة التعريف + الدومين
_sk = pathlib.Path("src/skin.css").read_text(encoding="utf-8"); _skc = _sk[_sk.index("/*SKY<*/"):_sk.index("/*>SKY*/")]
_skj = src[src.index("const SKY={"):src.index('let SKYP="";')]
ab = pathlib.Path("src/about.html").read_text(encoding="utf-8").replace("/*FONTS*/", css).replace("/*SKYCSS*/", _skc).replace("/*SKYJS*/", _skj)
pathlib.Path("dist/about.html").write_text(ab, encoding="utf-8")
pathlib.Path("dist/landing").mkdir(exist_ok=True)
for f in pathlib.Path("src/landing").glob("*"): shutil.copy(f, "dist/landing/"+f.name)
shutil.copy("src/CNAME", "dist/CNAME")
pv = pathlib.Path("src/privacy.html").read_text(encoding="utf-8").replace("/*FONTS*/", css)
pathlib.Path("dist/privacy.html").write_text(pv, encoding="utf-8")

# الصقر المجسّم: محرّك العرض (three.js) + المجسّم المنحوت + الصور الجاهزة
subprocess.run(["npx","esbuild","src/falcon/f3d.js","--bundle","--minify","--format=iife","--target=es2020","--loader:.json=json","--legal-comments=none","--banner:js=/* three.js (MIT) (c) three.js authors */","--outfile=dist/f3.js","--log-level=warning"],check=True)
shutil.copy("src/falcon/falcon.bin","dist/falcon.bin")
pathlib.Path("dist/f3").mkdir(exist_ok=True)
for f in pathlib.Path("src/f3").glob("*.webp"): shutil.copy(f,"dist/f3/"+f.name)
