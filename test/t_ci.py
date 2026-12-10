from helpers import *
import datetime
r=Run()
_np=r.ctx.new_page
def _pg():
    p=_np(); p.clock.install(time=datetime.datetime(2026,12,13,8,40,tzinfo=datetime.timezone(datetime.timedelta(hours=3)))); p.clock.resume(); return p
r.ctx.new_page=_pg
t=teacher(r); add_students(t,["عبدالله","محمد","فيصل"]); t.wait_for_timeout(1200)
cs=codes(t)
t.set_viewport_size({"width":1280,"height":860})
if t.evaluate("isWeekend(todayKey())"): print("weekend today — skipping"); r.close(); raise SystemExit
t.evaluate("openAttendance()"); t.wait_for_timeout(600); t.click("#attCi"); t.wait_for_timeout(1000); r.shot(t,"ci_t0")
kids=[]
for i in range(2):
    k=r.page("kid%d"%i); k.set_viewport_size({"width":400,"height":860}); k.click('#kidBtn'); k.fill('#kCode', cs[i][1]); k.click('#kGo'); k.wait_for_selector('#kid.show',timeout=8000); k.wait_for_timeout(1500); kids.append(k)
r.shot(kids[0],"ci_k0")
kids[0].click("#ciMe",force=True); kids[0].wait_for_timeout(800); r.shot(kids[0],"ci_k1")
t.evaluate("CI.late=0.0001"); kids[1].wait_for_timeout(300); kids[1].click("#ciMe",force=True)
t.wait_for_timeout(1500); r.shot(t,"ci_t1")
print("seen:", t.evaluate("JSON.stringify({t0:CI.t0,late:CI.late,seen:CI.seen,now:Date.now()})"))
t.click("#ciEnd"); t.wait_for_timeout(800); r.shot(t,"ci_t2")
print("att:", t.evaluate("JSON.stringify(Object.fromEntries(cls().students.map(s=>[s.name,attOf(cls(),todayKey(),s.id)])))"))
kids[0].wait_for_timeout(2500); print("kid overlay gone:", kids[0].locator("#klive").count()==0)
r.close()
