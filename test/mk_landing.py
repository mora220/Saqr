# real screenshots of صقر with demo data, for the landing page
import os; os.environ["SAQR_GL"]="1"
from helpers import *
from PIL import Image
import io, json, datetime
BANK=[{"id":"b1","title":"علوم خامس","subject":"علوم","grade":"الخامس الابتدائي","units":[{"id":"u1","name":"الفضاء","lessons":[{"id":"l1","name":"الكواكب","qs":[
 {"q":"أكبر كواكب المجموعة الشمسية هو","a":"المشتري","ch":["المشتري","المريخ","عطارد","الأرض"]},
 {"q":"الكوكب الأحمر هو","a":"المريخ","ch":["المريخ","زحل","الزهرة","نبتون"]},
 {"q":"أقرب كوكب إلى الشمس","a":"عطارد","ch":["عطارد","الأرض","المشتري","زحل"]},
 {"q":"الكوكب الذي له حلقات واضحة","a":"زحل","ch":["زحل","المريخ","عطارد","الزهرة"]}]}]}]}]
NAMES=["عبدالله","محمد","فيصل","سلطان","عمر","يوسف","خالد","راكان","تركي","سعود","نواف","إبراهيم","ماجد","بدر","زياد","حمد"]
def save(page, name, w):
    page.evaluate("window.F3&&F3.settled()"); page.wait_for_timeout(500)
    page.evaluate(r"""(()=>{ const fix=el=>{ if(el.nodeType===3){ el.nodeValue=el.nodeValue.replace(/https?:\/\/localhost:8765\//g,'https://saqr.mawhibax.com/'); } else el.childNodes.forEach(fix); }; fix(document.body); })()""")
    png=page.screenshot()
    im=Image.open(io.BytesIO(png)).convert("RGB"); h=round(im.height*w/im.width); im=im.resize((w,h),Image.LANCZOS)
    im.save(f"../src/landing/{name}.webp","WEBP",quality=82,method=6); print(name, im.size)
r=Run()
def ctx(w,h,dpr):
    c=r.br.new_context(viewport={"width":w,"height":h},device_scale_factor=dpr,locale="ar-SA"); c.add_init_script("try{localStorage.setItem('saqr.f3force','1')}catch(e){}"); return c
# ---- teacher (cloud mock) ----
D=ctx(1440,900,1.5)
_np=D.new_page
def _pg():
    p=_np(); p.clock.install(time=datetime.datetime(2026,12,13,8,40,tzinfo=datetime.timezone(datetime.timedelta(hours=3)))); p.clock.resume(); return p
D.new_page=_pg
t=D.new_page(); t.on("pageerror",lambda e: r.errors.append(str(e)))
t.goto(URL); t.wait_for_timeout(800); t.evaluate("localStorage.clear(); sessionStorage.clear()"); t.reload(); t.wait_for_timeout(900)
t.click("#gBtn"); t.wait_for_selector("#grid .empty, #grid .card", timeout=8000); t.wait_for_timeout(800)
t.evaluate("USER.displayName='أحمد السالم'")
t.evaluate("""([names,bank])=>{ const c=cls(); c.name="خامس أ"; const A=["cap","glasses","bow","grad","headband","star","sun","flower","party","chef","pilot","bowtie","scarf","antenna","hero","headphones"];
  names.forEach((n,i)=>c.students.push({id:uid(),name:n,points:[14,23,8,31,5,19,12,27,9,16,21,6,11,64,3,17][i],pos:6+i%5,neg:i%3,look:{body:[...BODY,"#00b8a9","*galaxy"][i%(BODY.length+2)],acc:A[i%A.length]}}));
  ensureCodes(); S.banks=bank; saveBanks(); GSET.src='bank'; GSET.bank='b1'; GSET.unit='*'; GSET.lesson='*'; srcInit=true; save(); render(); }""",[NAMES,BANK])
t.wait_for_timeout(1500); save(t,"home",1400)
t.evaluate("openGames()"); t.wait_for_timeout(1600); save(t,"games",1400)
t.evaluate("TUG={teams:teamsOf(2),goal:3,pos:1,wins:[1,0],q:withChoices(nextQ()),lock:false}; tugView(false)"); t.wait_for_timeout(1600); save(t,"tug",1400)
t.evaluate("closeSheet()"); t.wait_for_timeout(500)
t.evaluate("""(()=>{ PLK={cid:cls().id,n:3,hist:[],camOn:false,q:{q:'أكبر كواكب المجموعة الشمسية هو',ch:['المشتري','المريخ','عطارد','الأرض'],a:'المشتري'},ans:{},reveal:false};
  plkCards(cls()); cls().students.forEach((s,i)=>{ if(i<14) PLK.ans[s.id]=[0,0,0,1,0,0,2,0,0,0,1,0,0,3][i]; }); plkReveal(); })()"""); t.wait_for_timeout(2500); save(t,"plk",1400)
t.evaluate("plkCamStop(); PLK=null; closeSheet()"); t.wait_for_timeout(500)
t.evaluate("openAttendance()"); t.wait_for_timeout(700)
ats=t.locator(".at"); ats.nth(3).click(); t.wait_for_timeout(150); ats.nth(7).click(); t.wait_for_timeout(150); ats.nth(7).click(); t.wait_for_timeout(150); ats.nth(7).click(); t.wait_for_timeout(1200); save(t,"att",1400)
t.evaluate("closeSheet()"); t.wait_for_timeout(400)
t.evaluate("""(()=>{ const c=cls(); openGradebook('t1'); gbAutoFill(c,'t1'); const m=c.gb.m.t1; c.students.forEach((s,i)=>{ m[s.id]=m[s.id]||{}; m[s.id].part=[10,9,8,10,7,9][i%6]; m[s.id].hw=[10,8,9,10,6,9][i%6]; m[s.id].task=[19,17,18,20,15,16][i%6]; m[s.id].quiz=[18,16,19,20,14,17][i%6]; m[s.id].final=[37,34,38,40,30,35][i%6]; }); save(); openGradebook('t1'); })()"""); t.wait_for_timeout(1400); save(t,"gb",1400)
t.evaluate("closeSheet()"); t.wait_for_timeout(400)
t.evaluate("cls().students.forEach((s,i)=>{ if(i%3!==2) s.phone='9665'+String(10000000+i*1111111).slice(0,8); }); openAttendance()"); t.wait_for_timeout(500)
t.evaluate("openWa('week')"); t.wait_for_timeout(600); t.locator("[data-prev]").nth(1).click(); t.wait_for_timeout(800); save(t,"wa",1400)
t.evaluate("closeSheet()"); t.wait_for_timeout(400)
cs=t.evaluate("cls().students.map(s=>s.code)")
# open practice & a remote game so the student screens have content
t.evaluate("openPractice()"); t.wait_for_timeout(500); t.click("#prOn"); t.wait_for_timeout(1500); t.evaluate("closeSheet()"); t.wait_for_timeout(400)
# ---- student phone ----
M=D  # same browser storage so the mock cloud is shared
k=D.new_page(); k.set_viewport_size({"width":390,"height":844}); k.on("pageerror",lambda e: r.errors.append(str(e)))
k.goto(URL); k.wait_for_timeout(900); k.click('#kidBtn'); k.fill('#kCode', cs[13]); k.click('#kGo'); k.wait_for_selector('#kid.show',timeout=8000); k.wait_for_timeout(2500)
save(k,"m_kid",600)
k.click("#kStyle"); k.wait_for_timeout(1200); save(k,"m_wardrobe",600); k.evaluate("closeSheet()"); k.wait_for_timeout(500)
k.click("#kPrGo"); k.wait_for_timeout(1300); save(k,"m_prac",600); k.click("#kpX"); k.wait_for_timeout(600)
t.evaluate("openRemoteGames('quiz')"); t.wait_for_timeout(600); t.evaluate("RSET.nq=5"); t.click("#rgGo"); t.wait_for_timeout(2000)
save(t,"rg_lobby",1400)
t.click("#rlGo"); t.wait_for_timeout(4500); k.wait_for_timeout(1500); save(k,"m_live",600); save(t,"rg_q",1400)
t.evaluate("rlStop(); closeSheet()"); t.wait_for_timeout(300)
# teacher phone view
T2=D.new_page(); T2.set_viewport_size({"width":390,"height":844}); T2.goto(URL); T2.wait_for_timeout(900)
if T2.locator("#gBtn").is_visible(): T2.click("#gBtn")
T2.wait_for_selector("#grid .card",timeout=8000); T2.wait_for_timeout(1500); save(T2,"m_home",600)
r.close()
