import { lineChart, stackedBars, heatmap, gauge } from "/charts.js";
import * as play from "/game.js";
import * as ravito from "/ravito.js";
import * as N from "/nutrition.js";
import * as coach from "/coach.js";
import { FIL_VIDE, CRENEAUX, etat, heureLocale, message, ajoute, reponse, apresRepas } from "/relance.js";
import { analyse } from "/aliments.js";

const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const SPORTS = { run: "Course", bike: "Vélo", swim: "Natation", hybrid: "CrossFit / Hyrox / renfo", other: "Autre" };
const COLORS = { run: "#5b9df0", bike: "#ff6a3d", swim: "#4cc3a0", hybrid: "#f2b441", other: "#c9a7e8" };
const GOALS = {
  ironman: "Ironman / triathlon XXL", triathlon: "Triathlon (S, M, 70.3)", marathon: "Marathon / semi",
  trail: "Trail", hyrox: "Hyrox / CrossFit", weight: "Perte de poids", fitness: "Forme générale",
};
const STATUS = {
  vert: { color: "var(--good)", icon: "✓" }, orange: { color: "var(--warning)", icon: "!" },
  rouge: { color: "var(--critical)", icon: "✕" }, inconnu: { color: "var(--muted)", icon: "?" },
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d = 0) => (v == null ? "–" : Number(v).toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d }));
const longDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

let me = null;
let data = null;
let view = "today";

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.style.display = "block";
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.style.display = "none"), 3500);
}
async function api(path, opts = {}) {
  if (demo) { const r = demoApi(path, opts.body || {}); if (r) return r; const e = new Error("En démo rien n'est enregistré : crée ton espace pour de vrai !"); toast(e.message); throw e; }
  const r = await fetch("/api" + path, { credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || `Erreur ${r.status}`); e.status = r.status; e.data = j; throw e; }
  return j;
}

// ---------- Démarrage ----------
// Code reçu par un lien d'invitation (/?i=CODE), gardé le temps de l'inscription.
let invite = "";
let inviteBad = false;
async function boot() {
  const params = new URLSearchParams(location.search);
  try { if (params.get("i")) localStorage.setItem("invite", params.get("i")); invite = localStorage.getItem("invite") || ""; } catch { invite = params.get("i") || invite; }
  if (params.get("erreur") === "invitation") inviteBad = true;
  const claim = isStandalone() && params.get("k");
  if (params.get("connecte")) toast(params.get("connecte") === "strava" ? "Strava connecté" : "COROS connecté");
  if (params.get("erreur")) toast({ strava: "Connexion Strava annulée", coros: "Connexion COROS annulée", "strava-scope": "Il faut autoriser l'accès aux activités Strava", "strava-config": "Strava n'est pas encore configuré sur ce site", session: "Session expirée, reconnecte-toi", invitation: "Code d'invitation manquant ou incorrect pour créer ton espace", "coros-login": "COROS n'a pas donné d'identifiant de compte : crée ton espace sans compte puis connecte COROS dans les réglages" }[params.get("erreur")] || "Erreur de connexion");
  if (params.get("coach")) view = "coach";
  if (params.toString()) history.replaceState(null, "", "/");
  try {
    // Première ouverture depuis l'icône iPhone : on récupère l'espace créé dans Safari.
    me = await api("/me").catch(async (e) => {
      if (e.status !== 401 || !claim) throw e;
      try { await api("/install-claim", { method: "POST", body: { k: claim } }); } catch { throw e; }
      return api("/me");
    });
  } catch (e) {
    if (e.status === 401) return renderAuth(e.data?.inviteRequired, e.data?.stravaAvailable);
    app.innerHTML = `<p class="card">Impossible de joindre le serveur : ${esc(e.message)}</p>`;
    return;
  }
  if (!me.onboarded) return renderProfile(true);
  document.body.classList.remove("landing");
  showTabs();
  go(view);
  if (params.get("connecte")) offerInstall();
}

// Cinq onglets ; le reste s'ouvre depuis « Moi » avec un bouton retour.
const TABS = { today: "today", ravito: "ravito", dash: "dash", game: "game", me: "me", detail: "today", coach: "today" };
function showTabs() {
  $("#tabs").hidden = false;
  for (const b of document.querySelectorAll("#tabs button")) b.onclick = () => go(b.dataset.view);
  $("#refresh").onclick = () => { if (!demo) data = null; go(view); };
  $("#back").onclick = () => go(["detail", "coach"].includes(view) ? "today" : "me");
}
function go(v) {
  view = v;
  const main = v in TABS && v !== "detail" && v !== "coach";
  document.body.classList.toggle("map", v === "today"); document.body.classList.toggle("chat", v === "coach");
  document.body.classList.toggle("tabview", main);
  $("#refresh").hidden = !["detail", "goal"].includes(v);
  $("#back").hidden = main;
  for (const b of document.querySelectorAll("#tabs button")) b.setAttribute("aria-current", String(b.dataset.view === (TABS[v] || "me")));
  const i = [...document.querySelectorAll("#tabs button")].findIndex((b) => b.dataset.view === (TABS[v] || "me"));
  $("#tabs").style.setProperty("--i", i);
  // Le contenu monte en cascade quand on change d'écran, pas à chaque mise à jour.
  app.classList.add("entre"); clearTimeout(go.t); go.t = setTimeout(() => app.classList.remove("entre"), 1200);
  window.scrollTo(0, 0);
  ({ ravito: ravito.render, today: play.renderMap, game: play.renderJeu, coach: coach.render, me: play.renderMe, detail: renderDetail, dash: renderDash, goal: renderGoal, settings: renderSettings })[v]();
}
async function loadPoint(force) {
  if (data && (!force || demo)) return data;
  data = await api("/point");
  for (const err of data.errors || []) toast(`${err.source === "strava" ? "Strava" : "COROS"} : ${err.message}`);
  return data;
}
const deps = { esc, api, toast, app, me: () => me, setMe: (m) => (me = m), data: () => data, load: () => loadPoint(), fresh: () => loadPoint(true), demo: () => demo, go, is: (v) => view === v, wins: play.wins, overlay: play.overlay, shut: play.shut, coach: coach.bulle, repas: coach.repasNote };
play.init(deps); ravito.init(deps); coach.init(deps);
// Toucher une notification quand l'appli est déjà ouverte.
navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data === "coach" && me?.onboarded && !document.querySelector("#play:not([hidden])")) go("coach"); });
window.addEventListener("resize", () => play.resize());
// L'appli reste ouverte la nuit : au réveil, on repart sur la nouvelle journée.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || demo || !data || !me?.onboarded) return;
  const today = new Date().toLocaleDateString("fr-CA", { timeZone: me.profile.tz || undefined });
  if (data.point.today !== today && ["today", "dash", "me", "detail", "ravito"].includes(view) && !document.querySelector("#play:not([hidden])")) { data = null; go(view); }
});

// ---------- Accueil, démo et accès ----------
// Inspiré des projets fitness open source de GitHub (Endurain, Lyftr, wingfit, openGym) :
// une promesse en une phrase, l'aperçu du vrai écran, une démo jouable sans compte,
// et un mot clair sur la confidentialité.
let demo = null;

function renderAuth(inviteRequired, stravaAvailable) {
  $("#tabs").hidden = true; $("#refresh").hidden = true; $("#back").hidden = true;
  document.body.classList.add("landing");
  const field = inviteRequired && (!invite || inviteBad);
  const installed = isStandalone();
  const join = `
  <section class="card" id="join">
    <h2>${installed ? "Ouvre ton espace" : invite ? "C'est ouvert" : "Ton espace"}</h2>
    <p class="sub">${field ? "Il te faut le code d'invitation." : "Deux questions et c'est parti. Pas de mot de passe, pas d'e-mail."}</p>
    <div ${field ? "" : "hidden"} id="inviteBox"><label for="invite">Code d'invitation</label><input id="invite" autocomplete="off" autocapitalize="characters" value="${esc(invite)}" placeholder="Le code du site"></div>
    <p><button class="primary big" id="signup" style="width:100%">Créer mon espace</button></p>
    <div class="or"><span>ou avec ton compte</span></div>
    <div class="oauth">
      <button class="btn big conn-big" id="withCoros"><div><b>Continuer avec COROS</b><small>Ta montre est branchée du même coup</small></div></button>
      ${stravaAvailable ? `<button class="btn big conn-big strava" id="withStrava"><div><b>Continuer avec Strava</b><small>Tes séances sont branchées du même coup</small></div></button>` : ""}
    </div>
    <details ${installed ? "open" : ""}><summary class="muted">J'ai déjà un espace</summary>
      <p class="muted small">Inscrit avec COROS${stravaAvailable ? " ou Strava" : ""} ? Touche le même bouton au-dessus. Sinon, entre ton code de secours (Réglages, sur l'appareil où tu es connecté).</p>
      <input id="code" placeholder="XXXX-XXXX-XXXX" autocomplete="off"><p><button id="login">Me reconnecter</button></p></details>
  </section>`;
  app.innerHTML = installed ? join : `
  <div class="poster" id="poster"></div>
  <section class="hero2">
    <h1>Chaque matin, une étape.</h1>
    <p class="lead">Trois questions, ta montre, et tu sais si c'est le jour pour appuyer ou pour récupérer. Dans les deux cas, tu avances vers le sommet.</p>
    ${invite ? "" : `<div class="cta-row"><button class="primary big" id="tryDemo">Essayer la démo</button><a class="btn big" href="#join">Créer mon espace</a></div>
    <p class="muted small">Sans inscription, avec des données fictives.</p>`}
  </section>
  ${invite ? `${join}<div class="cta-row"><button class="big" id="tryDemo">Voir la démo d'abord</button></div>` : ""}
  <section class="steps">
    <h2>Comment ça marche</h2>
    <ol>
      <li><b>Branche ta montre</b><span>COROS et/ou Strava, en deux clics. Pas de montre ? Ton ressenti suffit pour démarrer.</span></li>
      <li><b>Choisis ton objectif</b><span>Ironman, marathon, Hyrox, perte de poids… L'appli cale les phases jusqu'au jour J.</span></li>
      <li><b>Lis ton point chaque matin</b><span>Ta forme sur 100, deux séances adaptées, et une étape de plus.</span></li>
    </ol>
  </section>
  <section class="trust card">
    <h2>Tes données restent à toi</h2>
    <ul><li>Chacun ne voit que ses propres séances.</li><li>Rien n'est revendu, rien ne sert à entraîner une IA.</li><li>Tu exportes ou supprimes tout en un clic.</li></ul>
    <div class="chips"><span class="chip">COROS</span><span class="chip">Strava</span><span class="chip">Saisie manuelle</span><span class="chip">Installable sur téléphone</span></div>
  </section>
  ${invite ? "" : join}
  <div class="sticky-cta"><button class="primary" id="tryDemo2">Essayer la démo</button><a class="btn" href="#join">Créer mon espace</a></div>`;
  if (!installed) play.poster($("#poster"));
  if (!installed) $("#tryDemo").onclick = $("#tryDemo2").onclick = startDemo;
  const inv = () => encodeURIComponent($("#invite")?.value.trim() || "");
  $("#withStrava")?.addEventListener("click", () => (location.href = `/api/strava/login?invite=${inv()}`));
  $("#withCoros").onclick = () => (location.href = `/api/coros/login?region=eu&invite=${inv()}`);
  // La barre d'action du bas n'apparaît qu'une fois les boutons du haut sortis de l'écran.
  if (!installed && !invite) new IntersectionObserver(([e]) => document.body.classList.toggle("scrolled", !e.isIntersecting)).observe($(".cta-row"));
  $("#signup").onclick = async () => {
    try {
      await api("/signup", { method: "POST", body: { invite: $("#invite").value } });
      document.body.classList.remove("landing");
      boot();
    } catch (e) { if (e.status === 403) { $("#inviteBox").hidden = false; $("#invite").focus(); } toast(e.message); }
  };
  $("#login").onclick = async () => {
    try { await api("/login", { method: "POST", body: { code: $("#code").value } }); document.body.classList.remove("landing"); boot(); } catch (e) { toast(e.message); }
  };
}

async function startDemo() {
  try { demo = await (await fetch("/demo.json")).json(); } catch { return toast("Démo indisponible"); }
  me = demo.me; data = demo.point;
  demo.replay = () => { delete me.checkins[data.point.today]; const st = data.game.stage; if (st.validated) { st.count--; st.month.done = st.month.done.filter((x) => x !== st.month.day); } st.pick = null; st.validated = false; st.balai.lead = st.balai.before; Object.assign(data.game.descente, { best: 0, left: 5 }); };
  document.body.classList.remove("landing");
  document.body.classList.add("demo");
  const bar = document.createElement("div");
  bar.className = "demobar";
  bar.innerHTML = `<span>Démo, données fictives</span><a href="/" id="leaveDemo">Créer mon espace</a>`;
  document.body.prepend(bar);
  showTabs();
  go("today");
}
// En démo, la journée se joue dans le navigateur : les trois issues du matin sont déjà calculées par le vrai moteur.
// En démo, le coach suit les mêmes règles ; il pose sa question à l'heure qu'il est.
function demoFil(body, today) {
  const { min } = heureLocale(me.profile.tz), f = (demo.fil ||= structuredClone(FIL_VIDE)), moi = () => { const u = { profile: me.profile, checkins: me.checkins, game: { days: { [today]: { manual: { session: data.game.stage.validated }, pick: data.game.stage.pick, level: data.point.readiness.level } } } }, food = structuredClone(data.food); if (body?.ctx) food.days[today] = N.vue(food, { today, sexe: "m", ...body.ctx }).day; return etat(u, food, today); };
  let items = null, fait = null;
  if (!Object.keys(body).length && !f.msgs.length) { const slot = min < 660 ? "matin" : min < 930 ? "midi" : min < 1080 ? "gouter" : min < 1200 ? "sport" : "soir", e = moi(); const m = message(slot, e) || message("soir", e); if (m) ajoute(f, { de: "coach", ...m }); }
  if (body?.choix) { const m = f.msgs.find((x) => x.id === body.msg), c = m.choix.find(([i]) => i === body.choix); m.choix = undefined; ajoute(f, { de: "moi", txt: c[1] }); const r = reponse(body.choix, moi(), m.slot, min); if (r) { ajoute(f, { de: "coach", slot: m.slot, txt: r.txt, choix: r.choix }); if (r.fait?.session && !data.game.stage.validated) { demoApi("/quest", { action: "session" }); fait = "session"; } } }
  if (body?.repas) ajoute(f, { de: "coach", txt: apresRepas(moi()) });
  if (body?.texte) { ajoute(f, { de: "moi", txt: body.texte }); items = analyse(body.texte); ajoute(f, { de: "coach", txt: items.length ? `J'ai compris : ${items.map((i) => `${i.n.toLowerCase()} (${i.g} g)`).join(", ")}. Vérifie les quantités et ajoute.` : "En démo je ne reconnais que les aliments. Essaie « poulet, riz et une pomme »." }); if (!items.length) items = null; }
  return { msgs: f.msgs, regl: f.regl, creneaux: CRENEAUX, actif: 0, cle: "", ia: false, items, fait };
}
function demoApi(path, body) {
  const g = data?.game, today = data?.point.today;
  if (path === "/me") return me;
  if (path === "/point") return data;
  if (path === "/look") { me.profile.look = body.look; return me; }
  if (path === "/coach/fil") return demoFil(body, today);
  if (path === "/coach/regl") { if (body.regl) demo.fil.regl = body.regl; return { regl: demo.fil.regl, actif: 0 }; }
  if (path === "/food") { const f = structuredClone(data.food), err = N.agir(f, body.action, { today, sexe: "m", ...body.ctx }); if (err) throw new Error(err); return { food: f }; }
  if (path === "/food/photo") return demo.assiette;
  if (path === "/color") { me.profile.color = body.color; return me; }
  if (path === "/checkin") {
    const c = { ...(me.checkins[today] || {}), ...body.checkin };
    me.checkins[today] = c;
    const sum = Number(c.sleep) + (6 - c.fatigue) + Number(c.mood);
    Object.assign(data.point, demo.variants[sum >= 11 ? "vert" : sum >= 7 ? "orange" : "rouge"]);
    const h = g.history.filter((x) => x.date !== today);
    g.history = [...h, { date: today, score: data.point.readiness.score, level: data.point.readiness.level }].slice(-14);
    g.streaks.checkin++;
    return { checkins: me.checkins };
  }
  if (path === "/quest" && body.action === "pick") return { ok: true };
  if (path === "/quest" && body.action === "descente") {
    const r = g.descente, avant = r.record, st = { ...body, balises: body.b, metres: body.m }; let n = 0; const noms = [];
    r.left--; r.best = Math.max(r.best, body.s); r.record = Math.max(avant, body.s);
    for (const c of r.contrats) { c.mieux = Math.min(c.but, Math.max(c.mieux, st[c.id] || 0)); if (!c.fait && c.mieux >= c.but) { c.fait = true; n += r.prime; noms.push(c.nom); } }
    r.banque += body.b + n;
    return { score: body.s, best: r.best, left: r.left, record: body.s > avant, precedent: avant, gain: body.b + n, banque: r.banque, contrats: noms, etat: r.contrats };
  }
  if (path === "/quest" && body.action === "atelier") {
    const r = g.descente, a = r.atelier.find((x) => x.id === body.id); r.banque -= r.prix[a.n]; a.n++;
    return { banque: r.banque, atelier: Object.fromEntries(r.atelier.map((x) => [x.id, x.n])) };
  }
  if (path === "/quest" && body.action === "session") {
    const st = g.stage;
    st.count++; st.validated = true; st.balai.lead = Math.min(5, st.balai.before + 1); g.gear.forEach((x) => (x.on = st.count >= x.at)); st.month.done.push(st.month.day);
    const id = { 5: "etape-5", 10: "etape-10", 25: "etape-25", 50: "etape-50", 100: "etape-100" }[st.count];
    const b = g.badges.find((x) => x.id === id);
    if (b && !b.earned) { b.earned = today; g.newly = [b]; }
    return { ok: true };
  }
  return null;
}

// ---------- Profil et objectif ----------
// Inscription : deux questions puis la montre. Le reste (FC max, poids visé…) se complète dans le profil.
let wiz = null;
function renderWizard(step = 1) {
  wiz = wiz || { name: me.strava?.firstname || "", sports: [], goal: { type: "" }, vestiaire: false };
  $("#tabs").hidden = true;
  const dots = [1, 2, 3].map((i) => `<i class="${i <= step ? "on" : ""}"></i>`).join("");
  const nav = (next = "Suivant") => `<div class="split wiz-nav">${step > 1 ? `<button id="back">Retour</button>` : ""}<button class="primary" id="nextStep">${next}</button></div>`;
  if (step === 1) {
    app.innerHTML = `<div class="wiz"><div class="dots">${dots}</div><h1>Salut ! Tu t'appelles comment&nbsp;?</h1>
      <input id="name" value="${esc(wiz.name)}" maxlength="40" placeholder="Ton prénom" autofocus>
      <h2 style="margin-top:22px">Tu pratiques quoi&nbsp;?</h2><p class="muted">Plusieurs choix possibles.</p>
      <div class="tiles">${Object.entries(SPORTS).map(([k, v]) => `<button type="button" class="tile ${wiz.sports.includes(k) ? "on" : ""}" data-k="${k}">${v}</button>`).join("")}</div>
      ${nav()}</div>`;
    for (const t of document.querySelectorAll(".tile")) t.onclick = () => t.classList.toggle("on");
    $("#nextStep").onclick = () => {
      wiz.name = $("#name").value.trim();
      wiz.sports = [...document.querySelectorAll(".tile.on")].map((t) => t.dataset.k);
      if (!wiz.name) return toast("Ton prénom d'abord");
      if (!wiz.sports.length) return toast("Choisis au moins un sport");
      renderWizard(2);
    };
  } else if (step === 2) {
    app.innerHTML = `<div class="wiz"><div class="dots">${dots}</div><h1>${esc(wiz.name)}, c'est quoi ton objectif&nbsp;?</h1>
      <div class="tiles">${Object.entries(GOALS).map(([k, v]) => `<button type="button" class="tile ${wiz.goal.type === k ? "on" : ""}" data-k="${k}">${v}</button>`).join("")}</div>
      <div class="grid2" style="margin-top:12px"><div><label for="goalName">Son nom (facultatif)</label><input id="goalName" value="${esc(wiz.goal.name || "")}" placeholder="Ex. Ironman de Nice"></div>
      <div><label for="goalDate">La date (facultatif)</label><input id="goalDate" type="date" value="${esc(wiz.goal.date || "")}"></div></div>
      ${nav("C'est parti")}</div>`;
    for (const t of document.querySelectorAll(".tile")) t.onclick = () => { document.querySelectorAll(".tile").forEach((x) => x.classList.remove("on")); t.classList.add("on"); };
    $("#back").onclick = () => renderWizard(1);
    $("#nextStep").onclick = async () => {
      const t = document.querySelector(".tile.on");
      if (!t) return toast("Choisis un objectif");
      wiz.goal = { ...wiz.goal, type: t.dataset.k, name: $("#goalName").value, date: $("#goalDate").value };
      try {
        me = await api("/profile", { method: "POST", body: { profile: { ...wiz, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } } });
      } catch (e) { return toast(e.message); }
      if (me.coros.connected || me.strava.connected) return finishOnboarding();
      renderWizard(3);
    };
  } else {
    app.innerHTML = `<div class="wiz"><div class="dots">${dots}</div><h1>T'as quoi au poignet&nbsp;?</h1>
      <p class="sub">Tu pourras changer ou en ajouter une autre plus tard.</p>
      <div class="tiles">${WATCHES.map(([k, l]) => `<button type="button" class="tile" data-w="${k}">${l}</button>`).join("")}</div>
      <div id="watchHelp"></div>
      <button id="later" style="width:100%;margin-top:14px">Plus tard, voir mon point du jour</button></div>`;
    $("#later").onclick = finishOnboarding;
    for (const t of document.querySelectorAll(".tile")) t.onclick = () => {
      document.querySelectorAll(".tile").forEach((x) => x.classList.toggle("on", x === t));
      pickWatch(t.dataset.w);
    };
  }
}
const WATCHES = [["coros", "COROS"], ["garmin", "Garmin"], ["apple", "Apple Watch"], ["samsung", "Samsung ou autre Android"], ["other", "Polar, Suunto, Wahoo…"], ["none", "Pas de montre"]];
// Une seule chose à faire par montre, au lieu de toutes les options d'un coup.
function pickWatch(w) {
  const box = $("#watchHelp");
  const strava = me.stravaAvailable;
  const card = (txt, btn) => { box.innerHTML = `<div class="card" style="margin-top:14px"><p>${txt}</p>${btn}</div>`; box.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
  if (w === "none") return finishOnboarding();
  if (w === "coros") return card("Connecte-toi avec ton compte COROS et accepte : séances, sommeil et récup arrivent tout seuls.", `<a class="btn primary big" style="width:100%" href="/api/coros/connect?region=eu">Connecter COROS</a>`);
  if ((w === "garmin" || w === "other") && strava) return card("Le plus simple est de passer par Strava, si ta montre y envoie déjà tes séances.", `<a class="btn big strava" style="width:100%" href="/api/strava/connect">Connecter Strava</a>`);
  const phone = w === "apple" ? "ios" : w === "samsung" ? "android" : /android/i.test(navigator.userAgent) ? "android" : "ios";
  card(`Tes données passent par ton téléphone (${phone === "ios" ? "Apple Santé" : "Health Connect"}). C'est un réglage à faire une fois, en cinq minutes environ. Rien ne presse : en attendant, ton ressenti du matin suffit pour avoir ta note.`,
    `<div class="split"><button id="phoneNow">Le faire maintenant</button><button class="primary" id="phoneLater">Commencer sans</button></div>`);
  $("#phoneNow").onclick = () => { showTabs(); renderPhone(phone); };
  $("#phoneLater").onclick = finishOnboarding;
}
function finishOnboarding() {
  try { localStorage.removeItem("invite"); } catch { /* */ }
  data = null;
  showTabs(); go("today"); offerInstall();
}

// Écran ouvert depuis un autre sans changer d'onglet (profil, téléphone, administration).
function subview() { view = "settings"; document.body.classList.remove("map", "tabview"); $("#refresh").hidden = true; $("#back").hidden = false; window.scrollTo(0, 0); }
function renderProfile(first) {
  if (first) return renderWizard(1);
  subview();
  const p = me.profile || { sports: [], goal: {} };
  const g = p.goal || {};
  $("#tabs").hidden = first;
  app.innerHTML = `
  <div class="card">
    <h1>${first ? "On fait connaissance" : "Mon profil"}</h1>
    <p class="sub">${first ? "Ces infos servent à calculer ta charge et à adapter les séances. Tu pourras tout changer plus tard." : ""}</p>
    <label for="name">Prénom</label><input id="name" value="${esc(p.name || "")}" maxlength="40">
    <label>Tes sports</label>
    <div class="chips" id="sports">${Object.entries(SPORTS).map(([k, v]) => `<button type="button" class="chip ${p.sports?.includes(k) ? "on" : ""}" data-k="${k}">${v}</button>`).join("")}</div>
    <label for="goalType">Ton objectif principal</label>
    <select id="goalType">${Object.entries(GOALS).map(([k, v]) => `<option value="${k}" ${g.type === k ? "selected" : ""}>${v}</option>`).join("")}</select>
    <div class="grid2">
      <div><label for="goalName">Nom de l'objectif (facultatif)</label><input id="goalName" value="${esc(g.name || "")}" placeholder="Ex. Ironman de Nice"></div>
      <div><label for="goalDate">Date de l'objectif</label><input id="goalDate" type="date" value="${esc(g.date || "")}"></div>
      <div><label for="tw">Poids visé en kg (facultatif)</label><input id="tw" type="number" step="0.1" inputmode="decimal" value="${esc(g.targetWeight || "")}"></div>
      <div><label for="twd">Pour quand ?</label><input id="twd" type="date" value="${esc(g.weightDate || "")}"></div>
    </div>
  </div>
  <div class="card">
    <h2>Pour des calculs plus justes</h2>
    <div class="grid2">
      <div><label for="sex">Sexe</label><select id="sex"><option value="m">Homme</option><option value="f" ${p.sex === "f" ? "selected" : ""}>Femme</option></select></div>
      <div><label for="hours">Heures d'entraînement dispo par semaine</label><input id="hours" type="number" inputmode="decimal" value="${esc(p.hoursPerWeek || "")}"></div>
      <div><label for="hrMax">FC max (bpm)</label><input id="hrMax" type="number" inputmode="numeric" value="${esc(p.hrMax || "")}" placeholder="Ex. 185"></div>
      <div><label for="hrRest">FC de repos (bpm)</label><input id="hrRest" type="number" inputmode="numeric" value="${esc(p.hrRest || "")}" placeholder="Ex. 55"></div>
    </div>
    ${me.aiAvailable ? `<label class="row" style="margin-top:14px"><input type="checkbox" id="ai" style="width:auto" ${p.aiEnabled ? "checked" : ""}> Activer le coach IA (il ne lit que tes données COROS et tes saisies, jamais Strava)</label>` : ""}
  </div>
  <button class="primary" id="save" style="width:100%">${first ? "Continuer" : "Enregistrer"}</button>`;
  for (const c of document.querySelectorAll("#sports .chip")) c.onclick = () => c.classList.toggle("on");
  $("#save").onclick = async () => {
    const sports = [...document.querySelectorAll("#sports .chip.on")].map((c) => c.dataset.k);
    if (!$("#name").value.trim()) return toast("Indique ton prénom");
    if (!sports.length) return toast("Choisis au moins un sport");
    const profile = {
      name: $("#name").value.trim(), sex: $("#sex").value, sports,
      hrMax: $("#hrMax").value, hrRest: $("#hrRest").value, hoursPerWeek: $("#hours").value,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone, aiEnabled: $("#ai")?.checked || false, vestiaire: false,
      goal: { type: $("#goalType").value, name: $("#goalName").value, date: $("#goalDate").value, targetWeight: $("#tw").value, weightDate: $("#twd").value },
    };
    try {
      me = await api("/profile", { method: "POST", body: { profile } });
      data = null;
      showTabs();
      if (first) { go("settings"); toast("Profil enregistré. Connecte maintenant tes applis."); } else { toast("Profil enregistré"); go("settings"); }
    } catch (e) { toast(e.message); }
  };
}

// ---------- Point complet du jour ----------
function badge(level, label) {
  const s = STATUS[level] || STATUS.inconnu;
  return `<span class="badge"><span class="ic" style="background:${s.color}">${s.icon}</span>${esc(label)}</span>`;
}

const partsList = (r) => `<ul class="parts">${r.parts.map((x) => `<li><span>${esc(x.label)}<br><span class="d">${esc(x.detail)}</span></span><span class="bar" style="width:90px"><i style="width:${x.score}%;background:${x.score >= 75 ? "var(--good)" : x.score >= 55 ? "var(--warning)" : "var(--critical)"}"></i></span><span class="d" style="text-align:right">${x.score}/100</span></li>`).join("")}</ul>`;

async function renderDetail() {
  app.innerHTML = `<p class="loading">Je récupère tes données…</p>`;
  let d;
  try { d = await loadPoint(); } catch (e) { app.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  if (view !== "detail") return; // l'utilisateur a changé d'onglet entre-temps
  const p = d.point;
  const r = p.readiness;
  const st = STATUS[r.level] || STATUS.inconnu;
  const ci = (me.checkins || {})[p.today] || {};
  const noSource = !d.sources.strava && !d.sources.coros;
  app.innerHTML = `
  <h1>Mon point complet</h1>
  <p class="sub">${longDate(p.today)}${p.phase.daysLeft != null && p.phase.daysLeft >= 0 ? ` · J-${p.phase.daysLeft} avant ${esc(me.profile.goal.name || GOALS[me.profile.goal.type])}` : ""}</p>
  ${noSource ? `<div class="alert">Aucune appli connectée : le point se base seulement sur tes saisies. <a href="#" id="toSettings">Connecter Strava ou COROS</a></div>` : ""}
  <div class="card">
    <div class="status"><div id="gauge"></div>
      <div>${badge(r.level, r.label)}
        <p class="sub" style="margin-top:8px">${esc(summaryLine(p))}</p>
      </div></div>
    ${partsList(r)}
  </div>
  ${nightCard(d)}
  ${p.alerts.map((a) => `<div class="alert">${esc(a)}</div>`).join("")}
  ${p.alreadyDone.length ? `<p class="muted">Déjà fait aujourd'hui : ${esc(p.alreadyDone.join(", "))}</p>` : ""}
  ${me.aiAvailable && me.profile.aiEnabled ? `<div class="card coach"><h2>Le mot du coach</h2><p class="muted" id="coachText">Un point rédigé à partir de COROS et de tes saisies.</p><p><button id="coachBtn">Rédiger mon point</button></p></div>` : ""}
  <div class="card"><h2>Mon ressenti du jour</h2>
    <div class="grid2">
      <div><label for="w">Poids (kg)</label><input id="w" type="number" step="0.1" inputmode="decimal" value="${esc(ci.weight || "")}"></div>
      <div></div>
    </div>
    ${scale("sleep", "Qualité du sommeil", ci.sleep, "1 = nuit pourrie, 5 = excellente")}
    ${scale("fatigue", "Fatigue", ci.fatigue, "1 = pleine forme, 5 = épuisé")}
    ${scale("soreness", "Courbatures", ci.soreness, "1 = aucune, 5 = très fortes")}
    ${scale("mood", "Moral", ci.mood, "1 = bas, 5 = au top")}
    <label for="note">Note</label><textarea id="note" maxlength="500">${esc(ci.note || "")}</textarea>
    <p><button class="primary" id="saveCi">Enregistrer</button></p>
  </div>
  <div class="card"><h2>Ma semaine</h2>${weekLine(p.week)}</div>
  ${me.profile.hrMax ? "" : `<div class="card flat"><p class="muted">Ta charge est calculée avec des valeurs moyennes. Ajoute ta FC max, ta FC de repos et ton sexe pour qu'elle te ressemble.</p><button id="refine">Compléter</button></div>`}
  ${d.sources.strava ? `<div class="powered">Données d'activité <b>Powered by Strava</b></div>` : ""}`;
  gauge($("#gauge"), r.score, st.color);
  $("#refine")?.addEventListener("click", () => renderProfile(false));
  $("#toSettings")?.addEventListener("click", (e) => { e.preventDefault(); go("settings"); });
  for (const sc of document.querySelectorAll(".scale")) for (const b of sc.querySelectorAll("button")) b.onclick = () => { sc.querySelectorAll("button").forEach((x) => x.classList.remove("on")); b.classList.add("on"); };
  $("#saveCi").onclick = async () => {
    const checkin = { weight: $("#w").value, note: $("#note").value };
    for (const sc of document.querySelectorAll(".scale")) checkin[sc.dataset.k] = sc.querySelector("button.on")?.dataset.v;
    try { const r2 = await api("/checkin", { method: "POST", body: { checkin } }); me.checkins = r2.checkins; if (!demo) data = null; toast("Ressenti enregistré"); renderDetail(); } catch (e) { toast(e.message); }
  };
  $("#coachBtn")?.addEventListener("click", async () => {
    const b = $("#coachBtn"); b.disabled = true; $("#coachText").textContent = "Le coach rédige…";
    try { const r3 = await api("/coach", { method: "POST", body: {} }); $("#coachText").className = ""; $("#coachText").textContent = r3.text; b.textContent = "Réécrire"; b.onclick = async () => { b.disabled = true; const r4 = await api("/coach", { method: "POST", body: { force: true } }).catch((e) => ({ text: e.message })); $("#coachText").textContent = r4.text; b.disabled = false; }; }
    catch (e) { $("#coachText").textContent = e.message; }
    b.disabled = false;
  });
}

function nightCard(d) {
  const h = d.health || {};
  const n = h.lastNight;
  if (!d.sources.coros && !me.phone?.connected) return "";
  const today = d.point.today;
  const isToday = n && n.date === today;
  const head = `<div class="row" style="justify-content:space-between"><h2 style="margin:0">Ta nuit</h2><span class="muted">${h.sleepSource ? "via " + esc(h.sleepSource) : ""}</span></div>`;
  if (!n) return `<div class="card">${head}<p class="sub" style="margin-top:8px">Aucune nuit reçue pour l'instant. Porte ta montre la nuit et ouvre son appli le matin pour qu'elle synchronise.</p></div>`;
  const stages = n.deep != null ? `<div class="stages"><i style="flex:${n.deep};background:#104281" title="Profond"></i><i style="flex:${n.light || 0};background:#2a78d6" title="Léger"></i><i style="flex:${n.rem || 0};background:#86b6ef" title="Paradoxal"></i></div>
    <div class="row muted small"><span>■ Profond ${n.deep} %</span><span>■ Léger ${n.light ?? "–"} %</span><span>■ Paradoxal ${n.rem ?? "–"} %</span></div>` : "";
  return `<div class="card">${head}
    ${!isToday ? `<div class="alert" style="margin:10px 0">Ta nuit dernière n'est pas encore remontée. Ouvre l'appli ${h.sleepSource === "COROS" || d.sources.coros ? "COROS" : "de ta montre"} pour synchroniser, puis touche « Actualiser » dans Stats. En attendant, voici la nuit du ${longDate(n.date)}.</div>` : ""}
    <div class="kpis" style="margin:10px 0 8px"><div class="kpi"><span>Durée</span><b>${esc(n.duration || "–")}</b></div><div class="kpi"><span>Score</span><b>${n.score ?? "–"}</b><small>${n.estimated ? "estimé" : "/100"}</small></div>
    ${h.hrv ? `<div class="kpi"><span>VFC</span><b>${h.hrv.value}</b><small>ms ${esc(h.hrv.evaluation || "")}</small></div>` : ""}${h.rhr ? `<div class="kpi"><span>FC repos</span><b>${h.rhr.today}</b><small>bpm</small></div>` : ""}</div>
    ${stages}${n.window ? `<p class="muted small">${esc(n.window)}</p>` : ""}</div>`;
}

function scale(k, label, val, hint) {
  return `<label>${label} <span class="muted">(${hint})</span></label><div class="scale" data-k="${k}">${[1, 2, 3, 4, 5].map((v) => `<button type="button" data-v="${v}" class="${Number(val) === v ? "on" : ""}">${v}</button>`).join("")}</div>`;
}
function summaryLine(p) {
  const r = p.readiness;
  if (r.level === "inconnu") return "Connecte une appli ou remplis ton ressenti pour avoir ton état de forme.";
  if (r.level === "vert") return "Tu peux charger aujourd'hui, c'est le bon jour pour la séance clé.";
  if (r.level === "orange") return "Corps un peu entamé : séance de qualité possible mais dosée, ou endurance tranquille.";
  return "Le corps demande de la récup : séance très légère ou repos, et sommeil en priorité.";
}
function weekLine(w) {
  const diff = (a, b) => (b ? `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)} % vs sem. préc.` : "");
  return `<div class="kpis" style="margin:0">
    <div class="kpi"><span>Heures</span><b>${nf(w.current.hours, 1)}</b><small>${diff(w.current.hours, w.previous.hours)}</small></div>
    <div class="kpi"><span>Séances</span><b>${w.current.sessions}</b><small>${w.previous.sessions} la semaine d'avant</small></div>
    <div class="kpi"><span>Charge</span><b>${w.current.load}</b><small>${diff(w.current.load, w.previous.load)}</small></div>
    <div class="kpi"><span>Kilomètres</span><b>${w.current.km}</b><small>${w.previous.km} km avant</small></div></div>
    <p class="muted">Sur les 7 derniers jours glissants.</p>`;
}

// ---------- Gamification ----------
// ---------- Tableaux de bord ----------
async function renderDash() {
  app.innerHTML = `<p class="loading">Préparation des tableaux de bord…</p>`;
  let d;
  try { d = await loadPoint(); } catch (e) { app.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  if (view !== "dash") return; // l'utilisateur a changé d'onglet entre-temps
  const p = d.point, db = p.dashboards, h = d.health, g = d.game;
  const tsbTxt = p.load.tsb > 5 ? "frais" : p.load.tsb >= -10 ? "équilibré" : p.load.tsb >= -25 ? "en surcharge productive" : "très fatigué";
  app.innerHTML = `
  <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h1>Stats</h1><button id="reload">Actualiser</button></div>
  <nav class="jump" aria-label="Aller à">${[["s-forme", "Forme"], ["s-reg", "Régularité"], ["s-charge", "Charge"], ["s-vol", "Volume"], ["s-poids", "Poids"], ...(h.lastNight || h.hrvHistory?.length || h.rhrHistory?.length ? [["s-nuit", "Nuit"]] : []), ["s-seances", "Séances"]].map(([k, l]) => `<button data-j="${k}">${l}</button>`).join("")}</nav>
  <div class="card" id="s-forme"><h2>Forme du jour</h2>
    <div class="status"><div id="gauge"></div><div>${badge(p.readiness.level, p.readiness.label)}<p class="sub" style="margin-top:8px">${esc(summaryLine(p))}</p></div></div>
    ${partsList(p.readiness)}</div>
  <div class="card" id="s-reg"><h2>Régularité</h2><div class="kpis" style="margin-bottom:0">
    ${[["Jours de suite", g.streaks.checkin, "ressenti rempli"], ["Étapes ce mois-ci", g.stage.month.done.length, `sur ${g.stage.month.day} jours`], ["Étapes au total", g.stage.count, "depuis le début"], ["Semaines régulières", g.streaks.regularWeeks, "3 séances ou plus"]].map(([l, v, t]) => `<div class="kpi"><span>${l}</span><b>${v}</b><small>${t}</small></div>`).join("")}</div>
    <h3 style="margin-top:18px">Défi de la semaine</h3><p class="sub" style="margin:0">${nf(g.weekly.hours, 1)} h faites sur ${nf(g.weekly.target, 1)} h${g.weekly.done ? ", défi réussi." : g.weekly.daysLeft ? `, encore ${g.weekly.daysLeft} jour${g.weekly.daysLeft > 1 ? "s" : ""}.` : ", dernier jour."}</p>
    <div class="xpbar"><i style="width:${Math.min(100, Math.round((g.weekly.hours / g.weekly.target) * 100))}%"></i></div></div>
  <div class="card"><h2>Ma semaine</h2>${weekLine(p.week)}</div>
  <h2 id="s-charge">Charge d'entraînement</h2>
  <div class="kpis">
    <div class="kpi"><span>Forme de fond (CTL)</span><b>${nf(p.load.ctl)}</b><small>moyenne 42 j</small></div>
    <div class="kpi"><span>Fatigue (ATL)</span><b>${nf(p.load.atl)}</b><small>moyenne 7 j</small></div>
    <div class="kpi"><span>Fraîcheur (TSB)</span><b>${p.load.tsb > 0 ? "+" : ""}${nf(p.load.tsb)}</b><small>${tsbTxt}</small></div>
    <div class="kpi"><span>Ratio charge</span><b>${nf(p.load.ratio, 2)}</b><small>zone sûre 0,8 à 1,3</small></div>
  </div>
  <div class="card"><h2>Courbe de forme, 90 jours</h2><p class="muted">La fraîcheur du jour = forme de fond de la veille moins fatigue de la veille.</p><div id="c-pmc"></div></div>
  <div class="card" id="s-vol"><h2>Volume par semaine et par sport</h2><div id="c-vol"></div></div>
  <div class="card"><h2>Calendrier de charge, 5 semaines</h2><div id="c-heat"></div><p class="muted">Plus la case est claire, plus la journée a été chargée.</p></div>
  <div class="card" id="s-poids"><h2>Poids</h2><div id="c-weight"></div>${weightLine(p.weight.status)}</div>
  <div id="s-nuit"></div>${nightCard(d)}
  ${h.hrvHistory?.length ? `<div class="card"><h2>VFC de la nuit (COROS)</h2><div id="c-hrv"></div></div>` : ""}
  ${h.sleepHistory?.length ? `<div class="card"><h2>Score de sommeil (COROS)</h2><div id="c-sleep"></div></div>` : ""}
  ${h.rhrHistory?.length ? `<div class="card"><h2>FC de repos (COROS)</h2><div id="c-rhr"></div></div>` : ""}
  ${h.corosLoad?.length ? `<div class="card"><h2>Avis de charge COROS</h2>${h.corosLoad.slice(0, 3).map((l) => `<div class="conn"><span>${longDate(l.date)}</span><span>${esc(l.comment)} · ratio ${nf(l.ratio, 2)}</span></div>`).join("")}</div>` : ""}
  <div class="card" id="s-seances"><h2>Dernières séances</h2>${recentList(db.recent)}</div>
  ${d.sources.strava ? `<div class="powered">Données d'activité <b>Powered by Strava</b></div>` : ""}`;

  gauge($("#gauge"), p.readiness.score, (STATUS[p.readiness.level] || STATUS.inconnu).color);
  $("#reload").onclick = () => { if (!demo) data = null; go("dash"); };
  for (const b of document.querySelectorAll("[data-j]")) b.onclick = () => $("#" + b.dataset.j).scrollIntoView({ behavior: "smooth" });
  lineChart($("#c-pmc"), {
    labels: db.pmc.map((x) => x.date),
    series: [
      { name: "Forme de fond (CTL)", color: COLORS.run, values: db.pmc.map((x) => x.ctl) },
      { name: "Fatigue (ATL)", color: COLORS.bike, values: db.pmc.map((x) => x.atl) },
      { name: "Fraîcheur (TSB)", color: COLORS.swim, values: db.pmc.map((x) => x.tsb) },
    ], height: 220,
  });
  const used = Object.keys(SPORTS).filter((k) => db.weekly.some((w) => w[k] > 0));
  stackedBars($("#c-vol"), { labels: db.weekly.map((w) => w.week), series: used.map((k) => ({ name: SPORTS[k], color: COLORS[k], values: db.weekly.map((w) => w[k]) })) });
  const maxLoad = Math.max(1, ...db.calendar.map((c) => c.load));
  const ramp = ["#104281", "#1c5cab", "#2a78d6", "#5598e7", "#86b6ef"];
  heatmap($("#c-heat"), db.calendar, {
    colorFor: (c) => (c.load ? ramp[Math.min(4, Math.floor((c.load / maxLoad) * 4.999))] : "var(--surface-2)"),
    labelFor: (c) => `<b>${longDate(c.date)}</b><div>Charge <span>${c.load}</span></div>${c.sports.map((s) => `<div><i style="background:${COLORS[s]}"></i>${SPORTS[s]}</div>`).join("")}`,
  });
  const wp = p.weight.points.slice(-60);
  lineChart($("#c-weight"), {
    labels: wp.map((x) => x.date), decimals: 1, unit: " kg",
    series: [{ name: "Moyenne 7 jours", color: COLORS.run, values: wp.map((x) => x.avg7) }, { name: "Pesée", color: COLORS.other, values: wp.map((x) => x.weight), dots: true, dash: true }],
    ref: p.weight.status?.target ? { value: p.weight.status.target, label: "cible" } : null,
  });
  if (h.hrvHistory?.length) lineChart($("#c-hrv"), { labels: h.hrvHistory.map((x) => x.date), unit: " ms", series: [{ name: "VFC", color: COLORS.swim, values: h.hrvHistory.map((x) => x.value), dots: true }], band: h.hrvHistory.map((x) => ({ low: x.low, high: x.high })) });
  if (h.sleepHistory?.length) lineChart($("#c-sleep"), { labels: h.sleepHistory.map((x) => x.date), series: [{ name: "Score", color: COLORS.run, values: h.sleepHistory.map((x) => x.score), dots: true }] });
  if (h.rhrHistory?.length) { const rr = [...h.rhrHistory].reverse(); lineChart($("#c-rhr"), { labels: rr.map((x) => x.date), unit: " bpm", series: [{ name: "FC repos", color: COLORS.bike, values: rr.map((x) => x.bpm), dots: true }] }); }
}

function weightLine(s) {
  if (!s) return `<p class="muted">Saisis ton poids dans « Mon point complet » et fixe un poids visé dans ton profil pour suivre ta trajectoire.</p>`;
  const onTrack = s.ratePerWeek != null && s.neededPerWeek != null && s.ratePerWeek <= s.neededPerWeek;
  return `<p>${nf(s.current, 1)} kg en moyenne, encore ${nf(s.toGo, 1)} kg pour atteindre ${nf(s.target, 1)} kg${s.deadline ? ` d'ici le ${longDate(s.deadline)}` : ""}.
  ${s.neededPerWeek != null ? `Rythme nécessaire : ${nf(s.neededPerWeek, 2)} kg par semaine.` : ""}
  ${s.ratePerWeek != null ? ` Rythme actuel : ${nf(s.ratePerWeek, 2)} kg par semaine, ${onTrack ? "tu es dans les clous." : "un peu en retard sur le plan."}` : ""}</p>`;
}
function recentList(list) {
  if (!list.length) return `<p class="empty">Aucune séance sur les 14 derniers jours.</p>`;
  return `<ul class="acts">${list.map((a) => `<li><span class="dot" style="background:${COLORS[a.category]}"></span>
    <span>${esc(a.name || SPORTS[a.category])}<br><span class="meta">${longDate(a.date)} · ${a.durationMin} min${a.distanceKm ? ` · ${nf(a.distanceKm, 1)} km` : ""}${a.avgHr ? ` · ${a.avgHr} bpm` : ""} · charge ${a.load}</span></span>
    <span>${a.url ? `<a href="${a.url}" target="_blank" rel="noopener">Voir sur Strava</a>` : `<span class="meta">COROS</span>`}</span></li>`).join("")}</ul>`;
}

// ---------- Objectif ----------
async function renderGoal() {
  const g = me.profile.goal || {};
  app.innerHTML = `<p class="loading">…</p>`;
  let d; try { d = await loadPoint(); } catch (e) { app.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  if (view !== "goal") return; // l'utilisateur a changé d'onglet entre-temps
  const ph = d.point.phase;
  const phases = [["foncier", "Foncier", "#104281"], ["developpement", "Développement", "#1c5cab"], ["specifique", "Spécifique", "#2a78d6"], ["affutage", "Affûtage", "#5598e7"], ["course", "Objectif", "#86b6ef"]];
  const advice = {
    foncier: "Volume en endurance fondamentale, technique de nage, renfo 2 fois par semaine. 80 % du temps en Z1-Z2.",
    developpement: "On monte le volume par paliers (3 semaines de charge, 1 de récup) et on ajoute du seuil.",
    specifique: "Séances à l'allure objectif, enchaînements, sorties longues avec la nutrition de course.",
    affutage: "Volume en baisse de 30 à 50 %, on garde l'intensité courte. Sommeil et alimentation au carré.",
    course: "Semaine de l'objectif : rien de nouveau, rappels d'allure courts, repos et glucides les 2 derniers jours.",
    post: "Récupération active 1 à 2 semaines, puis on fixe le prochain objectif.",
    continu: "Pas de date fixée : on alterne 3 semaines de progression et 1 semaine plus légère.",
  };
  app.innerHTML = `
  <h1>${esc(g.name || GOALS[g.type])}</h1>
  <div class="card">
    ${ph.daysLeft != null ? `<div class="kpis" style="margin:0"><div class="kpi"><span>Jours restants</span><b>${Math.max(0, ph.daysLeft)}</b></div><div class="kpi"><span>Semaines</span><b>${Math.max(0, ph.weeksLeft)}</b></div><div class="kpi"><span>Phase</span><b style="font-size:16px">${esc(ph.label)}</b></div><div class="kpi"><span>Date</span><b style="font-size:16px">${new Date(g.date + "T12:00:00").toLocaleDateString("fr-FR")}</b></div></div>` : `<p class="sub">Pas de date fixée. Ajoute-en une dans ton profil pour avoir le compte à rebours et les phases.</p>`}
    ${ph.daysLeft != null ? `<div class="timeline">${phases.map(([k, , c]) => `<i style="flex:${{ foncier: 3, developpement: 3, specifique: 2, affutage: 1, course: 0.4 }[k]};background:${c};opacity:${k === ph.key ? 1 : 0.35}"></i>`).join("")}</div>
    <div class="row muted" style="justify-content:space-between">${phases.map(([k, l]) => `<span style="${k === ph.key ? "color:var(--text);font-weight:600" : ""}">${l}</span>`).join("")}</div>` : ""}
  </div>
  <div class="card"><h2>Ce qui compte en ce moment</h2><p>${esc(advice[ph.key])}</p></div>
  <div class="card"><h2>Poids</h2>${weightLine(d.point.weight.status)}</div>
  <button id="edit" style="width:100%">Modifier mon objectif</button>`;
  $("#edit").onclick = () => renderProfile(false);
}

// ---------- Administration ----------
async function renderAdmin() {
  subview();
  let a;
  try { a = await api("/admin"); } catch (e) { return toast(e.message); }
  if (!a.isAdmin) return toast("Réservé à l'administrateur");
  app.innerHTML = `<h1>Administration</h1>
  <div class="card"><h2>Activer Strava</h2>
    ${a.fromEnv.strava ? `<p class="ok">Strava est réglé dans Netlify.</p>` : `
    <ol class="howto">
      <li>Sur ordinateur, va sur <b>strava.com/settings/api</b> (connecté à ton compte Strava).</li>
      <li>Remplis : Application Name <b>Le Finisher</b>, Category <b>Training</b>, Website <b>https://${esc(a.callbackDomain)}</b>.</li>
      <li>Authorization Callback Domain : <b>${esc(a.callbackDomain)}</b> (sans https, sans /).</li>
      <li>Ajoute une icône (n'importe quelle image), accepte les conditions, valide.</li>
      <li>Copie ici le <b>Client ID</b> et le <b>Client Secret</b> affichés par Strava.</li>
    </ol>
    <label for="sid">Client ID</label><input id="sid" inputmode="numeric" value="${esc(a.stravaId || "")}">
    <label for="ssec">Client Secret</label><input id="ssec" type="password" placeholder="${a.hasStravaSecret ? "Déjà enregistré (laisser vide pour garder)" : ""}">
    <p class="muted small">Au départ, Strava n'autorise qu'un seul athlète (toi). Pour tes potes, passe à 10 dans le tableau de bord API Strava (abonnement Strava requis).</p>`}</div>
  <div class="card"><h2>Code d'invitation</h2>
    ${a.fromEnv.invite ? `<p class="ok">Réglé dans Netlify.</p>` : `<p class="muted">Demandé à la création d'un espace. Laisse vide pour un accès libre.</p><input id="inv" value="${esc(a.invite || "")}" placeholder="Un mot que tes potes ne devineront pas seuls">`}</div>
  <div class="card"><h2>Raccourci iPhone tout prêt</h2><p class="muted">Construis le raccourci Apple Santé une fois sur ton iPhone (étapes dans Réglages, Apple Santé), sans laisser ton adresse personnelle dedans, puis Partager → Copier le lien iCloud. Colle-le ici : tes potes n'auront plus qu'à l'ajouter.</p><input id="short" inputmode="url" value="${esc(a.shortcut || "")}" placeholder="https://www.icloud.com/shortcuts/…"></div>
  <div class="split"><button id="backSettings">Retour</button><button class="primary" id="saveAdmin">Enregistrer</button></div>`;
  $("#backSettings").onclick = () => go("settings");
  $("#saveAdmin").onclick = async () => {
    try {
      await api("/admin", { method: "POST", body: { stravaId: $("#sid")?.value, stravaSecret: $("#ssec")?.value, invite: $("#inv") ? $("#inv").value : undefined, shortcut: $("#short").value } });
      me = await api("/me"); toast("Réglages enregistrés"); go("settings");
    } catch (e) { toast(e.message); }
  };
}

// ---------- Apple Santé / Android ----------
async function renderPhone(tab) {
  subview();
  app.innerHTML = `<p class="loading">…</p>`;
  let info;
  try { info = await api("/phone"); } catch (e) { app.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  const isAndroid = tab ? tab === "android" : /android/i.test(navigator.userAgent);
  app.innerHTML = `
  <h1>Apple Santé et Android</h1>
  <p class="sub">Ni Apple ni Google ne laissent un site lire tes données santé directement. C'est donc ton téléphone qui les envoie, une fois par jour, vers ton adresse personnelle ci-dessous. Garmin, Apple Watch, Samsung, Withings, Polar… tout ce qui remonte dans Santé ou Health Connect en profite.</p>
  <div class="card"><h2>Ton adresse personnelle</h2>
    <p class="muted">Elle est secrète : ne la partage pas, c'est elle qui identifie ton compte.</p>
    <div class="code small-code" id="phoneUrl">${esc(info.url)}</div>
    <div class="split"><button id="copyUrl" class="primary">Copier l'adresse</button><button id="resetUrl">Changer d'adresse</button></div>
    <p class="muted">${info.lastSync ? `Dernière réception : ${new Date(info.lastSync).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })} · ${info.days} jours, ${info.workouts} séances` : "Rien reçu pour l'instant."}</p></div>
  <div class="seg"><button id="tabIos" class="${isAndroid ? "" : "on"}">iPhone</button><button id="tabAndroid" class="${isAndroid ? "on" : ""}">Android</button></div>
  ${isAndroid ? `
  <div class="card"><h2>Android : Health Connect</h2><ol class="howto">
    <li>Vérifie que ta montre ou ton appli (Garmin Connect, Samsung Health, Fitbit, Google Fit…) envoie bien ses données dans <b>Health Connect</b> (dans ses réglages, cherche « Health Connect »).</li>
    <li>Installe l'appli gratuite et open source <b>HC Webhook</b> depuis le Play Store (com.hcwebhook.app).</li>
    <li>Dans HC Webhook, ouvre « Data types » et coche : Sommeil, Variabilité de la fréquence cardiaque, Fréquence cardiaque au repos, Poids, Pas, Exercice. Accepte les autorisations Health Connect.</li>
    <li>Dans « Webhooks », ajoute une adresse et colle ton adresse personnelle. Format : JSON.</li>
    <li>Règle la synchro programmée, par exemple toutes les heures ou à 7 h chaque matin.</li>
    <li>Appuie sur « Sync now » une première fois, puis reviens ici : la date de dernière réception doit s'afficher.</li>
  </ol></div>` : `
  ${info.shortcut ? `<div class="card"><h2>iPhone : le raccourci tout prêt</h2><ol class="howto">
      <li>Copie ton adresse personnelle juste au-dessus.</li>
      <li>Ajoute le raccourci, et colle ton adresse à l'endroit prévu (action « Obtenir le contenu de l'URL »).</li>
      <li>Lance-le une fois et accepte l'accès à Santé.</li>
      <li>Pour qu'il parte tout seul : Raccourcis, Automatisation, +, Heure de la journée, 7 h 30, puis choisis ce raccourci.</li></ol>
      <a class="btn primary big" style="width:100%" href="${esc(info.shortcut)}" target="_blank" rel="noopener">Ajouter le raccourci</a></div>` : ""}
  <details class="card" ${info.shortcut ? "" : "open"}><summary><b>${info.shortcut ? "Le construire moi-même" : "iPhone : un raccourci gratuit"}</b></summary>
    <p class="muted">On utilise l'app Raccourcis d'Apple, déjà installée. Compte 5 minutes la première fois. Les noms des actions peuvent varier un peu selon ta version d'iOS.</p>
    <ol class="howto">
      <li>Ouvre <b>Raccourcis</b>, onglet <b>Automatisation</b>, puis <b>+</b> et <b>Heure de la journée</b>. Choisis 7 h 30, tous les jours, et « Exécuter immédiatement ».</li>
      <li>Ajoute l'action <b>Rechercher des échantillons de santé</b> : type « Variabilité de la fréquence cardiaque », date de début « dans les 12 dernières heures ». Ajoute ensuite <b>Calculer des statistiques</b> → Moyenne.</li>
      <li>Ajoute de la même façon <b>Fréquence cardiaque au repos</b> (dernières 24 h, limite 1, tri du plus récent), et <b>Poids</b> (dernières 24 h, limite 1).</li>
      <li>Pour le sommeil : <b>Rechercher des échantillons de santé</b> type « Analyse du sommeil », valeur « Endormi », dernières 12 h. Puis <b>Obtenir les détails des échantillons</b> → Durée, et <b>Calculer des statistiques</b> → Somme (en minutes).</li>
      <li>Termine par <b>Obtenir le contenu de l'URL</b> : colle ton adresse, méthode <b>POST</b>, corps de requête <b>JSON</b> avec ces champs : <code>hrv</code>, <code>restingHr</code>, <code>weight</code>, <code>sleepMinutes</code> (chacun relié au résultat correspondant).</li>
      <li>Lance le raccourci une fois à la main et reviens ici : la date de dernière réception doit s'afficher.</li>
    </ol>
    <p class="muted">Tu préfères une appli toute faite ? « Health Webhook » sur l'App Store (payante, du même auteur que l'appli Android) devrait marcher avec la même adresse, mais je ne l'ai pas encore testée.</p></details>`}
  <div class="card"><h2>Ce qui est utilisé</h2><p class="muted">VFC de la nuit, sommeil, FC de repos et poids alimentent ta note du matin et tes courbes. Les séances du téléphone s'ajoutent à ta charge, sans doublon avec Strava ou COROS. Si tu as aussi COROS, ce sont les chiffres COROS qui passent en premier.</p>
    ${info.lastSync ? `<button class="danger" id="phoneOff">Arrêter et effacer les données du téléphone</button>` : ""}</div>
  <button id="backSettings" style="width:100%">Retour aux réglages</button>`;
  $("#copyUrl").onclick = () => navigator.clipboard?.writeText(info.url).then(() => toast("Adresse copiée"));
  $("#resetUrl").onclick = async () => { if (!confirm("L'ancienne adresse ne marchera plus. Continuer ?")) return; await api("/phone?reset=1"); renderPhone(tab); };
  $("#tabIos").onclick = () => renderPhone("ios");
  $("#tabAndroid").onclick = () => renderPhone("android");
  $("#phoneOff")?.addEventListener("click", async () => { me = await api("/phone/disconnect", { method: "POST" }); data = null; renderSettings(); });
  $("#backSettings").onclick = () => go("settings");
}

// ---------- Réglages ----------
async function renderSettings() {
  if (!demo) { try { me = await api("/me"); } catch { /* on garde l'état connu */ } }
  app.innerHTML = `
  <h1>Réglages</h1>
  <div class="card"><h2>Mes applis</h2>
    <div class="conn"><div><b>Strava</b><br><span class="muted">${me.strava.connected ? `<span class="ok">Connecté</span>${me.strava.firstname ? " · " + esc(me.strava.firstname) : ""}` : "Activités, durées, fréquence cardiaque"}</span></div>
      ${me.strava.connected ? `<button id="stravaOff">Déconnecter</button>` : me.stravaAvailable ? `<a class="btn strava" href="/api/strava/connect">Se connecter avec Strava</a>` : me.isAdmin ? `<button id="toAdmin">Activer Strava</button>` : `<span class="muted">Pas encore activé</span>`}</div>
    <div class="conn"><div><b>COROS</b><br><span class="muted">${me.coros.connected ? `<span class="ok">Connecté</span> · région ${esc(me.coros.region.toUpperCase())}` : "Activités, VFC, sommeil, récupération"}</span></div>
      ${me.coros.connected ? `<button id="corosOff">Déconnecter</button>` : `<div class="row"><select id="region" style="width:auto"><option value="eu">Europe</option><option value="us">États-Unis</option><option value="cn">Chine</option></select><button class="primary" id="corosOn">Connecter</button></div>`}</div>
    <div class="conn"><div><b>Apple Santé / Android</b><br><span class="muted">${me.phone.connected ? `<span class="ok">Reçu</span> · dernière synchro ${new Date(me.phone.lastSync).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}` : "Sommeil, VFC, FC repos, poids, séances du téléphone"}</span></div>
      <button id="phoneCfg">${me.phone.connected ? "Gérer" : "Configurer"}</button></div>
    <div class="conn"><div><b>Garmin</b><br><span class="muted">Garmin a mis en pause l'accès des applis tierces. En attendant : synchro Garmin → Strava pour les séances, et Garmin → Apple Santé ou Health Connect pour le reste.</span></div><span class="muted">Via Strava / téléphone</span></div>
    <p class="muted">Chacun connecte ses propres comptes. Tes données ne sont visibles que par toi. Si ta montre COROS est déjà synchronisée avec Strava, les doublons sont fusionnés automatiquement.</p>
  </div>
  <div class="card"><h2>Profil et objectif</h2><p class="sub">${esc(me.profile.name)} · ${esc(GOALS[me.profile.goal?.type] || "")} · ${me.profile.sports.map((s) => SPORTS[s]).join(", ")}</p><button id="editProfile">Modifier</button></div>
  <div class="card"><h2>Code de secours</h2><p class="muted">Pour retrouver ton espace sur un autre appareil ou si tu changes de téléphone. Un nouveau code remplace l'ancien.</p><button id="newCode">Créer mon code</button><div id="codeOut"></div></div>
  <div class="card"><h2>Mes données</h2>
    <div class="row"><a class="btn" href="/api/export">Exporter (JSON)</a><button id="logout">Me déconnecter</button><button class="danger" id="del">Supprimer mon compte</button></div>
    <p class="muted">Les activités Strava ne sont jamais stockées : elles sont lues à chaque ouverture. On garde seulement ton profil, tes saisies et des jetons de connexion chiffrés.</p></div>
  <div class="card"><h2>Installer l'appli</h2><p class="muted">${isStandalone() ? "C'est fait, tu utilises déjà l'appli installée." : "Ajoute Le Finisher sur ton écran d'accueil, comme une vraie appli."}</p>${isStandalone() ? "" : `<button id="installNow" class="primary">Installer</button>`}</div>
  ${me.isAdmin || me.adminClaimable ? `<div class="card"><h2>Administration</h2><p class="muted">${me.isAdmin ? "Tu gères les réglages du site : Strava, code d'invitation." : "Personne n'administre encore le site. Si c'est ton appli, prends la main pour régler Strava et le code d'invitation."}</p><button id="adminBtn">${me.isAdmin ? "Ouvrir" : "Devenir administrateur"}</button></div>` : ""}`;
  $("#editProfile").onclick = () => renderProfile(false);
  $("#phoneCfg").onclick = () => renderPhone();
  $("#installNow")?.addEventListener("click", installSheet);
  $("#toAdmin")?.addEventListener("click", () => renderAdmin());
  $("#adminBtn")?.addEventListener("click", async () => {
    if (!me.isAdmin) { try { await api("/admin/claim", { method: "POST" }); me = await api("/me"); } catch (e) { return toast(e.message); } }
    renderAdmin();
  });
  if (demo) for (const a of app.querySelectorAll("a.btn")) a.onclick = (e) => { e.preventDefault(); toast("En démo, rien à connecter : crée ton espace pour de vrai !"); };
  $("#corosOn")?.addEventListener("click", () => (location.href = `/api/coros/connect?region=${$("#region").value}`));
  $("#stravaOff")?.addEventListener("click", async () => { me = await api("/strava/disconnect", { method: "POST" }); data = null; renderSettings(); });
  $("#corosOff")?.addEventListener("click", async () => { me = await api("/coros/disconnect", { method: "POST" }); data = null; renderSettings(); });
  $("#newCode").onclick = async () => { const r = await api("/recovery-code", { method: "POST" }); $("#codeOut").innerHTML = `<div class="code">${esc(r.recoveryCode)}</div>`; };
  $("#logout").onclick = async () => { await api("/logout", { method: "POST" }); location.reload(); };
  $("#del").onclick = async () => {
    if (!confirm("Supprimer définitivement ton compte et tes saisies ?")) return;
    await api("/account", { method: "DELETE" }); location.reload();
  };
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});

// ---------- Installation sur le téléphone ----------
let installEvt = null;
const UA = navigator.userAgent;
const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = () => /android/i.test(UA);
const inAppBrowser = () => /Instagram|FBAN|FBAV|Messenger|WhatsApp|Line\/|Snapchat|TikTok|musical_ly/i.test(UA);
// Safari 26 a rangé Partager derrière ⋯. Le numéro d'iOS est figé dans l'identifiant, celui de Safari non.
const safariVersion = () => Number((UA.match(/Version\/(\d+)/) || [])[1]) || 0;

function setManifest(href) {
  let l = $("link[rel=manifest]", document.head);
  if (!href) return l?.remove();
  if (!l) { l = document.createElement("link"); l.rel = "manifest"; document.head.appendChild(l); }
  l.href = href;
}
// Sur iPhone, pas de manifeste avant l'écran d'installation : il doit porter l'adresse personnelle.
if (!isIOS()) setManifest("/manifest.webmanifest");

window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; if ($("#sheet")) installSheet(); else showInstall(); });
window.addEventListener("appinstalled", () => { installEvt = null; $("#installBar")?.remove(); closeSheet(); toast("Appli installée"); });

const canInstall = () => !isStandalone() && !demo && (installEvt || isIOS() || isAndroid());
function offerInstall() { if (canInstall()) installSheet(); }
// Le bandeau ne sort qu'une fois l'espace créé : installer avant ne sert à rien. Exception :
// le navigateur d'Instagram, dont il faut sortir dès le début.
function showInstall() {
  if (!canInstall() || $("#installBar") || $("#sheet")) return;
  if (!me?.onboarded && !inAppBrowser()) return;
  try { if (localStorage.getItem("installLater") > Date.now()) return; } catch { /* stockage indisponible */ }
  const bar = document.createElement("div");
  bar.id = "installBar";
  bar.className = "installbar";
  bar.innerHTML = `<div><b>${inAppBrowser() ? "Ouvre dans ton navigateur" : "Mets Le Finisher sur ton écran"}</b><small>${inAppBrowser() ? "Ici, l'appli ne peut pas s'installer" : "Dix secondes, et tu restes connecté"}</small></div><button class="primary" id="ibGo">${inAppBrowser() ? "Comment" : "Installer"}</button><button class="ib-x" id="ibX" aria-label="Plus tard">✕</button>`;
  document.body.appendChild(bar);
  $("#ibX").onclick = () => { bar.remove(); try { localStorage.setItem("installLater", Date.now() + 3 * 86400000); } catch { /* */ } };
  $("#ibGo").onclick = () => installSheet();
}
function closeSheet() {
  if (!$("#sheet")) return;
  $("#sheet").remove();
  if (isIOS()) { setManifest(null); history.replaceState(null, "", "/"); }
}
const SHARE = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M7 10H5v11h14V10h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PLUS = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM12 8v8M8 12h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const key = (ic, t) => `<span class="key">${ic} ${t}</span>`;
async function installSheet() {
  $("#installBar")?.remove();
  $("#sheet")?.remove();
  const el = document.createElement("div");
  el.id = "sheet";
  el.className = "sheet";
  document.body.appendChild(el);
  const paint = (title, inner, arrow = "") => {
    el.innerHTML = `<div class="box" role="dialog" aria-label="${title}"><button class="ib-x" id="sheetX" aria-label="Fermer">✕</button><h2>${title}</h2>${inner}</div>${arrow ? `<div class="arrow ${arrow}" aria-hidden="true">↓</div>` : ""}`;
    $("#sheetX").onclick = closeSheet;
  };
  const link = location.origin + (invite ? `/?i=${encodeURIComponent(invite)}` : "/");
  if (inAppBrowser()) {
    if (isAndroid()) {
      const u = new URL(link);
      return paint("Ouvre dans Chrome", `<p class="sub">Le navigateur d'Instagram bloque l'installation.</p><a class="btn primary big" style="width:100%" href="intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;end">Ouvrir dans Chrome</a>`);
    }
    paint("Ouvre dans Safari", `<p class="sub">Le navigateur d'Instagram bloque l'installation.</p><ol class="taps"><li>Touche ${key("•••", "")} en haut à droite</li><li>Choisis ${key("", "Ouvrir dans le navigateur")}</li></ol><p class="muted small">Tu ne le trouves pas ? Copie le lien et colle-le dans Safari.</p><button id="copyLink" style="width:100%">Copier le lien</button>`);
    $("#copyLink").onclick = () => navigator.clipboard?.writeText(link).then(() => toast("Lien copié"));
    return;
  }
  if (installEvt) {
    paint("Mets Le Finisher sur ton écran", `<p class="sub">Une icône comme une vraie appli, et tu restes connecté.</p><button class="primary big" id="doInstall" style="width:100%">Installer</button>`);
    $("#doInstall").onclick = async () => { const ev = installEvt; installEvt = null; ev.prompt(); await ev.userChoice; closeSheet(); };
    return;
  }
  if (!isIOS()) return paint("Mets Le Finisher sur ton écran", `<ol class="taps"><li>Touche le menu ${key("⋮", "")} en haut à droite</li><li>Choisis ${key("", "Installer l'application")} ou ${key("", "Ajouter à l'écran d'accueil")}</li></ol>`);

  // iPhone : on prépare l'adresse de l'icône avant de montrer les gestes.
  const q = new URLSearchParams();
  if (me) {
    paint("Mets Le Finisher sur ton écran", `<p class="loading">Je prépare ton icône…</p>`);
    try { q.set("k", (await api("/install-token", { method: "POST" })).k); } catch (e) { closeSheet(); return toast(e.message); }
    if (!el.isConnected) return;
  } else if (invite) q.set("i", invite);
  const qs = q.toString() ? "?" + q : "";
  setManifest("/api/manifest" + qs);
  history.replaceState(null, "", "/" + qs);
  const chrome = /CriOS|EdgiOS|FxiOS/i.test(UA);
  const modern = !chrome && safariVersion() >= 26;
  const first = chrome ? `<li>Touche ${key(SHARE, "")} à côté de l'adresse</li>`
    : modern ? `<li>Touche ${key("•••", "")} à côté de l'adresse, puis ${key(SHARE, "Partager")}</li>`
    : `<li>Touche ${key(SHARE, "")} dans la barre de Safari</li>`;
  paint("Mets Le Finisher sur ton écran", `<ol class="taps">${first}<li>Descends dans la liste et choisis ${key(PLUS, "Sur l'écran d'accueil")}</li><li>Touche ${key("", "Ajouter")}</li></ol>
    <p class="muted small">${me ? "Garde cette fenêtre ouverte pendant les trois gestes. Ensuite, ouvre l'icône : tu seras déjà connecté." : "Garde cette fenêtre ouverte pendant les trois gestes."}</p>`, chrome ? "" : modern ? "right" : "center");
}
setTimeout(showInstall, 2500);
boot();
