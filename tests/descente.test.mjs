// La descente : le tracé du jour doit pouvoir se courir sans équipement, et les essais sont bornés.
import assert from "node:assert/strict";
import { partie, sol } from "../public/course.js";
import { serreFile, noterDescente, vestiairePoints, contrats, ameliorer, ESSAIS, PRIME } from "../netlify/functions/_lib/game.mjs";

// Coureur automatique : saute avant l'obstacle, lâche une fois passé.
function robot(date, opts = {}, max = 200, joue = true) {
  const s = partie({ date, ...opts });
  while (!s.fini && s.temps < max) {
    const o = s.obst.find((q) => q.type !== "tremplin" && q.x + q.l > s.x + 2 && !q.vu), v = 245 + 190 * Math.min(1, s.x / 22 / 1800), d = o ? o.x - s.x : 1e9;
    if (joue && o && !s.turbo) {
      if (o.type === "branche") { if ((s.auSol && d < v * 0.12 && s.glisse < 0.1) || (!s.auSol && !s.salto && d < v * 0.3 && s.vy > 0)) s.baisse(); }
      else if (s.auSol && d < v * (o.type === "crevasse" ? 0.07 : 0.17)) s.presse();
    }
    if (!s.auSol && s.vy > 0) s.lache();
    s.pas(1 / 120); s.ev.length = 0;
  }
  return s;
}
const res = [];
for (let i = 1; i <= 60; i++) { const d = new Date(Date.UTC(2027, 0, i)).toISOString().slice(0, 10); res.push(robot(d).metres()); }
res.sort((a, b) => a - b);
console.log("robot, mètres :", res[0], "min,", res[30], "médiane");
assert.ok(res[30] > 2500, "un tracé doit être passable longtemps : " + res[30]); assert.ok(res[0] > 700, "tracé injouable : " + res[0]);
const nul = robot("2027-01-01", {}, 200, false); assert.ok(nul.fini && nul.metres() < 300, "sans sauter, ça s'arrête vite");
assert.deepEqual(robot("2027-02-02", {}, 30).obst, robot("2027-02-02", {}, 30).obst, "même tracé pour tous");
assert.ok(robot("2027-01-05", { gear: { chaussures: true } }, 5).metres() - robot("2027-01-05", {}, 5).metres() === 100);
assert.ok(Number.isFinite(sol(1e6)));

// Serre-file
const T = "2027-01-10", ok = { done: ["session"] };
const jours = (l) => Object.fromEntries(l.map((n) => [`2027-01-${String(n).padStart(2, "0")}`, ok]));
assert.deepEqual(serreFile({}, T), { lead: 3, before: 3, caught: false }, "nouveau joueur");
assert.equal(serreFile(jours([5, 6, 7, 8, 9]), T).lead, 5, "plafond");
assert.deepEqual(serreFile(jours([6]), T), { lead: 1, before: 1, caught: false });
assert.deepEqual(serreFile(jours([5]), T), { lead: 3, before: 3, caught: true }, "repris hier");
assert.equal(serreFile({ ...jours([9]), [T]: { manual: { session: true } } }, T).lead, 5);
assert.equal(serreFile({ "2026-12-02": ok }, T).lead, 3, "chaque mois repart à neuf");

// Essais et score
assert.ok(noterDescente({ days: {} }, T, { m: 500, s: 500 }).error, "pas avant l'étape");
let g = { days: { [T]: { manual: { session: true, declared: true } } }, badges: { x: 1 } };
for (let i = 0; i < ESSAIS; i++) { const r = noterDescente(g, T, { m: 900 - i, b: 10, s: 1000 - i * 100, propre: 700, froles: 9, saltos: 9, glisses: 9, turbos: 9 }); assert.ok(!r.error); g = r.game; assert.equal(r.out.best, 1000); assert.equal(r.out.record, i === 0); }
assert.equal(g.badges.x, 1); assert.ok(noterDescente(g, T, { m: 1, s: 1 }).error, "essais comptés");
assert.ok(noterDescente({ days: { [T]: { manual: { session: true } } } }, T, { m: 100, b: 0, s: 99999 }).out.score <= 720, "score borné");
assert.equal(vestiairePoints({ game: g }, T).run, 1000);
const cs = contrats(T); assert.equal(new Set(cs.map((c) => c.id)).size, 3); assert.deepEqual(cs, contrats(T));
const reussis = cs.filter((c) => ({ balises: 10, metres: 900, propre: 700 }[c.id] ?? 9) >= c.but).length;
assert.equal(g.banque, 10 * ESSAIS + reussis * PRIME, "chaque contrat payé une seule fois");
assert.ok(ameliorer({ banque: 10 }, "aimant").error); assert.ok(ameliorer({ banque: 999 }, "triche").error);
let h = { banque: 600 }; for (let i = 0; i < 3; i++) h = ameliorer(h, "turbo").game; assert.deepEqual([h.banque, h.atelier.turbo], [600 - 530, 3]); assert.ok(ameliorer({ ...h, banque: 999 }, "turbo").error);
// Un bouclier encaisse un choc sans coûter d'avance.
const b = partie({ date: T, atelier: { casque: 1 } }), n = b.avance; while (b.bouclier) b.pas(1 / 120); assert.equal(b.avance, n);
console.log("OK descente");
