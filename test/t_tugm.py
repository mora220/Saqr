from helpers import *
exec(open("t_games2.py").read().split("r = Run()")[0].split("from helpers import *")[1])
r = Run(); p = r.page("m"); p.evaluate("localStorage.clear()"); p.reload(); p.wait_for_timeout(800); p.click("#guestBtn"); p.wait_for_selector("#grid .card")
p.evaluate("b=>{ S.banks=b; saveBanks(); GSET.src='bank'; GSET.bank='b1'; GSET.unit='*'; GSET.lesson='*'; srcInit=true; }", BANK)
p.evaluate("TUG={teams:teamsOf(2),goal:3,pos:0,wins:[0,0],q:withChoices(nextQ()),lock:false}; tugView(false)"); p.wait_for_timeout(700); r.shot(p,"m_tug")
p.evaluate("const here=cls().students; const teams=TEAMS.slice(0,2).map(t=>({name:t.n,color:t.c,members:[],score:0})); here.forEach((s,i)=>teams[i%2].members.push(s.id)); RACE={teams,goal:5,turn:0,q:withChoices(nextQ()),shown:false,done:false}; raceView(false)"); p.wait_for_timeout(700); r.shot(p,"m_race")
p.evaluate("CG={rounds:50,who:'none',round:0,score:0,streak:0}; cloudRound()"); p.wait_for_timeout(900); r.shot(p,"m_cloud")
r.close()
