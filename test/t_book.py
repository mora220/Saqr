# «تحويل الكتاب» من خلال صقر (بدون مفتاح المعلم) — الوكيل متمثّل بـ route
from helpers import *
import json, urllib.parse
r = Run(); got = {}
def handle(route, req):
    if req.method == "OPTIONS": route.fulfill(status=204, headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Authorization, Content-Type, X-Saqr-Book"}); return
    got["path"]=req.url; got["meta"]=json.loads(urllib.parse.unquote(req.headers.get("x-saqr-book"))); got["len"]=len(req.post_data_buffer or b""); got["ct"]=req.headers.get("content-type")
    route.fulfill(json={"title":"علوم خامس","units":[{"name":"الكائنات الحية","lessons":[{"name":"النباتات","qs":[{"q":"ماذا يحتاج النبات؟","a":"الماء","ch":["الماء","الملح","الحديد","الرمل"]}]}]}],"used":1,"limit":6}, headers={"Access-Control-Allow-Origin":"*"})
t = teacher(r)
t.route("**/saqr-ai.as01000as.workers.dev/**", handle)
t.evaluate("()=>{ lsSet(AI_KEY,null); openAIBook(); }"); t.wait_for_timeout(500)
t.set_input_files("#aiF", "/tmp/book.pdf"); t.wait_for_timeout(400)
t.evaluate("()=>{ const m=openAIBook.m; m.subject='العلوم'; m.grade='الخامس الابتدائي'; }")
t.click("#aiGo"); t.wait_for_timeout(2500)
print("sent:", got); print("preview:", t.inner_text('#sheet h2'))
r.shot(t,"book_preview"); r.close()
