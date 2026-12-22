// Installation iPhone : l'icône retrouve l'espace créé dans Safari, une seule fois.
import assert from "node:assert/strict";
process.env.INVITE_CODE = "Tri2027";
const mem = new Map();
globalThis.__FDJ_STORE = { get: async (k) => (mem.has(k) ? JSON.parse(mem.get(k)) : null), setJSON: async (k, v) => mem.set(k, JSON.stringify(v)), delete: async (k) => mem.delete(k) };
const { default: handler } = await import("../netlify/functions/api.mjs");
const jar = {};
const call = async (who, path, method = "GET", body) => {
  const r = await handler(new Request("https://f.example/api" + path, { method, headers: { cookie: jar[who] || "", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }));
  const sc = r.headers.get("set-cookie"); if (sc) jar[who] = sc.split(";")[0];
  return { status: r.status, j: await r.json().catch(() => null) };
};
assert.equal((await call("safari", "/signup", "POST", { invite: "tri2027" })).status, 200, "le code ne doit pas dépendre des majuscules");
const id = (await call("safari", "/me")).j.id;
assert.equal((await call("inconnu", "/install-token", "POST")).status, 401);
const old = (await call("safari", "/install-token", "POST")).j.k;
const { k } = (await call("safari", "/install-token", "POST")).j;
assert.ok(!JSON.stringify([...mem]).includes(k), "jeton stocké en clair");
const m = (await call("x", `/manifest?k=${k}`)).j; assert.equal(m.start_url, `/?k=${k}`); assert.equal(m.display, "standalone");
assert.equal((await call("x", "/manifest?k=%22%3E&i=A%26B")).j.start_url, "/?i=A%26B");
assert.equal((await call("icone", "/install-claim", "POST", { k: old })).status, 404, "l'ancien jeton doit tomber");
assert.equal((await call("icone", "/install-claim", "POST", { k })).status, 200);
assert.equal((await call("icone", "/me")).j.id, id);
assert.equal((await call("voleur", "/install-claim", "POST", { k })).status, 404, "usage unique");
assert.equal((await call("voleur", "/install-claim", "POST", {})).status, 404);
const { k: k2 } = (await call("safari", "/install-token", "POST")).j;
for (const [key, v] of mem) if (key.startsWith("install/")) mem.set(key, JSON.stringify({ ...JSON.parse(v), at: Date.now() - 25 * 3600e3 }));
assert.equal((await call("tard", "/install-claim", "POST", { k: k2 })).status, 404, "expiré après 24 h");
console.log("OK installation iPhone");
