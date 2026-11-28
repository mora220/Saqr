from helpers import *
import json
BANK = [{"id":"b1","title":"رياضيات خامس","subject":"رياضيات","grade":"الخامس الابتدائي","units":[
  {"id":"u1","name":"المعادلات","lessons":[{"id":"l1","name":"كتابة المعادلات","qs":[
   {"q":"لدى خالد عدد من الكتب (ك)، اشترى 4 كتب جديدة فأصبح لديه 10 كتب. المعادلة التي تمثل هذه المسألة هي:","a":"ك + 4 = 10","ch":["ك + 4 = 10","ك - 4 = 10","4 ك = 10","ك = 4"]},
   {"q":"قيمة س في المعادلة س + 3 = 8","a":"5","ch":["5","11","3","8"]},
   {"q":"ناتج 6 × 7","a":"42","ch":["42","36","48","49"]}]}]},
  {"id":"u2","name":"الكسور","lessons":[{"id":"l2","name":"الكسور العشرية","qs":[
   {"q":"0.5 تساوي","a":"نصف","ch":["نصف","ربع","ثلث","خمس"]},{"q":"ربع = ؟","a":"0.25","ch":["0.25","0.4","0.5","0.2"]},{"q":"10 ÷ 2","a":"5","ch":["5","2","20","8"]}]}]},
  {"id":"u3","name":"الهندسة","lessons":[{"id":"l3","name":"الأشكال","qs":[{"q":"عدد أضلاع المثلث","a":"3","ch":["3","4","5","6"]},{"q":"المربع له كام ضلع","a":"4","ch":["4","3","5","6"]}]}]}]}]
r = Run()
d = r.br.new_context(viewport={"width":1366,"height":820}, locale="ar-SA")
p = d.new_page(); p.on("pageerror", lambda e: r.errors.append(str(e)))
p.goto(URL); p.wait_for_timeout(800); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(800)
p.click("#guestBtn"); p.wait_for_selector("#grid .card"); p.wait_for_timeout(500)
p.evaluate("b=>{ S.banks=b; saveBanks(); GSET.src='bank'; GSET.bank='b1'; GSET.unit='u1'; GSET.lesson='*'; srcInit=true; }", BANK)
ANS = {q["q"]:q["a"] for u in BANK[0]["units"] for l in u["lessons"] for q in l["qs"]}
# cloud: long question must not cover the clouds
p.evaluate("CG={rounds:50,who:'none',round:0,score:0,streak:0}; lastQ=null"); 
for i in range(6):
    p.evaluate("cloudRound()"); p.wait_for_timeout(900)
    if "خالد" in p.inner_text(".cq"): break
ov = p.evaluate("""(()=>{ const q=document.querySelector('.cq').getBoundingClientRect(); return [...document.querySelectorAll('.cloud')].map(c=>{ const r=c.getBoundingClientRect(); return Math.round(r.top-q.bottom); }); })()""")
print("cloud gap below question (px, must be >=0):", ov)
p.screenshot(path="shots/g_cloud.png")
# tug split
p.evaluate("TUG={teams:teamsOf(2),goal:3,pos:0,wins:[0,0],q:withChoices(nextQ()),lock:false}; tugView(false)"); p.wait_for_timeout(700)
p.screenshot(path="shots/g_tug.png")
q = p.inner_text("#ts0 .tsq").strip(); a = ANS[q]
p.locator('#ts0 .tso', has_text=a).first.click(); p.wait_for_timeout(500)
p.screenshot(path="shots/g_tug_win.png")
print("tug pos after right answer:", p.evaluate("TUG.pos"), p.evaluate("TUG.wins"))
p.wait_for_timeout(1600)
q = p.inner_text("#ts0 .tsq").strip(); a = ANS[q]
p.locator('#ts1 .tso:not(:has-text("%s"))' % a).first.click(); p.wait_for_timeout(300)
p.locator('#ts0 .tso:not(:has-text("%s"))' % a).first.click(); p.wait_for_timeout(600)
p.screenshot(path="shots/g_tug_bothwrong.png")
print("tug pos after both wrong:", p.evaluate("TUG.pos"))
# race turn-based
p.evaluate("""const here=cls().students; const teams=TEAMS.slice(0,3).map(t=>({name:t.n,color:t.c,members:[],score:0})); here.forEach((s,i)=>teams[i%3].members.push(s.id)); RACE={teams,goal:5,turn:0,q:withChoices(nextQ()),shown:false,done:false}; raceView(false)""")
p.wait_for_timeout(700); p.screenshot(path="shots/g_race.png")
q = p.inner_text(".qcard").strip(); a = ANS[q]
p.locator('.ktiles .kt2', has_text=a).first.click(); p.wait_for_timeout(1600)
print("race scores:", p.evaluate("RACE.teams.map(t=>t.score)"), "turn:", p.evaluate("RACE.turn"))
# jeopardy
p.evaluate("closeSheet()"); p.wait_for_timeout(400); p.evaluate("jepSetup()"); p.wait_for_timeout(500); p.click("#jpGo"); p.wait_for_timeout(1200)
p.click('.jc[data-c="0"][data-r="0"]'); p.wait_for_timeout(1000)
p.screenshot(path="shots/g_jep.png")
q = p.inner_text("#jcard .jq").strip(); a = ANS.get(q)
if a: p.locator('#jcard .kt2', has_text=a).first.click()
p.wait_for_timeout(1500)
print("jep scores:", p.evaluate("JEP.teams.map(t=>t.score)"), "turn:", p.evaluate("JEP.turn"))
# attendance: today is a weekend day?
print("today:", p.evaluate("todayKey()"), "weekend:", p.evaluate("isWeekend(todayKey())"), "att opens:", p.evaluate("lastSchoolDay(todayKey())"))
p.evaluate("closeSheet()"); p.wait_for_timeout(300); p.click('.tb[data-tab="att"]'); p.wait_for_timeout(700); p.screenshot(path="shots/g_att.png")
days=[]
for i in range(6):
    days.append(p.evaluate("document.querySelector('.dnav .dt b').textContent")); p.click("#dPrev"); p.wait_for_timeout(250)
print("days back:", days)
# zoom setting
print("zoom meta default:", p.evaluate("document.getElementById('vp').content"))
p.click('.tb[data-tab="settings"]'); p.wait_for_timeout(600); p.click('[data-s="zoom"]'); p.wait_for_timeout(400)
print("zoom on meta:", p.evaluate("document.getElementById('vp').content"), p.evaluate("lsGet('saqr.zoom')"))
p.reload(); p.wait_for_timeout(800); print("after reload zoomok:", p.evaluate("document.documentElement.classList.contains('zoomok')"))
r.close()
