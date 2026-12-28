// صقر – cloud layer (Firebase Auth + Firestore). Bundled into cloud.js by build.py
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signInAnonymously, sendEmailVerification, reauthenticateWithPopup, reauthenticateWithCredential, EmailAuthProvider, deleteUser } from "firebase/auth";
import { getMessaging, getToken, isSupported as msgSupported, onMessage } from "firebase/messaging";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, deleteField, onSnapshot, query, where, orderBy, limit, serverTimestamp, arrayUnion, arrayRemove, writeBatch, disableNetwork, enableNetwork } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAMilKT2UhU_o63bXq36gKXHPVPG40Mx3k",
  authDomain: "saqr-daf86.firebaseapp.com",
  projectId: "saqr-daf86",
  storageBucket: "saqr-daf86.firebasestorage.app",
  messagingSenderId: "601780267284",
  appId: "1:601780267284:web:8356fc286212822765ba01"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = "ar";
let db;
try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch (e) { db = initializeFirestore(app, {}); }

let uid = null, unsub = null, unsubKids = null, unsubKid = null, unsubParent = null;
const kidWatch = new Map();         // parent side: code -> unsubscribe
const thWatch = new Map();          // parent side: code -> unsubscribe (message threads)
let unsubThreads = null, unsubSubs = null, unsubSchool = null, unsubReq = null, unsubReqs = null, unsubMe = null;
// new token (email verified / just re-authenticated) + reconnect, so open Firestore streams don't keep the old one
const freshToken = async () => { await auth.currentUser.getIdToken(true); await disableNetwork(db); await enableNetwork(db); };
const lastKid = new Map();          // code -> JSON last written/seen (teacher side)
const kidLookAt = new Map();        // code -> lookAt seen from the student doc
const last = new Map();               // class id -> JSON last written/seen
let dead = false;                     // the account is being deleted: stop every background write
const wipe = async q => { const s = await getDocs(q); await Promise.all(s.docs.map(d => deleteDoc(d.ref).catch(() => {}))); };
// before a student's page goes: its conversation (the rules need the page to prove ownership)
const purgeThread = async code => { await wipe(collection(db, "threads", code, "msgs")).catch(() => {}); await deleteDoc(doc(db, "threads", code)).catch(() => {}); };
// everything a class published for its students
async function purgeClass(id) {
  for (const k of ["live", "prac"]) { await wipe(collection(db, k, id, "p")).catch(() => {}); await deleteDoc(doc(db, k, id)).catch(() => {}); }
  await deleteDoc(doc(db, "boards", id)).catch(() => {});
  for (const k of ["subs", "hw"]) await wipe(query(collection(db, k), where("owner", "==", uid), where("cid", "==", id))).catch(() => {});
}
const strip = c => { const { owner, updatedAt, ...rest } = c; return rest; };

const Cloud = {
  user: () => auth.currentUser,
  onAuth(cb) { getRedirectResult(auth).catch(() => {}); return onAuthStateChanged(auth, u => { uid = u ? u.uid : null; cb(u); }); },
  // must be called synchronously from the click handler (iOS Safari only allows popups inside the tap)
  // redirect is not used: it breaks on Safari when the site is not on Firebase Hosting
  signIn() {
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
    return signInWithPopup(auth, p);
  },
  emailIn: (email, pass) => signInWithEmailAndPassword(auth, email, pass),
  async emailUp(name, email, pass) { const r = await createUserWithEmailAndPassword(auth, email, pass); if (name) await updateProfile(r.user, { displayName: name }); return r; },
  resetPass: email => sendPasswordResetEmail(auth, email),
  anon: () => signInAnonymously(auth),
  async kidExists(code) { const d = await getDoc(doc(db, "kids", code)); return d.exists() ? d.data() : null; },
  // ---- roles ----
  async getRole() { const d = await getDoc(doc(db, "users", uid)); return d.exists() ? d.data().role : null; },
  setRole: (role, name) => setDoc(doc(db, "users", uid), { role, name: name || "", at: serverTimestamp() }, { merge: true }),
  // ---- teacher's own doc (question banks) ----
  listenMe(cb) { if (unsubMe) unsubMe(); return unsubMe = onSnapshot(doc(db, "users", uid), d => cb(d.exists() ? d.data() : {}, d.metadata.hasPendingWrites), () => {}); },
  saveBanks: banks => setDoc(doc(db, "users", uid), { banks }, { merge: true }),
  saveMe: obj => setDoc(doc(db, "users", uid), obj, { merge: true }),
  // ---- parent side ----
  listenParent(cb) {
    if (unsubParent) unsubParent();
    unsubParent = onSnapshot(doc(db, "parents", uid), d => cb(d.exists() ? (d.data().kids || []) : [], d.exists() ? d.data() : {}), () => cb([], {}));
  },
  async linkKid(code, name) {
    const k = await getDoc(doc(db, "kids", code));
    if (!k.exists()) { const e = new Error("no-kid"); e.code = "no-kid"; throw e; }
    await setDoc(doc(db, "parents", uid), { kids: arrayUnion(code), name: name || "" }, { merge: true });
    await updateDoc(doc(db, "kids", code), { ["parents." + uid]: name || "ولي أمر" }).catch(() => {});
    return k.data();
  },
  async unlinkKid(code) {
    await setDoc(doc(db, "parents", uid), { kids: arrayRemove(code) }, { merge: true });
    await updateDoc(doc(db, "kids", code), { ["parents." + uid]: deleteField() }).catch(() => {});
  },
  // ---- push notifications (parent) ----
  pushSupported: async () => { try { return "serviceWorker" in navigator && "Notification" in window && await msgSupported(); } catch (e) { return false; } },
  async enablePush() {
    const reg = await navigator.serviceWorker.register("sw.js");
    await navigator.serviceWorker.ready;
    const token = await getToken(getMessaging(app), { serviceWorkerRegistration: reg });
    if (!token) throw Object.assign(new Error("no-token"), { code: "no-token" });
    await setDoc(doc(db, "parents", uid), { tokens: arrayUnion(token) }, { merge: true });
    return token;
  },
  async disablePush(token) { if (token) await setDoc(doc(db, "parents", uid), { tokens: arrayRemove(token) }, { merge: true }); },
  setNotif: prefs => setDoc(doc(db, "parents", uid), { notif: prefs }, { merge: true }),
  onForeground(cb) { msgSupported().then(ok => { if (ok) onMessage(getMessaging(app), p => cb(p)); }).catch(() => {}); },
  watchMany(codes, cb) {
    for (const [c, u] of kidWatch) if (!codes.includes(c)) { u(); kidWatch.delete(c); }
    for (const c of codes) if (!kidWatch.has(c)) kidWatch.set(c, onSnapshot(doc(db, "kids", c), d => cb(c, d.exists() ? d.data() : null), () => cb(c, null)));
  },
  async signOut() { if (unsubMe) unsubMe(); unsubMe = null; if (unsubParent) unsubParent(); unsubParent = null; if (unsubThreads) unsubThreads(); unsubThreads = null; if (unsubSubs) unsubSubs(); unsubSubs = null; if (unsubSchool) unsubSchool(); unsubSchool = null; if (unsubReq) unsubReq(); if (unsubReqs) unsubReqs(); unsubReq = unsubReqs = null; for (const u of thWatch.values()) u(); thWatch.clear(); for (const u of kidWatch.values()) u(); kidWatch.clear(); if (unsub) unsub(); if (unsubKids) unsubKids(); unsub = unsubKids = null; last.clear(); lastKid.clear(); kidLookAt.clear(); await signOut(auth); },
  // ---- messages: one thread per student code (teacher ↔ linked parents) ----
  // threads/{code}: owner, kid, cls, lastAt, lastBy ('t'|'p'), lastText, lastName, tSeen, pSeen{uid:ms}
  // threads/{code}/msgs/{id}: by, uid, name, text, at
  listenThreads(cb) {
    if (unsubThreads) unsubThreads();
    unsubThreads = onSnapshot(query(collection(db, "threads"), where("owner", "==", uid)), snap => cb(snap.docs.map(d => ({ code: d.id, ...d.data() }))), () => cb([]));
  },
  watchThreads(codes, cb) {
    for (const [c, u] of thWatch) if (!codes.includes(c)) { u(); thWatch.delete(c); }
    for (const c of codes) if (!thWatch.has(c)) thWatch.set(c, onSnapshot(doc(db, "threads", c), d => cb(c, d.exists() ? d.data() : null), () => cb(c, null)));
  },
  watchThread: (code, cb) => onSnapshot(doc(db, "threads", code), d => cb(d.exists() ? d.data() : null), () => cb(null)),
  listenMsgs: (code, cb, onErr) => onSnapshot(query(collection(db, "threads", code, "msgs"), orderBy("at", "desc"), limit(150)),
    snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() })).reverse()), e => onErr && onErr(e)),
  // fire-and-forget: the local cache shows the message at once and syncs when online
  sendMsg(code, by, text, meta) {
    const at = Date.now(), name = meta.name || "", ref = doc(collection(db, "threads", code, "msgs"));
    const p1 = setDoc(ref, { by, uid, name, text, at });
    const t = { owner: meta.owner, kid: meta.kid || "", cls: meta.cls || "", lastAt: at, lastBy: by, lastText: text.slice(0, 140), lastName: name };
    if (by === "t") t.tSeen = at; else t.pSeen = { [uid]: at };
    const p2 = setDoc(doc(db, "threads", code), t, { merge: true });
    return Promise.all([p1, p2]);
  },
  seenThread: (code, by, owner) => setDoc(doc(db, "threads", code), by === "t" ? { owner, tSeen: Date.now() } : { owner, pSeen: { [uid]: Date.now() } }, { merge: true }),
  removeParent: (code, puid) => updateDoc(doc(db, "kids", code), { ["parents." + puid]: deleteField() }),
  myUid: () => uid,
  idToken: async (force) => (auth.currentUser ? auth.currentUser.getIdToken(!!force) : null),
  async setParentName(codes, name) {
    await setDoc(doc(db, "parents", uid), { name }, { merge: true });
    await Promise.all(codes.map(c => updateDoc(doc(db, "kids", c), { ["parents." + uid]: name }).catch(() => {})));
  },
  // ---- homework: hw/{id} = questions (teacher), subs/{hw}_{code} = answers (student, no sign-in) ----
  saveHw: (id, data) => setDoc(doc(db, "hw", id), { ...data, owner: uid }),
  async getHw(id) { const d = await getDoc(doc(db, "hw", id)); return d.exists() ? { id, ...d.data() } : null; },
  async getSub(hid, code) { const d = await getDoc(doc(db, "subs", hid + "_" + code)); return d.exists() ? d.data() : null; },
  submitHw: (hw, code, name, ans, score) => setDoc(doc(db, "subs", hw.id + "_" + code),
    { owner: hw.owner, hw: hw.id, cid: hw.cid, code, name: String(name || "").slice(0, 40), ans, score, total: hw.qs.length, at: Date.now(), awarded: false }),
  listenNewSubs(cb) {
    if (unsubSubs) unsubSubs();
    unsubSubs = onSnapshot(query(collection(db, "subs"), where("owner", "==", uid), where("awarded", "==", false)), snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))), () => {});
  },
  listenHwSubs: (hid, cb) => onSnapshot(query(collection(db, "subs"), where("owner", "==", uid), where("hw", "==", hid)), snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))), () => cb([])),
  markAwarded: (sid, pts) => updateDoc(doc(db, "subs", sid), { awarded: true, pts }),
  async delHw(id) {
    const subs = await getDocs(query(collection(db, "subs"), where("owner", "==", uid), where("hw", "==", id)));
    await Promise.all(subs.docs.map(d => deleteDoc(d.ref)));
    await deleteDoc(doc(db, "hw", id));
  },
  // ---- weekly leaderboard: boards/{classId} (first names only), readable by the class with the id ----
  saveBoard: (cid, data) => setDoc(doc(db, "boards", cid), { ...data, owner: uid, at: Date.now() }),
  watchBoard: (cid, cb) => onSnapshot(doc(db, "boards", cid), d => cb(d.exists() ? d.data() : null), () => cb(null)),
  // ---- student asks for a reward from the shop (teacher approves) ----
  requestReward: (code, req) => updateDoc(doc(db, "kids", code), { req }),
  clearReq: code => updateDoc(doc(db, "kids", code), { req: deleteField() }),
  // ---- school: schools/{code} (principal = owner), teachers publish a summary to schools/{code}/stats/{uid} ----
  // schools/{sid}.inv = invites/{code} (temporary join code). A teacher sends schools/{sid}/reqs/{uid}; only the principal can accept.
  async createSchool(name, pname, inv, invExp) {
    const ref = doc(collection(db, "schools")), b = writeBatch(db);
    b.set(ref, { owner: uid, name, at: Date.now(), teachers: { [uid]: pname }, anns: [], inv, invExp });
    b.set(doc(db, "invites", inv), { school: ref.id, name, pname, pmail: auth.currentUser.email, exp: invExp });
    await b.commit();
    await setDoc(doc(db, "users", uid), { school: ref.id }, { merge: true });
    return ref.id;
  },
  async setInvite(sc, pname, inv, invExp) {          // new code (the old one dies in the same write); inv "" = joining closed
    const b = writeBatch(db);
    b.update(doc(db, "schools", sc.code), { inv, invExp });
    if (inv) b.set(doc(db, "invites", inv), { school: sc.code, name: sc.name, pname, pmail: auth.currentUser.email, exp: invExp });
    if (sc.inv) b.delete(doc(db, "invites", sc.inv));
    await b.commit();
  },
  async findInvite(inv) { const d = await getDoc(doc(db, "invites", inv)); return d.exists() ? d.data() : null; },
  async requestJoin(sid, inv, name) {
    const ref = doc(db, "schools", sid, "reqs", uid), old = await getDoc(ref);
    if (old.exists() && old.data().st === "no") throw Object.assign(new Error("rejected"), { code: "rejected" });
    if (old.exists() && old.data().st === "w") await deleteDoc(ref);
    if (!old.exists() || old.data().st === "w") await setDoc(ref, { name, email: auth.currentUser.email, inv, at: Date.now(), st: "w" });
    await setDoc(doc(db, "users", uid), { schoolReq: sid }, { merge: true });
  },
  watchReq(sid, cb) { if (unsubReq) unsubReq(); unsubReq = sid ? onSnapshot(doc(db, "schools", sid, "reqs", uid), d => cb(d.exists() ? d.data().st : null), () => cb(null)) : null; },
  async finishJoin(sid) { await setDoc(doc(db, "users", uid), { school: sid, schoolReq: deleteField() }, { merge: true }); await deleteDoc(doc(db, "schools", sid, "reqs", uid)).catch(() => {}); },
  async cancelReq(sid) { await deleteDoc(doc(db, "schools", sid, "reqs", uid)).catch(() => {}); await setDoc(doc(db, "users", uid), { schoolReq: deleteField() }, { merge: true }); },
  listenReqs(sid, cb) { if (unsubReqs) unsubReqs(); unsubReqs = sid ? onSnapshot(collection(db, "schools", sid, "reqs"), s => cb(s.docs.map(d => ({ uid: d.id, ...d.data() }))), () => cb([])) : null; },
  async acceptReq(sid, r) { const b = writeBatch(db); b.update(doc(db, "schools", sid), { ["teachers." + r.uid]: r.name }); b.update(doc(db, "schools", sid, "reqs", r.uid), { st: "ok" }); await b.commit(); },
  rejectReq: (sid, tid) => updateDoc(doc(db, "schools", sid, "reqs", tid), { st: "no" }),
  dropReq: (sid, tid) => deleteDoc(doc(db, "schools", sid, "reqs", tid)),
  async transferSchool(sc, tid) { const b = writeBatch(db); if (sc.inv) b.delete(doc(db, "invites", sc.inv)); b.update(doc(db, "schools", sc.code), { owner: tid, inv: "", invExp: 0 }); await b.commit(); },
  forgetSchool: () => setDoc(doc(db, "users", uid), { school: deleteField() }, { merge: true }),
  async leaveSchool(sid) {
    await deleteDoc(doc(db, "schools", sid, "stats", uid)).catch(() => {});
    await updateDoc(doc(db, "schools", sid), { ["teachers." + uid]: deleteField() }).catch(() => {});
    await setDoc(doc(db, "users", uid), { school: deleteField() }, { merge: true });
  },
  // cb(null, true) = the server says this account is not a member any more
  watchSchool(code, cb) { if (unsubSchool) unsubSchool(); unsubSchool = code ? onSnapshot(doc(db, "schools", code), d => { if (d.exists()) cb({ code, ...d.data() }); else if (!d.metadata.fromCache) cb(null, true); }, e => cb(null, e.code === "permission-denied")) : null; },
  // ---- identity checks for the principal ----
  isVerified: () => !!(auth.currentUser && auth.currentUser.emailVerified),
  sendVerify: () => sendEmailVerification(auth.currentUser),
  async checkVerified() { await auth.currentUser.reload(); if (auth.currentUser.emailVerified) await freshToken(); return auth.currentUser.emailVerified; },
  usesGoogle: () => auth.currentUser.providerData.some(p => p.providerId === "google.com"),
  // must be called synchronously from the click handler when it opens the Google popup
  reauth: pass => (pass === undefined ? reauthenticateWithPopup(auth.currentUser, new GoogleAuthProvider())
    : reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, pass))).then(freshToken),
  updateSchool: (code, data) => updateDoc(doc(db, "schools", code), data),
  removeTeacher: async (code, tid) => { await deleteDoc(doc(db, "schools", code, "stats", tid)).catch(() => {}); await updateDoc(doc(db, "schools", code), { ["teachers." + tid]: deleteField() }); },
  publishStats: (code, data) => setDoc(doc(db, "schools", code, "stats", uid), { ...data, at: Date.now() }),
  listenStats: (code, cb) => onSnapshot(collection(db, "schools", code, "stats"), snap => cb(snap.docs.map(d => ({ uid: d.id, ...d.data() }))), () => cb([])),
  // ---- التدريب الذاتي: prac/{classId} (أسئلة التدريب) + prac/{classId}/p/{code} (تقدّم كل طالب النهارده) ----
  pracSet: (cid, data) => setDoc(doc(db, "prac", cid), { ...data, owner: uid, at: Date.now() }, { merge: true }),
  pracGet: cid => getDoc(doc(db, "prac", cid)).then(d => (d.exists() ? d.data() : null)).catch(() => null),
  pracReport: (cid, code, data) => setDoc(doc(db, "prac", cid, "p", code), { ...data, at: Date.now() }),
  listenPracP: (cid, cb) => onSnapshot(collection(db, "prac", cid, "p"), snap => cb(snap.docs.map(d => ({ code: d.id, ...d.data() }))), () => cb([])),
  // ---- live remote games: live/{classId} (teacher) + live/{classId}/p/{code} (each student's join/answer) ----
  liveSet: (cid, data) => setDoc(doc(db, "live", cid), { ...data, owner: uid, at: Date.now() }),
  liveOff: cid => updateDoc(doc(db, "live", cid), { on: false, at: Date.now() }).catch(() => {}),
  listenLiveP: (cid, cb) => onSnapshot(collection(db, "live", cid, "p"), snap => cb(snap.docs.map(d => ({ code: d.id, ...d.data() }))), () => cb([])),
  watchLive: (cid, cb) => onSnapshot(doc(db, "live", cid), d => cb(d.exists() ? d.data() : null), () => cb(null)),
  liveAnswer: (cid, code, data) => setDoc(doc(db, "live", cid, "p", code), { ...data, at: Date.now() }),
  // live list of this teacher's classes; cb(classes, hasLocalPendingWrites)
  listen(cb, onErr) {
    if (unsub) unsub();
    const q = query(collection(db, "classes"), where("owner", "==", uid));
    unsub = onSnapshot(q, { includeMetadataChanges: false }, snap => {
      const list = snap.docs.map(d => strip({ id: d.id, ...d.data() }));
      list.forEach(c => last.set(c.id, JSON.stringify(c)));
      cb(list, snap.metadata.hasPendingWrites);
    }, err => onErr && onErr(err));
  },
  // ---- student mirror docs (teacher side) ----
  listenKids(cb) {
    if (unsubKids) unsubKids();
    const q = query(collection(db, "kids"), where("owner", "==", uid));
    unsubKids = onSnapshot(q, snap => {
      const list = snap.docs.map(d => ({ code: d.id, ...d.data() }));
      list.forEach(k => { kidLookAt.set(k.code, k.lookAt || 0); if (!lastKid.has(k.code)) lastKid.set(k.code, "?"); });
      cb(list, snap.metadata.hasPendingWrites);
    }, () => {});
  },
  syncKids(map) {                      // map: code -> payload (without owner)
    if (!uid || dead) return;
    for (const [code, data] of map) {
      const d = { ...data };
      if ((d.lookAt || 0) < (kidLookAt.get(code) || 0)) { delete d.look; delete d.lookAt; }   // student changed it more recently
      const j = JSON.stringify(d);
      if (lastKid.get(code) === j) continue;
      lastKid.set(code, j);
      setDoc(doc(db, "kids", code), { ...d, owner: uid, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
    }
    for (const code of [...lastKid.keys()]) if (!map.has(code)) { lastKid.delete(code); purgeThread(code).finally(() => deleteDoc(doc(db, "kids", code)).catch(() => {})); }
  },
  // ---- student side (no sign-in) ----
  watchKid(code, cb, onErr) {
    if (unsubKid) unsubKid();
    unsubKid = onSnapshot(doc(db, "kids", code), d => cb(d.exists() ? d.data() : null), e => onErr && onErr(e));
  },
  stopKid() { if (unsubKid) unsubKid(); unsubKid = null; },
  setKidLook: (code, look) => updateDoc(doc(db, "kids", code), { look, lookAt: Date.now() }),
  // write only the classes that changed, delete removed ones
  // delete the account and everything it owns (call right after reauth). school = the user's school, or null
  async deleteAccount(classIds, school) {
    dead = true;
    try {
      const me = uid, mine = k => query(collection(db, k), where("owner", "==", me));
      for (const u of [unsub, unsubMe, unsubKids, unsubThreads, unsubSubs, unsubSchool, unsubReq, unsubReqs]) if (u) u();
      unsub = unsubMe = unsubKids = unsubThreads = unsubSubs = unsubSchool = unsubReq = unsubReqs = null;
      for (const d of (await getDocs(mine("kids"))).docs) { await purgeThread(d.id); await deleteDoc(d.ref); }
      await wipe(mine("threads"));
      for (const id of classIds) await purgeClass(id);
      for (const k of ["subs", "hw"]) await wipe(mine(k));
      await wipe(mine("classes"));
      if (school && school.owner === me) { if (school.inv) await deleteDoc(doc(db, "invites", school.inv)).catch(() => {}); for (const k of ["reqs", "stats"]) await wipe(collection(db, "schools", school.code, k)).catch(() => {}); await deleteDoc(doc(db, "schools", school.code)); }
      else if (school) { await deleteDoc(doc(db, "schools", school.code, "stats", me)).catch(() => {}); await updateDoc(doc(db, "schools", school.code), { ["teachers." + me]: deleteField() }).catch(() => {}); }
      await deleteDoc(doc(db, "parents", me)).catch(() => {});
      await deleteDoc(doc(db, "users", me));
      last.clear(); lastKid.clear(); kidLookAt.clear();
      await deleteUser(auth.currentUser);
    } finally { dead = false; }
  },
  sync(classes) {
    if (!uid || dead) return;
    const ids = new Set();
    for (const c of classes) {
      ids.add(c.id);
      const j = JSON.stringify(strip(c));
      if (last.get(c.id) === j) continue;
      last.set(c.id, j);
      setDoc(doc(db, "classes", c.id), { ...strip(c), owner: uid, updatedAt: serverTimestamp() }).catch(e => window.dispatchEvent(new CustomEvent("cloud-error", { detail: e })));
    }
    for (const id of [...last.keys()]) if (!ids.has(id)) { last.delete(id); purgeClass(id).finally(() => deleteDoc(doc(db, "classes", id)).catch(() => {})); }
  }
};
window.Cloud = Cloud;
window.dispatchEvent(new Event("cloud-ready"));
