// Le jeu : parcours, départ du matin, descente, atelier, forme et écussons.
// app.js fournit les données (deps) ; ici on ne fait que dessiner et enregistrer les choix.
import { figure, enSvg, serreFile, eclaire, moment, PAR_DEFAUT, PEAUX, CHEVEUX, COIFFES } from "/coureur.js";
import { jouer } from "/course.js";
const $ = (s, r = document) => r.querySelector(s);
const all = (s, f) => document.querySelectorAll(s).forEach(f);
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
const FONT = `font-family="'Barlow Condensed',sans-serif" font-weight="700"`;
export const BIBS = { "#ff6a3d": "Orange", "#ffe2b8": "Sable", "#8fd0c0": "Menthe", "#c9a7e8": "Lilas" };
const LAMP = { vert: "#4cc38a", orange: "#f2a541", rouge: "#e8513f" };
const NIGHT = { vert: "#17694a", orange: "#8f560f", rouge: "#8a271c" };
let D; // { esc, api, toast, app, me(), data(), load(), fresh(), demo(), go(), invite() }
export const init = (deps) => { D = deps; };
const color = () => D.me().profile?.color || "#ff6a3d";
const cut = (t) => { const [a, ...b] = String(t).split(" : "); return b.length ? [a, b.join(" : ")] : ["", a]; };
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------- Décor ----------
// Le décor suit la saison, et le temps change d'un jour à l'autre parmi ceux de la saison.
// Couleurs : [ciel haut, ciel milieu, horizon, soleil, crête 1, crête 2, crête 3, sol]
const SEASONS = {
  hiver: { sky: ["#86a9cc", "#c3d6e9", "#f7e7e6", "#ffffff", "#c5d0e4", "#93a1c4", "#7580aa", "#555d8c"], weather: ["neige", "brume", "neige"], snow: true },
  printemps: { sky: ["#7cc3d6", "#bfe3dc", "#fbf3d4", "#fffbe8", "#a7cfa0", "#6fab80", "#4c8570", "#365f58"], weather: ["soleil", "averse", "soleil"] },
  ete: { sky: ["#f08a5d", "#ffc48a", "#ffe2b8", "#fff4dc", "#d9786a", "#96495f", "#6f3a59", "#5b2f52"], weather: ["soleil", "soleil", "soleil"] },
  automne: { sky: ["#d98a5f", "#f0bd8a", "#f9e2bd", "#fff1d2", "#cf8450", "#9c543c", "#743f3f", "#532e3b"], weather: ["feuilles", "averse", "brume"] },
};
// Saisons météo : l'hiver commence le 1er décembre.
const season = (iso) => SEASONS[["hiver", "printemps", "ete", "automne"][Math.floor((Number(iso.slice(5, 7)) % 12) / 3)]];
const memo = { lis: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, mets: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* navigation privée */ } } };
const sac = () => Object.fromEntries((D.data()?.game.gear || []).filter((x) => x.on).map((x) => [x.id, true]));
const localIso = () => new Date().toLocaleDateString("fr-CA");
function weather(kind) {
  const n = { neige: 34, averse: 26, feuilles: 12 }[kind];
  if (kind === "brume") return `<div class="wx brume"><i style="top:38%"></i><i style="top:52%"></i></div>`;
  if (!n) return "";
  return `<div class="wx ${kind}">${Array.from({ length: n }, (_, i) => { const r = (k) => ((i * k) % 97) / 97; return `<i style="left:${(r(37) * 100).toFixed(0)}%;--s:${(0.5 + r(53) * 0.8).toFixed(2)};animation-duration:${((kind === "averse" ? 0.7 : 6) * (1 + r(29) * 0.7)).toFixed(1)}s;animation-delay:-${(r(71) * 10).toFixed(1)}s"></i>`; }).join("")}</div>`;
}
let H = 600, seed = 1, base = 400, rise = 180; // base : hauteur du chemin, toujours au-dessus du bloc du bas
const GAP = 118, PAD = 190;
let W = 4000;
const X = (i) => PAD + i * GAP;
const noise = (x, s) => Math.sin(x * 0.011 + s) * 22 + Math.sin(x * 0.027 + s * 2.3) * 11 + Math.sin(x * 0.071 + s * 5) * 4;
const Y = (x) => base - (x / W) ** 1.25 * rise + noise(x, seed) * 0.85;
const ridge = (w, f, step = 12) => { let d = `M0 ${H}`; for (let x = 0; x <= w + step; x += step) d += `L${x} ${f(x).toFixed(1)}`; return d + `L${w + step} ${H}z`; };
const peaks = (s, b, a) => (x) => {
  const k = x / 170 + s, i = Math.floor(k), t = k - i;
  const r = (n) => { const v = Math.sin(n * 91.7 + s) * 4375.5; return v - Math.floor(v); };
  return b - a * (r(i) + (r(i + 1) - r(i)) * t) - Math.abs(Math.sin(x * 0.09)) * 5;
};
const FEU = "#ff6a3d", nf = (n) => Number(n).toLocaleString("fr-FR");
function sky(p, id, nuit) {
  const astres = nuit ? Array.from({ length: 60 }, (_, i) => `<circle class="${i % 4 ? "" : "scint"}" style="animation-delay:-${i % 7}s" cx="${(Math.abs(Math.sin(i * 12.99) * 43758.5) % 1 * 460).toFixed(0)}" cy="${(Math.abs(Math.sin(i * 78.2) * 24634.6) % 1 * H * 0.45).toFixed(0)}" r="${i % 5 ? 0.9 : 1.6}" fill="#fff" opacity="${0.4 + (i % 3) * 0.25}"/>`).join("") : "";
  return `<svg width="100%" height="100%" viewBox="0 0 460 ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${p[0]}"/><stop offset=".45" stop-color="${p[1]}"/><stop offset=".7" stop-color="${p[2]}"/></linearGradient></defs><rect width="460" height="${H}" fill="url(#${id})"/>${astres}<circle cx="330" cy="${H * 0.3}" r="${nuit ? 26 : 46}" fill="${p[3]}"/><g class="nuages" fill="#fff" opacity="${nuit ? 0.08 : 0.35}"><path d="M0 ${H * 0.33}h150q10 5 0 10H0zM230 ${H * 0.27}h190q12 5 0 9H230zM60 ${H * 0.22}h120q9 4 0 8H60z"/></g></svg>`;
}
function layer(w, f, fill, snow) {
  let caps = "";
  if (snow) for (let x = 0; x <= w; x += 12) caps += `${x ? "L" : "M"}${x} ${(f(x) + 7).toFixed(1)}`;
  return `<svg width="${w}" height="${H}" aria-hidden="true"><path d="${ridge(w, f)}" fill="${fill}"/>${snow ? `<path d="${caps}" fill="none" stroke="${snow}" stroke-width="16" stroke-linejoin="round"/>` : ""}</svg>`;
}

// Scène fixe pour la page d'accueil.
export function poster(el) {
  H = 330; seed = 1; base = 218; rise = 99;
  const S = season(localIso()), p = S.sky, w = 760;
  W = 2156;
  let line = "";
  for (let x = 20; x <= 470; x += 6) line += `${line ? "L" : "M"}${x} ${Y(x + 380).toFixed(1)}`;
  el.innerHTML = `${sky(p, "ps")}${weather(S.weather[2])}<svg class="over" width="${w}" height="${H}" aria-hidden="true"><path d="${ridge(w, peaks(3, H * 0.55, H * 0.24))}" fill="${p[4]}"/><path d="${ridge(w, peaks(8, H * 0.64, H * 0.2))}" fill="${p[5]}"/><path d="${ridge(w, (x) => Y(x + 380), 6)}" fill="${p[7]}"/><path d="${line}" fill="none" stroke="#ff6a3d" stroke-width="5" stroke-linecap="round"/><g transform="translate(200 ${Y(580) - 3}) scale(1.35)">${figure(5.6, "court", { ...PAR_DEFAUT, veste: FEU, froid: S.snow })}</g></svg>`;
}

// ---------- Parcours ----------
let shown = null; // jour où se trouve le coureur, pour animer le passage au suivant
const where = (st) => (st.validated ? st.month.day : st.month.day - 1);
function world(pos) {
  const box = $("#map");
  if (!box) return;
  const st = D.data().game.stage, { day, last, done } = st.month, iso = D.data().point.today, S = season(iso), quand = moment(), nuit = quand === "nuit", p = eclaire(S.sky, quand), c = color(), month = Number(iso.slice(5, 7)), bal = st.balai;
  box.className = quand; ink = S.snow && !nuit && quand !== "soir" ? "#1d1429" : "#fff";
  H = box.clientHeight || 600; seed = 1 + month * 1.7; W = PAD * 2 + GAP * last + 60;
  base = Math.max(H * 0.42, Math.min(H * 0.66, H - 285)); rise = Math.max(20, Math.min(H * 0.3, base - 240));
  const w1 = W * 0.18 + 900, w2 = W * 0.38 + 900;
  $("#sky").innerHTML = sky(p, "gs", nuit);
  $("#wx").innerHTML = weather(S.weather[day % 3]);
  $("#l1").innerHTML = layer(w1, peaks(3 + month, base - H * 0.12, H * 0.2), p[4], S.snow && (nuit ? "#6d6590" : "#f4f7fc"));
  $("#l2").innerHTML = layer(w2, peaks(8 + month, base - H * 0.05, H * 0.19), p[5], S.snow && (nuit ? "#575079" : "#dfe6f3"));
  const trace = (from, to) => { let d = ""; for (let x = from; x <= to; x += 6) d += `${d ? "L" : "M"}${x} ${Y(x).toFixed(1)}`; return d; };
  const pines = Array.from({ length: 130 }, (_, i) => { const x = (i * 137.5) % W, y = Y(x) + 34 + (i * 53) % 70, h = 16 + (i * 7) % 16; return `M${x} ${y - h}l${h * 0.32} ${h}h-${h * 0.64}z`; }).join("");
  // Le drapeau orange annonce le jour où tombera le prochain écusson si tu ne sautes pas d'étape.
  const next = st.badgesAt.find((n) => n > st.count), flag = next ? day + next - st.count - (st.validated ? 0 : 1) : 0;
  const marks = Array.from({ length: last + 1 }, (_, i) => {
    const x = X(i), y = Y(x), here = i === pos, ok = done.includes(i) || i === 0, past = i < day || (i === day && st.validated);
    const num = `<text x="${x}" y="${y + 28}" text-anchor="middle" ${FONT} font-size="18" fill="#fff" opacity="${here || i === day ? 1 : 0.8}">${i || "Départ"}</text>`;
    const arch = i === last ? `<path d="M${x - 34} ${y}V${y - 84}h68V${y}" fill="none" stroke="#fff" stroke-width="5"/><path d="M${x - 38} ${y - 92}h76v24h-76z" fill="#ff6a3d"/><text x="${x}" y="${y - 74}" text-anchor="middle" ${FONT} font-size="18" fill="#1d1429">Sommet</text>` : "";
    const f = i === flag && !arch ? `<path d="M${x} ${y}V${y - 46}" stroke="#fff" stroke-width="2"/><path d="M${x} ${y - 46}h20l-5 7 5 7h-20z" fill="#ff6a3d" class="flotte"/>` : "";
    return `${arch}${f}${i === day && !st.validated ? `<circle class="ring" cx="${x}" cy="${y}" r="13" fill="none" stroke="#fff" stroke-width="3"/>` : ""}<circle cx="${x}" cy="${y}" r="${here || i === day ? 8 : 6}" fill="${ok ? c : "#1d1429"}" stroke="${past && !ok ? "#a99bb6" : "#fff"}" stroke-width="2.5"/>${num}`;
  }).join("");
  $("#track").innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Étape ${day} sur ${last}, ${done.length} validées ce mois-ci"><defs><linearGradient id="gm" x2="0" y2="1"><stop stop-color="${p[7]}"/><stop offset=".75" stop-color="#1d1429"/></linearGradient></defs>
    <path d="${ridge(W, (x) => Y(x) - 26 + noise(x, 4) * 0.5)}" fill="${p[6]}"/><path d="${ridge(W, Y, 6)}" fill="url(#gm)"/>${S.snow ? `<path d="${trace(0, W)}" fill="none" stroke="${nuit ? "#b7aed0" : "#fff"}" stroke-width="9" opacity=".9" transform="translate(0 5)"/>` : ""}<path d="${pines}" fill="#1d1429" opacity=".45"/>
    <path d="${trace(X(0), X(last))}" fill="none" stroke="${ink}" stroke-opacity=".5" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/><path class="fait" pathLength="1" d="${trace(X(0), X(pos))}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${marks}
    <defs><linearGradient id="gl"><stop stop-color="#fff4b8" stop-opacity=".55"/><stop offset="1" stop-color="#fff4b8" stop-opacity="0"/></linearGradient></defs>
    ${bal ? `<g id="balai"></g>` : ""}<g id="man">${nuit ? `<path d="M8-46L150-70V8z" fill="url(#gl)"/>` : ""}<g></g></g></svg>`;
  place(X(pos)); placeBalai(X(Math.max(0, pos - (bal?.lead || 0))));
  $("#stage").textContent = `Étape ${day}`;
  $("#where").textContent = `${new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { month: "long" })}, ${day === last ? "jour du sommet" : `${last - day} avant le sommet`}`;
  $(".sf")?.remove();
  if (bal) $("#where").insertAdjacentHTML("afterend", `<span class="sf ${bal.lead < 2 ? "chaud" : ""}">${bal.lead > 1 ? `Serre-file à ${bal.lead} étapes` : "Serre-file à une étape"}</span>`);
  $("#kept").textContent = done.length; $("#keptL").textContent = `validée${done.length > 1 ? "s" : ""}`;
  parallax();
}
let ink = "#fff";
const place = (x, t = 0.7, mode = "pose") => { const m = $("#man"); if (!m) return; m.setAttribute("transform", `translate(${x} ${Y(x) - 9}) scale(1.5)`); m.lastElementChild.innerHTML = figure(t, mode, look({ contour: ink === "#fff" ? "rgba(255,255,255,.5)" : "" })); };
const placeBalai = (x, t = 0.4, mode = "pose") => { const m = $("#balai"); if (m) { m.setAttribute("transform", `translate(${x} ${Y(x) - 9}) scale(1.5)`); m.innerHTML = enSvg(serreFile(t, mode)); } };
// Fait courir une silhouette d'un point à l'autre du sentier ; la caméra suit si on le demande.
const cours = (pose, x0, x1, ms, suit) => new Promise((ok) => {
  const t0 = performance.now();
  const step = (t) => { if (!$("#man")) return ok(); const k = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / ms)), z = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, x = x0 + (x1 - x0) * z; pose(x, k < 1 ? x / 15 : 0.7, k < 1 ? "court" : "pose"); if (suit) vise(x); k < 1 ? requestAnimationFrame(step) : ok(); };
  requestAnimationFrame(step);
});
// Première ouverture du jour : la caméra redescend du sommet jusqu'à toi, puis le serre-file avance.
async function survol(pos) {
  const st = D.data().game.stage, box = $("#map"), a = X(st.month.last), b = X(pos), t = $("#track"), t0 = performance.now(); let stop = false;
  const cle = `survol ${D.data().point.today}`;
  if (calm || memo.lis("survol") === cle) return; memo.mets("survol", cle);
  box.classList.add("vol"); const coupe = () => (stop = true); box.addEventListener("pointerdown", coupe, { once: true });
  const depuis = X(Math.max(0, pos - st.balai.lead - 1)), ici = X(Math.max(0, pos - st.balai.lead)); placeBalai(depuis);
  await new Promise((ok) => { const step = (n) => { if (!t.isConnected) return ok(); const k = stop ? 1 : Math.min(1, Math.max(0, (n - t0 - 350) / 2100)), z = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; vise(a + (b - a) * z); k < 1 ? requestAnimationFrame(step) : ok(); }; vise(a); requestAnimationFrame(step); });
  box.classList.remove("vol"); if ($("#balai") && depuis !== ici) cours(placeBalai, depuis, ici, 1300);
}
const parallax = () => { const x = $("#track").scrollLeft; $("#l1").style.transform = `translateX(${-x * 0.18}px)`; $("#l2").style.transform = `translateX(${-x * 0.38}px)`; };
const vise = (x) => { const t = $("#track"); t.scrollLeft = x - t.clientWidth * 0.42; };

export async function renderMap() {
  D.app.innerHTML = `<section id="map" aria-label="Ton parcours"><div class="sky" id="sky"></div><div class="lay" id="l1"></div><div class="lay" id="l2"></div><div id="track" tabindex="0" aria-label="Profil du mois, à faire défiler"></div><div id="wx"></div>
    <div class="hud"><div><b id="stage"></b><span id="where"></span></div><div><b id="kept"></b><span id="keptL"></span></div></div><button id="voirCoach" class="coachbtn" aria-label="Parler au coach"></button><div class="dock" id="dock"><h2>Un instant</h2><p>Je récupère ta nuit et tes séances.</p></div></section>`;
  H = $("#map").clientHeight; $("#map").className = moment(); $("#sky").innerHTML = sky(eclaire(season(localIso()).sky, moment()), "gs", moment() === "nuit");
  let d;
  try { d = await D.load(); } catch (e) {
    if ($("#dock")) { $("#dock").innerHTML = `<h2>Pas de réseau ?</h2><p>${D.esc(e.message)}</p><button class="cta" id="again">Réessayer</button>`; $("#again").onclick = renderMap; }
    return;
  }
  if (!$("#map")) return; // on a changé d'onglet entre-temps
  $("#track").onscroll = parallax; D.coach?.($("#voirCoach"));
  shown = where(d.game.stage);
  world(shown); vise(X(shown)); dock(); await survol(shown);
  if ($("#map")) wins();
}
export const resize = () => { if ($("#map") && D.data() && shown != null) { world(shown); vise(X(shown)); } };

const sessions = (p) => [...p.proposals, ...(p.readiness.level === "rouge" ? [{ category: "rest", variant: "rouge", title: "Repos : vraie coupure", duration: 0, detail: "Une nuit longue et un vrai repas. Rien d'autre." }] : [])];
const mins = (n) => (!n ? "Journée" : n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${String(n % 60).padStart(2, "0")}` : ""}`);
function dock() {
  const el = $("#dock"), d = D.data(), st = d.game.stage, p = d.point, ci = (D.me().checkins || {})[p.today] || {};
  const asked = ci.sleep || ci.fatigue || ci.mood;
  const more = `<button class="link" id="more">Mon point complet</button>`;
  if (st.validated) {
    const next = st.badgesAt.find((n) => n > st.count);
    const run = d.game.descente;
    el.innerHTML = `<h2>Étape ${st.month.day} validée</h2><p>${run.left ? (run.best ? `Descente du jour : ${nf(run.best)} points, encore ${plural(run.left, "essai")}.` : "La descente du jour est ouverte. Le serre-file est aux trousses.") : `Descente du jour : ${nf(run.best)} points.`} ${next ? `Prochain écusson dans ${next - st.count} étape${next - st.count > 1 ? "s" : ""}.` : ""}</p>${run.left ? `<button class="cta" id="courir">${run.best ? "Repartir" : "Courir la descente"}</button>` : ""}<div class="links">${more}${D.demo() ? `<button class="link" id="replay">Rejouer la journée</button>` : ""}</div>`;
    $("#courir")?.addEventListener("click", descente);
    $("#replay")?.addEventListener("click", () => { D.demo().replay(); renderMap(); });
  } else if (!asked) {
    el.innerHTML = `<h2>Prêt pour l'étape ${st.month.day} ?</h2><p>Trois réponses, et tu sais quoi faire aujourd'hui.</p><button class="cta" id="start">Donner le départ</button>${more}`;
    $("#start").onclick = () => ask(0, []);
  } else if (!st.pick && !st.detected) {
    el.innerHTML = `<h2>${p.readiness.score == null ? "Choisis ta séance" : `${LABEL[p.readiness.level]}, ${p.readiness.score} sur 100`}</h2><p>Il te reste à choisir ta séance du jour.</p><button class="cta" id="pick">Voir mes séances</button>${more}`;
    $("#pick").onclick = choose;
  } else {
    const [sport, name] = st.pick ? cut(st.pick.title) : ["", "Séance repérée"];
    el.innerHTML = `<h2>${D.esc(cap(name))}</h2><p class="clamp">${st.detected ? "Ta séance du jour est arrivée. Il ne reste qu'à valider." : D.esc([sport, st.pick.duration ? mins(st.pick.duration) : ""].filter(Boolean).join(", ") + (sport || st.pick.duration ? ". " : "") + st.pick.detail)}</p>
      <button class="cta" id="hold"><i></i><span>Maintenir pour valider l'étape</span></button><div class="links">${st.detected ? "" : `<button class="link" id="swap">Changer de séance</button>`}${more}</div>`;
    $("#swap")?.addEventListener("click", choose);
    hold($("#hold"), validate);
  }
  $("#more").onclick = () => D.go("detail");
}
export function hold(b, done) {
  let t0 = 0, raf;
  const bar = b.querySelector("i");
  const tick = (t) => { if (!t0) return; const k = Math.min(1, (t - t0) / 800); bar.style.width = k * 100 + "%"; if (k < 1) raf = requestAnimationFrame(tick); else { t0 = 0; b.disabled = true; done(b); } };
  const start = () => { if (!t0 && !b.disabled) { t0 = performance.now(); raf = requestAnimationFrame(tick); } };
  const stop = () => { if (!t0) return; t0 = 0; cancelAnimationFrame(raf); bar.style.width = 0; };
  b.onpointerdown = start; b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
  b.oncontextmenu = (e) => e.preventDefault();
  b.onkeydown = (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); start(); } };
  b.onkeyup = stop; b.onblur = stop;
}

// ---------- Animations partagées ----------
// Compteur qui défile jusqu'à la valeur, et éclats lancés depuis un élément.
export function count(el, from, to, fmt = (x) => x) {
  if (!el) return; if (calm || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), id = (el._c = {}); const step = (t) => { if (el._c !== id) return; const k = Math.min(1, (t - t0) / 700), z = 1 - (1 - k) ** 3; el.textContent = fmt(Math.round(from + (to - from) * z)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
export function burst(el) {
  if (calm || !el) return; const r = el.getBoundingClientRect(), b = document.createElement("div"); b.className = "eclats"; b.style.left = `${r.left + r.width / 2}px`; b.style.top = `${r.top + Math.min(r.height / 2, 220)}px`;
  b.innerHTML = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 6.283 + Math.random() * 0.3, d = 90 + Math.random() * 170; return `<i style="--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 60}px;--r:${Math.random() * 720 - 360}deg;background:${["#ff6a3d", "#ffc48a", "#fff", "#8fd0c0", "#c9a7e8"][i % 5]};animation-delay:${Math.random() * 90}ms"></i>`; }).join(""); document.body.appendChild(b); setTimeout(() => b.remove(), 1500);
}
export const overlay = (html, bg) => screen(html, bg);
export const shut = () => close();

// ---------- Départ du matin ----------
const LABEL = { vert: "Feu vert", orange: "Feu orange", rouge: "Feu rouge", inconnu: "Pas encore de feu" };
const SAY = { vert: "Tu as récupéré. C'est le jour pour appuyer.", orange: "Tu t'entraînes, un cran en dessous.", rouge: "Aujourd'hui, l'étape se gagne en récupérant.", inconnu: "Il me manque des données pour trancher." };
// Valeurs sur l'échelle 1 à 5 du moteur. Les jambes comptent pour la fatigue et les courbatures.
const ASK = [
  ["Ta nuit", [["Profonde", 5], ["Correcte", 4], ["Hachée", 2], ["Blanche", 1]]],
  ["Tes jambes", [["Fraîches", 1], ["Normales", 2], ["Lourdes", 4], ["Cassées", 5]]],
  ["Ta tête", [["Envie d'en découdre", 5], ["Motivé", 4], ["Sans plus", 2], ["Pas là", 1]]],
];
const TONE = ["#ffe2b8", "#ffc48a", "#f59a6c", "#d9786a"];
let play;
function screen(html, bg = "") {
  if (!play) { play = document.createElement("section"); play.id = "play"; play.setAttribute("role", "dialog"); play.setAttribute("aria-modal", "true"); document.body.appendChild(play); }
  play.hidden = false; play.style.background = bg; play.innerHTML = html; play.scrollTop = 0;
  const x = $("#x", play); if (x) x.onclick = () => { close(); wins(); };
}
const close = () => { if (play) { play.hidden = true; play.innerHTML = ""; } if ($("#stage")?.textContent && D.data()) dock(); };
const head = (n, title, text = "") => `<div class="head"><div class="prog"><button id="x" aria-label="Fermer">×</button>${[0, 1, 2, 3, 4].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div><h1 id="pt" aria-live="polite">${title}</h1><p id="pp">${text}</p></div>`;
function ask(i, ans) {
  screen(head(i, ASK[i][0]) + `<div class="rows">${ASK[i][1].map(([t, v], k) => `<button data-v="${v}" style="background:${TONE[k]}">${t}<span aria-hidden="true">${[1, 2, 3, 4].map((j) => `<i class="${j <= 4 - k ? "f" : ""}" style="height:${j * 8}px"></i>`).join("")}</span></button>`).join("")}</div>`);
  all("#play [data-v]", (b) => (b.onclick = async () => {
    all("#play [data-v]", (x) => (x.disabled = true));
    b.classList.add("hit");
    ans[i] = Number(b.dataset.v);
    await wait(190);
    if (play.hidden) return;
    i < 2 ? ask(i + 1, ans) : gate(ans);
  }));
}
async function gate(ans) {
  screen(head(3, "À vos marques", "On croise tes réponses avec ta nuit et ta charge.") + `<div class="gate"><i></i><i></i><i></i></div><div class="foot"><button class="cta light" id="see" style="visibility:hidden">Voir mes séances</button></div>`);
  const lamps = [...play.querySelectorAll(".gate i")];
  const work = (async () => {
    const r = await D.api("/checkin", { method: "POST", body: { checkin: { sleep: ans[0], fatigue: ans[1], soreness: ans[1], mood: ans[2] } } });
    D.me().checkins = r.checkins;
    return D.fresh();
  })().then((d) => ({ d }), (e) => ({ e }));
  for (const l of lamps) { await wait(430); l.style.background = "#fff4dc"; }
  play.querySelector(".gate").classList.add("wait");
  const { d, e } = await work;
  await wait(350);
  if (play.hidden || !$("#see", play)) return D.go("today");
  play.querySelector(".gate").classList.remove("wait");
  if (e) {
    $("#pt").textContent = "Faux départ"; $("#pp").textContent = e.message;
    const b = $("#see"); b.style.visibility = ""; b.textContent = "Réessayer"; b.onclick = () => gate(ans);
    return;
  }
  lamps.forEach((l) => (l.style.background = "")); await wait(300);
  const r = d.point.readiness, c = LAMP[r.level] || "#b5a4c2";
  lamps.forEach((l) => { l.style.background = c; l.style.boxShadow = `0 0 34px ${c}`; });
  play.style.background = NIGHT[r.level] || "";
  $("#pt").textContent = LABEL[r.level]; $("#pp").textContent = `${r.score == null ? "" : `${r.score} sur 100. `}${SAY[r.level]}`;
  $("#see").style.visibility = ""; $("#see").onclick = choose;
  navigator.vibrate?.(30);
}
// Profil d'effort de chaque séance : [durée relative, intensité en %].
const rep = (n, a, b) => Array(n).fill([a, b]).flat();
const EFFORT = {
  "run-vert": [[4, 30], ...rep(3, [2.5, 82], [0.8, 28]), [2, 24]], "run-vertLong": [[8, 48], [2, 70]], "run-orange": [[7, 46], ...rep(6, [0.4, 88], [0.6, 28])], "run-rouge": [[1, 20]],
  "bike-vert": [[3, 34], ...rep(3, [2.6, 78], [1, 30]), [2, 24]], "bike-vertLong": [[1, 48]], "bike-orange": [[1, 28], [8, 46], [1, 26]], "bike-rouge": [[1, 20]],
  "swim-vert": [[2, 32], ...rep(10, [0.7, 84], [0.2, 24]), [2, 40], [1, 24]], "swim-vertLong": [[5, 66], [0.6, 22], [5, 70]], "swim-orange": [...rep(6, [1.2, 44], [0.4, 26])], "swim-rouge": [[1, 20]],
  "hybrid-vert": [...rep(4, [2.4, 68], [1.2, 94]), [1, 24]], "hybrid-vertLong": [...rep(5, [0.7, 86], [1, 24]), [4, 92], [1, 22]], "hybrid-orange": rep(8, [1, 54], [0.4, 26]), "hybrid-rouge": [[1, 16]],
  "other-vert": [[2, 34], [3, 78], [2, 28]], "other-vertLong": [[1, 46]], "rest-rouge": [[1, 5]],
};
const effort = (s) => `<div class="eff" aria-hidden="true">${(EFFORT[`${s.category}-${s.variant}`] || [[1, 24]]).map(([w, h]) => `<i style="flex:${w};height:${h}%;background:${h > 74 ? "#e8513f" : h > 42 ? "#f2a541" : "#b9a6c6"}"></i>`).join("")}</div>`;
function choose() {
  const p = D.data().point, list = sessions(p), red = p.readiness.level === "rouge";
  screen(head(4, red ? "Ta récup" : "Ta séance", "Quel que soit ton choix, il vaut une étape.") + `<div class="sess">${list.map((s, i) => { const [sport, name] = cut(s.title); return `<button data-i="${i}"><small><span>${D.esc(sport || "Au choix")}</span><span>${mins(s.duration)}</span></small><h3>${D.esc(cap(name))}</h3><p>${D.esc(s.detail)}</p>${effort(s)}</button>`; }).join("")}</div>`, NIGHT[p.readiness.level] || "");
  all("#play [data-i]", (b) => (b.onclick = async () => {
    const s = list[b.dataset.i];
    all("#play [data-i]", (x) => (x.disabled = true));
    try { await D.api("/quest", { method: "POST", body: { action: "pick", pick: s } }); } catch (e) { D.toast(e.message); all("#play [data-i]", (x) => (x.disabled = false)); return; }
    D.data().game.stage.pick = s;
    close();
    if (!$("#dock")) return D.go("today");
    wins();
  }));
}

async function validate(b) {
  try { await D.api("/quest", { method: "POST", body: { action: "session" } }); } catch (e) { D.toast(e.message); return dock(); }
  navigator.vibrate?.(40); burst(b);
  const from = shown, next = D.fresh().catch((e) => { D.toast(e.message); return null; });
  $("#dock").hidden = true;
  const avant = D.data().game.stage.balai;
  await cours(place, X(from), X(from + 1), 1900, true);
  const d = await next;
  if (!$("#map")) return;
  if (!d) return renderMap();
  shown = where(d.game.stage); world(shown); vise(X(shown));
  await tampon(d.game.stage, avant);
  if (!$("#map")) return;
  $("#dock").hidden = false; dock(); await nouvelEquipement(d.game); wins();
}

// Le coup de tampon, puis la distance gagnée sur le serre-file.
async function tampon(st, avant) {
  const box = $("#map"), t = document.createElement("div"), dit = st.balai.lead > (avant?.lead ?? 9) ? `Serre-file distancé : ${st.balai.lead} étapes d'avance` : `${st.balai.lead} étapes d'avance, l'échappée tient`;
  t.className = "tampon"; t.innerHTML = `<div><span>Étape</span><b>${st.month.day}</b><span>Validée</span></div><p>${dit}</p>`;
  box.appendChild(t); setTimeout(() => { if (calm) return; box.classList.add("choc"); burst(t.firstChild); navigator.vibrate?.(50); }, calm ? 0 : 230);
  await new Promise((r) => setTimeout(r, 1900)); t.remove(); box.classList.remove("choc");
}
async function nouvelEquipement(g) {
  const x = g.gear.find((e) => e.at === g.stage.count); if (!x) return;
  screen(`<div class="win equip"><div class="tenue" id="tenue"></div><small>Nouvel équipement</small><h1>${D.esc(x.name)}</h1><p>Dans la descente : ${D.esc(x.desc.charAt(0).toLowerCase() + x.desc.slice(1))}.</p></div><div class="foot"><button class="cta light" id="ok">Enfiler</button></div>`, "#5b2f52");
  anime($("#tenue", play), "court"); burst($("#play .win"));
  await new Promise((r) => { $("#ok").onclick = () => { close(); r(); }; });
}
// Le coureur en mouvement, tel que tu l'as habillé.
export const look = (plus = {}) => ({ ...PAR_DEFAUT, ...(D.me().profile?.look || {}), veste: color(), equip: sac(), froid: !!season(D.data()?.point.today || localIso()).snow, ...plus });
export function anime(el, mode, plus) {
  el.innerHTML = `<svg viewBox="-46 -72 92 82" aria-hidden="true"><ellipse cx="0" cy="1" rx="17" ry="2.4" fill="#000" opacity=".22"/><g></g></svg>`; const g = el.querySelector("g"), L = look(plus);
  let vu = -99; const pas = mode === "pose" ? 90 : 30; // 30 images par seconde suffisent, et la batterie dit merci
  const step = (t) => { if (!g.isConnected) return; if (t - vu < pas && !calm) return requestAnimationFrame(step); vu = t; g.innerHTML = figure(calm ? 0.9 : t / 105, mode, L); if (!calm) requestAnimationFrame(step); }; step(0);
}

// ---------- La descente ----------
function descente() {
  const d = D.data(), r = d.game.descente, a = r.avance.reduce((n, x) => n + x[1], 0), eq = d.game.gear.filter((x) => x.on);
  screen(`<div class="head"><div class="prog"><button id="x" aria-label="Fermer">×</button></div><h1>La descente</h1></div><div class="tenue" id="tenue"></div><div class="gestes"><div><svg viewBox="0 0 48 48" aria-hidden="true"><path class="fl" d="M24 34V12M15 21l9-9 9 9"/><circle cx="24" cy="40" r="4"/></svg><b>Touche</b><span>Sauter, plus haut si tu restes appuyé</span></div><div><svg viewBox="0 0 48 48" aria-hidden="true"><path class="fl bas" d="M24 12v22M15 25l9 9 9-9"/><circle cx="24" cy="7" r="4"/></svg><b>Glisse vers le bas</b><span>Passer sous les branches</span></div></div><div class="corps"><h3>Ton avance au départ : ${Math.min(5, a)}</h3><ul class="avance">${r.avance.map(([t, n]) => `<li><span>${D.esc(t)}</span><b>+${n}</b></li>`).join("")}</ul>${eq.length ? `<h3>Ton équipement</h3><ul class="avance">${eq.map((x) => `<li><span>${D.esc(x.name)}</span><em>${D.esc(x.desc)}</em></li>`).join("")}</ul>` : ""}</div>
    <div class="foot"><button class="cta" id="va">Partir${r.left < 5 ? `, ${r.left > 1 ? `encore ${r.left} essais` : "dernier essai"}` : ""}</button>${r.record ? `<p class="muted">Ton record : ${nf(r.record)} points</p>` : ""}</div>`, "#2a1b3a");
  anime($("#tenue", play), "court"); $("#va").onclick = enPiste;
}
async function enPiste() {
  const d = D.data(), r = d.game.descente, iso = d.point.today, S = season(iso), t = memo.lis("trace");
  screen(`<div class="piste-jeu" id="jeu"></div><button class="quitte" id="x" aria-label="Quitter la descente">×</button>`);
  const p = jouer($("#jeu"), { date: iso, avance: r.avance.reduce((n, x) => n + x[1], 0), gear: sac(), atelier: Object.fromEntries((r.atelier || []).map((a) => [a.id, a.n])), look: look(), saison: S, meteo: S.weather[Number(iso.slice(8)) % 3], calme: calm, fantome: t?.date === iso ? t.pts : null });
  $("#x").onclick = () => { p.stop(); close(); if (D.is("game")) renderJeu(); };
  const f = await p.fin; let o = null, err = "";
  const envoie = async () => { try { o = await D.api("/quest", { method: "POST", body: { action: "descente", m: f.m, b: f.b, s: f.s, ...f.st } }); err = ""; } catch (e) { err = e.message; } };
  const range = () => { if (!o) return; if (f.s >= o.best) memo.mets("trace", { date: iso, s: f.s, pts: f.trace }); Object.assign(d.game.descente, { best: o.best, left: o.left, record: Math.max(r.record, o.best), banque: o.banque, contrats: o.etat }); const auj = r.semaine?.at(-1); if (auj) auj.s = o.best; };
  const suite = async () => { await envoie(); range(); arrivee(f, o, err, suite); };
  const jeu = $("#jeu"); await envoie(); range(); if (jeu?.isConnected) arrivee(f, o, err, suite);
}
function arrivee(f, o, err, envoie) {
  const rec = o?.record && o.precedent > 0, manque = o && !o.record ? o.precedent - o.score : 0;
  screen(`<div class="fin arr"><h1>${err ? "Score pas encore enregistré" : rec ? "Nouveau record" : "Rattrapé"}</h1><b class="gros" id="somme">0</b><span>points</span>
    <div class="deux"><div><b>${nf(f.m)}</b><span>mètres</span></div><div><b>+${o ? nf(o.gain) : f.b}</b><span>balises</span></div></div>${o?.contrats?.length ? `<div class="payes">${o.contrats.map((c, i) => `<p style="--i:${i}">${D.esc(c)}<b>Contrat rempli</b></p>`).join("")}</div>` : ""}
    <p>${err ? D.esc(err) : rec ? `${nf(o.score - o.precedent)} points de mieux que l'ancien.` : manque > 0 ? `À ${nf(manque)} points de ton record.` : "Ton premier score est posé."}</p></div>
    <div class="foot">${err ? `<button class="cta light" id="re">Réessayer l'envoi</button>` : o.left ? `<button class="cta light" id="encore">Repartir, ${o.left > 1 ? `encore ${o.left} essais` : "dernier essai"}</button>` : ""}<button class="large" id="ok">${o?.left === 0 ? "Terminer" : "Arrêter là"}</button></div>`, rec ? "#17694a" : "#5b2f52");
  count($("#somme"), 0, f.s, nf); if (rec || o?.contrats?.length) setTimeout(() => burst($("#somme")), 600);
  $("#encore")?.addEventListener("click", enPiste);
  $("#re")?.addEventListener("click", async (e) => { e.target.disabled = true; await envoie(); });
  $("#ok").onclick = async () => { close(); try { await D.fresh(); } catch { return; } if ($("#dock")) dock(); else if (D.is("game")) renderJeu(); wins(); };
}

// ---------- Écussons ----------
const P = (d, c = "#fff", w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const F = (d, c = "#fff") => `<path d="${d}" fill="${c}"/>`;
const O = (x, y, r, c = "#ff6a3d") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const num = (n, s = 44) => `<text x="50" y="${50 + s * 0.35}" text-anchor="middle" ${FONT} font-size="${s}" fill="#ffc48a">${n}</text>`;
const OR = "#ff6a3d", SA = "#ffc48a";
const ART = {
  "premier-pas": F("M22 72l28-42 28 42z", SA) + F("M50 30l28 42H56z", OR), "serie-7": num(7, 46) + P("M34 74h32", OR), "serie-30": num(30) + P("M30 74h40", OR),
  parfait: P("M32 52l12 12 24-28", SA, 8), "parfait-10": num(10, 36) + P("M38 72l7 7 15-16", OR), sage: O(50, 50, 20, "#e8513f") + P("M50 40v20", "#fff", 6),
  triathlete: P("M22 36q7-8 14 0t14 0 14 0 14 0") + `<circle cx="36" cy="61" r="10" fill="none" stroke="${SA}" stroke-width="5"/><circle cx="64" cy="61" r="10" fill="none" stroke="${OR}" stroke-width="5"/>`,
  hyrox: P("M30 50h40") + P("M30 36v28M70 36v28", OR, 8) + P("M21 42v16M79 42v16", SA, 6), "leve-tot": P("M20 66h60") + F("M32 60a18 18 0 0 1 36 0z", OR) + P("M50 26v8M27 36l5 5M73 36l-5 5", SA), noctambule: F("M60 26a25 25 0 1 0 14 38 21 21 0 0 1-14-38z", SA),
  semi: num("21", 42) + P("M32 74h36", "#fff"), marathon: num("42", 42) + P("M32 74h36", OR), centurion: num("100", 34) + `<circle cx="38" cy="75" r="6" fill="none" stroke="#fff" stroke-width="3"/><circle cx="62" cy="75" r="6" fill="none" stroke="#fff" stroke-width="3"/>`,
  poisson: P("M20 40q7-8 15 0t15 0 15 0 15 0") + P("M20 53q7-8 15 0t15 0 15 0 15 0", SA) + P("M20 66q7-8 15 0t15 0 15 0 15 0", OR), longue: F("M34 26h32L50 50z", SA) + F("M34 74h32L50 50z", OR), "semaine-pleine": Array.from({ length: 7 }, (_, i) => F(`M${22 + i * 8.4} ${66 - i * 4}h5v${8 + i * 4}h-5z`, i > 4 ? OR : SA)).join(""),
  regulier: P("M28 34h44M28 47h44M28 60h44M28 73h44", SA, 6), "moins-1": P("M50 28v36M36 52l14 14 14-14", SA, 7), "moins-3": P("M36 28v34M24 51l12 12 12-12", SA, 6) + P("M64 36v34M52 59l12 12 12-12", OR, 6), "ravito-1": P("M34 28v18q0 8 7 8v22M41 28v18M48 28v18q0 8-7 8M64 28q-8 6-8 20h8zM64 28v48", SA, 4.5), "ravito-7": num(7, 40) + P("M30 74q20 10 40 0", OR), "ravito-30": num(30) + P("M30 74q20 10 40 0", OR),
  oeil: P("M20 50q30-34 60 0-30 34-60 0z", SA) + O(50, 50, 10), costaud: P("M28 62q-2-22 12-34l8 6-6 12q22-8 30 10-6 18-26 16z", SA), mur: F("M24 62h24v12H24zM52 62h24v12H52z", SA) + F("M38 46h24v12H38z", OR) + P("M30 40l-6-10M50 36V24M70 40l6-10", "#fff", 4),
  ...Object.fromEntries([1, 5, 10, 15].map((n) => [`camp-${n}`, F("M20 74l30-42 30 42z", n === 15 ? OR : "#96495f") + `<text x="50" y="72" text-anchor="middle" ${FONT} font-size="26" fill="#fff">${n}</text>`])),
  mille: num("1000", 30) + P("M26 36l12-8M62 72l12-8", OR), chamois: P("M34 24q-4 16 12 24M58 22q6 16-8 26", SA, 6) + F("M36 48h26l-6 26H44z", OR), echappee: P("M24 66h12M40 66h8", SA, 5) + F("M54 34l22 16-22 16z", OR) + P("M22 50h26", "#fff"),
  cible: `<circle cx="50" cy="50" r="23" fill="none" stroke="${SA}" stroke-width="5"/>` + O(50, 50, 9),
  "etape-5": num(5, 46), "etape-10": num(10), "etape-25": num(25), "etape-50": num(50), "etape-100": num(100, 36), sommet: O(50, 44, 19) + F("M12 76l27-31 12 12 12-12 25 31z"), cordee: O(32, 62, 7, SA) + O(50, 48, 7, "#fff") + O(68, 34, 7, OR) + P("M37 58l8-6M55 44l8-6", "#fff", 3),
};
export const patch = (id, on = true) => `<svg viewBox="0 0 100 100" aria-hidden="true" ${on ? "" : `class="dim"`}><path d="M50 3l41 23v48L50 97 9 74V26z" fill="${on ? "#5b2f52" : "#2b1e3a"}" stroke="${on ? "#ffc48a" : "#8d779c"}" stroke-width="4"/>${on ? `<path d="M50 10l35 19.5v41L50 90 15 70.5v-41z" fill="none" stroke="#ffc48a" stroke-width="1.5" stroke-dasharray="4 3"/>` : ""}${ART[id] || ""}</svg>`;
export function wins() {
  const g = D.data()?.game;
  if (!g) return;
  const list = g.newly || [];
  g.newly = [];
  if (g.levelUp) { g.levelUp = false; D.toast(`Niveau ${g.level.index} : ${g.level.name}`); }
  if (!list.length || (play && !play.hidden)) return;
  // Première ouverture de cette version : plusieurs écussons d'un coup tiennent sur un seul écran.
  const many = list.length > 2;
  const one = (i) => {
    const b = many ? null : list[i];
    screen(`<div class="win">${many ? `<div class="multi">${list.slice(0, 9).map((x) => patch(x.id)).join("")}</div><h1>${list.length} écussons gagnés</h1><p>${D.esc(list.map((x) => x.name).join(", "))}.</p>` : `${patch(b.id)}<h1>${D.esc(b.name)}</h1><p>${D.esc(b.desc || "Bien joué")}. L'écusson rejoint ta collection.</p>`}</div><div class="foot"><button class="cta light" id="ok">Continuer</button></div>`, "#96495f");
    burst($("#play .win"));
    $("#ok").onclick = () => (!many && list[i + 1] ? one(i + 1) : close());
  };
  one(0);
}

// ---------- Jeu ----------
const plural = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
const ICO = { aimant: "M9 7v12a11 11 0 0 0 22 0V7M17 7v12a3 3 0 0 0 6 0V7M9 7h8M23 7h8M9 13h8M23 13h8", detente: "M20 33V9M10 18L20 8l10 10M10 34h20", turbo: "M22 5L11 22h8l-2 13 12-18h-8z", casque: "M7 25a13 13 0 0 1 26 0zM5 30h30" };
export async function renderJeu() {
  D.app.innerHTML = `<h1>Le jeu</h1><p class="sub">Un instant…</p>`;
  let d; try { d = await D.load(); } catch (e) { D.app.innerHTML = `<h1>Le jeu</h1><p class="sub">${D.esc(e.message)}</p>`; return; }
  if (!D.is("game")) return;
  const g = d.game, r = g.descente, ouvert = g.stage.validated, haut = Math.max(1, ...r.semaine.map((x) => x.s)), suiv = g.gear.find((x) => !x.on);
  D.app.innerHTML = `<div class="titre"><h1>Le jeu</h1><span class="banque" id="banque">${balise}<b>${nf(r.banque)}</b></span></div>
    <section class="heros"><div class="heros-ciel" id="hc"></div><div class="tenue" id="tenue"></div><button class="retouche" id="relook">Changer de look</button></section>
    <button class="cta" id="courir" ${ouvert && r.left ? "" : "disabled"}>${!ouvert ? "Valide ton étape pour courir" : r.left ? `Courir, ${r.left > 1 ? `encore ${r.left} essais` : "dernier essai"}` : "Plus d'essai aujourd'hui"}</button>
    <div class="scores"><div><b>${nf(r.best)}</b><span>aujourd'hui</span></div><div><b>${nf(r.record)}</b><span>record</span></div></div>
    <h2>Contrats du jour</h2><p class="sub">Chacun en une seule descente. ${r.prime} balises à la clé.</p>${r.contrats.map((c, i) => `<div class="contrat ${c.fait ? "fait" : ""}" style="--k:${c.fait ? 1 : c.mieux / c.but};--i:${i}"><b>${D.esc(c.nom)}</b><span>${c.fait ? "Payé" : `${nf(c.mieux)} / ${nf(c.but)}`}</span></div>`).join("")}
    <h2>L'atelier</h2><p class="sub">Les balises ramassées paient tes améliorations.</p><div class="atelier">${r.atelier.map((a) => { const p = r.prix[a.n]; return `<button data-a="${a.id}" ${p == null || r.banque < p ? "disabled" : ""}><svg viewBox="0 0 40 40" aria-hidden="true"><path d="${ICO[a.id]}"/></svg><b>${D.esc(a.nom)}</b><small>${D.esc(a.desc)}</small><span class="crans">${r.prix.map((_, i) => `<i class="${i < a.n ? "on" : ""}"></i>`).join("")}</span><em>${p == null ? "Au maximum" : `${balise}${p}`}</em></button>`; }).join("")}</div>
    <h2>Tes sept derniers jours</h2><div class="sept">${r.semaine.map((x, i) => `<div style="--h:${Math.round((x.s / haut) * 100)};--i:${i}"><span>${x.s ? nf(x.s) : ""}</span><i class="${x.date === d.point.today ? "auj" : ""}"></i><b>${"DLMMJVS"[new Date(x.date + "T12:00:00").getDay()]}</b></div>`).join("")}</div>
    <h2>Ton équipement</h2><ul class="avance">${g.gear.map((e) => `<li class="${e.on ? "" : "off"}"><span>${D.esc(e.name)}</span><em>${e.on ? D.esc(e.desc) : e === suiv ? `Dans ${plural(e.at - g.stage.count, "étape")}` : `${e.at} étapes`}</em></li>`).join("")}</ul>`;
  const S = season(d.point.today), p = eclaire(S.sky, moment()); H = 230; $("#hc").innerHTML = `${sky(p, "hs", moment() === "nuit")}<svg class="over defile" width="1520" height="230" aria-hidden="true"><path d="${ridge(1520, (x) => 158 - 34 * Math.sin((x / 760) * 6.2832) - 16 * Math.sin((x / 760) * 18.85), 10)}" fill="${p[4]}"/></svg><svg class="over defile vite" width="1520" height="230" aria-hidden="true"><path d="${ridge(1520, (x) => 184 - 16 * Math.sin((x / 760) * 12.566) - 8 * Math.sin((x / 760) * 31.4), 10)}" fill="${p[6]}"/></svg>`;
  anime($("#tenue"), "court");
  $("#courir").onclick = descente; $("#relook").onclick = relook;
  all("[data-a]", (b) => (b.onclick = async () => {
    b.disabled = true; let o; try { o = await D.api("/quest", { method: "POST", body: { action: "atelier", id: b.dataset.a } }); } catch (e) { b.disabled = false; return D.toast(e.message); }
    const de = r.banque; r.banque = o.banque; r.atelier.forEach((a) => (a.n = o.atelier[a.id] || 0)); navigator.vibrate?.(30); burst(b); b.classList.add("monte"); count($("#banque b"), de, o.banque, nf); await wait(900); if (D.is("game")) { const y = scrollY; await renderJeu(); scrollTo(0, y); }
  }));
}
const balise = `<svg class="bal" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l8 9-8 9-8-9z"/></svg>`;
function relook() {
  const l = { ...PAR_DEFAUT, ...(D.me().profile?.look || {}) }, ligne = (nom, k, L) => `<h3>${nom}</h3><div class="nuancier" data-k="${k}">${L}</div>`;
  screen(`<div class="head"><div class="prog"><button id="x" aria-label="Fermer">×</button></div><h1>Ton look</h1></div><div class="tenue grande" id="tenue"></div>
    <div class="corps">${ligne("Coiffure", "coiffe", Object.entries(COIFFES).map(([v, n]) => `<button data-v="${v}">${n}</button>`).join(""))}${ligne("Cheveux", "cheveux", CHEVEUX.map((c, i) => `<button class="rond" data-v="${i}" style="background:${c}" aria-label="Couleur ${i + 1}"></button>`).join(""))}${ligne("Peau", "peau", PEAUX.map((c, i) => `<button class="rond" data-v="${i}" style="background:${c}" aria-label="Teinte ${i + 1}"></button>`).join(""))}${ligne("Barbe", "barbe", `<button data-v="">Non</button><button data-v="1">Oui</button>`)}${ligne("Veste", "veste", Object.entries(BIBS).map(([c, n]) => `<button class="rond" data-v="${c}" style="background:${c}" aria-label="${n}"></button>`).join(""))}</div>
    <div class="foot"><button class="cta" id="ok">C'est moi</button></div>`, "#2a1b3a");
  let v = color(); const vue = () => { D.me().profile.look = l; anime($("#tenue", play), "court", { veste: v }); all(".nuancier", (n) => { const val = n.dataset.k === "veste" ? v : n.dataset.k === "barbe" ? (l.barbe ? "1" : "") : String(l[n.dataset.k]); n.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === val)); }); };
  const avant = D.me().profile.look; vue();
  all(".nuancier button", (b) => (b.onclick = () => { const k = b.parentNode.dataset.k, x = b.dataset.v; if (k === "veste") v = x; else l[k] = k === "coiffe" ? x : k === "barbe" ? !!x : Number(x); navigator.vibrate?.(8); vue(); }));
  $("#x").onclick = () => { D.me().profile.look = avant; close(); };
  $("#ok").onclick = async () => { try { if (v !== color()) D.setMe(await D.api("/color", { method: "POST", body: { color: v } })); D.setMe(await D.api("/look", { method: "POST", body: { look: l } })); } catch (e) { return D.toast(e.message); } close(); if (D.is("game")) renderJeu(); else if (D.is("me")) renderMe(); };
}

// ---------- Moi ----------
export async function renderMe() {
  D.app.innerHTML = `<h1>Ta forme</h1><p class="sub">Un instant…</p>`;
  let d;
  try { d = await D.load(); } catch (e) { D.app.innerHTML = `<h1>Ta forme</h1><p class="sub">${D.esc(e.message)}</p><button id="toSet">Réglages</button>`; $("#toSet").onclick = () => D.go("settings"); return; }
  if (!D.is("me")) return;
  const g = d.game, r = d.point.readiness, v = g.history, w = 360, h = 150;
  const prev = v.filter((x) => x.date < d.point.today).at(-1);
  const x = (i) => 6 + (i * (w - 12)) / Math.max(1, v.length - 1), y = (n) => h - 8 - (n / 100) * (h - 20);
  const line = v.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.score).toFixed(1)}`).join("");
  const badges = [...g.badges].sort((a, b) => !!b.earned - !!a.earned), earned = badges.filter((b) => b.earned).length;
  D.app.innerHTML = `<h1>Ta forme</h1>
    <button class="form" id="toDetail" aria-label="Voir le détail de ma forme"><b id="fn">${r.score ?? "–"}</b><span>${r.score == null ? "Donne le départ depuis le parcours pour avoir ta note." : `sur 100 ce matin.${prev ? `<br>${r.score > prev.score ? "En hausse" : r.score < prev.score ? "En baisse" : "Stable"} depuis la dernière fois.` : ""}<br><u>Voir le détail</u>`}</span></button>
    ${v.length > 1 ? `<svg class="curve devoile" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Ta forme sur ${v.length} matins"><path d="${line}L${x(v.length - 1)} ${h}L${x(0)} ${h}z" fill="#5b2f52"/><path d="${line}" fill="none" stroke="#ff6a3d" stroke-width="4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><p class="muted">${v.length} derniers matins.</p>` : `<p class="muted">Ta courbe se dessine à partir du deuxième matin.</p>`}
    <section class="toi"><div class="tenue" id="tenue"></div><button id="relook">Changer de look</button></section>
    <h2>Écussons, ${earned} sur ${badges.length}</h2><div class="patches">${badges.map((b, i) => `<div style="--i:${i % 9}" class="${b.earned ? "gagne" : "off"}" ${i > 8 ? "hidden" : ""}>${patch(b.id, !!b.earned)}<b>${D.esc(b.name)}</b><span>${b.earned ? new Date(b.earned + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : D.esc(b.desc)}</span></div>`).join("")}</div><button id="allB" style="width:100%">Voir tous les écussons</button>
    <h2>Niveau ${g.level.index}, ${D.esc(g.level.name)}</h2><div class="xpbar"><i style="width:${g.level.progress}%"></i></div><p class="muted">${g.level.next ? `Encore ${g.level.toNext.toLocaleString("fr-FR")} points pour passer ${D.esc(g.level.next)}.` : "Dernier niveau atteint."}</p>
    <div class="menu">${[["goal", "Mon objectif"], ["settings", "Montre et réglages"]].map(([k, l]) => `<button data-go="${k}">${l}</button>`).join("")}</div>`;
  if (r.score != null) count($("#fn"), 0, r.score); anime($("#tenue"), "pose"); $("#relook").onclick = relook;
  $("#toDetail").onclick = () => D.go(r.score == null ? "today" : "detail");
  $("#allB").onclick = (e) => { all(".patches [hidden]", (n) => (n.hidden = false)); e.target.remove(); };
  all("[data-go]", (b) => (b.onclick = () => D.go(b.dataset.go)));
}
