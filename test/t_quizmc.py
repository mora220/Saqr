from helpers import *
r = Run()
d = r.br.new_context(viewport={"width":1366,"height":820}, locale="ar-SA")
p = d.new_page(); p.on("pageerror", lambda e: r.errors.append(str(e)))
p.goto(URL); p.wait_for_timeout(800); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(800)
p.click("#guestBtn"); p.wait_for_selector("#grid .card"); p.wait_for_timeout(500)
p.evaluate("S.banks=[]; saveBanks(); quizGame()"); p.wait_for_timeout(800)
p.screenshot(path="shots/qz_empty.png"); print("empty state:", p.locator("#qzBank").count())
p.evaluate("""S.banks=[{id:'b1',title:'علوم',subject:'علوم',units:[{id:'u1',name:'الوحدة',lessons:[{id:'l1',name:'د1',qs:[
 {q:'أكبر كوكب في المجموعة الشمسية',a:'المشتري'},{q:'الكوكب الأحمر',a:'المريخ'},{q:'أقرب كوكب للشمس',a:'عطارد'},{q:'نعيش على كوكب',a:'الأرض'},{q:'5 × 6',a:'30'}]}]}]}]; saveBanks(); closeSheet(); GSET.bank='b1'""")
p.wait_for_timeout(400)
for i in range(3):
    p.evaluate("quizGame()"); p.wait_for_timeout(2600)
    print("tiles:", p.locator(".ktiles .kt2").count(), "oral btns:", p.locator("#qzOk").count(), "src oral btn:", p.locator('[data-src="oral"]').count())
p.screenshot(path="shots/qz_mc.png")
q=p.evaluate("document.querySelector('#qzQ').innerText"); print("q:", q)
p.locator(".kt2.win, .kt2").first.click(); p.wait_for_timeout(800); p.screenshot(path="shots/qz_ans.png")
print("music refs:", p.evaluate("typeof Music"), p.locator(".mbtn2").count())
r.close()
