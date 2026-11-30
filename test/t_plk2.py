# صقرقر: phone scans, board screen (same account, other device) follows live
from helpers import *
from playwright.sync_api import sync_playwright
pw=sync_playwright().start()
br=pw.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--use-file-for-fake-video-capture="+os.path.abspath("cards/feed.y4m")])
errs=[]
ctx=br.new_context(viewport={"width":1366,"height":860},locale="ar-SA",permissions=["camera"])
def pg(n):
    p=ctx.new_page(); p.on("pageerror",lambda e: errs.append(f"[{n}] {e}")); p.goto(URL); p.wait_for_timeout(900); return p
b=pg("board"); b.evaluate("localStorage.clear(); sessionStorage.clear()"); b.reload(); b.wait_for_timeout(900)
b.click("#gBtn"); b.wait_for_selector("#grid .empty, #grid .card", timeout=8000); b.wait_for_timeout(800)
add_students(b,["عبدالله","محمد","فيصل","سلطان","عمر","يوسف","خالد","راكان","تركي","سعود"])
b.wait_for_timeout(1200)
print("mode:", b.evaluate("MODE"))
b.evaluate("openPlk()"); b.wait_for_timeout(700); b.click("#pkShow"); b.wait_for_timeout(900); b.screenshot(path="shots/plk_board_wait.png")
ph=pg("phone"); ph.set_viewport_size({"width":400,"height":860}); ph.click("#gBtn") if ph.locator("#gBtn").is_visible() else None; ph.wait_for_selector("#grid .card", timeout=8000); ph.wait_for_timeout(800)
ph.evaluate("S.banks=[{id:'b1',title:'علوم',subject:'علوم',units:[{id:'u1',name:'الوحدة',lessons:[{id:'l1',name:'د1',qs:[{q:'أكبر كوكب في المجموعة الشمسية',a:'المشتري',ch:['المشتري','المريخ','عطارد','الأرض']}]}]}]}]; GSET.bank='b1'; GSET.plkQuick=false; openPlk()"); ph.wait_for_timeout(800)
ph.click("#pkGo"); ph.wait_for_timeout(5000)
ph.screenshot(path="shots/plk_phone_scan.png", full_page=True)
b.wait_for_timeout(1500); b.screenshot(path="shots/plk_board_live.png")
print("board lit:", b.evaluate("document.querySelectorAll('.pkst.in').length"), "phone:", ph.evaluate("Object.keys(PLK.ans).length"))
ph.click("#pkRev"); ph.wait_for_timeout(2500); ph.screenshot(path="shots/plk_phone_res.png", full_page=True)
b.wait_for_timeout(2000); b.screenshot(path="shots/plk_board_res.png")
print("board reveal:", b.locator(".pkb.win").count())
print("ERRORS",errs if errs else "none"); br.close(); pw.stop()
