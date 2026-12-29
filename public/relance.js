// Le coach qui prend des nouvelles : ce qu'il demande, quand, et ce qu'il répond.
// Règles sans réseau (testées à part) ; l’envoi est dans _lib/push.mjs, l’horloge dans relances.mjs.
import * as N from "./nutrition.js";

export const CRENEAUX = { matin: ["Le matin", "07:45"], midi: ["Le midi", "13:15"], gouter: ["L'après-midi", "16:30"], sport: ["Le sport", "18:30"], soir: ["Le soir", "20:30"] };
export const FIL_VIDE = { regl: Object.fromEntries(Object.entries(CRENEAUX).map(([k, [, h]]) => [k, { on: true, h }])), msgs: [], faits: {}, rappel: null, abos: [], lu: 0 };
const minutes = (h) => { const [a, b] = String(h).split(":").map(Number); return a * 60 + b; };
export function heureLocale(tz, d = new Date()) {
  let z = tz || "Europe/Paris"; try { new Intl.DateTimeFormat("fr", { timeZone: z }); } catch { z = "Europe/Paris"; }
  const p = Object.fromEntries(new Intl.DateTimeFormat("fr-CA", { timeZone: z, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  return { today: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) * 60 + Number(p.minute) };
}
const g0 = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const un = (l, cle) => l[g0(cle) % l.length];
const nf = (n) => Math.round(n).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ");

// Ce que le coach sait de la journée. Les chiffres viennent du budget figé quand le journal a été ouvert.
export function etat(u, food, today) {
  const f = food?.setup ? food : null, day = f?.days?.[today], b = day?.plan ? N.bilan(day, day.res || 0) : null, jeu = u.game?.days?.[today] || {};
  return { today, prenom: (u.profile?.name || "").split(" ")[0], plan: f ? day?.plan || null : null, suivi: !!f, b, repas: new Set((day?.meals || []).map((m) => m.slot)), clos: !!day?.clos, sport: !!jeu.manual?.session, seance: jeu.pick || null, ressenti: Object.keys(u.checkins?.[today] || {}).some((k) => k !== "weight"), rouge: jeu.level === "rouge" };
}
const reste = (e) => (e.plan && e.b ? Math.round((e.plan.kcal - e.b.kcal) / 10) * 10 : null);

// Le message d'un créneau, ou null s'il n'y a rien à demander.
export function message(slot, e) {
  const k = `${e.today}${slot}`, r = reste(e), P = e.prenom ? `${e.prenom}, ` : "", M = (txt, choix) => ({ slot, txt: txt.charAt(0).toUpperCase() + txt.slice(1), choix });
  if (slot === "matin") return e.ressenti ? null : M(un([`${P}bien dormi ? Trois réponses et je te dis quoi faire aujourd'hui.`, `Debout${e.prenom ? " " + e.prenom : ""} ! Comment vont les jambes ce matin ?`, `${P}on lance la journée ? Dis-moi comment tu te sens.`], k), [["depart", "Donner le départ"], ["peser", "Me peser"]]);
  if (e.clos && slot !== "sport") return null;
  if (slot === "midi") return !e.suivi || e.repas.has("midi") ? null : M(un([`${P}qu'est-ce que t'as mangé ce midi ?`, "Alors, il y avait quoi dans l'assiette ce midi ?", `${P}raconte-moi ton déjeuner, je m'occupe du calcul.`], k), [["photo", "Prendre en photo"], ["dire", "Je te raconte"], ["pasencore", "Pas encore mangé"], ["saute", "J'ai sauté le repas"]]);
  if (slot === "gouter") {
    if (!e.suivi) return null;
    if (!e.repas.has("midi")) return M(`${P}t'en es où ? Je n'ai rien vu passer depuis ce matin. T'as mangé quoi ?`, [["photo", "Prendre en photo"], ["dire", "Je te raconte"], ["saute", "J'ai sauté le repas"]]);
    if (r != null && e.b.prot < e.plan.prot * 0.4) return M(`T'en es où ? Il te reste ${nf(r)} kcal, et tu es un peu court en protéines. Un skyr ou deux œufs, ça te dit ?`, [["faim", "J'ai un creux"], ["tiens", "Ça va, je tiens"], ["dire", "J'ai déjà grignoté"]]);
    return M(r == null ? `${P}t'en es où cet après-midi ? Un creux ?` : `Petit point : il te reste ${nf(Math.max(0, r))} kcal pour ce soir. Un creux ?`, [["faim", "J'ai un creux"], ["tiens", "Ça va, je tiens"], ["dire", "J'ai grignoté"]]);
  }
  if (slot === "sport") return e.sport ? null : e.rouge ? M(`${P}feu rouge aujourd'hui. T'as pu te poser un peu ?`, [["repos", "Oui, repos"], ["sport-oui", "J'ai bougé quand même"]]) : M(e.seance ? `T'as fait ta séance ? C'était prévu : ${e.seance.title.toLowerCase()}.` : un([`${P}t'as fait du sport aujourd'hui ?`, "Et le sport, c'est fait ou c'est pour ce soir ?"], k), [["sport-oui", "Oui, c'est fait"], ["sport-soir", "Ce soir"], ["repos", "Pas aujourd'hui"]]);
  if (slot === "soir") {
    if (!e.suivi) return null;
    if (e.repas.has("soir")) return M(r != null && r < -150 ? "Dîner noté. Un peu au-dessus, rien de grave : on ne rattrape rien demain, on repart du plan. On clôt la journée ?" : `Dîner noté${r != null && r > 0 ? `, il te restait ${nf(r)} kcal` : ""}. Si tu n'as plus faim, on clôt la journée ?`, [["clore", "Clore ma journée"], ["faim", "J'ai encore faim"]]);
    if (r == null || !e.repas.size) return M(`${P}qu'est-ce que t'as mangé aujourd'hui ? Même en gros, ça m'aide pour ce soir.`, [["photo", "Prendre en photo"], ["dire", "Je te raconte"], ["pasencore", "Plus tard"]]);
    if (r < 350) return M(`Fais attention ce soir : il te reste ${nf(Math.max(0, r))} kcal. Soupe ou grosse assiette de légumes, avec des œufs ou du poisson. Tu dînes quand même, hein.`, [["idee", "Une idée ?"], ["photo", "Prendre en photo"], ["dire", "Je te raconte"]]);
    if (r > e.plan.kcal * 0.65) return M(`Tu as très peu mangé aujourd'hui, il te reste ${nf(r)} kcal. Fais un vrai dîner ce soir, sinon c'est le placard qui gagne à 23 h.`, [["idee", "Une idée ?"], ["photo", "Prendre en photo"], ["dire", "Je te raconte"]]);
    return M(`Tu es dans les clous : ${nf(r)} kcal pour ce soir. Vas-y tranquille sur le pain, l'apéro et le fromage, c'est là que ça file. Tu manges quoi ?`, [["idee", "Une idée ?"], ["photo", "Prendre en photo"], ["dire", "Je te raconte"]]);
  }
  return null;
}
// Le créneau à traiter maintenant : dans les 90 minutes qui suivent l'heure choisie, une seule fois par jour.
export function creneau(fil, today, min) {
  if (fil.rappel && fil.rappel.date === today && min >= fil.rappel.min) return { slot: fil.rappel.slot, rappel: true };
  if (fil.rappel && fil.rappel.date !== today) fil.rappel = null;
  const dus = Object.keys(CRENEAUX).filter((s) => fil.regl[s]?.on && fil.faits[s] !== today && min >= minutes(fil.regl[s].h) && min < minutes(fil.regl[s].h) + 90);
  return dus.length ? { slot: dus.at(-1), rappel: false } : null;
}
export function ajoute(fil, m, t = Date.now()) { const x = { id: `${t.toString(36)}${fil.msgs.length}`, t, ...m }; fil.msgs = [...fil.msgs, x].slice(-60); return x; }
// Fait parler le coach si c'est l'heure. Rend le message ajouté, ou null.
export function veille(fil, e, min, t) {
  const c = creneau(fil, e.today, min); if (!c) return null;
  if (c.rappel) fil.rappel = null;
  fil.faits = { ...fil.faits, [c.slot]: e.today };
  const m = message(c.slot, e); return m && ajoute(fil, { de: "coach", ...m }, t);
}

const IDEES = { leger: ["une soupe de légumes avec deux œufs", "un cabillaud vapeur et des courgettes", "une omelette aux champignons et une salade"], plein: ["du poulet, du riz et des brocolis", "du saumon, des pommes de terre et des haricots verts", "des pâtes complètes, du steak haché 5 % et de la ratatouille"] };
// Réponse aux boutons. Rend { txt, choix?, fait? } ; `fait` dit au serveur ce qu'il doit enregistrer.
export function reponse(id, e, slot, min) {
  const r = reste(e), k = `${e.today}${id}${slot}`;
  if (id === "pasencore") return { txt: "Pas de souci, je repasse dans trois quarts d'heure.", fait: { rappel: { slot, date: e.today, min: min + 45 } } };
  if (id === "saute") return { txt: "Ça arrive. Par contre évite de laisser filer : prends un vrai encas maintenant, un skyr et un fruit par exemple. Un repas sauté se paye souvent le soir.", choix: [["dire", "J'ai pris un encas"], ["photo", "Prendre en photo"]] };
  if (id === "sport-oui") return { txt: un(["Bien joué. Étape validée, et j'en tiens compte dans ton budget de demain.", "Voilà, ça c'est fait. Étape validée. Pense à boire et à manger des protéines ce soir."], k), fait: { session: true }, choix: [["descente", "Courir la descente"]] };
  if (id === "sport-soir") return { txt: "Ok, je te redemande tout à l'heure. Même vingt minutes, ça compte.", fait: { rappel: { slot: "sport", date: e.today, min: Math.min(1320, min + 120) } } };
  if (id === "repos") return e.rouge ? { txt: "C'est exactement ce qu'il fallait. Étape validée, récupérer en fait partie.", fait: { session: true } } : { txt: "Ça marche, un jour sans n'a jamais fait de mal. Demain matin on regarde comment tu te sens." };
  if (id === "faim") return { txt: r != null && r < 200 ? "Bois un grand verre d'eau, attends dix minutes. Si t'as encore faim, mange : crudités, soupe ou un skyr. La faim, on l'écoute." : `Alors mange quelque chose de bien : ${un(["un skyr et une pomme", "deux œufs durs et des tomates cerises", "un fromage blanc et des fruits rouges", "une banane et une poignée d'amandes"], k)}.`, choix: [["dire", "C'est fait, je te dis"], ["photo", "Prendre en photo"]] };
  if (id === "tiens") return { txt: un(["Parfait. Garde de quoi faire un vrai dîner.", "Nickel. Pense à boire un coup, quand même."], k) };
  if (id === "idee") return { txt: `Ce soir, je partirais sur ${un(r != null && r < 550 ? IDEES.leger : IDEES.plein, k)}. Tu as d'autres idées dosées dans Ravito.`, choix: [["ravito", "Voir les idées"], ["dire", "Je te raconte"]] };
  return null;
}
// La phrase chiffrée ajoutée après un repas noté.
export function apresRepas(e) { const r = reste(e); return r == null ? "C'est noté." : r > 100 ? `C'est noté. Il te reste ${nf(r)} kcal pour aujourd'hui${e.b.prot < e.plan.prot * 0.6 ? `, et ${nf(e.plan.prot - e.b.prot)} g de protéines à trouver` : ""}.` : r >= -150 ? "C'est noté, et tu es pile dans ton budget." : "C'est noté. Tu es au-dessus aujourd'hui, ce n'est pas un drame : demain on repart du plan, sans rien sauter."; }
