# short demo video of صقر for the landing page
from helpers import *
import datetime, glob, os, shutil
exec(open("mk_landing.py").read().split("NAMES=")[0].split("from PIL")[0].replace("from helpers import *",""))
BANK=[{"id":"b1","title":"علوم خامس","subject":"علوم","grade":"الخامس الابتدائي","units":[{"id":"u1","name":"الفضاء","lessons":[{"id":"l1","name":"الكواكب","qs":[
 {"q":"أكبر كواكب المجموعة الشمسية هو","a":"المشتري","ch":["المشتري","المريخ","عطارد","الأرض"]},{"q":"الكوكب الأحمر هو","a":"المريخ","ch":["المريخ","زحل","الزهرة","نبتون"]},
 {"q":"أقرب كوكب إلى الشمس","a":"عطارد","ch":["عطارد","الأرض","المشتري","زحل"]},{"q":"الكوكب الذي له حلقات واضحة","a":"زحل","ch":["زحل","المريخ","عطارد","الزهرة"]}]}]}]}]
shutil.rmtree("vid",ignore_errors=True)
r=Run()
C=r.br.new_context(viewport={"width":1280,"height":720},locale="ar-SA",record_video_dir="vid",record_video_size={"width":1280,"height":720})
p=C.new_page(); p.clock.install(time=datetime.datetime(2026,12,13,8,40,tzinfo=datetime.timezone(datetime.timedelta(hours=3)))); p.clock.resume(); p.on("pageerror",lambda e: r.errors.append(str(e)))
p.goto(URL); p.wait_for_timeout(800); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(1200)
p.click("#guestBtn"); p.wait_for_selector("#grid .card"); 
p.evaluate("b=>{ S.banks=b; saveBanks(); GSET.src='bank'; GSET.bank='b1'; GSET.unit='*'; GSET.lesson='*'; srcInit=true; }", BANK)
p.wait_for_timeout(1500)
cards=p.locator("#grid .card[data-id]")
for i in (1,4):
    cards.nth(i).click(); p.wait_for_timeout(900); p.locator("#skills .skill").first.click(); p.wait_for_timeout(2200)
p.evaluate("openGames()"); p.wait_for_timeout(2200)
p.evaluate("TUG={teams:teamsOf(2),goal:3,pos:0,wins:[0,0],q:withChoices(nextQ()),lock:false}; tugView(false)"); p.wait_for_timeout(2000)
for side in (0,1,0):
    a=p.evaluate("TUG.q.a"); p.locator(f".tside >> nth={side}").locator(".tso", has_text=a).first.click(force=True); p.wait_for_timeout(2600)
p.evaluate("closeSheet()"); p.wait_for_timeout(800)
p.evaluate("openAttendance()"); p.wait_for_timeout(1400); p.locator(".at").nth(2).click(); p.wait_for_timeout(700); p.locator(".at").nth(5).click(); p.wait_for_timeout(500); p.locator(".at").nth(5).click(); p.wait_for_timeout(1500)
p.evaluate("closeSheet()"); p.wait_for_timeout(1500)
v=p.video.path(); C.close(); r.close()
os.makedirs("landing",exist_ok=True)
print(v)
