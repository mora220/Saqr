# التنظيم: الأدوات المجمّعة، الرجوع، زرار رجوع الجهاز، البحث، مسودة بيانات الطالب، وحذف الفصل/الحساب بكل بياناته
from helpers import *
r=Run(); t=teacher(r); r.shot(t,"org_start")
add_students(t,["عبدالله","أحمد سالم","فاطمة","سلطان","عمر","يوسف","خالد","راكان","تركي","سعود","نواف"])
H=lambda: t.inner_text("#sheet h2").strip()
t.click('.tb[data-tab="kit"]'); t.wait_for_timeout(500); keys=t.evaluate("[...document.querySelectorAll('.kt')].map(b=>b.dataset.k)"); print("tools:",len(keys),"groups:",t.evaluate("document.querySelectorAll('.kh2').length"))
r.shot(t,"org_kit"); bad=[]
for k in keys:
    if k in("select","seat","board","all","bplus","random"): continue
    t.evaluate("()=>{closeSheet()}"); t.wait_for_timeout(300); t.click('.tb[data-tab="kit"]'); t.wait_for_timeout(250); t.click(f'.kt[data-k="{k}"]',force=True); t.wait_for_timeout(450)
    a=H() if t.query_selector("#sheet h2") else "?"
    if not t.query_selector(".bk"): bad.append(k); continue
    t.click(".bk"); t.wait_for_timeout(300)
    if "الأدوات" not in H(): bad.append((k,H()))
print("back problems:",bad)
bad=[]
for k in t.evaluate("()=>{ openSettings(); return [...document.querySelectorAll('[data-s]')].map(b=>b.dataset.s) }"):
    if k in("sound","zoom","remote","install","share","dev","privacy","print"): continue
    t.evaluate("openSettings()"); t.wait_for_timeout(250); t.click(f'[data-s="{k}"]',force=True); t.wait_for_timeout(400)
    if not t.query_selector(".bk"): bad.append(k); continue
    t.click(".bk"); t.wait_for_timeout(300)
    if "الإعدادات" not in H(): bad.append((k,H()))
print("settings back problems:",bad)
# زرار رجوع الجهاز
t.evaluate("closeSheet()"); t.wait_for_timeout(400); t.click('.tb[data-tab="settings"]'); t.wait_for_timeout(300); t.click('[data-s="codes"]'); t.wait_for_timeout(300)
t.go_back(); t.wait_for_timeout(400); print("device back 1:",H()); t.go_back(); t.wait_for_timeout(500); print("device back 2: closed",not t.evaluate("$('#ov').classList.contains('show')"),t.url==URL)
# بحث
t.fill("#hq","احمد"); print("search:",t.evaluate("[...document.querySelectorAll('#grid .card:not([hidden]) .nm')].map(e=>e.textContent)")); t.fill("#hq","زياد"); print("none:",t.inner_text("#hNo")); t.fill("#hq","")
# مسودة الملاحظة ماتضيعش لما تغيّر الشكل
sid=t.evaluate("cls().students[1].id"); t.click(f'.card[data-id="{sid}"]'); t.wait_for_timeout(300); r.shot(t,"org_student"); t.click("text=بياناته وشكله"); t.wait_for_timeout(300)
t.fill("#eNote","ممتاز"); t.fill("#ePh","0501234567"); t.click('[data-wc="color"]'); t.wait_for_timeout(200); print("draft kept:",t.input_value("#eNote"),t.input_value("#ePh")); r.shot(t,"org_edit"); t.click("#eSave"); t.wait_for_timeout(500); print("saved:",t.evaluate("[cls().students[1].note,cls().students[1].phone]"))
# بيانات في كل الأماكن ثم حذف الحساب
cid=t.evaluate("cls().id"); code=codes(t)[1][1]
p=parent(r,code); p.evaluate("c=>Cloud.sendMsg(c,'p','السلام عليكم',{owner:__mockDB()['kids/'+c].owner,kid:'x'})",code); p.wait_for_timeout(500); p.close()
t.evaluate("""async c=>{ await Cloud.saveHw('h1',{cid:c,due:Date.now()+1e7,qs:[]}); await Cloud.liveSet(c,{on:true,g:'g'}); await Cloud.pracSet(c,{on:true}); await Cloud.saveBoard(c,{rows:[]}); }""",cid); t.wait_for_timeout(500)
own=lambda: t.evaluate("Object.keys(__mockDB()).filter(k=>!k.startsWith('parents/')&&!k.startsWith('users/anon'))")
print("docs before:",len(own())); t.evaluate("openAcct()"); t.wait_for_timeout(300); r.shot(t,"org_acct"); t.click("#aDel"); t.wait_for_timeout(300); r.shot(t,"org_del"); t.click("#cmG"); t.wait_for_timeout(2500)
print("docs left:",own(),"| login shown:",t.evaluate("$('#login').classList.contains('show')"),t.inner_text("#loginMsg"))
r.close()
