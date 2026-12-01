from helpers import *
r=Run()
p=r.page("t"); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(800)
# simulate the browser's install offer
p.evaluate("""(()=>{const e=new Event('beforeinstallprompt'); e.prompt=()=>{window.__prompted=1}; e.userChoice=Promise.resolve({outcome:'accepted'}); dispatchEvent(e);})()""")
p.wait_for_timeout(2500); r.shot(p,"pwa_login"); print("pill on login:", p.locator("#pwaPill").count())
p.click("#guestBtn"); p.wait_for_selector("#grid .card"); p.wait_for_timeout(500)
p.click("#pwaPill .pwgo"); p.wait_for_timeout(500); print("prompted:", p.evaluate("window.__prompted"), "pill gone:", p.locator("#pwaPill").count()==0)
p.evaluate("openSettings()"); p.wait_for_timeout(600); r.shot(p,"pwa_settings")
p.click("[data-s=\"install\"]"); p.wait_for_timeout(600); r.shot(p,"pwa_steps"); print("steps shown:", p.locator(".pwasteps").count())
m=r.br.new_context(viewport={"width":400,"height":860},user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1",locale="ar-SA")
q=m.new_page(); q.goto(URL); q.wait_for_timeout(4000); r.shot(q,"pwa_ios_pill"); print("ios pill:", q.locator("#pwaPill").count())
q.click("#pwaPill .pwgo"); q.wait_for_timeout(700); r.shot(q,"pwa_ios_steps")
r.close()
