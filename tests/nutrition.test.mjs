// Budget du jour, garde-fous, points, anneaux, mur, ascension.
import assert from "node:assert/strict";
import * as N from "../public/nutrition.js";
import { ALIMENTS, portion, idees } from "../public/aliments.js";
import { parseSportRecords } from "../netlify/functions/_lib/coros.mjs";
import * as S from "./samples.mjs";
const s = { taille: 180, naissance: 1982, depart: 95, cible: 80, vie: "assis", deficit: 1000 }, T = "2027-01-06", P = (o) => N.plan(s, { today: T, poids: 95, sexe: "m", hier: 0, ajd: 0, ...o });
// Plus de sport hier, plus à manger aujourd'hui, et jamais sous le métabolisme de base.
let prev = 0; for (const h of [0, 300, 700, 1100, 1300, 2100, 4000]) { const p = P({ hier: h }); assert.ok(p.kcal >= prev && p.kcal >= p.base - 5, h + " " + p.kcal); prev = p.kcal; assert.ok(Math.abs(p.prot * 4 + p.glu * 4 + p.lip * 9 - p.kcal) < 12); }
assert.equal(P({ hier: 800 }).deficit > 990, true); assert.ok(P({ hier: 1300 }).deficit <= 505); assert.ok(P({ hier: 2500 }).deficit <= 305); assert.ok(P({ hier: 900, rouge: true }).deficit <= 505); assert.ok(P({ phase: "course" }).deficit < 6); assert.ok(P({ poids: 79 }).deficit < 6); assert.ok(P({ poids: 60, hier: 900 }).deficit < 6);
assert.equal(N.arrivee("2027-01-01", 15, 1000), "2027-04-27");
// Deux enregistrements du même créneau comptent une fois ; calories de la montre lues.
const recs = parseSportRecords(S.records); assert.equal(recs.find((r) => r.id.endsWith("8343117")).kcal, 700); assert.equal(N.depense(recs, "2026-11-17", 90), 453); assert.ok(N.depense(recs, "2026-11-18", 90) > 600);
// Points et aliments
assert.equal(N.points(portion(ALIMENTS.find((a) => a.n === "Brocoli"))), 0); assert.ok(N.points(portion(ALIMENTS.find((a) => a.n === "Tartiflette"))) > 10); assert.ok(ALIMENTS.length > 110);
for (const q of Object.keys(N.REPAS)) for (const r of [[], ["vege"], ["vege", "lactose", "gluten"]]) assert.ok(idees(q, 500, r, 1).length >= 1, q + r); assert.ok(idees("midi", 700, ["vege"]).every((i) => !/oulet|aumon|bœuf/.test(i.n)));
// Réglage : refus
const f = structuredClone(N.VIDE), c = { today: T, poids: 95, sexe: "m", hier: 700, ajd: 0 }, set = (o) => N.agir(f, { type: "setup", setup: { ...s, ...o } }, c);
assert.match(set({ naissance: 2012 }), /adultes/); assert.match(set({ cible: 55 }), /trop basse/); assert.match(set({ cible: 99 }), /sous ton poids/); assert.equal(set({ deficit: 9000 }), null); assert.equal(f.setup.deficit, 500); assert.equal(set({ suivi: true }), null); assert.equal(f.setup.deficit, 0); assert.equal(set({}), null);
// Une bonne journée : trois anneaux ; le carburant attend la clôture. Trop peu manger ne rapporte rien.
const b = P({ hier: 700 }), add = (kcal, prot, slot, date = T) => N.agir(f, { type: "repas", slot, date, id: slot + date, items: [{ n: "x", g: 100, kcal, prot }] }, c);
add(b.kcal / 2, b.prot / 2, "midi"); add(b.kcal / 2, b.prot / 2, "soir"); for (let i = 0; i < 5; i++) N.agir(f, { type: "leg", n: 1 }, c);
let v = N.vue(f, c); assert.deepEqual(v.b.ok, [true, true, true]); assert.equal(v.mur.n, 2); assert.equal(v.reste, 0); assert.equal(N.agir(f, { type: "clore" }, c), null); assert.equal(N.vue(f, c).mur.n, 3); assert.equal(N.stats(f, T).xp, 45);
N.agir(f, { type: "defi", id: "inconnu" }, c); assert.equal(f.days[T].defi, undefined); N.agir(f, { type: "defi", id: v.cartes[0].id }, c); N.agir(f, { type: "defifait" }, c); assert.equal(N.vue(f, c).mur.n, 4);
const g = structuredClone(N.VIDE); N.agir(g, { type: "setup", setup: s }, c); for (const q of ["midi", "soir"]) N.agir(g, { type: "repas", slot: q, items: [{ n: "x", g: 9, kcal: 400 }] }, c); assert.equal(N.vue(g, c).b.carburant, false); assert.equal(N.reserve(g, N.plus(T, 1)), 0, "une journée trop légère ne remplit pas la réserve");
// Effort sans montre, ascension acquise, entrées farfelues bornées
const k0 = N.vue(f, c).plan.kcal; N.agir(f, { type: "effort", hier: true, cat: "hybrid", min: 90, kcal: 850 }, c); assert.ok(N.vue(f, c).plan.kcal > k0);
N.agir(f, { type: "peser" }, { ...c, poids: 92.4 }); assert.equal(N.ascension(f, 92.4).camp, 2); assert.equal(N.ascension(f, 94).camp, 2);
N.agir(f, { type: "repas", slot: "midi", items: [{ n: "x".repeat(500), kcal: "1e99", g: -4 }] }, c); const last = f.days[T].meals.at(-1).items[0]; assert.ok(last.n.length === 60 && last.kcal === 5000 && last.g === 0);
assert.equal(N.ascension({ ...f, best: 0 }, 92.4, false).camp, 0, "une seule pesée n'ouvre pas de camp"); assert.equal(N.plan(s, { today: T, poids: null, sexe: "m" }).prot, P({}).prot);
// Six mois plus tard, le journal est allégé sans perdre les points
const L = structuredClone(f), T2 = "2027-09-01", x0 = N.stats(L, T).xp; N.agir(L, { type: "eau", n: 1 }, { ...c, today: T2 }); assert.ok(!L.days[T] && N.stats(L, T2).xp === x0, x0 + " " + N.stats(L, T2).xp);
console.log("OK nutrition");
