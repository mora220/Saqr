from helpers import *
r=Run()
p=r.page("t"); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(800)
p.click("#guestBtn"); p.wait_for_selector("#grid .card"); p.wait_for_timeout(400)
p.set_viewport_size({"width":1200,"height":860})
p.evaluate("""(()=>{ const c=cls(), s=c.students[0]; s.points=120; s.hwd={a:[5,5],b:[4,4],c:[3,3],d:[6,6],e:[2,2]}; s.pracBest=5;
 let d=new Date(); let n=0; c.att=c.att||{}; while(n<5){ const k=dkey(d); if(!isWeekend(k)){ c.att[k]={s:{},t:Date.now()}; n++; } d=new Date(d-864e5); }
 for(let i=0;i<10;i++) c.log.push({sid:s.id,k:'live',v:1,t:Date.now(),e:'💻',nm:'x'});
 c.gb={tpl:{t1:'kh'},cols:{t1:GB_TPL.kh.cols.map(x=>({...x}))},m:{t1:{[s.id]:{part:10,hw:10,task:19,quiz:18,final:38}}},pt:20,t2s:'2027-01-11'};
 const f=checkBadges(s,c,true); window.__f=f.map(b=>b.t); save(); render(); })()""")
print("total badges:", p.evaluate("BADGES.length"), "new:", p.evaluate("window.__f"))
p.evaluate("openBadges(cls().students[0].id)"); p.wait_for_timeout(800); r.shot(p,"bdg")
r.close()
