// Gamification : quêtes du jour, XP, niveaux, séries, badges, défi de la semaine,
// et points « vestiaire » partagés entre amis.
//
// Règle Strava : les données d'activité d'un athlète ne peuvent être montrées qu'à lui.
// Tout ce qui est calculé à partir des séances (XP, badges, défi hebdo) reste donc privé.
// Le classement du vestiaire ne compte que des déclarations faites à la main dans l'appli
// (ressenti du jour, séance déclarée).

import { addDays, daysBetween } from "./engine.mjs";

export const XP = { checkin: 20, session: 40, bonus: 15, perfect: 15, week: 100, badge: 50 };

export const LEVELS = [
  { xp: 0, name: "Licence en poche" },
  { xp: 150, name: "Sprinteur" },
  { xp: 400, name: "Olympique" },
  { xp: 800, name: "Half" },
  { xp: 1500, name: "Ironman" },
  { xp: 2500, name: "Finisher" },
  { xp: 4000, name: "Ultra" },
  { xp: 6000, name: "Légende" },
];

export const BADGES = [
  { id: "premier-pas", icon: "👟", name: "Premier pas", desc: "Remplir ton premier ressenti" },
  { id: "serie-7", icon: "🔥", name: "Une semaine sans lâcher", desc: "7 jours de ressenti d'affilée" },
  { id: "serie-30", icon: "☄️", name: "Mental d'acier", desc: "30 jours de ressenti d'affilée" },
  { id: "parfait", icon: "⭐", name: "Journée parfaite", desc: "Valider les 3 quêtes du jour" },
  { id: "parfait-10", icon: "🌟", name: "Perfectionniste", desc: "10 journées parfaites" },
  { id: "sage", icon: "🧘", name: "Le sage", desc: "Respecter un feu rouge et récupérer" },
  { id: "triathlete", icon: "🔱", name: "Triathlète", desc: "Nager, rouler et courir dans la même semaine" },
  { id: "hyrox", icon: "🏋️", name: "Bête de Hyrox", desc: "5 séances CrossFit / Hyrox en 30 jours" },
  { id: "leve-tot", icon: "🌅", name: "Lève-tôt", desc: "Une séance commencée avant 7 h" },
  { id: "noctambule", icon: "🌙", name: "Noctambule", desc: "Une séance commencée après 21 h" },
  { id: "semi", icon: "🥈", name: "Semi", desc: "Courir 21,1 km d'un coup" },
  { id: "marathon", icon: "🥇", name: "Marathonien", desc: "Courir 42,2 km d'un coup" },
  { id: "centurion", icon: "💯", name: "Centurion", desc: "Une sortie vélo de 100 km" },
  { id: "poisson", icon: "🐟", name: "Poisson", desc: "Nager 3 km d'un coup" },
  { id: "longue", icon: "⏳", name: "Endurant", desc: "Une séance de 3 h ou plus" },
  { id: "semaine-pleine", icon: "📅", name: "Semaine pleine", desc: "Réussir un défi de la semaine" },
  { id: "regulier", icon: "🧱", name: "Régulier", desc: "4 semaines d'affilée avec 3 séances ou plus" },
  { id: "moins-1", icon: "⚖️", name: "Premier kilo", desc: "1 kg de moins que ta première pesée" },
  { id: "moins-3", icon: "📉", name: "Ça fond", desc: "3 kg de moins que ta première pesée" },
  { id: "etape-5", icon: "", name: "Cinq étapes", desc: "Valider 5 étapes" },
  { id: "etape-10", icon: "", name: "Dix étapes", desc: "Valider 10 étapes" },
  { id: "sommet", icon: "", name: "Premier sommet", desc: "Valider le dernier jour d'un mois" },
  { id: "etape-25", icon: "", name: "Mur des 25", desc: "Valider 25 étapes" },
  { id: "etape-50", icon: "", name: "Cinquante étapes", desc: "Valider 50 étapes" },
  { id: "etape-100", icon: "", name: "Cent étapes", desc: "Valider 100 étapes" },
  { id: "cordee", icon: "", name: "Encordés", desc: "Réussir l'objectif commun de la semaine" },
  { id: "ravito-1", icon: "", name: "Premier ravito", desc: "Noter ton premier repas" },
  { id: "ravito-7", icon: "", name: "Sept jours à table", desc: "Noter tes repas 7 jours de suite" },
  { id: "ravito-30", icon: "", name: "Trente jours à table", desc: "Noter tes repas 30 jours de suite" },
  { id: "oeil", icon: "", name: "L'œil du chef", desc: "20 assiettes prises en photo" },
  { id: "costaud", icon: "", name: "Costaud", desc: "10 jours avec assez de protéines" },
  { id: "mur", icon: "", name: "Le mur est tombé", desc: "Casser les 15 briques d'une semaine" },
  { id: "camp-1", icon: "", name: "Camp 1", desc: "Le premier kilo de l'ascension" },
  { id: "camp-5", icon: "", name: "Camp 5", desc: "5 kilos de moins" },
  { id: "camp-10", icon: "", name: "Camp 10", desc: "10 kilos de moins" },
  { id: "camp-15", icon: "", name: "Sommet des 15", desc: "15 kilos de moins" },
  { id: "mille", icon: "", name: "Mille mètres", desc: "1 000 m dans une descente" },
  { id: "chamois", icon: "", name: "Chamois", desc: "2 000 m dans une descente" },
  { id: "echappee", icon: "", name: "L'échappée", desc: "Prendre 5 étapes d'avance sur le serre-file" },
  { id: "cible", icon: "🎯", name: "Dans la cible", desc: "Atteindre ton poids visé" },
];

// Parcours : une étape par jour où la séance (ou la récupération un jour de feu rouge) est validée.
// La séance du jour repérée par la montre attend la validation à la main avant de faire avancer.
export const STAGE_BADGES = { 5: "etape-5", 10: "etape-10", 25: "etape-25", 50: "etape-50", 100: "etape-100" };
const stageDays = (days, today) => Object.entries(days || {}).filter(([d, x]) => (d === today ? x.manual?.session : d < today && ((x.done || []).includes("session") || x.manual?.session))).map(([d]) => d);
export const stageCount = (days, today) => stageDays(days, today).length;
const lastOfMonth = (iso) => new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0)).getUTCDate();
// Le parcours, c'est le mois en cours : l'étape 23 est le 23 du mois, le sommet le dernier jour.
export function monthStages(days, today) {
  return { day: Number(today.slice(8)), last: lastOfMonth(today), done: stageDays(days, today).filter((d) => d.slice(0, 7) === today.slice(0, 7)).map((d) => Number(d.slice(8))).sort((a, b) => a - b) };
}

// Le serre-file ferme la marche : une étape validée t'éloigne de lui, un jour sans étape le rapproche.
// S'il te reprend, on repart avec trois étapes d'avance. On compte depuis l'arrivée du joueur dans le mois.
export const AVANCE = { depart: 3, max: 5 };
export function serreFile(days, today) {
  const month = today.slice(0, 7), done = new Set(stageDays(days, today));
  const first = Object.keys(days || {}).filter((d) => d.slice(0, 7) === month && d <= today).sort()[0] || today;
  let lead = AVANCE.depart, caught = false;
  for (let d = first; d < today; d = addDays(d, 1)) {
    caught = false;
    if (done.has(d)) lead = Math.min(AVANCE.max, lead + 1);
    else if (--lead <= 0) { lead = AVANCE.depart; caught = true; }
  }
  const before = lead;
  if (done.has(today)) lead = Math.min(AVANCE.max, lead + 1);
  return { lead, before, caught };
}

// L'équipement se gagne avec les étapes et sert dans la descente.
export const GEAR = [
  { id: "chaussures", at: 1, name: "Chaussures de trail", desc: "Départ 100 m plus bas" },
  { id: "gourde", at: 3, name: "Gourde", desc: "Une chute de plus encaissée" },
  { id: "batons", at: 7, name: "Bâtons", desc: "Double saut" },
  { id: "frontale", at: 14, name: "Frontale", desc: "Balises doublées la nuit" },
  { id: "cape", at: 25, name: "Cape", desc: "Reste appuyé pour planer" },
  { id: "dossard", at: 45, name: "Dossard d'or", desc: "Score augmenté de 20 %" },
];

// La descente : cinq essais par jour, une fois l'étape validée. On garde le meilleur.
export const ESSAIS = 5;
const descenteXp = (r) => (r ? Math.min(30, Math.floor((r.s || 0) / 50)) + 5 * (r.payes || []).length : 0);
// Trois contrats par jour, tirés de la date. Chacun se réussit en une seule descente.
export const CONTRATS = [
  { id: "balises", noms: (n) => `Ramasser ${n} balises`, buts: [40, 60, 80] }, { id: "metres", noms: (n) => `Descendre ${n} m`, buts: [500, 800, 1100] },
  { id: "froles", noms: (n) => `Frôler ${n} obstacles`, buts: [2, 3, 5] }, { id: "saltos", noms: (n) => `Réussir ${n} saltos`, buts: [2, 3] },
  { id: "glisses", noms: (n) => `Passer ${n} fois sous les branches`, buts: [2, 4] }, { id: "propre", noms: (n) => `Faire ${n} m sans chute`, buts: [300, 450, 600] },
  { id: "turbos", noms: (n) => `Casser ${n} obstacles en turbo`, buts: [1, 2] },
];
export const PRIME = 25;
export function contrats(today) {
  let h = 0; for (const c of "contrat" + today) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  const r = (n) => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) % n; }, p = [...CONTRATS];
  return [0, 1, 2].map(() => { const c = p.splice(r(p.length), 1)[0], but = c.buts[r(c.buts.length)]; return { id: c.id, but, nom: c.noms(but) }; });
}
// L'atelier : les balises ramassées paient des améliorations.
export const ATELIER = [
  { id: "aimant", nom: "Aimant", desc: "Attrape les balises de plus loin" }, { id: "detente", nom: "Détente", desc: "Saute plus haut" },
  { id: "turbo", nom: "Turbo", desc: "Le gel énergétique dure plus longtemps" }, { id: "casque", nom: "Casque", desc: "Bouclier au départ, puis à chaque porte" },
];
export const PRIX = [60, 150, 320];
export function ameliorer(game, id) {
  if (!ATELIER.some((a) => a.id === id)) return { error: "Amélioration inconnue" };
  const n = game.atelier?.[id] || 0, banque = game.banque || 0;
  if (n >= PRIX.length) return { error: "Déjà au maximum" };
  if (banque < PRIX[n]) return { error: `Il te manque ${PRIX[n] - banque} balises` };
  return { game: { ...game, banque: banque - PRIX[n], atelier: { ...(game.atelier || {}), [id]: n + 1 } } };
}
export function noterDescente(game, today, corps) {
  const day = { ...(game.days?.[today] || {}) }, n = (v, max) => Math.min(max, Math.max(0, Math.round(Number(v) || 0)));
  if (!day.manual?.session) return { error: "Valide d'abord ton étape du jour" };
  const run = day.run || { s: 0, m: 0, n: 0 };
  if (run.n >= ESSAIS) return { error: `Tes ${ESSAIS} essais du jour sont faits` };
  const metres = n(corps.m, 9999), balises = n(corps.b, Math.min(1500, metres + 60)), score = Math.min(n(corps.s, 99999), Math.round((metres + balises * 100 + 500) * 1.2)), record = game.record?.s || 0;
  const st = { balises, metres, froles: n(corps.froles, 300), saltos: n(corps.saltos, 200), glisses: n(corps.glisses, 200), propre: n(corps.propre, metres), turbos: n(corps.turbos, 200) };
  const max = { ...(run.st || {}) }; for (const [k, v] of Object.entries(st)) max[k] = Math.max(max[k] || 0, v);
  const payes = [...(run.payes || [])], gagnes = contrats(today).filter((c) => !payes.includes(c.id) && max[c.id] >= c.but); payes.push(...gagnes.map((c) => c.id));
  const gain = balises + gagnes.length * PRIME, banque = (game.banque || 0) + gain;
  day.run = { s: Math.max(run.s, score), m: Math.max(run.m, metres), n: run.n + 1, st: max, payes };
  return { game: { ...game, banque, days: { ...(game.days || {}), [today]: day }, record: { s: Math.max(record, score), m: Math.max(game.record?.m || 0, metres) } }, out: { score, best: day.run.s, left: ESSAIS - day.run.n, record: score > record, precedent: record, gain, banque, contrats: gagnes.map((c) => c.nom), etat: etatContrats(day.run, today) } };
}
const etatContrats = (run, today) => contrats(today).map((c) => ({ ...c, fait: (run?.payes || []).includes(c.id), mieux: Math.min(c.but, run?.st?.[c.id] || 0) }));

export function levelFor(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const cur = LEVELS[i], next = LEVELS[i + 1] || null;
  return {
    index: i + 1, name: cur.name, xp,
    next: next ? next.name : null,
    toNext: next ? next.xp - xp : 0,
    progress: next ? Math.round(((xp - cur.xp) / (next.xp - cur.xp)) * 100) : 100,
  };
}

const monday = (iso) => addDays(iso, -((new Date(iso + "T12:00:00").getDay() + 6) % 7));

function sleepMinutes(s) {
  const m = String(s || "").match(/(\d+)h\s*(\d+)?/);
  return m ? Number(m[1]) * 60 + Number(m[2] || 0) : 0;
}

export function checkinStreak(checkins, today) {
  let d = checkins[today] ? today : addDays(today, -1);
  let n = 0;
  while (checkins[d]) { n++; d = addDays(d, -1); }
  return n;
}

function regularWeeks(acts, today) {
  let n = 0;
  for (let w = 1; w < 20; w++) { // semaines terminées, de la plus récente à la plus ancienne
    const start = addDays(monday(today), -7 * w);
    const end = addDays(start, 6);
    if (acts.filter((a) => a.date >= start && a.date <= end).length >= 3) n++; else break;
  }
  return n;
}

// Quêtes du jour.
export function questsFor({ point, acts, checkins, health, profile, today, manual = {} }) {
  const ci = checkins[today] || {};
  const red = point.readiness.level === "rouge";
  const cats = point.proposals.map((p) => p.category);
  const todays = acts.filter((a) => a.date === today);
  const q = [];
  q.push({ id: "checkin", title: "Remplir ton ressenti du jour", xp: XP.checkin, done: !!Object.keys(ci).length, auto: true });
  if (red) {
    q.push({ id: "session", title: "Feu rouge : repos ou 45 min max tout en douceur", xp: XP.session, done: !!manual.session, auto: false, manualLabel: "J'ai respecté" });
  } else {
    const hit = todays.find((a) => cats.includes(a.category) && a.durationMin >= 20);
    q.push({ id: "session", title: `Faire une des séances proposées (${point.proposals.map((p) => p.title.split(" :")[0]).join(" ou ")})`, xp: XP.session, done: !!hit || !!manual.session, auto: !!hit, manualLabel: "Je l'ai faite" });
  }
  // Quête bonus qui tourne selon le jour et les données disponibles.
  const options = [];
  if (profile.goal?.targetWeight) options.push({ id: "bonus", kind: "pesee", title: "Te peser ce matin", done: !!ci.weight });
  if (health && health.sleep) options.push({ id: "bonus", kind: "sommeil", title: "Dormir 7 h ou plus", done: sleepMinutes(health.sleep.duration) >= 420 });
  options.push({ id: "bonus", kind: "note", title: "Écrire une note dans ton ressenti", done: !!ci.note });
  const dow = new Date(today + "T12:00:00").getDay();
  q.push({ ...options[dow % options.length], xp: XP.bonus, auto: true });
  return q;
}

// Met à jour l'état sauvegardé et calcule ce qu'on affiche.
export function updateGame({ game: prev, point, acts, checkins, health, profile, today, food = null }) {
  const game = { days: {}, badges: {}, weeks: {}, ...(prev || {}) };
  game.days = { ...game.days };
  game.badges = { ...game.badges };
  game.weeks = { ...game.weeks };
  const day = { ...(game.days[today] || {}) };
  const manual = day.manual || {};
  const quests = questsFor({ point, acts, checkins, health, profile, today, manual });
  const done = quests.filter((x) => x.done).map((x) => x.id);
  const prevDone = day.done || [];
  day.done = [...new Set([...prevDone, ...done])]; // une quête validée le reste
  day.red = point.readiness.level === "rouge" || !!day.red;
  if (point.readiness.score != null) { day.score = point.readiness.score; day.level = point.readiness.level; }
  game.days[today] = day;
  quests.forEach((x) => { if (day.done.includes(x.id)) x.done = true; });

  // Défi de la semaine : un volume horaire à tenir.
  const wk = monday(today);
  const target = Math.max(2, Math.round((Number(profile.hoursPerWeek) || 5) * 0.8 * 2) / 2);
  const hours = +(acts.filter((a) => a.date >= wk && a.date <= today).reduce((s, a) => s + a.durationMin, 0) / 60).toFixed(1);
  if (hours >= target) game.weeks[wk] = true;
  const weekly = { target, hours, done: !!game.weeks[wk], daysLeft: 6 - daysBetween(wk, today), xp: XP.week };

  // Séries.
  const days = Object.entries(game.days);
  const perfectDays = days.filter(([, d]) => (d.done || []).length >= 3).length;
  const streaks = {
    checkin: checkinStreak(checkins, today),
    perfect: perfectDays,
    regularWeeks: regularWeeks(acts, today),
  };

  const count = stageCount(game.days, today), balai = serreFile(game.days, today);

  // Badges (une fois gagné, un badge reste acquis).
  const recent = (n) => acts.filter((a) => daysBetween(a.date, today) >= 0 && daysBetween(a.date, today) < n);
  const weights = Object.entries(checkins).filter(([, c]) => c.weight).sort(([a], [b]) => (a < b ? -1 : 1));
  const firstW = weights.length ? Number(weights[0][1].weight) : null;
  const curW = point.weight.status ? point.weight.status.current : weights.length ? Number(weights[weights.length - 1][1].weight) : null;
  const tests = {
    ...Object.fromEntries(Object.entries(STAGE_BADGES).map(([n, id]) => [id, count >= Number(n)])),
    sommet: stageDays(game.days, today).some((d) => Number(d.slice(8)) === lastOfMonth(d)),
    "premier-pas": Object.keys(checkins).length > 0,
    "serie-7": streaks.checkin >= 7,
    "serie-30": streaks.checkin >= 30,
    parfait: perfectDays >= 1,
    "parfait-10": perfectDays >= 10,
    sage: days.some(([, d]) => d.red && (d.done || []).includes("session")),
    triathlete: ["swim", "bike", "run"].every((c) => recent(7).some((a) => a.category === c)),
    hyrox: recent(30).filter((a) => a.category === "hybrid").length >= 5,
    "leve-tot": acts.some((a) => a.hour != null && a.hour < 7),
    noctambule: acts.some((a) => a.hour != null && a.hour >= 21),
    semi: acts.some((a) => a.category === "run" && a.distanceKm >= 21.1),
    marathon: acts.some((a) => a.category === "run" && a.distanceKm >= 42.2),
    centurion: acts.some((a) => a.category === "bike" && a.distanceKm >= 100),
    poisson: acts.some((a) => a.category === "swim" && a.distanceKm >= 3),
    longue: acts.some((a) => a.durationMin >= 180),
    "semaine-pleine": Object.keys(game.weeks).length > 0,
    regulier: streaks.regularWeeks >= 4,
    "ravito-1": !!food && food.serie + food.xp > 0,
    "ravito-7": food?.serie >= 7,
    "ravito-30": food?.serie >= 30,
    oeil: food?.photos >= 20,
    costaud: food?.protJours >= 10,
    mur: food?.murs >= 1,
    mille: game.record?.m >= 1000,
    chamois: game.record?.m >= 2000,
    echappee: balai.lead >= AVANCE.max,
    ...Object.fromEntries([1, 5, 10, 15].map((n) => [`camp-${n}`, food?.camps >= n])),
    "moins-1": firstW && curW && firstW - curW >= 1,
    "moins-3": firstW && curW && firstW - curW >= 3,
    cible: profile.goal?.targetWeight && curW && curW <= Number(profile.goal.targetWeight),
  };
  const newly = [];
  for (const b of BADGES) if (tests[b.id] && !game.badges[b.id]) { game.badges[b.id] = today; newly.push(b); }

  // XP total.
  const questXp = { checkin: XP.checkin, session: XP.session, bonus: XP.bonus };
  const xp = days.reduce((s, [, d]) => s + (d.done || []).reduce((t, id) => t + (questXp[id] || 0), 0) + ((d.done || []).length >= 3 ? XP.perfect : 0) + descenteXp(d.run), 0)
    + Object.keys(game.weeks).length * XP.week
    + Object.keys(game.badges).length * XP.badge
    + (food?.xp || 0);
  const prevXp = prev?.xp || 0;
  game.xp = xp;

  return {
    state: game,
    view: {
      level: levelFor(xp),
      quests,
      perfectToday: day.done.length >= 3,
      declared: !!manual.declared,
      stage: {
        count, month: monthStages(game.days, today), badgesAt: Object.keys(STAGE_BADGES).map(Number),
        validated: !!manual.session, detected: day.done.includes("session") && !manual.session, pick: day.pick || null, balai,
      },
      gear: GEAR.map((x) => ({ ...x, on: count >= x.at })),
      descente: {
        best: day.run?.s || 0, left: ESSAIS - (day.run?.n || 0), record: game.record?.s || 0,
        contrats: etatContrats(day.run, today), banque: game.banque || 0, prix: PRIX, prime: PRIME,
        atelier: ATELIER.map((a) => ({ ...a, n: game.atelier?.[a.id] || 0 })),
        semaine: Array.from({ length: 7 }, (_, i) => { const d = addDays(today, i - 6); return { date: d, s: game.days[d]?.run?.s || 0 }; }),
        avance: [["Départ", 2], ...(count >= 3 ? [["Gourde", 1]] : []), ...(food?.serie >= 3 ? [["Trois jours de repas notés", 1]] : []), ...(balai.lead >= AVANCE.max ? [["Serre-file distancé", 1]] : [])],
      },
      history: Object.entries(game.days).filter(([d, x]) => d <= today && x.score != null).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-14).map(([date, x]) => ({ date, score: x.score, level: x.level })),
      weekly,
      streaks,
      badges: BADGES.filter((b) => b.id !== "cordee" || game.badges.cordee).map((b) => ({ ...b, earned: game.badges[b.id] || null })),
      newly: newly.map((b) => ({ id: b.id, icon: b.icon, name: b.name, desc: b.desc })),
      xpGained: Math.max(0, xp - prevXp),
      levelUp: levelFor(xp).index > levelFor(prevXp).index && !!prev,
    },
  };
}

// Points du vestiaire de la semaine : uniquement du déclaratif.
export function vestiairePoints(user, today) {
  const wk = monday(today);
  let pts = 0, stages = 0;
  const run = user.game?.days?.[today]?.run?.s || 0; // score du jeu, pas une donnée de sport
  for (const [date, c] of Object.entries(user.checkins || {})) if (date >= wk && date <= today && Object.keys(c).length) pts += 10;
  for (const [date, d] of Object.entries(user.game?.days || {})) if (date >= wk && date <= today && d.manual?.declared) { pts += 20; stages++; }
  return { points: pts, stages, run, streak: checkinStreak(user.checkins || {}, today) };
}
