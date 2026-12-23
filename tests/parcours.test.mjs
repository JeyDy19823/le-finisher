// Parcours, cordée, encouragements et couleur de dossard.
import assert from "node:assert/strict";
import { stageCount, updateGame } from "../netlify/functions/_lib/game.mjs";
import { dailyPoint, addDays } from "../netlify/functions/_lib/engine.mjs";
const T = "2026-12-23";
const days = { [addDays(T, -2)]: { done: ["session"] }, [addDays(T, -1)]: { done: ["checkin"] }, [T]: { done: ["session"], manual: {} } };
assert.equal(stageCount(days, T), 1, "la séance du jour repérée attend la validation");
days[T].manual.session = true; assert.equal(stageCount(days, T), 2);
const profile = { sports: ["run", "hybrid"], goal: { type: "fitness" } };
const old = { days: {}, badges: {}, weeks: {} };
for (let i = 1; i <= 12; i++) old.days[addDays(T, -i)] = { done: ["checkin", "session"] };
old.days[T] = { manual: { session: true, declared: true } };
const checkins = { [T]: { sleep: 5, fatigue: 1, soreness: 1 } };
const g = updateGame({ game: old, point: dailyPoint({ profile, activities: [], health: {}, checkins, today: T }), acts: [], checkins, health: {}, profile, today: T });
assert.equal(g.view.stage.count, 13); assert.ok(g.view.newly.some((b) => b.id === "sommet")); assert.equal(g.view.history.at(-1).level, "vert");

process.env.INVITE_CODE = "";
const mem = new Map();
globalThis.__FDJ_STORE = { get: async (k) => (mem.has(k) ? JSON.parse(mem.get(k)) : null), setJSON: async (k, v) => mem.set(k, JSON.stringify(v)), delete: async (k) => mem.delete(k) };
const { default: handler } = await import("../netlify/functions/api.mjs");
const jar = {};
const call = async (who, path, method = "GET", body) => {
  const r = await handler(new Request("https://f.example/api" + path, { method, headers: { cookie: jar[who] || "", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined }));
  const sc = r.headers.get("set-cookie"); if (sc) jar[who] = sc.split(";")[0];
  return { status: r.status, j: await r.json().catch(() => null) };
};
for (const n of ["Ana", "Bob", "Cyr"]) { await call(n, "/signup", "POST", {}); await call(n, "/profile", "POST", { profile: { name: n, sports: ["run"], vestiaire: n !== "Cyr", goal: { type: "fitness" } } }); }
assert.equal((await call("Ana", "/color", "POST", { color: "red" })).status, 400);
await call("Ana", "/color", "POST", { color: "#8fd0c0" });
const prof = (await call("Ana", "/me")).j.profile;
assert.equal((await call("Ana", "/profile", "POST", { profile: prof })).j.profile.color, "#8fd0c0", "la couleur survit à une modif du profil");
await call("Ana", "/checkin", "POST", { checkin: { sleep: 5, fatigue: 1, soreness: 1, mood: 5 } });
await call("Ana", "/quest", "POST", { action: "pick", pick: { title: "x".repeat(500), duration: 60, category: "run", variant: "vert" } });
let s = (await call("Ana", "/point")).j.game.stage; assert.equal(s.pick.title.length, 80); assert.equal(s.validated, false); assert.equal(s.count, 0);
await call("Ana", "/quest", "POST", { action: "session" });
s = (await call("Ana", "/point")).j.game.stage; assert.equal(s.validated, true); assert.equal(s.count, 1); assert.ok(s.pick, "la carte choisie reste");
let v = (await call("Ana", "/vestiaire")).j; assert.equal(v.members.length, 2, "Cyr n'a pas rejoint"); assert.deepEqual(v.group, { done: 1, goal: 10 });
const bob = v.members.find((m) => m.name === "Bob");
assert.ok(!JSON.stringify(v).includes((await call("Bob", "/me")).j.id), "identifiant interne exposé");
assert.equal((await call("Cyr", "/cheer", "POST", { id: bob.id })).status, 400);
assert.equal((await call("Ana", "/cheer", "POST", { id: v.members.find((m) => m.me).id })).status, 404, "pas de coup de pouce à soi-même");
assert.equal((await call("Ana", "/cheer", "POST", { id: bob.id })).status, 200);
assert.deepEqual((await call("Bob", "/vestiaire")).j.members.find((m) => m.me).pushedBy, ["Ana"]);
assert.equal((await call("Ana", "/vestiaire")).j.members.find((m) => m.name === "Bob").pushed, true);
console.log("OK parcours et cordée");
