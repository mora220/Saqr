"""Demo video of صقر for the landing page. The clock and every CSS animation are stepped by hand, one frame at a time,
so the result is smooth even on a machine without a GPU.   run: cd test && python3 mk_video.py"""
import os; os.environ["SAQR_GL"]="1"
from helpers import *
import datetime, shutil, subprocess
FPS=25; STEP=1000//FPS; OUT="/tmp/saqr_vid"; shutil.rmtree(OUT,ignore_errors=True); os.makedirs(OUT)
BANK=[{"id":"b1","title":"علوم خامس","subject":"علوم","grade":"الخامس الابتدائي","units":[{"id":"u1","name":"الفضاء","lessons":[{"id":"l1","name":"الكواكب","qs":[
 {"q":"أكبر كواكب المجموعة الشمسية هو","a":"المشتري","ch":["المشتري","المريخ","عطارد","الأرض"]},{"q":"الكوكب الأحمر هو","a":"المريخ","ch":["المريخ","زحل","الزهرة","نبتون"]},
 {"q":"أقرب كوكب إلى الشمس","a":"عطارد","ch":["عطارد","الأرض","المشتري","زحل"]},{"q":"الكوكب الذي له حلقات واضحة","a":"زحل","ch":["زحل","المريخ","عطارد","الزهرة"]}]}]}]}]
N=["عبدالله","محمد","فيصل","سلطان","عمر","يوسف","خالد","راكان","تركي","سعود","نواف","إبراهيم","ماجد","بدر","زياد"]
r=Run(); C=r.br.new_context(viewport={"width":1280,"height":720},locale="ar-SA"); C.add_init_script("try{localStorage.setItem('saqr.f3force','1')}catch(e){}")
p=C.new_page(); p.on("pageerror",lambda e: r.errors.append(str(e)))
p.clock.install(time=datetime.datetime(2026,12,13,8,40,tzinfo=datetime.timezone(datetime.timedelta(hours=3)))); p.clock.resume()
p.goto(URL); p.wait_for_timeout(500); p.evaluate("localStorage.clear(); localStorage.setItem('saqr.f3force','1')"); p.reload(); p.wait_for_timeout(4500)
p.evaluate("""()=>{ const s=document.createElement('style'); s.textContent='.vcap{position:fixed;left:0;right:0;bottom:34px;z-index:9999;display:flex;justify-content:center;pointer-events:none}.vcap b{background:#ffc21a;color:#1b2547;font:800 34px/1.35 Rubik;padding:10px 30px 12px;border-radius:18px;box-shadow:0 6px 0 #d99100}.vcur{position:fixed;z-index:9998;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(27,37,71,.28);border:4px solid #fff;pointer-events:none;left:640px;top:760px}#toast,.pwa{display:none!important}'; document.head.appendChild(s);
  const c=document.createElement('i'); c.className='vcur'; document.body.appendChild(c);
  window.vstep=ms=>document.getAnimations().forEach(a=>{ if(a._t===undefined){ a.pause(); a._t=0; } a._t+=ms; const e=a.effect&&a.effect.getComputedTiming().endTime; if(e!==Infinity&&a._t>=e) a.finish(); else a.currentTime=a._t; }); }""")
f=0; cur=[640,760]
def frame():
    global f; p.clock.run_for(STEP); p.evaluate(f"vstep({STEP})"); p.screenshot(path=f"{OUT}/{f:05d}.jpg",type="jpeg",quality=92); f+=1
def hold(s):
    for _ in range(round(s*FPS)): frame()
def cap(t): p.evaluate("t=>{ document.querySelectorAll('.vcap').forEach(e=>e.remove()); if(!t) return; const d=document.createElement('div'); d.className='vcap'; d.innerHTML='<b></b>'; d.firstChild.textContent=t; document.body.appendChild(d); d.firstChild.animate([{transform:'translateY(90px)'},{transform:'none'}],{duration:380,easing:'cubic-bezier(.2,1.5,.4,1)'}); }",t)
def go(loc,s=.55):
    b=loc.bounding_box(); x,y=b["x"]+b["width"]/2,b["y"]+b["height"]/2; n=round(s*FPS); x0,y0=cur
    for i in range(1,n+1):
        t=i/n; t=t*t*(3-2*t); cur[0],cur[1]=x0+(x-x0)*t,y0+(y-y0)*t; p.evaluate("([x,y])=>{ const c=document.querySelector('.vcur'); c.style.left=x+'px'; c.style.top=y+'px'; }",cur); frame()
def tap(loc,s=.55,js=False):
    go(loc,s); p.evaluate("document.querySelector('.vcur').animate([{transform:'scale(1)'},{transform:'scale(.6)'},{transform:'scale(1)'}],{duration:260})"); frame(); frame(); loc.evaluate("e=>e.click()"); 
p.clock.pause_at(datetime.datetime(2026,12,13,8,41,0,tzinfo=datetime.timezone(datetime.timedelta(hours=3))))
p.evaluate("document.querySelector('#loginFal .f3l')._l.play('wave')"); hold(2.4)
tap(p.locator("#guestBtn")); hold(.6)
p.evaluate("""([names,bank])=>{ const c=cls(); c.name="خامس أ"; c.students=[]; const A=["cap","glasses","bow","none","headband","star","sun","shemagh","party","chef","pilot","bowtie","scarf","none","hero"];
  names.forEach((n,i)=>c.students.push({id:uid(),name:n,points:[14,23,9,31,5,19,12,27,8,16,21,6,11,64,3][i],pos:6+i%5,neg:i%3,look:{body:BODY[i%BODY.length],acc:A[i]}})); S.banks=bank; saveBanks(); GSET.src='bank'; GSET.bank='b1'; GSET.unit='*'; GSET.lesson='*'; srcInit=true; save(); render(); }""",[N,BANK])
for _ in range(40): p.clock.run_for(200); p.wait_for_timeout(120)
cap("كل طالب صقر على وكره"); hold(2.6)
cap(""); tap(p.locator("#grid .card[data-id]").nth(3)); hold(1.3); cap("نقطة على المشاركة"); tap(p.locator("#skills .skill").first); hold(2.4)
cap("خرج من البيضة وصار صقراً!"); hold(2.6); cap(""); p.evaluate("closeSheet()"); hold(.8)
tap(p.locator('.tb[data-tab="att"]')); hold(.7); cap("الحضور بضغطة"); tap(p.locator(".at").nth(4)); hold(.5); tap(p.locator(".at").nth(9)); hold(.25); p.locator(".at").nth(9).evaluate("e=>e.click()"); hold(1.3)
cap(""); tap(p.locator('.tb[data-tab="kit"]')); hold(1.0); cap("وأدوات الحصة كلها"); hold(1.7)
cap(""); tap(p.locator('.tb[data-tab="games"]')); hold(1.1); cap("ألعاب لأي مادة"); hold(1.9); cap("")
p.evaluate("TUG={teams:teamsOf(2),goal:3,pos:0,wins:[0,0],q:withChoices(nextQ()),lock:false}; tugView(false)"); hold(1.6)
for side in (0,1,0):
    a=p.evaluate("TUG.q.a"); tap(p.locator(f".tside >> nth={side}").locator(".tso", has_text=a).first,.45); hold(1.9)
p.evaluate("closeSheet()"); hold(.5); p.evaluate("openEdit(cls().students[7].id)"); hold(.6); cap("إكسسوارات يفتحها بنقاطه"); hold(.8)
for k in ("astro","wizard","shemagh"):
    p.evaluate("k=>document.querySelector('.acc[data-a=\"'+k+'\"]').click()",k); hold(1.15)
cap(""); p.evaluate("""()=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;z-index:9000;background:#ffc21a;display:flex;flex-direction:column;align-items:center;justify-content:center'; d.innerHTML='<img src="f3/c_class.webp" style="width:560px"><b style="font:900 96px/1.1 Rubik;color:#1b2547">صقر</b><span style="font:650 30px Rubik;color:#1b2547;margin-top:10px" dir=ltr>saqr.mawhibax.com</span>'; document.body.appendChild(d); d.animate([{transform:'translateY(100%)'},{transform:'none'}],{duration:450,easing:'cubic-bezier(.2,.9,.3,1)'}); document.querySelector('.vcur').remove(); }"""); hold(3)
r.close(); print(f,"frames")
D="../src/landing"
subprocess.run(["ffmpeg","-y","-loglevel","error","-framerate",str(FPS),"-i",f"{OUT}/%05d.jpg","-c:v","libx264","-preset","slow","-crf","25","-pix_fmt","yuv420p","-movflags","+faststart",f"{D}/demo.mp4"],check=True)
