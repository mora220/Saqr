# صقرقر end-to-end: fake camera feed with 8 cards → answers, reveal, points
from helpers import *
import sys
from playwright.sync_api import sync_playwright
EXP={1:0,2:1,3:2,4:3,5:0,6:1,7:2,8:3}
pw=sync_playwright().start()
br=pw.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--use-file-for-fake-video-capture="+os.path.abspath("cards/feed.y4m")])
errs=[]
d=br.new_context(viewport={"width":1366,"height":900},locale="ar-SA",permissions=["camera"])
p=d.new_page(); p.on("pageerror",lambda e: errs.append(str(e)))
p.goto(URL); p.wait_for_timeout(800); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(800)
p.click("#guestBtn"); p.wait_for_selector("#grid .card"); p.wait_for_timeout(500)
p.evaluate("S.banks=[]; saveBanks(); openPlk()"); p.wait_for_timeout(800)
p.click("#pkGo"); p.wait_for_timeout(5000)
p.screenshot(path="shots/plk_scan.png")
ans=p.evaluate("Object.fromEntries(Object.entries(PLK.ans).map(([id,v])=>[stu(id).card,v]))")
print("detected:",ans)
ok=all(int(k) in EXP and EXP[int(k)]==v for k,v in ans.items()); print("all orientations right:",ok,"count",len(ans),"/",len(EXP))
pts0=p.evaluate("cls().students.map(s=>s.points)")
p.click("#pkRev"); p.wait_for_timeout(700); p.screenshot(path="shots/plk_pick.png")
p.click('[data-pk="1"]'); p.wait_for_timeout(1800); p.screenshot(path="shots/plk_res.png", full_page=True)
pts1=p.evaluate("cls().students.map(s=>s.points)")
print("points delta:",[b-a for a,b in zip(pts0,pts1)])
p.click("#pkSum"); p.wait_for_timeout(800); p.screenshot(path="shots/plk_sum.png")
p.click("#pkMore"); p.wait_for_timeout(2500); print("q2 answers kept fresh:",len(p.evaluate("Object.keys(PLK.ans)")) , "stream:", p.evaluate("!!PCAM.stream"))
p.evaluate("closeSheet()"); p.wait_for_timeout(500); print("cam stopped after close:", p.evaluate("!PCAM.stream"))
# phone size
m=br.new_context(viewport={"width":400,"height":860},device_scale_factor=2,locale="ar-SA",permissions=["camera"]); q=m.new_page(); q.on("pageerror",lambda e: errs.append(str(e)))
q.goto(URL); q.wait_for_timeout(800); q.evaluate("localStorage.clear()"); q.reload(); q.wait_for_timeout(800); q.click("#guestBtn"); q.wait_for_selector("#grid .card")
q.evaluate("openPlk()"); q.wait_for_timeout(900); q.screenshot(path="shots/plk_m_home.png", full_page=True)
q.click("#pkGo"); q.wait_for_timeout(4000); q.screenshot(path="shots/plk_m_scan.png", full_page=True)
print("ERRORS",errs if errs else "none"); br.close(); pw.stop()
