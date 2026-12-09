from helpers import *
r=Run()
p=r.page("t"); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(800)
p.click("#guestBtn"); p.wait_for_selector("#grid .card"); p.wait_for_timeout(400)
p.set_viewport_size({"width":1366,"height":860})
# some participation points this term + a homework
p.evaluate("""(()=>{const c=cls(); const now=Date.now(); c.students.forEach((s,i)=>{ for(let k=0;k<i*3;k++) c.log.push({t:now-k*3600e3,sid:s.id,v:1,k:'part'}); });
 c.hw=[{id:'h1',title:'واجب',due:now-86400e3,n:5,pts:1}]; c.students.forEach((s,i)=>{ if(i%2==0){ s.hwd={h1:[i%4==0?5:3,5]}; } }); save(); })()""")
p.evaluate("openKit()"); p.wait_for_timeout(600); p.click('.kt[data-k="gb"]'); p.wait_for_timeout(800); r.shot(p,"gb_empty")
p.click("#gbAuto"); p.wait_for_timeout(800)
inp=p.locator('tr[data-sid] .gbi[data-c="quiz"]')
for i in range(3): inp.nth(i).fill(str(15+i)); 
p.locator('tr[data-sid] .gbi[data-c="final"]').nth(0).fill("38"); p.locator('tr[data-sid] .gbi[data-c="task"]').nth(0).fill("19")
p.locator('tr[data-sid] .gbi[data-c="final"]').nth(1).fill("55"); p.locator('tr[data-sid] .gbi[data-c="final"]').nth(1).blur()
p.wait_for_timeout(900); r.shot(p,"gb_filled")
print("row0:", p.evaluate("JSON.stringify(cls().gb.m[GBT][[...cls().students].sort((a,b)=>a.name.localeCompare(b.name,'ar'))[0].id])"))
print("clamped final:", p.evaluate("cls().gb.m[GBT][[...cls().students].sort((a,b)=>a.name.localeCompare(b.name,'ar'))[1].id].final"))
p.click("#gbCols"); p.wait_for_timeout(600); r.shot(p,"gb_cols"); p.click("#gbAdd"); p.wait_for_timeout(300); print("sum warn:", p.locator(".gbsum.no").count())
p.click("#gbBk"); p.wait_for_timeout(500)
p.click('[data-tpl="tk"]'); p.wait_for_timeout(400); p.click("#askYes"); p.wait_for_timeout(700); r.shot(p,"gb_tk")
p.evaluate("window.print=()=>{}"); p.click("#gbPr"); p.wait_for_timeout(800)
m=r.br.new_context(viewport={"width":400,"height":860},device_scale_factor=2,locale="ar-SA"); q=m.new_page(); q.on("pageerror",lambda e: r.errors.append(str(e)))
q.goto(URL); q.wait_for_timeout(800); q.click("#guestBtn"); q.wait_for_selector("#grid .card"); q.evaluate("openGradebook()"); q.wait_for_timeout(800); r.shot(q,"gb_mobile")
r.close()
