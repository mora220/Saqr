// JS copy of firestore.rules for the mock (keep in sync). Returns an error string, or "" when allowed.
const keysChanged = (a, b) => { const s = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]); return [...s].filter(k => JSON.stringify((a || {})[k]) !== JSON.stringify((b || {})[k])); };
const onlyKeys = (a, b, allowed) => keysChanged(a, b).every(k => allowed.includes(k));

export function check(op, path, before, after, auth, get, getAfter) {
  const p = path.split("/"), uid = auth && auth.uid, read = op === "get" || op === "list";
  const kid = code => get("kids/" + code);
  const isKidOwner = code => !!uid && !!kid(code) && kid(code).owner === uid;
  const isKidParent = code => !!uid && !!kid(code) && !!(kid(code).parents || {})[uid];
  const deny = m => m || "denied";

  if (p[0] === "classes" && p.length === 2) {
    if (!uid) return "no auth";
    if (read || op === "delete") return before && before.owner === uid ? "" : deny("not owner");
    if (op === "create") return after.owner === uid ? "" : deny("owner mismatch");
    if (op === "update") return before.owner === uid && after.owner === uid ? "" : deny("not owner");
  }
  if (p[0] === "prac" && p.length === 2) {
    if (op === "get") return "";
    if (!uid) return "no auth";
    if (op === "create") { const c = get("classes/" + p[1]); return after.owner === uid && c && c.owner === uid ? "" : deny("prac create"); }
    if (op === "update") return before.owner === uid && after.owner === uid ? "" : deny("prac update");
    if (op === "delete") return before.owner === uid ? "" : deny();
    return deny("prac list");
  }
  if (p[0] === "prac" && p[2] === "p" && p.length === 4) {
    const cid = p[1], code = p[3], P = get("prac/" + cid) || {};
    if (op === "get") return "";
    if (op === "list" || op === "delete") return uid && P.owner === uid ? "" : deny("prac p list");
    const d = after, k = kid(code);
    if (!Object.keys(d).every(x => ["sid", "name", "day", "ok", "n", "lvl", "at"].includes(x))) return "prac p keys";
    if (!k || k.cid !== cid || k.sid !== d.sid) return "prac p kid";
    if (typeof d.name !== "string" || d.name.length > 40 || typeof d.day !== "string" || d.day.length !== 10) return "prac p shape";
    if (![d.ok, d.n, d.lvl, d.at].every(Number.isInteger) || d.ok < 0 || d.ok > d.n || d.n > 1000 || d.lvl < 1 || d.lvl > 5) return "prac p nums";
    return P.on === true ? "" : "prac off";
  }
  if (p[0] === "live" && p.length === 2) {
    if (op === "get") return "";
    if (!uid) return "no auth";
    if (op === "create") { const c = get("classes/" + p[1]); return after.owner === uid && c && c.owner === uid ? "" : deny("live create"); }
    if (op === "update") return before.owner === uid && after.owner === uid ? "" : deny("live update");
    if (op === "delete") return before.owner === uid ? "" : deny();
    return deny("live list");
  }
  if (p[0] === "live" && p[2] === "p" && p.length === 4) {
    const cid = p[1], code = p[3], L = get("live/" + cid) || {};
    if (op === "get") return "";
    if (op === "list" || op === "delete") return uid && L.owner === uid ? "" : deny("live p list");
    const d = after, k = kid(code);
    if (!Object.keys(d).every(x => ["g", "sid", "name", "n", "i", "at"].includes(x))) return "live p keys";
    if (!k || k.cid !== cid || k.sid !== d.sid) return "live p kid";
    if (typeof d.name !== "string" || d.name.length > 40 || !Number.isInteger(d.n) || !Number.isInteger(d.i) || !Number.isInteger(d.at) || d.i < -1 || d.i >= 6) return "live p shape";
    if (L.on !== true || L.g !== d.g) return "live p off";
    if (d.i === -1) return "";
    if (d.n !== L.n || L.ph !== "q") return "live p not now";
    if (before && before.g === d.g && before.n === d.n && before.i !== -1) return "live p answered";
    return "";
  }
  if ((p[0] === "users" || p[0] === "parents") && p.length === 2) return uid && uid === p[1] ? "" : deny("not self");
  if (p[0] === "kids" && p.length === 2) {
    if (op === "get") return "";
    if (op === "list") return uid && before && before.owner === uid ? "" : deny("list kids");
    if (op === "create") return uid && after.owner === uid ? "" : deny();
    if (op === "delete") return uid && before.owner === uid ? "" : deny();
    if (op === "update") {
      if (uid && before.owner === uid && after.owner === uid) return "";
      if (onlyKeys(before, after, ["look", "lookAt"])) return "";
      if (onlyKeys(before, after, ["req"])) {
        const q = after.req;
        if (q === undefined) return "";
        const ok = Object.keys(q).every(k => ["id", "t", "e", "c", "at"].includes(k)) && typeof q.t === "string" && q.t.length <= 40 && typeof q.e === "string" && q.e.length <= 12 && Number.isInteger(q.c) && q.c <= (before.balance || 0);
        return ok ? "" : "bad req";
      }
      if (uid && onlyKeys(before, after, ["parents"]) && onlyKeys(before.parents, after.parents, [uid])) return "";
      return deny("kid update");
    }
  }
  if (p[0] === "threads" && p.length === 2) {
    const code = p[1], member = isKidOwner(code) || isKidParent(code);
    if (op === "get") return member ? "" : deny("not member");
    if (op === "list") return uid && before && before.owner === uid ? "" : deny("list threads");
    if (op === "create") return member && after.owner === kid(code).owner ? "" : deny("thread create");
    if (op === "update") return member && after.owner === before.owner ? "" : deny("thread update");
    if (op === "delete") return isKidOwner(code) ? "" : deny();
  }
  if (p[0] === "threads" && p[2] === "msgs" && p.length === 4) {
    const code = p[1], member = isKidOwner(code) || isKidParent(code);
    if (read) return member ? "" : deny("not member");
    if (op === "create") {
      const d = after;
      if (d.uid !== uid) return "uid mismatch";
      if (typeof d.text !== "string" || !d.text.length || d.text.length > 1000) return "bad text";
      if (typeof d.at !== "number") return "bad at";
      if (d.by === "t" && isKidOwner(code)) return "";
      if (d.by === "p" && isKidParent(code)) return "";
      return "bad role";
    }
    if (op === "delete") return isKidOwner(code) ? "" : deny();
    return deny("msg update");
  }
  if (p[0] === "hw" && p.length === 2) {
    if (op === "get") return "";
    if (op === "list") return uid && before && before.owner === uid ? "" : deny("list hw");
    if (op === "create") return uid && after.owner === uid ? "" : deny("hw create");
    if (op === "update") return uid && before.owner === uid && after.owner === uid ? "" : deny();
    if (op === "delete") return uid && before.owner === uid ? "" : deny();
  }
  if (p[0] === "subs" && p.length === 2) {
    if (op === "get") return "";
    if (op === "list") return uid && before && before.owner === uid ? "" : deny("list subs");
    if (op === "create") {
      const d = after, hw = get("hw/" + d.hw), k = kid(d.code);
      const allowed = ["owner", "hw", "cid", "code", "name", "ans", "score", "total", "at", "awarded"];
      if (p[1] !== d.hw + "_" + d.code) return "bad id";
      if (!Object.keys(d).every(x => allowed.includes(x))) return "extra keys";
      if (!hw) return "no hw"; if (hw.owner !== d.owner) return "owner"; if (hw.cid !== d.cid) return "cid";
      if (Date.now() > hw.due) return "past due";
      if (!k || k.cid !== d.cid) return "kid cid";
      if (d.awarded !== false) return "awarded";
      if (!Array.isArray(d.ans) || d.ans.length > 100) return "ans";
      if (typeof d.name !== "string" || d.name.length > 40) return "name";
      return "";
    }
    if (op === "update") return uid && before.owner === uid && onlyKeys(before, after, ["awarded", "pts"]) ? "" : deny("sub update");
    if (op === "delete") return uid && before.owner === uid ? "" : deny();
  }
  if (p[0] === "boards" && p.length === 2) {
    if (op === "get") return "";
    if (op === "create") { const c = get("classes/" + p[1]); return uid && after.owner === uid && c && c.owner === uid ? "" : deny("board create"); }
    if (op === "update") return uid && before.owner === uid && after.owner === uid ? "" : deny();
    if (op === "delete") return uid && before.owner === uid ? "" : deny();
    return deny();
  }
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k), keysIn = (o, l) => Object.keys(o).every(k => l.includes(k));
  const verified = !!(auth && auth.verified), fresh = !!(auth && auth.at > Date.now() - 600e3), boss = sid => !!uid && (get("schools/" + sid) || {}).owner === uid;
  if (p[0] === "schools" && p.length === 2) {
    if (op === "get") return uid && before && (before.owner === uid || has(before.teachers, uid)) ? "" : deny("not a member");
    if (op === "create") return verified && keysIn(after, ["owner", "name", "at", "teachers", "anns", "inv", "invExp"]) && after.owner === uid && after.name && after.name.length <= 50 && keysIn(after.teachers, [uid]) ? "" : deny("school create");
    if (op === "update") {
      if (uid && before.owner === uid && after.owner === uid) return "";
      if (uid && before.owner === uid && verified && fresh && onlyKeys(before, after, ["owner", "inv", "invExp"]) && has(before.teachers, after.owner) && after.inv === "") return "";
      if (uid && onlyKeys(before, after, ["teachers"]) && onlyKeys(before.teachers, after.teachers, [uid]) && !has(after.teachers, uid)) return "";
      return deny("school update");
    }
    if (op === "delete") return uid && before.owner === uid && fresh ? "" : deny();
    return deny();
  }
  if (p[0] === "schools" && p[2] === "reqs" && p.length === 4) {
    const sc = get("schools/" + p[1]) || {};
    if (read) return uid && (uid === p[3] || boss(p[1])) ? "" : deny("reqs read");
    if (op === "create") return verified && uid === p[3] && keysIn(after, ["name", "email", "inv", "at", "st"]) && after.st === "w" && after.email === auth.email && after.name && after.name.length <= 60
      && after.inv.length === 8 && after.inv === sc.inv && sc.invExp > Date.now() && !has(sc.teachers, uid) ? "" : deny("req create");
    if (op === "update") return boss(p[1]) && onlyKeys(before, after, ["st"]) && ["ok", "no"].includes(after.st) ? "" : deny("req update");
    if (op === "delete") return boss(p[1]) || (uid && uid === p[3] && before.st !== "no") ? "" : deny("req delete");
  }
  if (p[0] === "invites" && p.length === 2) {
    if (op === "get") return uid && !auth.anon ? "" : deny("invite get");
    if (op === "create") { const s = getAfter("schools/" + after.school) || {};
      return verified && p[1].length === 8 && keysIn(after, ["school", "name", "pname", "pmail", "exp"]) && after.pmail === auth.email && after.pname.length <= 60 && after.exp <= Date.now() + 31 * 864e5
        && s.owner === uid && s.name === after.name && s.inv === p[1] && s.invExp === after.exp ? "" : deny("invite create"); }
    if (op === "delete") return boss(before.school) ? "" : deny();
    return deny();
  }
  if (p[0] === "schools" && p[2] === "stats" && p.length === 4) {
    const sc = get("schools/" + p[1]);
    if (read) return uid && (uid === p[3] || (sc && sc.owner === uid)) ? "" : deny("stats read");
    if (op === "create" || op === "update") return uid && uid === p[3] && sc && (sc.teachers || {})[uid] !== undefined ? "" : deny("stats write");
    if (op === "delete") return uid && (uid === p[3] || (sc && sc.owner === uid)) ? "" : deny();
  }
  return "no rule for " + path;
}
