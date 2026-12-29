// Génère public/demo.json : un athlète fictif (« Alex ») avec 4 mois de données inventées,
// passées dans le vrai moteur. Sert au mode démo de la page d'accueil.
// Lancer : node scripts/make-demo.mjs
import fs from "node:fs";
import { dailyPoint, addDays, isoDay } from "../netlify/functions/_lib/engine.mjs";
import { updateGame } from "../netlify/functions/_lib/game.mjs";
import * as N from "../public/nutrition.js";
import { ALIMENTS, portion } from "../public/aliments.js";

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const today = isoDay(new Date());
const profile = {
  name: "Alex", sex: "m", sports: ["swim", "bike", "run", "hybrid"], hrMax: 186, hrRest: 52, hoursPerWeek: 9,
  tz: "Europe/Paris", aiEnabled: false, vestiaire: true,
  goal: { type: "ironman", name: "Ironman de Nice", date: addDays(today, 196), targetWeight: 78, weightDate: addDays(today, 70) },
};
const plan = { 1: ["swim", 55, 0], 2: ["run", 50, 0], 3: ["bike", 75, 0], 4: ["hybrid", 55, 0], 5: ["swim", 45, 0], 6: ["bike", 180, 1], 0: ["run", 95, 1] };
const acts = [];
for (let i = 120; i >= 1; i--) { // rien aujourd'hui : la journée reste à jouer
  const d = addDays(today, -i);
  const dow = new Date(d + "T12:00:00").getDay();
  if (i % 7 === 3 || rnd() < 0.08) continue; // jours de repos
  const [cat, dur0, long] = plan[dow];
  const ramp = 0.75 + 0.25 * (1 - i / 120);
  const dur = Math.round(dur0 * ramp * (0.85 + rnd() * 0.3));
  const hour = long ? 8 : rnd() < 0.3 ? 6 : 18;
  const speed = { swim: 2.6, run: 10.5, bike: 29, hybrid: 0 }[cat];
  acts.push({
    id: `demo-${i}`, source: "coros", url: null,
    name: { swim: "Natation piscine", run: long ? "Sortie longue" : "Footing", bike: long ? "Sortie vélo" : "Home trainer", hybrid: "Hyrox training" }[cat],
    date: d, start: new Date(d + `T${String(hour).padStart(2, "0")}:00:00`).getTime(), hour,
    category: cat, durationMin: dur, distanceKm: speed ? +(dur / 60 * speed).toFixed(1) : 0,
    avgHr: Math.round((cat === "hybrid" ? 140 : long ? 132 : 142) + rnd() * 10), elevation: 0,
  });
}
const checkins = {};
for (let i = 40; i >= 0; i--) {
  if (rnd() < 0.12 && i > 12) continue;
  checkins[addDays(today, -i)] = { weight: +(82.6 - (40 - i) * 0.07 + (rnd() - 0.5) * 0.6).toFixed(1), sleep: 3 + Math.round(rnd() * 2), fatigue: 1 + Math.round(rnd() * 2) };
}
delete checkins[today];
const hrvHistory = [], sleepHistory = [], rhrHistory = [];
for (let i = 6; i >= 0; i--) {
  const d = addDays(today, -i);
  hrvHistory.push({ date: d, value: Math.round(56 + rnd() * 14), low: 45, high: 78, baseline: 61, evaluation: "dans ta normale" });
  sleepHistory.push({ date: d, score: Math.round(72 + rnd() * 20), duration: `${7 + Math.round(rnd())}h ${Math.round(rnd() * 50)}min` });
}
for (let i = 13; i >= 0; i--) rhrHistory.push({ date: addDays(today, -i), bpm: Math.round(50 + rnd() * 4) });
const health = {
  hrv: hrvHistory[hrvHistory.length - 1], hrvHistory,
  sleep: sleepHistory[sleepHistory.length - 1], sleepHistory,
  lastNight: { ...sleepHistory[sleepHistory.length - 1], deep: 21, light: 56, rem: 23 }, sleepSource: "COROS",
  recovery: { percent: 88, level: "Frais" },
  rhr: { today: 51, avg: 52 }, rhrHistory: rhrHistory.reverse(),
  corosLoad: [{ date: today, comment: "Optimisé", shortTerm: 88, longTerm: 84, ratio: 1.05 }],
};
const point = dailyPoint({ profile, activities: acts, health, checkins, today });
let game = null;
for (let i = 30; i >= 1; i--) { // historique de jeu crédible
  const d = addDays(today, -i);
  game = game || { days: {}, badges: {}, weeks: {} };
  game.days[d] = { done: rnd() < 0.7 ? ["checkin", "session", "bonus"] : ["checkin", "session"], manual: { declared: rnd() < 0.6 }, score: Math.round(58 + rnd() * 28) };
}
// Journal nutrition : dix jours tenus, et une journée d'hier avec une grosse séance.
const weight = point.weight.points.at(-1).avg7, food = structuredClone(N.VIDE), jours = [["matin", "Skyr nature", 200], ["matin", "Flocons d'avoine", 70], ["matin", "Banane", 120], ["midi", "Blanc de poulet cuit", 180], ["midi", "Riz blanc cuit", 260], ["midi", "Brocoli", 220], ["midi", "Huile d'olive", 10], ["gouter", "Amandes, noix, noisettes", 30], ["soir", "Saumon", 150], ["soir", "Pommes de terre vapeur", 300], ["soir", "Haricots verts", 220]];
const mange = (list, d, k) => list.forEach(([slot, n, q], i) => N.agir(food, { type: "repas", id: `${d}-${i}`, slot, items: [portion(ALIMENTS.find((a) => a.n === n), q * k)] }, { today: d, poids: weight, sexe: "m", hier: 500 }));
N.agir(food, { type: "setup", setup: { taille: 181, naissance: 1988, depart: 84.6, cible: 78, vie: "assis", deficit: 500 } }, { today: addDays(today, -12), poids: 84, sexe: "m" });
for (let i = 10; i >= 1; i--) mange(i % 4 === 2 ? jours.slice(0, 8) : jours, addDays(today, -i), 1.05);
mange(jours.slice(0, 3), today, 1);
const burn = { hier: 745, ajd: 0 };
const g = updateGame({ food: N.stats(food, today), game, point, acts, checkins, health, profile, today });
g.view.xpGained = 0; g.view.descente.record = 1420; g.view.newly = []; g.view.levelUp = false;
// Les trois issues possibles du matin, calculées par le vrai moteur.
const bad = { ...health, hrv: { ...health.hrv, value: 38 }, sleep: { score: 41, duration: "4h 50min" }, recovery: { percent: 35 } };
const morning = (h, c) => { const p = dailyPoint({ profile, activities: acts, health: h, checkins: { ...checkins, [today]: c }, today }); return { readiness: p.readiness, proposals: p.proposals }; };
const variants = {
  vert: morning(health, { sleep: 5, fatigue: 1, soreness: 1, mood: 5 }),
  orange: morning({ ...health, sleep: { score: 62, duration: "6h 10min" } }, { sleep: 3, fatigue: 5, soreness: 4, mood: 3 }),
  rouge: morning(bad, { sleep: 1, fatigue: 5, soreness: 5, mood: 1 }),
};
for (const k of Object.keys(variants)) if (variants[k].readiness.level !== k) throw new Error("démo : issue " + k + " mal calée");
const demo = {
  variants,
  generatedFor: today,
  me: { id: "demo", profile, onboarded: true, strava: { connected: false }, coros: { connected: true, region: "eu" }, checkins, stravaAvailable: true, aiAvailable: false, inviteRequired: true },
  assiette: { plat: "Exemple : poulet, riz et brocoli", items: [["Blanc de poulet cuit", 150], ["Riz blanc cuit", 190], ["Brocoli", 160], ["Huile d'olive", 8]].map(([n, q]) => portion(ALIMENTS.find((a) => a.n === n), q)), confiance: "haute", doute: "En démo, ta photo n'est pas analysée : voici un résultat d'exemple." },
  point: { food, burn, point, game: g.view, health, errors: [], sources: { strava: false, coros: true } },
  vestiaire: { enabled: true, members: [
    { id: "a", name: "Alex", me: true, stages: 2, streak: 12, run: 0, pushedBy: ["Sarah"] }, { id: "b", name: "Sarah", stages: 4, streak: 21, run: 1640, color: "#c9a7e8" },
    { id: "c", name: "Mehdi", stages: 3, streak: 5, run: 1185, color: "#ffe2b8" }, { id: "d", name: "Tom", stages: 1, streak: 2, run: 720, color: "#8fd0c0" },
  ].sort((a, b) => b.stages - a.stages), group: { done: 10, goal: 20 } },
};
fs.writeFileSync(new URL("../public/demo.json", import.meta.url), JSON.stringify(demo));
console.log("demo.json :", point.readiness.score, point.readiness.label, "| niveau", g.view.level.name, g.view.level.xp, "XP | badges", g.view.badges.filter((b) => b.earned).length);
