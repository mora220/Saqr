// قواعد المدرسة على محاكي Firestore الحقيقي:  sh test/rules/run.sh
import { readFileSync } from "fs";
import { initializeTestEnvironment as init, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, collection, getDocs, deleteField, setLogLevel } from "firebase/firestore";
setLogLevel("silent");
const env = await init({ projectId: "saqr-rules", firestore: { rules: readFileSync(process.argv[2], "utf8"), host: "127.0.0.1", port: 8085 } });
const now = Date.now(), DAY = 864e5, sec = Math.floor(now / 1000);
const U = (id, o = {}) => env.authenticatedContext(id, { email: id + "@x.sa", email_verified: true, auth_time: sec, firebase: { sign_in_provider: "password" }, ...o }).firestore();
const boss = U("boss"), t1 = U("t1"), t2 = U("t2"), evil = U("evil"), anon = U("an", { email: undefined, email_verified: undefined, firebase: { sign_in_provider: "anonymous" } }), out = env.unauthenticatedContext().firestore();
const unv = U("unv", { email_verified: false }), stale = U("boss", { auth_time: sec - 3600 });
let ok = 0, bad = 0;
const yes = async (n, p) => { try { await assertSucceeds(p); ok++; } catch (e) { bad++; console.log("✗ المفروض يتسمح:", n, "|", String(e.message).slice(0, 160)); } };
const no = async (n, p) => { try { await assertFails(p); ok++; } catch (e) { bad++; console.log("✗ المفروض يترفض:", n); } };
const S = "SCHOOLIDLONGRANDOM01", A = "AAAA2222", B = "BBBB3333";
const mk = (db, sid, own, code, o = {}, i = {}) => { const b = writeBatch(db), exp = now + 7 * DAY; b.set(doc(db, "schools", sid), { owner: own, name: "منارات", at: now, teachers: { [own]: "م" }, anns: [], inv: code, invExp: exp, ...o }); b.set(doc(db, "invites", code), { school: sid, name: "منارات", pname: "م", pmail: own + "@x.sa", exp, ...i }); return b.commit(); };
const req = (id, o = {}) => ({ name: id, email: id + "@x.sa", inv: A, at: now, st: "w", ...o });
const R = (db, id) => doc(db, "schools", S, "reqs", id), SC = db => doc(db, "schools", S);

await no("إنشاء بإيميل غير مؤكد", mk(unv, "X1", "unv", "CCCC4444"));
await no("إنشاء بحساب مجهول", mk(anon, "X2", "an", "CCCC4444"));
await no("إنشاء باسم غيري", mk(evil, "X3", "boss", "CCCC4444"));
await no("إنشاء ومعاه معلمين جاهزين", mk(evil, "X4", "evil", "CCCC4444", { teachers: { evil: "", t1: "" } }));
await no("دعوة بإيميل مدير تاني", mk(evil, "X5", "evil", "CCCC4444", {}, { pmail: "boss@x.sa" }));
await no("دعوة باسم مدرسة مختلف", mk(evil, "X6", "evil", "CCCC4444", {}, { name: "تانية" }));
await yes("المدير ينشئ المدرسة", mk(boss, S, "boss", A));
await no("حد يعمل دعوة لمدرسة مش بتاعته", setDoc(doc(evil, "invites", "DDDD5555"), { school: S, name: "منارات", pname: "x", pmail: "evil@x.sa", exp: now + DAY }));
await no("تعديل دعوة موجودة", updateDoc(doc(evil, "invites", A), { pname: "x" }));
await no("زائر يقرا الدعوة", getDoc(doc(out, "invites", A))); await no("مجهول يقرا الدعوة", getDoc(doc(anon, "invites", A)));
await no("عرض كل الدعوات", getDocs(collection(t1, "invites")));
await yes("معلم يقرا الدعوة", getDoc(doc(t1, "invites", A)));
await no("غريب يقرا المدرسة", getDoc(SC(t1))); await no("مجهول يقرا المدرسة", getDoc(SC(anon)));
await no("معلم يضيف نفسه مباشرة", updateDoc(SC(t1), { "teachers.t1": "t1" }));
await no("طلب بكود غلط", setDoc(R(t1, "t1"), req("t1", { inv: B })));
await no("طلب بإيميل مزوّر", setDoc(R(evil, "evil"), req("evil", { email: "t1@x.sa" })));
await no("طلب باسم حساب تاني", setDoc(R(evil, "t1"), req("t1")));
await no("طلب بإيميل غير مؤكد", setDoc(R(unv, "unv"), req("unv")));
await no("طلب مقبول جاهز", setDoc(R(evil, "evil"), req("evil", { st: "ok" })));
await yes("طلب سليم", setDoc(R(t1, "t1"), req("t1"))); await yes("طلب تاني", setDoc(R(evil, "evil"), req("evil")));
await no("معلم يوافق لنفسه", updateDoc(R(evil, "evil"), { st: "ok" })); await no("معلم يشوف طلبات غيره", getDocs(collection(t1, "schools", S, "reqs")));
await yes("المدير يشوف الطلبات", getDocs(collection(boss, "schools", S, "reqs")));
await no("ينشر أرقام قبل القبول", setDoc(doc(t1, "schools", S, "stats", "t1"), { a: 1 }));
{ const b = writeBatch(boss); b.update(SC(boss), { "teachers.t1": "t1" }); b.update(R(boss, "t1"), { st: "ok" }); await yes("المدير يوافق", b.commit()); }
await yes("المدير يرفض", updateDoc(R(boss, "evil"), { st: "no" }));
await no("المرفوض يمسح الرفض", deleteDoc(R(evil, "evil"))); await no("المرفوض يبعت تاني", setDoc(R(evil, "evil"), req("evil")));
await yes("المقبول يقرا المدرسة", getDoc(SC(t1))); await yes("المقبول ينشر أرقامه", setDoc(doc(t1, "schools", S, "stats", "t1"), { a: 1 }));
await yes("المقبول يمسح طلبه", deleteDoc(R(t1, "t1")));
await no("معلم يضيف معلم", updateDoc(SC(t1), { "teachers.evil": "x" })); await no("معلم يشيل معلم", updateDoc(SC(t1), { "teachers.boss": deleteField() }));
await no("معلم يبقى مدير", updateDoc(SC(t1), { owner: "t1" })); await no("معلم يكتب إعلان", updateDoc(SC(t1), { anns: [{ t: "x", at: 1 }] })); await no("معلم يغيّر اسمه", updateDoc(SC(t1), { "teachers.t1": "المدير" }));
await no("معلم يشوف أرقام غيره", getDocs(collection(t1, "schools", S, "stats"))); await yes("المدير يشوف الأرقام", getDocs(collection(boss, "schools", S, "stats")));
{ const b = writeBatch(boss), exp = now + 7 * DAY; b.update(SC(boss), { inv: B, invExp: exp }); b.set(doc(boss, "invites", B), { school: S, name: "منارات", pname: "م", pmail: "boss@x.sa", exp }); b.delete(doc(boss, "invites", A)); await yes("تجديد الكود", b.commit()); }
await no("طلب بالكود القديم", setDoc(R(t2, "t2"), req("t2")));
await yes("خلّي الكود منتهي", updateDoc(SC(boss), { invExp: now - 1000 })); await no("طلب بكود منتهي", setDoc(R(t2, "t2"), req("t2", { inv: B })));
{ const b = writeBatch(boss); b.update(SC(boss), { inv: "", invExp: 0 }); b.delete(doc(boss, "invites", B)); await yes("قفل الانضمام", b.commit()); }
await no("طلب والانضمام مقفول", setDoc(R(t2, "t2"), req("t2", { inv: "" })));
await no("نقل الإدارة من غير تأكيد هوية", updateDoc(SC(stale), { owner: "t1", inv: "", invExp: 0 })); await no("نقل الإدارة لغريب", updateDoc(SC(boss), { owner: "evil", inv: "", invExp: 0 }));
await no("حذف من غير تأكيد هوية", deleteDoc(SC(stale)));
await yes("إزالة معلم", updateDoc(SC(boss), { "teachers.t1": deleteField() })); await no("المتشال يقرا المدرسة", getDoc(SC(t1))); await no("المتشال يرجع نفسه", updateDoc(SC(t1), { "teachers.t1": "x" })); await no("المتشال ينشر أرقام", setDoc(doc(t1, "schools", S, "stats", "t1"), { a: 2 }));
await yes("إرجاعه", updateDoc(SC(boss), { "teachers.t1": "t1" })); await yes("نقل الإدارة بعد التأكيد", updateDoc(SC(boss), { owner: "t1", inv: "", invExp: 0 }));
await no("المدير القديم يعدّل", updateDoc(SC(boss), { name: "x" })); await yes("المدير الجديد يعدّل", updateDoc(SC(t1), { name: "y" })); await yes("القديم يغادر", updateDoc(SC(boss), { "teachers.boss": deleteField() }));
// مدرسة قديمة (رقمها هو الكود، ومن غير inv)
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), "schools", "OLD123"), { owner: "boss", name: "قديمة", at: 1, teachers: { boss: "", t1: "" }, anns: [] }));
await yes("مدرسة قديمة: المعلم يقرا", getDoc(doc(t1, "schools", "OLD123"))); await no("مدرسة قديمة: غريب ينضم بالكود", updateDoc(doc(evil, "schools", "OLD123"), { "teachers.evil": "x" }));
{ const b = writeBatch(boss), exp = now + DAY; b.update(doc(boss, "schools", "OLD123"), { inv: "EEEE6666", invExp: exp }); b.set(doc(boss, "invites", "EEEE6666"), { school: "OLD123", name: "قديمة", pname: "م", pmail: "boss@x.sa", exp }); await yes("مدرسة قديمة: كود جديد", b.commit()); }
console.log(`قواعد المدرسة: ${ok} تمام، ${bad} غلط`); await env.cleanup(); process.exit(bad ? 1 : 0);
