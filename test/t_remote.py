# الألعاب عن بعد: teacher hosts, 3 students join from their own pages and answer
from helpers import *
import sys
MODE = sys.argv[1] if len(sys.argv)>1 else "quiz"
r = Run()
t = teacher(r)
add_students(t, ["عبدالله","محمد","فيصل","سلطان"])
t.wait_for_timeout(1500)
t.evaluate("""S.banks=[{id:'b1',title:'علوم',subject:'علوم',units:[{id:'u1',name:'الوحدة',lessons:[{id:'l1',name:'د1',qs:[
 {q:'أكبر كوكب في المجموعة الشمسية',a:'المشتري',ch:['المشتري','المريخ','عطارد','الأرض']},{q:'الكوكب الأحمر',a:'المريخ',ch:['المريخ','زحل','الأرض','نبتون']},
 {q:'أقرب كوكب للشمس',a:'عطارد',ch:['عطارد','الزهرة','الأرض','المشتري']}]}]}]}]; saveBanks(); GSET.bank='b1';""")
cs = codes(t); print("codes", cs)
t.set_viewport_size({"width":1280,"height":860})
t.evaluate("openGames()"); t.wait_for_timeout(900); r.shot(t, "rg_menu")
t.evaluate(f"openRemoteGames('{MODE}')"); t.wait_for_timeout(800); r.shot(t, "rg_setup_"+MODE)
t.evaluate("RSET.nq=3"); t.click("#rgGo"); t.wait_for_timeout(1000)
kids=[]
for i in range(3):
    k = r.page("kid%d"%i); k.click('#kidBtn'); k.fill('#kCode', cs[i][1]); k.click('#kGo'); k.wait_for_selector('#kid.show', timeout=8000); k.wait_for_timeout(1200)
    kids.append(k)
t.wait_for_timeout(1200); r.shot(t, "rg_lobby_"+MODE); r.shot(kids[0], "rg_kid_lobby_"+MODE)
print("joined:", t.evaluate("Object.keys(RL.joined).length"))
t.click("#rlGo"); t.wait_for_timeout(4200)
for qn in range(3):
    t.wait_for_timeout(800)
    r.shot(t, f"rg_q{qn}_{MODE}")
    a = t.evaluate("RL.q.a")
    for i,k in enumerate(kids):
        k.wait_for_selector("#klive [data-ki]", timeout=8000); 
        if qn==0 and i==0: r.shot(k, "rg_kid_q_"+MODE)
        btns = k.locator("#klive [data-ki]")
        if i < 2: k.locator("#klive [data-ki]", has_text=a).first.click()
        else: k.locator("#klive [data-ki]:not(:has-text('%s'))" % a).first.click()
        k.wait_for_timeout(500)
    r.shot(kids[0], "rg_kid_sent_"+MODE)
    t.wait_for_timeout(2500)
    print("ph", t.evaluate("RL&&RL.ph"), "ans", t.evaluate("RL&&Object.keys(RL.ans||{}).length"))
    r.shot(t, f"rg_rev{qn}_{MODE}"); 
    if qn==0: r.shot(kids[0], "rg_kid_rev_ok_"+MODE); r.shot(kids[2], "rg_kid_rev_no_"+MODE)
    if t.evaluate("RL.ph")=="end": break
    t.click("#rlNx"); t.wait_for_timeout(1500)
if t.evaluate("RL&&RL.ph")!="end": t.click("#rlNx")
t.wait_for_timeout(2500); r.shot(t, "rg_end_"+MODE); r.shot(kids[0], "rg_kid_end_"+MODE)
print("points:", t.evaluate("cls().students.map(s=>s.points)"))
t.click("#rlDone"); t.wait_for_timeout(1500)
print("kid overlay after off:", kids[1].locator("#klive").count())
r.close()
