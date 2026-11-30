from helpers import *
r = Run()
p = r.page("t"); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(800)
p.click("#guestBtn"); p.wait_for_selector("#grid .card"); p.wait_for_timeout(400)
p.evaluate("openSettings()"); p.wait_for_timeout(600); p.click('[data-s="remote"]'); p.wait_for_timeout(600); r.shot(p,"ra_settings")
print("remote:", p.evaluate("S.remote"))
p.evaluate("closeSheet()"); p.wait_for_timeout(400); p.evaluate("openAttendance()"); p.wait_for_timeout(600)
ats=p.locator(".at")
ats.nth(0).click(); p.wait_for_timeout(200)   # p->a
ats.nth(1).click(); p.wait_for_timeout(200); ats.nth(1).click(); p.wait_for_timeout(200)  # q
for i in range(3): ats.nth(2).click(); p.wait_for_timeout(200)   # e
r.shot(p,"ra_att")
print(p.evaluate("(()=>{const d=cls().att[lastSchoolDay(todayKey())]; return [d.r, d.s]})()"))
print("labels:", p.evaluate("[...document.querySelectorAll('.at .s')].slice(0,4).map(x=>x.textContent)"))
p.click('[data-am="0"]'); p.wait_for_timeout(400)
print("after in-class:", p.evaluate("[...document.querySelectorAll('.at .s')].slice(0,4).map(x=>x.textContent)"))
for i in range(2): ats.nth(3).click(); p.wait_for_timeout(200)
r.shot(p,"ra_att2")
p.click("#attRep"); p.wait_for_timeout(500); r.shot(p,"ra_rep")
p.evaluate("closeSheet()"); p.wait_for_timeout(400); r.shot(p,"ra_home")
r.close()
