from helpers import *
r=Run()
t=teacher(r); add_students(t,["عبدالله","محمد"]); t.wait_for_timeout(1200)
t.evaluate("""S.banks=[{id:'b1',title:'علوم',subject:'علوم',units:[{id:'u1',name:'الكواكب',lessons:[{id:'l1',name:'د1',qs:[
 {q:'أكبر كوكب',a:'المشتري'},{q:'الكوكب الأحمر',a:'المريخ'},{q:'أقرب كوكب للشمس',a:'عطارد'},{q:'نعيش على كوكب',a:'الأرض'},{q:'كوكب له حلقات',a:'زحل'},{q:'5 × 6',a:'30'}]}]}]}]; saveBanks(); GSET.bank='b1';""")
cs=codes(t)
t.set_viewport_size({"width":1280,"height":860})
t.evaluate("openKit()"); t.wait_for_timeout(600); t.click('.kt[data-k="prac"]'); t.wait_for_timeout(700); r.shot(t,"pr_t0")
t.click('[data-per="3"]'); t.wait_for_timeout(400); t.click("#prOn"); t.wait_for_timeout(1500); r.shot(t,"pr_t1")
k=r.page("kid"); k.set_viewport_size({"width":400,"height":860}); k.click('#kidBtn'); k.fill('#kCode', cs[0][1]); k.click('#kGo'); k.wait_for_selector('#kid.show',timeout=8000); k.wait_for_timeout(1500)
print("card:", k.is_visible("#kPracCard")); k.locator("#kPracCard").scroll_into_view_if_needed(); r.shot(k,"pr_kcard")
k.click("#kPrGo"); k.wait_for_timeout(800); r.shot(k,"pr_k_q1")
ans={"أكبر كوكب":"المشتري","الكوكب الأحمر":"المريخ","أقرب كوكب للشمس":"عطارد","نعيش على كوكب":"الأرض","كوكب له حلقات":"زحل","5 × 6":"30"}
for i in range(9):
    q=k.inner_text("#kprac .klqt").strip(); a=ans[q]
    if i==6: k.locator("#kprac [data-pi]:not(:has-text('%s'))"%a).first.click(); k.wait_for_timeout(1900)
    else: k.locator("#kprac [data-pi]", has_text=a).first.click(); k.wait_for_timeout(1100)
    if i==4: r.shot(k,"pr_k_lv2")
print("kid state:", k.evaluate("JSON.stringify((({lvl,ok,n,run})=>({lvl,ok,n,run}))(PR.st))"), "choices now:", k.locator("#kprac [data-pi]").count())
r.shot(k,"pr_k_after")
k.click("#kpX"); k.wait_for_timeout(1200)
t.wait_for_timeout(2500)
print("teacher points:", t.evaluate("cls().students.map(s=>s.name+':'+s.points)"), "log:", t.evaluate("cls().log.filter(l=>l.k==='prac').length"))
r.shot(t,"pr_t2")
r.close()
