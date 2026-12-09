from helpers import *
import datetime
r=Run()
ctx=r.br.new_context(viewport={"width":1280,"height":820},locale="ar-SA",timezone_id="Asia/Riyadh")
p=ctx.new_page(); p.on("pageerror",lambda e: r.errors.append(str(e)))
# Sunday 2026-12-13 08:40 Riyadh → period 3 (08:30-09:15)
p.clock.install(time=datetime.datetime(2026,12,13,8,40,tzinfo=datetime.timezone(datetime.timedelta(hours=3))))
p.goto(URL); p.wait_for_timeout(800); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(800)
p.click("#guestBtn"); p.wait_for_selector("#grid .card"); p.wait_for_timeout(400)
p.evaluate("S.classes.push({id:'c2',name:'سادس ب',created:Date.now(),students:[{id:'x1',name:'سعد',points:3,look:{body:BODY[2],acc:'none'}}],log:[]}); save(); render();")
p.evaluate("openTimetable()"); p.wait_for_timeout(600)
p.select_option('[data-slot="0-2"]', 'c2'); p.select_option('[data-slot="0-3"]', value=p.evaluate("S.classes[0].id")); p.select_option('[data-slot="1-0"]', 'c2')
p.wait_for_timeout(300); r.shot(p,"tt_edit")
p.click("#ttOk"); p.wait_for_timeout(800)
print("cur class:", p.evaluate("cls().name"), "| bar:", p.inner_text("#ttBar").replace("\n"," "))
r.shot(p,"tt_bar")
p.click("#ttAtt"); p.wait_for_timeout(700); print("att open:", p.locator(".agrid").count())
p.evaluate("closeSheet()"); p.wait_for_timeout(300)
# teacher switches manually -> no auto switch back in the same period
p.evaluate("S.cur=S.classes[0].id; save(); render()"); p.wait_for_timeout(300); p.evaluate("ttTick()"); print("stays manual:", p.evaluate("cls().name"))
# 09:30 break → next period
p.clock.set_fixed_time(datetime.datetime(2026,12,13,9,30,tzinfo=datetime.timezone(datetime.timedelta(hours=3)))); p.evaluate("ttTick()"); p.wait_for_timeout(300)
print("next:", p.inner_text("#ttBar").replace("\n"," ")); r.shot(p,"tt_next")
r.close()
