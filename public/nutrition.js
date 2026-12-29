// Nutrition : budget du jour, points, journal, mur de la semaine, ascension. Que du calcul,
// partagé entre le serveur, l'appli et la démo.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const num = (v, a, b) => { const n = Number(v); return Number.isFinite(n) ? clamp(n, a, b) : 0; };
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
export const plus = (iso, n) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
export const lundi = (iso) => plus(iso, -((new Date(iso + "T12:00:00Z").getUTCDay() + 6) % 7));
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");

export const REPAS = { matin: ["Petit-déj", 0.25], midi: ["Déjeuner", 0.35], gouter: ["Collation", 0.1], soir: ["Dîner", 0.3] };
export const VIE = { assis: ["Surtout assis", 1.35], debout: ["Souvent debout ou en déplacement", 1.5], physique: ["Travail physique", 1.65] };
// Dépense par heure et par kilo quand la montre ne donne pas de calories.
const MET = { run: 9.5, bike: 7.5, swim: 7.5, hybrid: 7, other: 4.5 };
export const effortKcal = (cat, min, kg) => Math.round((MET[cat] || 4.5) * (kg || 75) * (min / 60));

// Calories de sport d'une journée. Deux enregistrements du même créneau ne comptent qu'une fois (le plus bas).
export function depense(acts, date, kg) {
  const list = acts.filter((a) => a.date === date && a.durationMin >= 5).map((a) => ({ s: a.start || 0, e: (a.start || 0) + a.durationMin * 60000, min: a.durationMin, k: num(a.kcal, 0, 9000) || effortKcal(a.category, a.durationMin, kg) })).sort((a, b) => a.s - b.s), kept = [];
  for (const a of list) { const c = a.s && kept.find((k) => k.s && Math.min(a.e, k.e) - Math.max(a.s, k.s) > 0.5 * Math.min(a.min, k.min) * 60000); if (c) c.k = Math.min(c.k, a.k); else kept.push(a); }
  return kept.reduce((t, a) => t + a.k, 0);
}

// Budget du jour. ctx : poids, sexe, hier et ajd (calories de sport), phase, rouge.
export function plan(setup, ctx) {
  const kg = ctx.poids ? num(ctx.poids, 35, 250) : setup.depart, age = clamp(Number(ctx.today.slice(0, 4)) - setup.naissance, 18, 90), h = setup.taille / 100;
  const base = Math.round(10 * kg + 6.25 * setup.taille - 5 * age + (ctx.sexe === "f" ? -161 : 5)), vie = Math.round(base * VIE[setup.vie][1]);
  const hier = num(ctx.hier, 0, 9000), ajd = num(ctx.ajd, 0, 9000), sport = Math.round(hier * 0.85), besoin = vie + sport, why = [];
  let d = setup.deficit; const cap = (n, t) => { if (d > n) { d = n; why.push(t); } };
  cap(Math.round(kg * 12), "Je limite la perte à environ 1 % de ton poids par semaine, pour garder du muscle.");
  if (Math.max(hier, ajd) >= 2000) cap(300, "Très grosse dépense : aujourd'hui on refait les réserves, le déficit passe à 300 kcal.");
  else if (Math.max(hier, ajd) >= 1200) cap(500, "Grosse dépense : je réduis le déficit à 500 kcal pour que tu récupères.");
  if (ctx.rouge) cap(500, "Feu rouge ce matin : déficit réduit pour aider la récupération.");
  if (ctx.phase === "course") cap(0, "Semaine de ton objectif : pas de déficit, on fait le plein."); else if (ctx.phase === "affutage") cap(250, "Affûtage : déficit léger, tu gardes des jambes.");
  if (kg <= setup.cible || kg / (h * h) < 20) cap(0, "Tu y es. Le plan passe en maintien.");
  const sol = Math.max(base, ctx.sexe === "f" ? 1200 : 1500); let kcal = besoin - d;
  if (d > 0 && kcal < sol) { kcal = sol; why.push(`Je ne descends pas sous ${sol} kcal, ce que ton corps brûle au repos. C'est le sport qui creuse le reste.`); }
  kcal = Math.round(kcal / 10) * 10;
  const ref = Math.min(kg, 25 * h * h * 1.12), prot = Math.round(ref * 1.8), lip = Math.round(Math.max(ref * 0.8, (kcal * 0.27) / 9)), glu = Math.max(80, Math.round((kcal - prot * 4 - lip * 9) / 4));
  return { kcal, pts: Math.round((kcal / 50) * 0.88), prot, lip, glu, base, vie, sport, hier, besoin, deficit: Math.max(0, besoin - kcal), why };
}
// Points maison : les calories font la base ; protéines et fibres allègent, sucres et graisses saturées pèsent. Légumes : zéro.
export const points = (a) => (a.leg ? 0 : Math.max(0, Math.round(a.kcal / 50 - (a.prot || 0) / 20 - (a.fib || 0) / 10 + (a.suc || 0) / 20 + (a.sat || 0) / 10)));

const CHAMPS = { g: 3000, kcal: 5000, prot: 400, glu: 800, lip: 400, fib: 150, suc: 500, sat: 200 };
export function aliment(a) { const o = { n: txt(a.n, 60) || "Aliment", leg: !!a.leg }; for (const [k, m] of Object.entries(CHAMPS)) o[k] = Math.round(num(a[k], 0, m) * (k === "g" || k === "kcal" ? 1 : 10)) / (k === "g" || k === "kcal" ? 1 : 10); return o; }
export const ajuste = (a, g) => { const k = a.g ? g / a.g : 1, o = { ...a, g: Math.round(g) }; for (const c of ["kcal", "prot", "glu", "lip", "fib", "suc", "sat"]) o[c] = Math.round((a[c] || 0) * k * 10) / 10; o.kcal = Math.round(o.kcal); return o; };
export const somme = (items) => { const t = { kcal: 0, pts: 0, prot: 0, glu: 0, lip: 0, fib: 0, leg: 0 }; for (const a of items) { for (const k of ["kcal", "prot", "glu", "lip", "fib"]) t[k] += a[k] || 0; t.pts += points(a); if (a.leg) t.leg += (a.g || 0) / 80; } for (const k in t) t[k] = Math.round(t[k] * 10) / 10; t.kcal = Math.round(t.kcal); return t; };

export const DEFIS = [
  ["crudites", "Moitié légumes", "Remplis la moitié d'une assiette de légumes, midi ou soir."], ["matinprot", "Matin costaud", "25 g de protéines au petit-déj : œufs, skyr, fromage blanc."], ["cuisine", "Fait maison", "Un repas cuisiné par toi, sans plat industriel."],
  ["sucre", "Zéro sucre liquide", "Ni soda, ni jus, ni sucre dans le café."], ["alcool", "Soirée claire", "Pas d'alcool aujourd'hui."], ["lent", "Vingt minutes", "Un repas de 20 minutes, sans téléphone."],
  ["marche", "Le tour digestif", "10 minutes de marche après un repas."], ["soir", "Cuisine fermée", "Plus rien après le dîner."], ["photo", "Trois clichés", "Prends en photo tes trois repas."],
  ["legsec", "Force végétale", "Lentilles, pois chiches ou haricots à un repas."], ["prepa", "Demain est prêt", "Prépare un repas de demain ce soir."], ["eau", "Premier réflexe", "Un grand verre d'eau avant chaque repas."],
];
const graine = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function cartes(today) { let h = graine(today); const p = [...DEFIS], out = []; while (out.length < 3) { h = (h * 1103515245 + 12345) >>> 0; out.push(p.splice((h >>> 8) % p.length, 1)[0]); } return out.map(([id, titre, texte]) => ({ id, titre, texte })); }

export const VIDE = { setup: null, days: {}, best: 0, recents: [], jokers: {} };
const jour = (f, d) => (f.days[d] ||= { meals: [], eau: 0, leg: 0 });
// Bilan d'une journée. Manger trop peu ne rapporte rien : la zone va de 88 à 107 % du budget (réserve comprise).
export function bilan(day, reserve = 0) {
  const t = somme((day?.meals || []).flatMap((m) => m.items)), p = day?.plan, leg = t.leg + (day?.leg || 0), n = new Set((day?.meals || []).map((m) => m.slot)).size;
  const haut = p ? p.kcal * 1.07 + reserve : 0, carburant = !!p && n >= 2 && t.kcal >= p.kcal * 0.88 && t.kcal <= haut, prot = !!p && t.prot >= p.prot * 0.9, vert = leg >= 4.5;
  return { ...t, leg: Math.round(leg * 10) / 10, repas: n, carburant, protOk: prot, vert, haut, ok: [carburant, prot, vert] };
}
// Réserve de la semaine : ce qui n'a pas été dépensé dans la zone les jours finis (200 kcal par jour au plus), utilisable quand on veut.
export function reserve(f, today) { let r = 0; for (let d = lundi(today); d < today; d = plus(d, 1)) { const x = f.days[d]; if (!x?.plan || !(x.meals || []).length) continue; const k = somme(x.meals.flatMap((m) => m.items)).kcal, e = x.plan.kcal - k; if (k >= x.plan.kcal * 0.8) r = clamp(r + (e > 0 ? Math.min(200, e) : e), 0, 700); } return Math.round(r / 10) * 10; }
const fini = (f, d, today) => d < today || !!f.days[d]?.clos;
const tenu = (f, d) => (f.days[d]?.meals || []).length > 0;
export function serie(f, today) { let d = tenu(f, today) ? today : plus(today, -1), n = 0; while (tenu(f, d)) { n++; d = plus(d, -1); } return n; }
export const multi = (n) => (n >= 14 ? 2 : n >= 7 ? 1.5 : n >= 3 ? 1.2 : 1);
// Le mur : 15 briques par semaine, chaque anneau réussi en casse une, un défi tenu aussi.
export function mur(f, today) { let n = 0; for (let d = lundi(today), i = 0; i < 7 && d <= today; i++, d = plus(d, 1)) { const x = f.days[d]; if (!x) continue; const b = bilan(x, x.res || 0); n += (fini(f, d, today) && b.carburant ? 1 : 0) + (b.protOk ? 1 : 0) + (b.vert ? 1 : 0) + (x.defi?.fait ? 1 : 0); } return { n: Math.min(15, n), total: 15 }; }
export function stats(f, today) {
  let xp = 0, protJours = 0, photos = 0, defis = 0; const semaines = {}; let s = 0, prev = null;
  for (const d of Object.keys(f?.days || {}).sort()) { if (d > today) continue; const x = f.days[d]; if (!tenu(f, d)) { continue; } s = prev && plus(prev, 1) === d ? s + 1 : 1; prev = d; const b = bilan(x, x.res || 0), g = (fini(f, d, today) && b.carburant ? 20 : 0) + (b.protOk ? 10 : 0) + (b.vert ? 10 : 0) + (x.defi?.fait ? 15 : 0) + 5; xp += Math.round(g * multi(s)); if (b.protOk) protJours++; if (x.defi?.fait) defis++; photos += x.meals.filter((m) => m.src === "photo").length; semaines[lundi(d)] = true; }
  let murs = f?.murs || 0; for (const w of Object.keys(semaines)) { const fin = plus(w, 6), lim = fin < today ? fin : today; if (mur(f, lim).n >= 15) murs++; } return { xp: xp + murs * 60 + (f?.xp || 0), serie: f?.setup ? serie(f, today) : 0, protJours: protJours + (f?.protJours || 0), photos: photos + (f?.photos || 0), defis: defis + (f?.defis || 0), murs, camps: f?.setup ? ascension(f).camp : 0 };
}
// Une étape par kilo perdu, sur la moyenne de 7 jours. Un camp atteint reste acquis.
export function ascension(f, poids, fiable = true) { const { depart, cible } = f.setup, total = Math.max(1, Math.round(depart - cible)), perdu = poids ? Math.round((depart - poids) * 10) / 10 : f.best, best = Math.max(f.best || 0, fiable ? perdu : 0); return { total, perdu, best, camp: clamp(Math.floor(best + 0.001), 0, total), depart, cible }; }
export const arrivee = (today, kilos, deficit) => (deficit > 0 && kilos > 0 ? plus(today, Math.ceil((kilos * 7700) / deficit)) : null);

// Applique une action au journal. Rend un message d'erreur, ou null.
export function agir(f, a, ctx) {
  const today = ctx.today, date = isDay(a.date) && a.date <= today && a.date >= plus(today, -7) ? a.date : today;
  if (a.type === "setup") {
    const s = a.setup || {}, t = num(s.taille, 0, 230), n = num(s.naissance, 0, 3000), dep = num(s.depart, 0, 250), cib = num(s.cible, 0, 250), an = Number(today.slice(0, 4));
    if (!(t >= 130)) return "Indique ta taille en centimètres"; if (!(n >= an - 90 && n <= an)) return "Indique ton année de naissance"; if (an - n < 18) return "Le suivi nutrition est réservé aux adultes. Parle-en avec un médecin ou un diététicien."; if (!(dep >= 40)) return "Indique ton poids de départ";
    if (cib && cib / (t / 100) ** 2 < 20) return `Cette cible est trop basse pour ta taille. Vise au moins ${Math.ceil(20 * (t / 100) ** 2)} kg.`;
    if (!cib || cib > dep) return "Le poids visé doit être sous ton poids de départ";
    const old = f.setup; f.setup = { taille: t, naissance: n, depart: Math.round(dep * 10) / 10, cible: Math.round(cib * 10) / 10, vie: VIE[s.vie] ? s.vie : "assis", deficit: s.suivi ? 0 : [250, 500, 750, 1000].includes(Number(s.deficit)) ? Number(s.deficit) : 500, suivi: !!s.suivi, regime: ["vege", "porc", "lactose", "gluten"].filter((k) => s.regime?.includes(k)), depuis: old?.depuis || today };
    if (old && old.depart !== f.setup.depart) f.best = 0;
  } else if (!f.setup) return "Règle d'abord ton plan";
  else if (a.type === "repas") {
    const items = (Array.isArray(a.items) ? a.items : []).slice(0, 15).map(aliment); if (!items.length) return "Ajoute au moins un aliment"; if (!REPAS[a.slot]) return "Choisis un repas";
    const d = jour(f, date); if (d.meals.length >= 14) return "Beaucoup de repas pour une journée, supprime une entrée d'abord"; d.meals.push({ id: txt(a.id, 20) || String(Date.now()), slot: a.slot, src: a.src === "photo" ? "photo" : "main", items });
    if (items.length === 1 || a.src !== "photo") for (const i of items) f.recents = [i, ...f.recents.filter((x) => x.n !== i.n)].slice(0, 12);
  } else if (a.type === "retire") { const d = f.days[date]; if (d) d.meals = d.meals.filter((m) => m.id !== a.id); }
  else if (a.type === "peser") { /* le meilleur kilo est retenu plus bas */ }
  else if (a.type === "eau") { const d = jour(f, date); d.eau = clamp((d.eau || 0) + (a.n < 0 ? -1 : 1), 0, 20); }
  else if (a.type === "leg") { const d = jour(f, date); d.leg = clamp((d.leg || 0) + (a.n < 0 ? -1 : 1), 0, 12); }
  else if (a.type === "effort") { const d = jour(f, plus(today, a.hier ? -1 : 0)), min = num(a.min, 0, 900); d.effort = min >= 5 ? { cat: MET[a.cat] ? a.cat : "other", min: Math.round(min), kcal: num(a.kcal, 0, 6000) || effortKcal(a.cat, min, ctx.poids) } : null; }
  else if (a.type === "defi") { const c = cartes(today).find((x) => x.id === a.id); if (!c) return "Défi inconnu"; const d = jour(f, today); if (d.defi?.fait) return "Défi déjà réussi"; d.defi = { id: c.id, fait: false }; }
  else if (a.type === "defifait") { const d = jour(f, today); if (!d.defi) return "Choisis d'abord un défi"; d.defi.fait = true; }
  else if (a.type === "clore") { const d = jour(f, today); if (!d.meals.length) return "Note au moins un repas avant de clore"; d.clos = true; }
  else if (a.type === "rouvrir") { const d = f.days[today]; if (d) delete d.clos; }
  else return "Action inconnue";
  // Le budget du jour est figé avec la journée : hier garde celui d'hier.
  if (f.setup) { const d = jour(f, today), p = plan(f.setup, avec(f, ctx)); d.plan = { kcal: p.kcal, prot: p.prot, pts: p.pts }; d.res = reserve(f, today); if (ctx.poids && ctx.fiable !== false) f.best = Math.max(f.best || 0, Math.round((f.setup.depart - ctx.poids) * 10) / 10); }
  range(f, today); return null;
}
// Ajoute les efforts saisis à la main à ceux de la montre.
export const avec = (f, ctx) => ({ ...ctx, hier: num(ctx.hier, 0, 9000) + (f.days[plus(ctx.today, -1)]?.effort?.kcal || 0), ajd: num(ctx.ajd, 0, 9000) + (f.days[ctx.today]?.effort?.kcal || 0) });
// Le journal garde 180 jours ; les points gagnés avant restent.
function range(f, today) { const lim = plus(lundi(today), -182), old = Object.keys(f.days).filter((d) => d < lim); if (!old.length) return; const tmp = { setup: null, days: Object.fromEntries(old.map((d) => [d, f.days[d]])) }, s = stats(tmp, lim); f.xp = (f.xp || 0) + s.xp - s.murs * 60; f.murs = (f.murs || 0) + s.murs; f.protJours = (f.protJours || 0) + s.protJours; f.photos = (f.photos || 0) + s.photos; f.defis = (f.defis || 0) + s.defis; for (const d of old) delete f.days[d]; }

// Tout ce que l'écran affiche.
export function vue(f, ctx) {
  const today = ctx.today, c = avec(f, ctx), p = plan(f.setup, c), res = reserve(f, today), d = { meals: [], eau: 0, leg: 0, ...(f.days[today] || {}), plan: { kcal: p.kcal, prot: p.prot, pts: p.pts } }, b = bilan(d, res), n = serie(f, today);
  const semaine = Array.from({ length: 7 }, (_, i) => { const k = plus(lundi(today), i), x = f.days[k], y = x && bilan(x, x.res || 0); return { date: k, futur: k > today, note: tenu(f, k), ok: y ? [fini(f, k, today) && y.carburant, y.protOk, y.vert] : [false, false, false], kcal: y?.kcal || 0, but: k === today ? p.kcal : x?.plan?.kcal || 0 }; });
  return { plan: p, day: d, b, reserve: res, reste: p.kcal - b.kcal, ptsReste: p.pts - b.pts, serie: n, multi: multi(n), mur: mur({ ...f, days: { ...f.days, [today]: { ...d, res } } }, today), cartes: cartes(today), asc: ascension(f, ctx.poids, ctx.fiable !== false), semaine, arrivee: arrivee(today, (ctx.poids || f.setup.depart) - f.setup.cible, p.deficit) };
}
