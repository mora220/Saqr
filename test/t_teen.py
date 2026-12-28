# مظهر المتوسط والثانوي: شعار بدل الصقر الكرتوني + أسماء مستويات أنضج
from helpers import *
r=Run(); t=teacher(r)
add_students(t,["عبدالله","محمد","فيصل","سلطان","عمر","يوسف"])
print("guess:", t.evaluate("()=>[guessStage('خامس أ'),guessStage('أول متوسط ب'),guessStage('2م'),guessStage('ثالث ثانوي'),guessStage('1 ث')]"))
t.evaluate("()=>{ const c=cls(); c.students.forEach((s,i)=>{ s.points=[0,5,12,35,61,80][i]; s.look.body=[BODY[1],BODY[3],'*galaxy',BODY[6],BODY[7],BODY[2]][i]; }); c.stage='m'; save(); render(); }")
t.wait_for_timeout(800); r.shot(t,"teen_home")
print("emblems:", t.evaluate("()=>document.querySelectorAll('#grid .fal.emb').length"), "levels:", t.evaluate("()=>[...document.querySelectorAll('#grid .card small, #grid .scard small')].slice(0,6).map(e=>e.textContent).join(' | ')"))
t.evaluate("()=>openClassMenu()"); t.wait_for_timeout(500); r.shot(t,"teen_menu")
t.click("[data-stg=p]"); t.wait_for_timeout(600); print("back to kid emblems:", t.evaluate("()=>document.querySelectorAll('#grid .fal.emb').length"))
t.click("[data-stg=s]"); t.wait_for_timeout(400); t.evaluate("()=>closeSheet()")
code=codes(t)[3][1]
k=r.page("kid"); k.set_viewport_size({"width":400,"height":860}); k.click("#kidBtn"); k.fill("#kCode", code); k.click("#kGo"); k.wait_for_selector("#kid.show",timeout=8000); k.wait_for_timeout(2000); r.shot(k,"teen_kid")
print("kid emblem:", k.evaluate("()=>!!document.querySelector('#kFal .fal.emb')"), k.inner_text("#kStyle"))
k.click("#kStyle"); k.wait_for_timeout(600); r.shot(k,"teen_wardrobe"); print("tabs:", k.evaluate("()=>[...document.querySelectorAll('[data-wc]')].map(b=>b.textContent)"))
r.close()
# إطارات وألقاب
r=Run(); t=teacher(r); add_students(t,["سلطان","فهد"])
t.evaluate("()=>{ const c=cls(); c.stage='s'; c.students[0].points=72; c.students[1].points=8; save(); render(); }"); t.wait_for_timeout(500)
code=codes(t)[0][1]
k=r.page("kid"); k.set_viewport_size({"width":400,"height":860}); k.click("#kidBtn"); k.fill("#kCode", code); k.click("#kGo"); k.wait_for_selector("#kid.show",timeout=8000); k.wait_for_timeout(1500)
k.click("#kStyle"); k.wait_for_timeout(500); k.click("[data-wc=frame]"); k.wait_for_timeout(300); r.shot(k,"teen_frames")
print("locked frames:", k.evaluate("()=>[...document.querySelectorAll('[data-fr].lock')].map(b=>b.dataset.fr)"))
k.click("[data-fr=roy]"); k.click("[data-wc=title]"); k.wait_for_timeout(300); r.shot(k,"teen_titles")
k.click("[data-ti='5']"); k.wait_for_timeout(200); k.click("#ksSave"); k.wait_for_timeout(2500)
print("kid name:", k.inner_text("#kName").replace("\n"," "))
t.wait_for_timeout(2500); t.evaluate("()=>render()"); t.wait_for_timeout(500)
print("teacher card:", t.evaluate("()=>document.querySelector('#grid .card .lv').textContent"), t.evaluate("()=>cls().students[0].look.acc"))
r.shot(t,"teen_card"); r.close()
