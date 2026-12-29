// Le coach : quand il écrit, ce qu'il dit, les notifications et le fil.
import assert from "node:assert/strict";
import * as C from "../public/relance.js";
import * as N from "../public/nutrition.js";
import { ALIMENTS, portion, analyse } from "../public/aliments.js";
const T = "2027-01-12", base = { today: T, prenom: "Jeremy", suivi: true, repas: new Set(), plan: null, b: null };
const jour = (k, slots) => { const meals = slots.map((s) => ({ slot: s, items: [{ ...portion(ALIMENTS[0]), kcal: k / slots.length }] })), plan = { kcal: 2000, prot: 150, pts: 35 }; return { ...base, plan, b: N.bilan({ meals, plan }), repas: new Set(slots) }; };
assert.match(C.message("midi", base).txt, /midi|déjeuner/); assert.equal(C.message("midi", jour(600, ["midi"])), null, "déjà noté, pas de question");
assert.match(C.message("soir", jour(1800, ["matin", "midi"])).txt, /Fais attention ce soir : il te reste 200 kcal/); assert.match(C.message("soir", jour(400, ["midi"])).txt, /très peu mangé/); assert.match(C.message("soir", jour(1300, ["midi"])).txt, /700 kcal/); assert.ok(C.message("soir", jour(1900, ["midi", "soir"])).choix.some(([i]) => i === "clore"));
assert.equal(C.message("sport", { ...base, sport: true }), null); assert.match(C.message("sport", { ...base, rouge: true }).txt, /feu rouge/i); assert.match(C.message("sport", { ...base, seance: { title: "Course : 45 min" } }).txt, /course : 45 min/);
for (const s of Object.keys(C.CRENEAUX)) { const m = C.message(s, base); assert.ok(m.txt.length < 170 && m.choix.length <= 4, s); }
// Une seule fois par jour, dans la fenêtre, et rappel si « pas encore ».
let f = structuredClone(C.FIL_VIDE); const h = (a, b) => a * 60 + b;
assert.equal(C.veille(f, base, h(13, 0)), null); assert.ok(C.veille(f, base, h(13, 15))); assert.equal(C.veille(f, base, h(13, 30)), null, "pas deux fois"); assert.equal(C.veille(structuredClone(C.FIL_VIDE), base, h(15, 30)), null, "trop tard");
f.rappel = C.reponse("pasencore", base, "midi", h(13, 20)).fait.rappel; assert.equal(C.veille(f, base, h(13, 45)), null); assert.ok(C.veille(f, base, h(14, 6))); assert.equal(f.rappel, null);
f.regl = { ...f.regl, gouter: { on: false, h: "16:30" } }; assert.equal(C.veille(f, base, h(16, 31)), null, "créneau coupé");
assert.deepEqual(C.heureLocale("Europe/Paris", new Date("2027-01-12T11:15:00Z")), { today: T, min: h(12, 15) }); assert.equal(C.heureLocale("n/importe", new Date("2027-01-11T23:30:00Z")).today, T);
assert.deepEqual(analyse("150 g de saumon, du riz et deux clémentines").map((a) => [a.n, a.g]), [["Saumon", 150], ["Riz blanc cuit", 180], ["Orange ou clémentines", 300]]); assert.deepEqual(analyse("j'en peux plus"), []);

// De bout en bout
delete process.env.ANTHROPIC_API_KEY; process.env.INVITE_CODE = "";
const mem = new Map(), recu = []; let mort = false;
globalThis.__FDJ_STORE = { get: async (k) => (mem.has(k) ? JSON.parse(mem.get(k)) : null), setJSON: async (k, v) => mem.set(k, JSON.stringify(v)), delete: async (k) => mem.delete(k) };
globalThis.__FDJ_PUSH = async (a, m, o) => { if (mort) throw Object.assign(new Error("parti"), { statusCode: 410 }); assert.ok(o.vapidDetails.privateKey); recu.push(JSON.parse(m)); };
const { default: api } = await import("../netlify/functions/api.mjs"), { default: horloge, config } = await import("../netlify/functions/relances.mjs");
let ck = ""; const call = async (p, body) => { const r = await api(new Request("https://f.example/api" + p, { method: body ? "POST" : "GET", headers: { cookie: ck, "content-type": "application/json" }, body: body && JSON.stringify(body) })); const c = r.headers.get("set-cookie"); if (c) ck = c.split(";")[0]; return { s: r.status, j: await r.json() }; };
assert.match(config.schedule, /^\*\/15/);
await call("/signup", {}); await call("/profile", { profile: { name: "Jeremy", sports: ["run"], goal: { type: "fitness" } } });
await call("/food", { action: { type: "setup", setup: { taille: 180, naissance: 1982, depart: 95, cible: 80, vie: "assis", deficit: 1000 } }, ctx: { poids: 95 } });
const cles = { p256dh: "B".repeat(87), auth: "a".repeat(22) };
for (const endpoint of ["https://evil.example/x", "http://web.push.apple.com/x", "https://web.push.apple.com.evil.example/x", "https://127.0.0.1/x"]) assert.equal((await call("/coach/regl", { abo: { endpoint, keys: cles } })).s, 400, endpoint);
const on = (await call("/coach/regl", { abo: { endpoint: "https://web.push.apple.com/abc", keys: cles }, essai: true })).j; assert.deepEqual([on.actif, on.recus, recu.length], [1, 1, 1]);
// On règle un passage sur l'heure qu'il est, l'horloge doit envoyer une seule notification.
const { min } = C.heureLocale("Europe/Paris"), hh = `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`, off = { on: false, h: "00:00" };
await call("/coach/regl", { regl: { matin: off, midi: { on: true, h: hh }, gouter: off, sport: off, soir: off } });
await horloge(); await horloge(); assert.equal(recu.length, 2); assert.equal(recu[1].tag, "midi"); assert.equal(recu[1].url, "/?coach=1");
let fil = (await call("/coach/fil")).j; assert.equal(fil.msgs.length, 1); assert.ok(!JSON.stringify(fil).includes("push.apple.com"), "adresse du téléphone exposée"); const cle = JSON.parse(mem.get("config/push")); assert.equal(fil.cle, cle.publicKey); assert.ok(!JSON.stringify(fil).includes(cle.privateKey));
fil = (await call("/coach/fil", { choix: "pasencore", msg: fil.msgs[0].id })).j; assert.deepEqual(fil.msgs.map((m) => m.de), ["coach", "moi", "coach"]); assert.equal((await call("/coach/fil", { choix: "pasencore", msg: fil.msgs[0].id })).s, 400, "question déjà répondue");
fil = (await call("/coach/fil", { texte: "poulet, riz et une pomme" })).j; assert.equal(fil.items.length, 3);
await call("/food", { action: { type: "repas", id: "a", slot: "midi", items: fil.items }, ctx: { poids: 95 } }); fil = (await call("/coach/fil", { repas: true, ctx: { poids: 95 } })).j; assert.match(fil.msgs.at(-1).txt, /Il te reste/);
// Avec l'IA : les valeurs connues viennent de la table, et ni poids ni budget ne partent.
process.env.ANTHROPIC_API_KEY = "x"; const vrai = globalThis.fetch; let envoye = "";
globalThis.fetch = async (u, o) => { envoye = o.body; return new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ reponse: "Bien vu.", items: [{ n: "Banane", g: 100, kcal: 999 }] }) }] })); };
fil = (await call("/coach/fil", { texte: "une banane", ctx: { poids: 95.4, hier: 777 } })).j; assert.equal(fil.items[0].kcal, 88); assert.ok(!/95\.4|777|Jeremy/.test(envoye)); assert.equal(fil.msgs.at(-1).txt, "Bien vu.");
globalThis.fetch = async () => new Response("{}", { status: 500 }); const muet = console.error; console.error = () => {}; fil = (await call("/coach/fil", { texte: "une banane" })).j; assert.equal(fil.items[0].n, "Banane", "sans IA, on se débrouille"); console.error = muet; globalThis.fetch = vrai;
// Appareil disparu : l'abonnement s'efface. Suppression du compte : plus rien.
mort = true; assert.deepEqual((({ actif, recus }) => [actif, recus])((await call("/coach/regl", { essai: true })).j), [0, 0]); assert.deepEqual(JSON.parse(mem.get("push/index")).ids, []);
const l = (await call("/look", { look: { peau: 9, coiffe: "<b>", barbe: 1 } })).j.profile.look; assert.deepEqual(l, { peau: 3, cheveux: 0, coiffe: "court", barbe: true });
console.log("OK coach");
