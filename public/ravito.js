// Onglet Ravito : le bidon du jour, la photo d'assiette, le coach, le mur et l'ascension.
import * as N from "/nutrition.js";
import { ALIMENTS, portion, idees, tout } from "/aliments.js";
import { overlay, shut, hold, burst, count, calm, wait } from "/game.js";
const $ = (s, r = document) => r.querySelector(s);
const all = (s, f) => document.querySelectorAll(s).forEach(f);
const nf = (v, d = 0) => Number(v || 0).toLocaleString("fr-FR", { maximumFractionDigits: d });
const jourLong = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
let D, V, tour = 0, avant = null; // avant : ce qui était affiché, pour animer la différence
export const init = (deps) => { D = deps; };
const F = () => D.data().food, e = (s) => D.esc(s);
export function ctx() { const d = D.data(), p = d.point; return { today: p.today, sexe: D.me().profile.sex, poids: p.weight.points.at(-1)?.avg7 || null, hier: d.burn?.hier || 0, ajd: d.burn?.ajd || 0, phase: p.phase.key, rouge: p.readiness.level === "rouge", fiable: p.weight.points.filter((x) => x.date > N.plus(p.today, -7)).length >= 3 }; }
async function agir(action) { const r = await D.api("/food", { method: "POST", body: { action, ctx: ctx() } }); D.data().food = r.food; return r.food; }
const essai = async (action, apres = dessine) => { try { await agir(action); apres(); return true; } catch (x) { D.toast(x.message); return false; } };
const moment = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 11 ? "matin" : h < 15 ? "midi" : h < 18 ? "gouter" : "soir"; };

export async function render() {
  D.app.innerHTML = `<h1>Ravito</h1><p class="sub">Je regarde ton effort d'hier.</p>`;
  try { await D.load(); } catch (x) { D.app.innerHTML = `<h1>Ravito</h1><p class="sub">${e(x.message)}</p>`; return; }
  if (!D.is("ravito")) return;
  avant = null; F().setup ? dessine() : accueil();
}
function accueil() {
  D.app.innerHTML = `<h1>Ravito</h1><div class="bidonwrap">${bidon(0.72)}<div><p class="lead" style="margin:0">Un budget par jour, calé sur ton sport d'hier. Tu manges, tu photographies, je compte.</p></div></div>
    <ul class="promesse"><li>Grosse séance hier, plus dans l'assiette aujourd'hui.</li><li>Des points par aliment, et des légumes à zéro.</li><li>Un camp d'altitude pour chaque kilo perdu.</li></ul><button class="cta" id="go">Régler mon plan</button>`;
  $("#go").onclick = reglage;
}

// ---------- Réglage du plan ----------
function reglage() {
  const s = F().setup, p = D.me().profile, kg = ctx().poids, dep = s?.depart || kg || "", x = { deficit: s ? s.deficit || 500 : 500, regime: [...(s?.regime || [])] };
  const cible = s?.cible || p.goal?.targetWeight, perdre = dep && cible && dep > cible ? Math.round(dep - cible) : 10;
  overlay(`<div class="head"><div class="prog"><button id="x" aria-label="Fermer">×</button></div><h1>Ton plan</h1></div><div class="corps">
    <div class="grid2 deux"><div><label for="rt">Taille (cm)</label><input id="rt" type="number" inputmode="numeric" value="${s?.taille || ""}" placeholder="180"></div><div><label for="ra">Année de naissance</label><input id="ra" type="number" inputmode="numeric" value="${s?.naissance || ""}" placeholder="1985"></div></div>
    <label for="rp">Poids de départ (kg)</label><input id="rp" type="number" step="0.1" inputmode="decimal" value="${dep}">
    <label for="rk">Kilos à perdre</label><div class="regle"><b id="rkv">${perdre}</b><input id="rk" type="range" min="1" max="40" value="${Math.min(40, perdre)}"></div>
    <label for="rv">Tes journées, sport mis à part</label><select id="rv">${Object.entries(N.VIE).map(([k, [l]]) => `<option value="${k}" ${s?.vie === k ? "selected" : ""}>${l}</option>`).join("")}</select>
    <label>Déficit visé par jour, sport compris</label><div class="choix" id="rd">${[250, 500, 750, 1000].map((n) => `<button data-n="${n}" aria-pressed="${x.deficit === n}">${n}<small>kcal</small></button>`).join("")}</div>
    <p class="note" id="rs" aria-live="polite"></p>
    <label>Je ne mange pas</label><div class="chips" id="rr">${[["vege", "Viande et poisson"], ["porc", "Porc"], ["lactose", "Lactose"], ["gluten", "Gluten"]].map(([k, l]) => `<button class="chip ${x.regime.includes(k) ? "on" : ""}" data-k="${k}">${l}</button>`).join("")}</div>
    <label class="coche"><input type="checkbox" id="ro" ${s?.suivi ? "checked" : ""}><span>Je suis enceinte ou j'allaite, je prends un traitement pour le diabète, ou j'ai déjà eu un trouble alimentaire. Je passe en suivi sans déficit et j'en parle à mon médecin.</span></label>
    <p class="muted">Des estimations pour adulte en bonne santé, pas un avis médical.</p></div><div class="foot"><button class="cta" id="ok">${s ? "Enregistrer" : "Lancer mon plan"}</button></div>`);
  const lis = () => ({ taille: $("#rt").value, naissance: $("#ra").value, depart: $("#rp").value, cible: Math.round((Number($("#rp").value) - Number($("#rk").value)) * 10) / 10, vie: $("#rv").value, deficit: x.deficit, regime: x.regime, suivi: $("#ro").checked });
  const resume = () => {
    const v = lis(); $("#rkv").textContent = $("#rk").value; if (!Number(v.depart)) return ($("#rs").textContent = "Indique ton poids pour voir l'arrivée.");
    if (v.suivi) return ($("#rs").textContent = "Suivi sans déficit : je t'aide à bien manger, sans chercher à te faire perdre.");
    const fin = N.arrivee(ctx().today, Number($("#rk").value), x.deficit);
    $("#rs").textContent = `Objectif ${nf(v.cible, 1)} kg, au plus tôt le ${jourLong(fin)}. ${x.deficit >= 750 ? "C'est ambitieux : ce déficit ne sera atteint que les jours où tu bouges, je mets une limite basse les autres jours." : "Un rythme que tu peux tenir longtemps."}`;
  };
  $("#x").onclick = shut; for (const i of ["#rp", "#rk", "#ro"]) $(i).oninput = resume; resume();
  all("#rd button", (b) => (b.onclick = () => { x.deficit = Number(b.dataset.n); all("#rd button", (o) => o.setAttribute("aria-pressed", o === b)); resume(); }));
  all("#rr button", (b) => (b.onclick = () => { b.classList.toggle("on"); x.regime = [...document.querySelectorAll("#rr .on")].map((o) => o.dataset.k); }));
  $("#ok").onclick = async (ev) => { const b = ev.target; b.disabled = true; try { await agir({ type: "setup", setup: lis() }); D.me().profile.goal = { ...D.me().profile.goal, targetWeight: F().setup.cible }; shut(); avant = null; dessine(); burst($(".bidon")); } catch (err) { D.toast(err.message); b.disabled = false; } };
}

// ---------- Dessins ----------
const bidon = (k) => `<svg class="bidon" viewBox="0 0 120 210" role="img" aria-label="Reste du budget"><defs><clipPath id="bc"><path d="M22 58q0-12 12-12h52q12 0 12 12v44q-7 7 0 16v70q0 14-14 14H36q-14 0-14-14v-70q7-9 0-16z"/></clipPath><linearGradient id="bl" x2="0" y2="1"><stop stop-color="#ffc48a"/><stop offset="1" stop-color="#ff6a3d"/></linearGradient></defs>
  <path d="M46 6h28v14H46z" fill="#ff6a3d"/><path d="M34 20h52q6 0 6 6v20H28V26q0-6 6-6z" fill="#fff"/><g clip-path="url(#bc)"><rect x="20" y="44" width="80" height="160" fill="#372848"/><g id="niveau" style="transform:translateY(${niveau(k)}px)"><path class="v1" d="${onde(5)}" fill="#ffe2b8" opacity=".55"/><path class="v2" d="${onde(7)}" fill="url(#bl)"/><g class="bulles" fill="#fff" opacity=".6"><circle cx="42" cy="120" r="3"/><circle cx="66" cy="140" r="2"/><circle cx="82" cy="110" r="2.5"/></g></g></g>
  <path d="M22 58q0-12 12-12h52q12 0 12 12v44q-7 7 0 16v70q0 14-14 14H36q-14 0-14-14v-70q7-9 0-16z" fill="none" stroke="#fff" stroke-width="4"/><path d="M84 66v30M84 124v54" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/></svg>`;
const onde = (a) => { let d = "M-80 0"; for (let x = -80; x < 200; x += 40) d += `q10 ${-a} 20 0t20 0`; return d + "V200H-80z"; };
const niveau = (k) => 198 - Math.max(0, Math.min(1, k)) * 146;
const anneau = (id, k, nom, val, ok) => `<div class="ann ${ok ? "ok" : ""}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="33"/><circle class="arc" id="${id}" cx="40" cy="40" r="33" pathLength="100" stroke-dasharray="${avant ? avant[id] : 0} 100" transform="rotate(-90 40 40)" data-k="${Math.min(100, Math.round(k * 100))}"/>${ok ? `<path d="M28 41l9 9 16-18"/>` : ""}</svg><b>${nom}</b><span>${val}</span></div>`;
function briques(n, sel = "") { // le mur : 5 rangées de 3, on casse par le haut
  let s = ""; for (let i = 0; i < 15; i++) { const r = Math.floor(i / 3), c = i % 3, x = (r % 2 ? [0, 41, 123] : [0, 82, 164])[c], w = r % 2 ? [37, 78, 119][c] : 78; s += `<rect class="${i < n ? "cassee" : ""}" data-b="${i}" x="${x}" y="${r * 24}" width="${w}" height="20" rx="2" fill="${["#d9786a", "#c4655c", "#e88d5f"][(i * 7) % 3]}"/>`; }
  return `<svg class="mur ${sel}" viewBox="0 0 242 118" role="img" aria-label="${n} briques cassées sur 15">${s}</svg>`;
}
function montagne(a) {
  const n = a.total, H = 60 + n * 46, X = (i) => 180 + Math.sin(i * 1.05 + 0.4) * (105 - (i / n) * 96), Y = (i) => H - 34 - i * 46, pos = Math.max(0, Math.min(n, a.perdu)), trace = (m) => { let d = ""; for (let i = 0; i <= m + 0.001; i += 0.1) d += `${d ? "L" : "M"}${X(i).toFixed(1)} ${Y(i).toFixed(1)}`; return d; };
  a.haut = Y(pos) / H;
  return `<svg viewBox="0 0 360 ${H}" class="mont" role="img" aria-label="Camp ${a.camp} sur ${n}"><defs><linearGradient id="mg" x2="0" y2="1"><stop stop-color="#86a9cc"/><stop offset=".5" stop-color="#f0bd8a"/><stop offset="1" stop-color="#d9786a"/></linearGradient></defs><rect width="360" height="${H}" fill="url(#mg)"/><path d="M180 6L330 ${H * 0.62} 360 ${H}H0L48 ${H * 0.55}z" fill="#5b2f52"/><path d="M180 6l44 ${H * 0.16}-18-6-14 14-14-16-16 14-12-8z" fill="#fff"/><path d="M0 ${H}V${H * 0.82}l70-40 60 34 90-50 80 46 60-22V${H}z" fill="#3a2145"/>
    <path d="${trace(n)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/><path class="fait" pathLength="1" d="${trace(pos)}" fill="none" stroke="#ff6a3d" stroke-width="5" stroke-linecap="round"/>
    ${Array.from({ length: n }, (_, k) => { const i = k + 1, on = i <= a.camp, cache = i !== n && Math.abs(i - pos) < 0.4, dx = X(i) > 180 ? -1 : 1; return `<g transform="translate(${X(i)} ${Y(i)})"><path d="M-13 5L0-15 13 5z" fill="${on ? "#ffc48a" : "#1d1429"}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><text x="${dx * 21}" y="3" text-anchor="${dx > 0 ? "start" : "end"}" fill="#fff" stroke="#3a2145" stroke-width="4" paint-order="stroke" stroke-linejoin="round" font-family="'Barlow Condensed'" font-weight="700" font-size="19">${cache ? "" : i === n ? "Sommet" : nf(a.depart - i, 1) + " kg"}</text></g>`; }).join("")}
    <g transform="translate(${X(pos)} ${Y(pos)})"><g class="moi"><circle r="17" fill="#ff6a3d" opacity=".35"/><circle r="9" fill="#fff" stroke="#ff6a3d" stroke-width="5"/></g></g></svg>`;
}

// ---------- Écran principal ----------
function coach(v) {
  const p = v.plan, b = v.b, h = new Date().getHours(), L = [];
  L.push(p.hier >= 1200 ? `Tu as brûlé ${nf(p.hier)} kcal hier. Aujourd'hui on refait le plein : ${nf(p.glu)} g de glucides.` : p.hier >= 300 ? `Tes ${nf(p.hier)} kcal de sport d'hier t'offrent ${nf(p.sport)} kcal de plus aujourd'hui.` : "Pas de grosse séance hier, journée légère : légumes et protéines d'abord.");
  if (v.day.clos) return "Journée close. Le verdict tombe demain matin sur la balance, et surtout sur la moyenne de la semaine.";
  if (h >= 20 && b.repas >= 2 && b.kcal < p.kcal * 0.8) L.push(`Tu es à ${nf(b.kcal)} kcal, c'est trop peu. Mange encore quelque chose : sauter un repas ne fait pas gagner de points.`);
  else if (v.reste < -v.reserve - p.kcal * 0.07) L.push("Tu as dépassé ton budget. Rien à rattraper demain, on repart juste du plan.");
  else if (v.reste < 0) L.push("Tu pioches dans ta réserve de la semaine, elle est faite pour ça.");
  else if (h >= 14 && b.prot < p.prot * 0.45) L.push(`Il te manque ${nf(p.prot - b.prot)} g de protéines. Mets-en au prochain repas, c'est ce qui protège tes muscles.`);
  else if (h >= 14 && b.leg < 2) L.push("Peu de légumes jusqu'ici. Ils ne coûtent aucun point, remplis-en la moitié de l'assiette.");
  return L.join(" ");
}
const lig = (a) => `${e(a.n)}${a.g ? `, ${a.g} g` : ""}`;
function dessine() {
  if (!D.is("ravito")) return;
  const f = F(), c = ctx(), v = (V = N.vue(f, c)), p = v.plan, b = v.b, s = v.day, k = Math.max(0, v.reste / p.kcal), slot = prochain(s), manque = Math.max(150, slot === "soir" ? Math.min(v.reste, p.kcal * 0.42) : p.kcal * N.REPAS[slot][1]), prop = v.reste > 120 && !s.clos ? idees(slot, manque, f.setup.regime, tour) : [];
  const y = scrollY, next = { kcal: v.reste, pts: v.ptsReste, k, a1: Math.min(100, (b.kcal / p.kcal) * 100), a2: Math.min(100, (b.prot / p.prot) * 100), a3: Math.min(100, (b.leg / 5) * 100), n: v.mur.n };
  D.app.innerHTML = `<div class="titre"><h1>Ravito</h1>${v.serie ? `<span class="serie">${v.serie} jour${v.serie > 1 ? "s" : ""}${v.multi > 1 ? `, points ×${nf(v.multi, 1)}` : ""}</span>` : ""}</div>
    <section class="bidonwrap">${bidon(avant ? avant.k : 0)}<div class="reste"><b id="rkcal">${nf(Math.abs(avant ? avant.kcal : p.kcal))}</b><span>kcal ${v.reste < 0 ? "au-dessus" : "à manger"}</span><p><strong id="rpts">${Math.abs(avant ? avant.pts : p.pts)}</strong> point${Math.abs(v.ptsReste) > 1 ? "s" : ""} ${v.ptsReste < 0 ? "au-dessus" : "restants"}</p>${v.reserve ? `<p class="muted">Réserve de la semaine : ${nf(v.reserve)} kcal</p>` : ""}</div></section>
    <button class="calcul" id="calc" aria-expanded="false"><span><b>${nf(p.vie)}</b>journée</span><i>+</i><span><b>${nf(p.sport)}</b>sport d'hier</span><i>−</i><span><b>${nf(p.deficit)}</b>déficit</span><i>=</i><span class="tot"><b>${nf(p.kcal)}</b>budget</span></button>
    <div id="pourquoi" hidden><p class="sub">Ta montre annonce ${nf(p.hier)} kcal hier, j'en compte 85 % car elle voit souvent large. ${e(p.why.join(" "))}</p><button id="effort">Ajouter un effort sans montre</button></div>
    ${s.clos ? `<button id="rouvrir" class="large">Rouvrir ma journée</button>` : `<label class="cta photo" for="cam"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/></svg>Photographier mon assiette</label><input type="file" id="cam" accept="image/*" class="cache"><button id="main" class="large">Ajouter à la main</button>`}
    <section class="anns">${anneau("a1", b.kcal / p.kcal, "Carburant", `${nf(b.kcal)} / ${nf(p.kcal)}`, b.carburant)}${anneau("a2", b.prot / p.prot, "Protéines", `${nf(b.prot)} / ${p.prot} g`, b.protOk)}${anneau("a3", b.leg / 5, "Légumes", `${nf(b.leg, 1)} / 5 parts`, b.vert)}</section>
    <section class="parole"><h2>Le coach</h2><p>${e(coach(v))}</p><button id="parler">Lui répondre</button></section>
    ${prop.length ? `<div class="titre"><h3>Idées pour ${{ matin: "le petit-déj", midi: "le déjeuner", gouter: "la collation", soir: "le dîner" }[slot]}</h3><button class="link" id="autres">D'autres idées</button></div><div class="idees">${prop.map((i, n) => { const t = N.somme(i.items); return `<button data-i="${n}"><b>${e(i.n)}</b><span>${nf(t.kcal)} kcal, ${t.pts} pts</span><small>${nf(t.prot)} g de protéines</small></button>`; }).join("")}</div>` : ""}
    <h2>Aujourd'hui</h2>${s.meals.length ? Object.entries(N.REPAS).map(([q, [nom]]) => { const M = s.meals.filter((m) => m.slot === q); if (!M.length) return ""; const t = N.somme(M.flatMap((m) => m.items)); return `<div class="repas"><div class="titre"><h3>${nom}</h3><span>${nf(t.kcal)} kcal, ${t.pts} pts</span></div>${M.map((m) => `<div class="ent"><p>${m.items.map(lig).join("<br>")}</p>${s.clos ? "" : `<button data-del="${e(m.id)}" aria-label="Supprimer ${e(m.items[0].n)}">×</button>`}</div>`).join("")}</div>`; }).join("") : `<p class="sub">Rien de noté. La première photo lance ta journée.</p>`}
    <div class="compte"><div><b>Eau</b><span>${s.eau} verre${s.eau > 1 ? "s" : ""} de 25 cl</span></div><button data-c="eau" data-n="-1" aria-label="Un verre de moins">−</button><button data-c="eau" data-n="1" aria-label="Un verre de plus">+</button></div>
    <div class="compte"><div><b>Fruits et légumes en plus</b><span>${s.leg || 0} part${s.leg > 1 ? "s" : ""}, sans détailler</span></div><button data-c="leg" data-n="-1" aria-label="Une part de moins">−</button><button data-c="leg" data-n="1" aria-label="Une part de plus">+</button></div>
    ${s.clos || !s.meals.length ? "" : `<button class="cta" id="clore"><i></i><span>Maintenir pour clore la journée</span></button>`}
    <h2>Défi du jour</h2>${s.defi ? (() => { const d = N.DEFIS.find((x) => x[0] === s.defi.id); return `<div class="defi ${s.defi.fait ? "fait" : ""}"><h3>${d[1]}</h3><p>${d[2]}</p>${s.defi.fait ? `<b>Réussi, une brique en moins</b>` : `<button class="cta light" id="dfait"><i></i><span>Maintenir : c'est fait</span></button>`}</div>`; })() : `<p class="sub">Retourne une carte. Réussie, elle casse une brique.</p><div class="cartes">${v.cartes.map((d) => `<button data-d="${d.id}" aria-label="Retourner une carte"><span class="dos"></span><span class="face"><b>${d.titre}</b>${d.texte}</span></button>`).join("")}</div>`}
    <h2>Le mur de la semaine</h2><p class="sub">${v.mur.n >= 15 ? "Il est tombé. Bonus encaissé, un nouveau mur se monte lundi." : `Encore ${15 - v.mur.n} brique${15 - v.mur.n > 1 ? "s" : ""}. Chaque anneau rempli en casse une. Carburant compte quand la journée est close.`}</p>${briques(avant ? avant.n : v.mur.n)}
    <div class="semaine">${v.semaine.map((d) => `<div class="${d.date === c.today ? "auj" : ""}"><span>${"DLMMJVS"[new Date(d.date + "T12:00:00").getDay()]}</span>${d.ok.map((o) => `<i class="${o ? "on" : ""}"></i>`).join("")}</div>`).join("")}</div>
    <h2>L'ascension</h2><p class="sub">${f.setup.suivi ? "Suivi sans déficit." : !c.fiable && v.asc.camp < Math.floor(v.asc.perdu) ? `Bon début. Pèse-toi trois fois dans la semaine pour ouvrir ton camp, un seul chiffre bouge trop d'un jour à l'autre.` : v.asc.perdu > 0 ? `${nf(v.asc.perdu, 1)} kg de moins sur ta moyenne de 7 jours.` : "Chaque kilo perdu ouvre un camp. Un camp atteint reste à toi."}${v.arrivee ? ` Sommet au plus tôt le ${jourLong(v.arrivee)}.` : ""}</p>
    <form class="pesee" id="pes"><input id="kg" type="number" step="0.1" inputmode="decimal" aria-label="Ton poids ce matin en kilos" placeholder="Poids ce matin (kg)" value="${e((D.me().checkins || {})[c.today]?.weight || "")}"><button>Noter</button></form><div class="montwrap">${montagne(v.asc)}</div>
    <button class="large" id="plan">Modifier mon plan</button><p class="muted">Les calories sont des estimations. Pour un suivi médical, vois un médecin ou un diététicien.</p>`;
  scrollTo(0, y); brancher(prop, slot); anime(next);
}
const prochain = (s) => { const m = moment(), o = ["matin", "midi", "gouter", "soir"], fait = new Set(s.meals.map((x) => x.slot)); for (let i = o.indexOf(m); i < 4; i++) if (!fait.has(o[i])) return o[i]; return "soir"; };
function anime(n) {
  const de = avant || { kcal: V.plan.kcal, pts: V.plan.pts, n: n.n }; avant = n;
  requestAnimationFrame(() => { const w = $("#niveau"); if (!w) return; w.style.transform = `translateY(${niveau(n.k)}px)`; all(".arc", (a) => a.setAttribute("stroke-dasharray", `${a.dataset.k} 100`)); });
  count($("#rkcal"), de.kcal, n.kcal, (x) => nf(Math.abs(x))); count($("#rpts"), de.pts, n.pts, (x) => Math.abs(x));
  if (n.n > de.n) for (let i = de.n; i < n.n; i++) all(`[data-b="${i}"]`, (r) => { r.style.setProperty("--x", `${(i % 3) * 40 - 40}px`); r.classList.add("tombe"); });
}
function brancher(prop, slot) {
  const on = (s, f) => { const x = $(s); if (x) x.onclick = f; };
  on("#calc", (ev) => { const p = $("#pourquoi"); p.hidden = !p.hidden; ev.currentTarget.setAttribute("aria-expanded", !p.hidden); });
  on("#parler", () => D.go("coach")); on("#effort", effort); on("#main", () => chercher()); on("#plan", reglage); on("#autres", () => { tour++; dessine(); }); on("#rouvrir", () => essai({ type: "rouvrir" }));
  const cam = $("#cam"); if (cam) cam.onchange = () => cam.files[0] && photo(cam.files[0]);
  all(".idees [data-i]", (b) => (b.onclick = () => verifier(prop[b.dataset.i].items, { titre: prop[b.dataset.i].n, slot })));
  all("[data-del]", (b) => (b.onclick = () => { b.disabled = true; essai({ type: "retire", id: b.dataset.del }); }));
  all("[data-c]", (b) => (b.onclick = () => { navigator.vibrate?.(8); essai({ type: b.dataset.c, n: Number(b.dataset.n) }); }));
  all("[data-d]", (b) => (b.onclick = async () => { all("[data-d]", (x) => (x.disabled = true)); b.classList.add("vue"); navigator.vibrate?.(15); await wait(1300); if (!(await essai({ type: "defi", id: b.dataset.d }))) dessine(); }));
  if ($("#dfait")) hold($("#dfait"), async () => { if (await essai({ type: "defifait" })) burst($(".defi")); else dessine(); });
  if ($("#clore")) hold($("#clore"), clore);
  $("#pes").onsubmit = async (ev) => {
    ev.preventDefault(); const w = Number($("#kg").value.replace(",", ".")); if (!(w > 30 && w < 250)) return D.toast("Indique ton poids en kilos");
    const camp = V.asc.camp; try { const r = await D.api("/checkin", { method: "POST", body: { checkin: { weight: w } } }); D.me().checkins = r.checkins; await D.fresh(); await agir({ type: "peser" }); } catch (x) { return D.toast(x.message); }
    if (!D.is("ravito")) return; dessine(); if (V.asc.camp > camp) fete(V.asc); else D.toast("Pesée notée");
  };
}

// ---------- Photo ----------
async function reduire(file) {
  let img; try { img = await createImageBitmap(file); } catch { img = await new Promise((ok, ko) => { const r = new FileReader(); r.onerror = ko; r.onload = () => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = r.result; }; r.readAsDataURL(file); }); }
  const k = Math.min(1, 1100 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.82);
}
export async function photo(file, deja, note = "") {
  let url = deja; try { url ||= await reduire(file); } catch { return D.toast("Photo illisible, essaie avec une autre"); }
  overlay(`<div class="head"><div class="prog"><button id="x" aria-label="Fermer">×</button></div><h1 id="pt" aria-live="polite">Je regarde ton assiette</h1></div><div class="scan"><img src="${url}" alt="Ta photo"><i class="trait"></i><i class="coins"></i></div><p class="corps muted">La photo est envoyée à Claude, l'IA d'Anthropic, le temps du calcul. Le Finisher ne la garde pas.</p>`);
  let vivant = true; $("#x").onclick = () => { vivant = false; shut(); };
  const mots = ["Je repère les aliments", "J'estime les quantités", "Je compte les points"]; let i = 0; const t = setInterval(() => { if ($("#pt")) $("#pt").textContent = mots[i++ % 3]; }, 1700);
  try {
    const [r] = await Promise.all([D.api("/food/photo", { method: "POST", body: { image: url.split(",")[1], note } }), wait(1400)]); clearInterval(t); if (!vivant) return;
    if (!r.items.length) throw new Error("Je ne vois rien à manger sur cette photo. Reprends-la d'un peu plus haut, avec toute l'assiette.");
    navigator.vibrate?.(30); verifier(r.items, { titre: r.plat || "Ton assiette", src: "photo", url, confiance: r.confiance, doute: r.doute, note });
  } catch (x) {
    clearInterval(t); if (!vivant) return; $("#pt").textContent = "Raté"; $(".scan").classList.add("fini");
    $("#play .corps").outerHTML = `<p class="corps">${e(x.message)}</p><div class="foot"><button class="cta" id="re">Réessayer</button><button class="large" id="mn">Ajouter à la main</button></div>`; $("#re").onclick = () => photo(null, url, note); $("#mn").onclick = () => chercher();
  }
}
// Vérification avant d'enregistrer : on corrige les grammes, on enlève ce qui n'y est pas.
export function verifier(items, { titre, src = "main", url, confiance, doute, note = "", slot = prochain(V?.day || F().days[ctx().today] || { meals: [] }) }) {
  let L = items.map((a) => ({ a, g: a.g }));
  overlay(`<div class="head"><div class="prog"><button id="x" aria-label="Fermer">×</button></div>${url ? `<div class="scan petit fini"><img src="${url}" alt="Ta photo"></div>` : ""}<h1>${e(titre)}</h1>${doute || confiance === "basse" ? `<p>${e(doute || "La photo est difficile à lire, vérifie les quantités.")}</p>` : ""}</div>
    <div class="corps"><div class="total"><b id="tk">0</b><span>kcal</span><b id="tp">0</b><span>points</span><b id="tr">0</b><span>g de prot.</span></div><div id="li"></div><button class="link" id="plusA">Ajouter un aliment oublié</button>
    ${url ? `<form class="pesee" id="pre"><input id="nt" maxlength="200" aria-label="Précision pour l'analyse" placeholder="Ex. cuit au beurre, pas de sauce" value="${e(note)}"><button>Recalculer</button></form>` : ""}
    <label>C'était quel repas ?</label><div class="choix" id="sl">${Object.entries(N.REPAS).map(([k, [n]]) => `<button data-s="${k}" aria-pressed="${k === slot}">${n}</button>`).join("")}</div></div><div class="foot"><button class="cta" id="ok">Ajouter à ma journée</button></div>`);
  let der = { kcal: 0, pts: 0, prot: 0 }; const cur = () => L.map((x) => N.ajuste(x.a, x.g));
  const tot = () => { const t = N.somme(cur()); count($("#tk"), der.kcal, t.kcal, (x) => nf(x)); count($("#tp"), der.pts, t.pts); count($("#tr"), der.prot, Math.round(t.prot)); der = { kcal: t.kcal, pts: t.pts, prot: Math.round(t.prot) }; $("#ok").disabled = !L.length; };
  const val = (x) => { const a = N.ajuste(x.a, x.g); return `${x.g} g, ${nf(a.kcal)} kcal, ${a.leg ? "0 pt" : `${N.points(a)} pt${N.points(a) > 1 ? "s" : ""}`}`; };
  const liste = () => { $("#li").innerHTML = L.map((x, i) => `<div class="ali" style="--i:${i}"><div><b>${e(x.a.n)}</b><span id="v${i}">${val(x)}</span></div><button data-x="${i}" aria-label="Retirer ${e(x.a.n)}">×</button><input type="range" data-g="${i}" min="0" max="${Math.max(40, Math.round((x.a.g * 2.5) / 10) * 10)}" step="${x.a.g > 60 ? 5 : 1}" value="${x.g}" aria-label="Quantité de ${e(x.a.n)}"></div>`).join("");
    all("#li [data-g]", (r) => (r.oninput = () => { const x = L[r.dataset.g]; x.g = Number(r.value); $("#v" + r.dataset.g).textContent = val(x); tot(); })); all("#li [data-x]", (b) => (b.onclick = () => { L.splice(b.dataset.x, 1); liste(); tot(); })); };
  liste(); tot(); $("#x").onclick = shut; all("#sl button", (b) => (b.onclick = () => { slot = b.dataset.s; all("#sl button", (o) => o.setAttribute("aria-pressed", o === b)); }));
  $("#plusA").onclick = () => chercher((a) => verifier([...cur().filter((x) => x.g), a], { titre, src, url, confiance, doute, note, slot }));
  if (url) $("#pre").onsubmit = (ev) => { ev.preventDefault(); photo(null, url, $("#nt").value.trim()); };
  $("#ok").onclick = async (ev) => { const b = ev.target; b.disabled = true; const premier = !(V?.day || F().days[ctx().today])?.meals?.length; try { await agir({ type: "repas", id: Date.now().toString(36), slot, src, items: cur().filter((a) => a.g) }); } catch (x) { D.toast(x.message); b.disabled = false; return; } shut(); navigator.vibrate?.(20); if (!D.is("ravito")) return D.repas(); scrollTo(0, 0); dessine(); $(".bidon").classList.add("gorgee"); if (premier) D.fresh().then(() => D.is("ravito") && D.wins()).catch(() => {}); };
}
// ---------- Ajout à la main ----------
const plat = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Les noms simples d'abord, puis la table complète, du plus court au plus long.
const debuts = (n) => " " + n.replace(/[^a-z0-9%]+/g, " ");
const trouve = (base, m) => base.map((a) => { const n = (a.p ||= debuts(plat(a.n).replace(/œ/g, "oe"))), k = m.map((x) => x.replace(/œ/g, "oe")); return k.every((x) => n.includes(" " + x)) ? [(a.court ? 0 : 60) + (n.startsWith(" " + k[0]) ? 0 : 25) + n.length * 0.4, a] : null; }).filter(Boolean).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
export function chercher(retour) {
  overlay(`<div class="head"><div class="prog"><button id="x" aria-label="Fermer">×</button></div><h1>Ajouter</h1></div><div class="corps"><input id="q" type="search" placeholder="Poulet, pâtes, pomme…" aria-label="Chercher un aliment" autocomplete="off"><div id="res" class="res0"></div>
    <details><summary>Pas dans la liste ? Entre les calories</summary><label for="ln">Nom</label><input id="ln" maxlength="60"><div class="grid2 deux"><div><label for="lk">Calories</label><input id="lk" type="number" inputmode="numeric"></div><div><label for="lp">Protéines (g)</label><input id="lp" type="number" inputmode="decimal"></div></div><button class="large" id="lok">Ajouter</button></details></div>`);
  const pris = (a) => (retour ? retour(a) : verifier([a], { titre: a.n })), rec = F().recents || []; let base = ALIMENTS; $("#x").onclick = shut; tout().then((b) => { base = b; if ($("#q")?.value) voir(); }).catch(() => {});
  const voir = () => { const m = plat($("#q").value.trim()).split(/\s+/).filter(Boolean), L = m.length ? trouve(base, m).slice(0, 25).map((a) => portion(a)) : rec; $("#res").innerHTML = (m.length ? "" : `<p class="muted">${rec.length ? "Tes derniers aliments" : "Tape les premières lettres."}</p>`) + (L.length || !m.length ? L.map((a, i) => `<button data-r="${i}"><span>${e(a.n)}<small>${a.g ? a.g + " g, " : ""}${nf(a.kcal)} kcal</small></span><b>${N.points(a)}</b></button>`).join("") : `<p class="muted">Rien à ce nom. Essaie un mot plus simple, ou entre les calories.</p>`); all("[data-r]", (b) => (b.onclick = () => pris(L[b.dataset.r]))); };
  $("#q").oninput = voir; voir(); if (!calm) setTimeout(() => $("#q")?.focus(), 50);
  $("#lok").onclick = () => { const k = Number($("#lk").value); if (!(k > 0)) return D.toast("Indique les calories"); pris(N.aliment({ n: $("#ln").value || "Aliment", g: 100, kcal: k, prot: $("#lp").value })); };
}
function effort() {
  const S = { run: "Course", bike: "Vélo", swim: "Natation", hybrid: "CrossFit, muscu, sport co", other: "Marche ou autre" }; let hier = true;
  overlay(`<div class="head"><div class="prog"><button id="x" aria-label="Fermer">×</button></div><h1>Effort sans montre</h1><p>Il s'ajoute à ce que ta montre a déjà envoyé.</p></div><div class="corps"><div class="choix" id="ej"><button data-h="1" aria-pressed="true">Hier</button><button data-h="" aria-pressed="false">Aujourd'hui</button></div><label for="ec">Activité</label><select id="ec">${Object.entries(S).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select><div class="grid2 deux"><div><label for="em">Minutes</label><input id="em" type="number" inputmode="numeric"></div><div><label for="ek">Calories si tu les connais</label><input id="ek" type="number" inputmode="numeric"></div></div></div><div class="foot"><button class="cta" id="ok">Ajouter</button></div>`);
  $("#x").onclick = shut; all("#ej button", (b) => (b.onclick = () => { hier = !!b.dataset.h; all("#ej button", (o) => o.setAttribute("aria-pressed", o === b)); }));
  $("#ok").onclick = () => { const min = Number($("#em").value); if (!(min >= 5)) return D.toast("Indique la durée en minutes"); essai({ type: "effort", hier, cat: $("#ec").value, min, kcal: $("#ek").value }, () => { shut(); dessine(); }); };
}

// ---------- Fin de journée et camps ----------
async function clore() {
  const n0 = V.mur.n; if (!(await essai({ type: "clore" }, () => {}))) return dessine();
  const v = N.vue(F(), ctx()), noms = ["Carburant", "Protéines", "Légumes"], n = v.b.ok.filter(Boolean).length; avant = null; D.fresh().catch(() => {});
  overlay(`<div class="fin"><h1>${["Demain est une autre étape", "Un anneau de pris", "Deux anneaux, solide", "Journée pleine"][n]}</h1><div class="anns grand">${v.b.ok.map((o, i) => `<div class="ann ${o ? "ok" : ""}" style="--i:${i}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="33"/><circle class="arc joue" cx="40" cy="40" r="33" pathLength="100" stroke-dasharray="${o ? 100 : Math.min(92, Math.round([v.b.kcal / v.plan.kcal, v.b.prot / v.plan.prot, v.b.leg / 5][i] * 100))} 100" transform="rotate(-90 40 40)"/>${o ? `<path d="M28 41l9 9 16-18"/>` : ""}</svg><b>${noms[i]}</b></div>`).join("")}</div>${briques(n0, "gros")}<p>${v.mur.n > n0 ? `${v.mur.n - n0} brique${v.mur.n - n0 > 1 ? "s" : ""} de moins ce soir.` : "Le mur n'a pas bougé ce soir."} ${v.mur.n >= 15 ? "Il est tombé !" : `Il en reste ${15 - v.mur.n}.`}</p>${v.b.kcal < v.plan.kcal * 0.8 ? `<p class="note">Tu as mangé bien moins que prévu. Ça ne rapporte rien : demain, vise ton budget.</p>` : ""}</div><div class="foot"><button class="cta light" id="ok">À demain</button></div>`, "#5b2f52");
  $("#ok").onclick = () => { shut(); dessine(); D.wins(); }; await wait(1300);
  for (let i = n0; i < v.mur.n; i++) { all(`#play [data-b="${i}"]`, (r) => { r.style.setProperty("--x", `${(i % 3) * 40 - 40}px`); r.classList.add("tombe"); }); navigator.vibrate?.(25); await wait(260); } if (n === 3 && $("#play .fin")) burst($("#play .fin"));
}
function fete(a) { overlay(`<div class="win"><div class="montwrap haut">${montagne(a)}</div><h1>${a.camp >= a.total ? "Sommet !" : `Camp ${a.camp}`}</h1><p>${a.camp >= a.total ? `${a.total} kilos. Tu l'as fait.` : `${a.camp} kilo${a.camp > 1 ? "s" : ""} de moins sur ta moyenne. Ce camp est à toi pour de bon.`}</p></div><div class="foot"><button class="cta light" id="ok">Continuer</button></div>`, "#96495f"); $("#ok").onclick = () => { shut(); D.wins(); }; const w = $(".haut"); w.scrollTop = w.scrollHeight * a.haut - w.clientHeight * 0.55; burst($("#play .win")); }
