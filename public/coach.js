// Le fil du coach : il demande, tu réponds, et ce que tu lui dis se range dans Ravito.
import { figure, PAR_DEFAUT } from "/coureur.js";
import { calm, wait } from "/game.js";
import * as ravito from "/ravito.js";
const $ = (s, r = document) => r.querySelector(s);
let D, S = null, vus = new Set();
export const init = (d) => { D = d; };
const e = (t) => D.esc(t);
export const visage = () => `<svg class="visage" viewBox="-9 -60 21 21" aria-hidden="true">${figure(0.4, "pose", { ...PAR_DEFAUT, coiffe: "casquette", barbe: true, cheveux: 3, peau: 1, veste: "#19b39b", froid: true })}</svg>`;
const heure = (t) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", " h ");
const enAttente = (m) => m?.de === "coach" && m.choix?.length;

// Sur la carte : le coach, et sa question si elle attend une réponse.
export async function bulle(b) {
  if (!b) return; b.innerHTML = visage(); b.onclick = () => D.go("coach");
  try { S = await D.api("/coach/fil"); } catch { return; }
  const m = S.msgs.at(-1); if (!b.isConnected || !enAttente(m) || Date.now() - m.t > 6 * 36e5) return;
  b.innerHTML = `<span>${e(m.txt)}</span>${visage()}`; b.classList.add("parle");
}
export async function render() {
  D.app.innerHTML = `<section class="fil"><header>${visage()}<div><h1>Le coach</h1><p id="etat">Il arrive</p></div><button id="regl">Réglages</button></header><div class="msgs" id="msgs" aria-live="polite"></div><form id="dire"><input id="txt" maxlength="400" autocomplete="off" placeholder="Raconte-moi" aria-label="Ton message"><button class="cta">Envoyer</button></form></section>`;
  try { await D.load(); S = await D.api("/coach/fil"); } catch (x) { $("#etat").textContent = x.message; return; }
  if (!D.is("coach")) return;
  vus = new Set(S.msgs.slice(0, -1).map((m) => m.id)); navigator.clearAppBadge?.().catch(() => {});
  $("#regl").onclick = reglages; $("#dire").onsubmit = (ev) => { ev.preventDefault(); const t = $("#txt").value.trim(); if (!t) return; $("#txt").value = ""; envoie({ texte: t }, t); };
  await dessine();
}
async function dessine() {
  const box = $("#msgs"); if (!box) return;
  $("#etat").textContent = S.actif ? "Il passe te voir dans la journée" : "Notifications coupées";
  const L = S.msgs, neuf = L.filter((m) => !vus.has(m.id)), html = (m) => `<div class="msg ${m.de === "moi" ? "mien" : "coach"}" data-m="${m.id}"><p>${e(m.txt)}</p><small>${heure(m.t)}</small></div>`;
  let jour = ""; const old = L.filter((m) => vus.has(m.id)); box.innerHTML = (S.actif ? "" : `<div class="activer"><b>Tu veux qu'il te relance dans la journée ?</b><p>Il te demande ce que t'as mangé, si t'as bougé, et il garde un œil sur ta soirée.</p><button class="cta" id="on">Activer les notifications</button></div>`) + (L.length ? "" : `<p class="sub">Dis-lui ce que t'as mangé, ou comment se passe ta journée.</p>`) + old.map((m) => { const j = new Date(m.t).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }), t = j !== jour ? `<p class="date-fil">${j}</p>` : ""; jour = j; return t + html(m); }).join("");
  $("#on")?.addEventListener("click", activer); bas();
  for (const m of neuf) {
    if (m.de === "coach" && !calm) { box.insertAdjacentHTML("beforeend", `<div class="msg coach ecrit"><p><i></i><i></i><i></i></p></div>`); bas(); await wait(Math.min(1500, 450 + m.txt.length * 9)); $(".ecrit", box)?.remove(); if (!box.isConnected) return; }
    box.insertAdjacentHTML("beforeend", html(m)); box.lastElementChild.classList.add("arrive"); vus.add(m.id); bas();
  }
  const der = L.at(-1); if (!enAttente(der)) return;
  box.insertAdjacentHTML("beforeend", `<div class="reps">${der.choix.map(([id, t], i) => id === "photo" ? `<label style="--i:${i}" for="camc">${e(t)}</label>` : `<button style="--i:${i}" data-c="${id}">${e(t)}</button>`).join("")}</div><input type="file" id="camc" accept="image/*" class="cache">`); bas();
  $("#camc").onchange = () => { const f = $("#camc").files[0]; if (f && plan()) ravito.photo(f); };
  box.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => choisir(der, b.dataset.c, b.textContent)));
}
const bas = () => scrollTo({ top: document.body.scrollHeight, behavior: calm ? "auto" : "smooth" });
const plan = () => { if (D.data()?.food?.setup) return true; D.toast("Règle d'abord ton plan dans Ravito"); D.go("ravito"); return false; };
function choisir(m, id, t) {
  if (id === "depart") return D.go("today"); if (id === "descente") return D.go("game"); if (["peser", "ravito", "clore"].includes(id)) return D.go("ravito");
  if (id === "dire") { $(".reps")?.remove(); $("#txt").focus(); return; }
  if (id === "main") return plan() && ravito.chercher();
  envoie({ choix: id, msg: m.id }, t);
}
async function envoie(corps, t) {
  $(".reps")?.remove(); const box = $("#msgs"); box.insertAdjacentHTML("beforeend", `<div class="msg mien arrive prov"><p>${e(t)}</p></div>${corps.texte ? `<div class="msg coach ecrit"><p><i></i><i></i><i></i></p></div>` : ""}`); bas();
  const ctx = D.data()?.food?.setup ? ravito.ctx() : null;
  try { S = await D.api("/coach/fil", { method: "POST", body: { ...corps, ctx } }); } catch (x) { $(".prov")?.remove(); $(".ecrit")?.remove(); if (corps.texte) $("#txt").value = t; return D.toast(x.message); }
  const mien = S.msgs.findLast((m) => m.de === "moi"); if (mien) vus.add(mien.id);
  if (S.fait === "session") D.fresh().catch(() => {});
  $(".ecrit")?.remove(); if (!D.is("coach")) return; await dessine();
  if (S.items && plan()) { await wait(500); if (D.is("coach")) ravito.verifier(S.items, { titre: "J'ai noté ça", confiance: "moyenne" }); }
}
// Un repas vient d'être rangé depuis le fil : le coach fait le point.
export async function repasNote() { try { S = await D.api("/coach/fil", { method: "POST", body: { repas: true, ctx: ravito.ctx() } }); } catch { return; } if (D.is("coach")) dessine(); }

// ---------- Notifications ----------
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent), installee = () => navigator.standalone || matchMedia("(display-mode: standalone)").matches;
async function activer(ev) {
  const b = ev?.currentTarget; if (D.demo()) return D.toast("En démo, pas de notification : ça marche sur ton espace");
  if (!("PushManager" in window) || !("Notification" in window)) return D.toast(iphone() && !installee() ? "Sur iPhone, installe d'abord l'appli sur l'écran d'accueil, puis rouvre-la depuis l'icône" : "Ce navigateur ne gère pas les notifications");
  if (b) b.disabled = true;
  try {
    if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications refusées. Tu peux les autoriser dans les réglages du téléphone.");
    const reg = await navigator.serviceWorker.ready, brut = atob(S.cle.replace(/-/g, "+").replace(/_/g, "/")), cle = Uint8Array.from(brut, (c) => c.charCodeAt(0));
    const abo = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle }));
    const r = await D.api("/coach/regl", { method: "POST", body: { abo: abo.toJSON(), essai: true } }); S.actif = r.actif; S.regl = r.regl;
    D.toast(r.recus ? "C'est activé, regarde ton écran" : "Activé, mais l'essai n'est pas parti. Réessaie dans un moment."); if (D.is("coach")) dessine();
  } catch (x) { D.toast(x.message); if (b) b.disabled = false; }
}
function reglages() {
  const R = S.regl; D.overlay(`<div class="head"><div class="prog"><button id="x" aria-label="Fermer">×</button></div><h1>Ses passages</h1><p>Il ne te redemande jamais ce que tu as déjà noté.</p></div>
    <div class="corps">${Object.entries(S.creneaux).map(([k, [nom]]) => `<div class="passage"><label class="coche"><input type="checkbox" data-on="${k}" ${R[k].on ? "checked" : ""}><b>${nom}</b></label><input type="time" data-h="${k}" value="${R[k].h}" aria-label="Heure, ${nom}"></div>`).join("")}
    <p class="muted">${S.ia ? "Ce que tu écris au coach, le fil récent et tes repas du jour sont lus par Claude pour te répondre. Ni ton poids, ni tes séances." : "Le coach te répond avec les règles de l'appli."} Les notifications passent toutes les quinze minutes, à l'heure près il peut y avoir un petit décalage.</p>${S.actif ? `<button class="large" id="essai">Envoyer un essai</button><button class="large" id="couper">Couper les notifications</button>` : `<button class="large" id="on2">Activer les notifications</button>`}</div><div class="foot"><button class="cta" id="ok">Enregistrer</button></div>`);
  $("#x").onclick = D.shut; $("#on2")?.addEventListener("click", activer);
  const post = async (body, dit) => { try { const r = await D.api("/coach/regl", { method: "POST", body }); S.regl = r.regl; S.actif = r.actif; D.toast(typeof dit === "function" ? dit(r) : dit); return true; } catch (x) { D.toast(x.message); } };
  $("#essai")?.addEventListener("click", () => post({ essai: true }, (r) => (r.recus ? "Essai envoyé" : "L'essai n'est pas parti")));
  $("#couper")?.addEventListener("click", async () => { if (await post({ retire: true }, "Notifications coupées")) { try { (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); } catch { /* déjà retiré */ } D.shut(); dessine(); } });
  $("#ok").onclick = async () => { const regl = {}; document.querySelectorAll("#play [data-on]").forEach((c) => (regl[c.dataset.on] = { on: c.checked, h: $(`#play [data-h="${c.dataset.on}"]`).value })); if (await post({ regl }, "Enregistré")) { D.shut(); dessine(); } };
}
