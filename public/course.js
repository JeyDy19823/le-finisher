// La descente : un tracé par jour, le même pour tout le monde, le serre-file aux trousses.
// `partie` contient toutes les règles, sans écran (testée à part) ; `jouer` la dessine.
import { pose, traits, enCanvas, serreFile, mix, eclaire } from "./coureur.js";

export const M = 22; // pixels du tracé pour un mètre
const G = 2000, SAUT = 640, MAXI = 5, TOUR = 400; // TOUR : mètres par moment de la journée
const QUAND = ["aube", "jour", "soir", "nuit"];
export const sol = (x) => x * 0.16 + Math.sin(x / 210) * 26 + Math.sin(x / 97 + 1.3) * 13;
const allure = (x) => 245 + 190 * Math.min(1, x / M / 1800);
const hasard = (txt) => { let h = 2166136261; for (const c of txt) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export function partie({ date, avance = 2, gear = {} }) {
  const r = hasard("descente " + date), plein = Math.min(MAXI, avance);
  const s = { x: 0, y: sol(0), vy: 0, auSol: true, t: 0, temps: 0, avance: plein, plein, mult: 1, suite: 0, bonus: 0, prises: 0, inv: 0, lent: 0, fini: false, obst: [], bal: [], portes: 0, ev: [], appui: false, bloque: null };
  const decalage = gear.chaussures ? 100 : 0;
  let gen = 640, tampon = 0, coyote = 0, sauts = 0;
  const suite = () => {
    const v = allure(gen), d = Math.min(1, gen / M / 1800), k = r(), x = gen, m = x / M;
    let o;
    if (m > 130 && k < 0.34) o = { type: "crevasse", x, l: v * (0.3 + 0.17 * r()) };
    else if (m > 420 && k < 0.52) o = { type: "duo", x, l: 62, h: 30 };
    else if (k < 0.76) o = { type: "tronc", x, l: 40, h: 21 };
    else o = { type: "rocher", x, l: 30, h: 26 + Math.round(r() * 10) };
    s.obst.push(o);
    if (r() < 0.62) for (let i = -2; i <= 2; i++) s.bal.push({ x: x + o.l / 2 + i * v * 0.12, h: 104 - i * i * 13 });
    const saute = v * (1.5 - 0.5 * d + r() * 0.7);
    if (r() < 0.55) for (let i = 0; i < 4; i++) s.bal.push({ x: x + o.l + saute * 0.42 + i * 30, h: 26 });
    gen += o.l + saute;
  };
  const dit = (type, plus) => s.ev.push({ type, ...plus });
  const chute = () => {
    if (s.inv > 0 || s.fini) return;
    s.avance--; s.inv = 1.5; s.lent = 1; s.mult = 1; s.suite = 0; dit("chute");
    if (s.avance <= 0) { s.fini = true; dit("fin"); }
  };
  const gagne = (n) => { const q = n * s.mult; s.bonus += q; s.prises++; return q; };
  s.metres = () => Math.floor(s.x / M) + decalage;
  s.score = () => Math.round((s.metres() + s.bonus) * (gear.dossard ? 1.2 : 1));
  s.nuit = () => Math.floor(s.x / M / TOUR) % 4 === 3;
  s.presse = () => { tampon = 0.13; s.appui = true; };
  s.lache = () => { s.appui = false; };
  s.pas = (dt) => {
    while (gen < s.x + 1400) suite();
    s.temps += dt; s.inv = Math.max(0, s.inv - dt); s.lent = Math.max(0, s.lent - dt / 0.9); tampon -= dt; coyote -= dt;
    const v = s.fini ? 60 : allure(s.x) * (1 - 0.45 * s.lent);
    s.x += v * dt; s.t += (v * dt) / 19;
    const trou = s.obst.find((o) => o.type === "crevasse" && s.x > o.x && s.x < o.x + o.l), y0 = sol(s.x);
    if (tampon > 0 && (coyote > 0 || s.auSol || (gear.batons && sauts < 2)) && !s.fini) {
      const deux = !(coyote > 0 || s.auSol);
      s.vy = -SAUT * (deux ? 0.86 : 1); s.auSol = false; coyote = 0; tampon = 0; sauts = deux ? 2 : 1; dit("saut");
    }
    if (s.auSol) {
      if (trou) { s.auSol = false; s.vy = 40; coyote = 0.07; if (!sauts) sauts = 1; } else { s.y = y0; }
    } else {
      s.vy += G * (s.vy < 0 && s.appui ? 0.62 : 1) * dt;
      if (gear.cape && s.appui && s.vy > 170) s.vy = 170;
      s.y += s.vy * dt;
      if (trou) { if (s.y > y0 + 78) { chute(); s.x = trou.x + trou.l + 14; s.y = sol(s.x) - 70; s.vy = 0; s.auSol = false; sauts = 2; } } else if (s.y >= y0 && s.vy > 0) {
        s.y = y0; s.auSol = true; coyote = 0.07; sauts = 0; dit("pose", { fort: s.vy > 560 }); s.vy = 0;
      } else if (s.y > y0) s.y = y0;
    }
    const haut = sol(s.x) - s.y;
    for (const o of s.obst) {
      if (o.type === "crevasse" || o.vu) continue;
      if (s.x > o.x - 6 && s.x < o.x + o.l + 4) { if (haut < o.h * 0.72) { if (!s.inv) o.vu = true; chute(); } else o.ras = Math.min(o.ras ?? 99, haut - o.h); }
      else if (s.x > o.x + o.l + 4) { o.vu = true; if (o.ras != null && o.ras < 13 && !s.fini) dit("frole", { n: gagne(10) }); }
    }
    for (const b of s.bal) {
      if (b.pris || Math.abs(b.x - s.x) > 24) continue;
      const by = sol(b.x) - b.h;
      if (by > s.y - 62 && by < s.y + 10 && !s.fini) { b.pris = true; gagne(5 * (gear.frontale && s.nuit() ? 2 : 1)); if (++s.suite % 10 === 0 && s.mult < 5) { s.mult++; dit("mult"); } dit("balise", { x: b.x, y: by }); }
    }
    const porte = Math.floor(s.x / M / 500);
    if (porte > s.portes) { s.portes = porte; if (s.avance < s.plein && !s.fini) s.avance++; dit("porte", { m: porte * 500 + decalage }); }
    if (s.obst[0] && s.obst[0].x + s.obst[0].l < s.x - 500) s.obst.shift();
    while (s.bal[0] && s.bal[0].x < s.x - 400) s.bal.shift();
  };
  return s;
}

// ---------- À l'écran ----------
const LARGE = 390, ICI = 128;
const crete = (x, s, a) => { const k = x / 150 + s, i = Math.floor(k), t = k - i, r = (n) => { const v = Math.sin(n * 91.7 + s) * 4375.5; return v - Math.floor(v); }; return a * (r(i) + (r(i + 1) - r(i)) * t); };
export function jouer(box, { date, avance, gear, couleur, saison, meteo, fantome, calme }) {
  const s = partie({ date, avance, gear }), PAL = QUAND.map((q) => eclaire(saison.sky, q)), neige = saison.snow;
  box.innerHTML = `<canvas aria-label="La descente. Touche l'écran ou la barre d'espace pour sauter."></canvas><div class="tdb"><div><b id="cm">0</b><span>mètres</span></div><div id="ca" aria-label="Avance sur le serre-file"></div><div><b id="cs">0</b><span id="cx">points</span></div></div><div class="crie" id="crie" aria-live="polite"></div>`;
  const cv = box.querySelector("canvas"), g = cv.getContext("2d"), $ = (i) => box.querySelector("#" + i);
  let k = 1, H = 700, dpr = 1, raf = 0, vivant = true, pause = true, prec = 0, camY = 0, secousse = 0, derriere = -60, retard = 0, eclat = 0;
  const pouf = [], textes = [], trace = [], trainee = [];
  const taille = () => { const w = box.clientWidth, h = box.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); k = w / LARGE; H = h / k; cv.width = w * dpr; cv.height = h * dpr; };
  taille(); addEventListener("resize", taille);
  const crie = (t) => { const e = $("crie"); e.textContent = t; e.classList.remove("on"); void e.offsetWidth; e.classList.add("on"); };
  const poudre = (x, y, n, c, f = 1) => { for (let i = 0; i < n; i++) pouf.push({ x, y, vx: (Math.random() - 0.6) * 170 * f, vy: -Math.random() * 190 * f, r: 1.5 + Math.random() * 3.5, v: 1, c }); };
  let fin; const attend = new Promise((r) => (fin = r));

  function dessine(dt) {
    const m = s.x / M, i = Math.floor(m / TOUR), f = Math.min(1, Math.max(0, (m - i * TOUR - (TOUR - 70)) / 70)), A = PAL[i % 4], Z = PAL[(i + 1) % 4], P = f ? A.map((c, j) => mix(c, Z[j], f)) : A;
    const noir = [0, 0, 0, 1][i % 4] * (1 - f) + [0, 0, 1, 0][i % 4] * f;
    const cx = s.x - ICI; camY += (sol(s.x + 70) - camY) * Math.min(1, dt * 7);
    const tr = secousse > 0 && !calme ? Math.sin(s.temps * 90) * secousse * 9 : 0, oy = H * 0.64 - camY + tr, Y = (x) => sol(x) + oy;
    g.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
    let gr = g.createLinearGradient(0, 0, 0, H * 0.75); gr.addColorStop(0, P[0]); gr.addColorStop(0.55, P[1]); gr.addColorStop(1, P[2]);
    g.fillStyle = gr; g.fillRect(0, 0, LARGE, H);
    if (noir > 0) { g.fillStyle = "#fff"; for (let n = 0; n < 46; n++) { g.globalAlpha = noir * (0.35 + 0.5 * Math.abs(Math.sin(s.temps * 1.4 + n * 2))); g.fillRect((Math.abs(Math.sin(n * 12.99) * 43758.5) % 1) * LARGE, (Math.abs(Math.sin(n * 78.2) * 24634.6) % 1) * H * 0.42, n % 5 ? 1.6 : 2.6, n % 5 ? 1.6 : 2.6); } g.globalAlpha = 1; }
    const av = (m % TOUR) / TOUR; g.fillStyle = P[3]; g.beginPath(); g.arc(300 - av * 40, H * (0.2 + 0.1 * av), noir > 0.5 ? 24 : 38, 0, 7); g.fill();
    const chaine = (v, b, a, c, sd, w) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= LARGE + 9; x += 9) g.lineTo(x, b - crete(x + cx * v, sd, a)); g.lineTo(LARGE + 9, H); g.fillStyle = c; g.fill(); if (w) { g.beginPath(); for (let x = 0; x <= LARGE + 9; x += 9) g.lineTo(x, b - crete(x + cx * v, sd, a) + 4); g.strokeStyle = w; g.lineWidth = 8; g.stroke(); } };
    const bl = (q) => neige && mix("#ffffff", P[q], 0.25 + noir * 0.35);
    chaine(0.05, H * 0.53, H * 0.2, P[4], 3, bl(4)); chaine(0.13, H * 0.6, H * 0.17, P[5], 8, bl(5)); chaine(0.32, H * 0.67, H * 0.13, P[6], 14);
    // Sapins derrière la piste
    g.fillStyle = mix(P[7], "#0f0a16", 0.35);
    for (let n = Math.floor(cx * 0.8 / 46) - 1; n < Math.floor(cx * 0.8 / 46) + 11; n++) { const q = Math.abs(Math.sin(n * 12.9) * 43758) % 1; if (q < 0.35) continue; const x = n * 46 - cx * 0.8 + q * 20, h = 34 + q * 44, y = Y(cx + x) + 6; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * 0.26, y); g.lineTo(x - h * 0.26, y); g.fill(); }
    // Sol
    gr = g.createLinearGradient(0, H * 0.5, 0, H); gr.addColorStop(0, P[7]); gr.addColorStop(1, "#1d1429");
    g.beginPath(); g.moveTo(-6, H); for (let x = -6; x <= LARGE + 6; x += 6) g.lineTo(x, Y(cx + x)); g.lineTo(LARGE + 6, H); g.fillStyle = gr; g.fill();
    const trous = s.obst.filter((o) => o.type === "crevasse" && o.x < cx + LARGE + 20 && o.x + o.l > cx - 20);
    g.strokeStyle = neige ? mix("#ffffff", P[7], noir * 0.4) : mix(P[2], "#ffffff", 0.35); g.lineWidth = neige ? 9 : 4; g.lineCap = "butt"; g.beginPath(); let leve = true;
    for (let x = -6; x <= LARGE + 6; x += 3) { if (trous.some((o) => cx + x > o.x && cx + x < o.x + o.l)) { leve = true; continue; } const y = Y(cx + x) + (neige ? 3 : 1); leve ? g.moveTo(x, y) : g.lineTo(x, y); leve = false; } g.stroke();
    for (const o of trous) { const a = o.x - cx, b = a + o.l; g.beginPath(); g.moveTo(a, Y(o.x) - 3); g.lineTo(b, Y(o.x + o.l) - 3); g.lineTo(b - 9, H * 0.86); g.lineTo(b - 15, H + 9); g.lineTo(a + 12, H + 9); g.lineTo(a + 7, H * 0.8); g.closePath(); gr = g.createLinearGradient(0, Y(o.x), 0, H); gr.addColorStop(0, mix(P[1], "#1d1429", 0.55)); gr.addColorStop(0.55, "#0c0812"); g.fillStyle = gr; g.fill(); }
    // Porte tous les 500 m
    for (let q = Math.max(1, Math.floor(cx / M / 500)); q * 500 * M < cx + LARGE + 60; q++) { const x = q * 500 * M - cx, y = Y(cx + x); if (x < -80) continue; g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 44, y + 4); g.lineTo(x - 44, y - 128); g.lineTo(x + 44, y - 128); g.lineTo(x + 44, y + 4); g.stroke(); g.fillStyle = "#ff6a3d"; g.fillRect(x - 50, y - 150, 100, 30); g.fillStyle = "#1d1429"; g.font = "700 22px 'Barlow Condensed'"; g.textAlign = "center"; g.fillText(`${(q * 500 + (gear.chaussures ? 100 : 0)).toLocaleString("fr-FR")} m`, x, y - 128); }
    for (const o of s.obst) {
      const x = o.x - cx; if (o.type === "crevasse" || x > LARGE + 60 || x < -90) continue; const y = Y(o.x + o.l / 2) + 5;
      if (o.type === "tronc") { g.fillStyle = "#5e3527"; g.beginPath(); g.roundRect(x, y - o.h - 3, o.l, o.h, 9); g.fill(); g.fillStyle = "#e0a36c"; g.beginPath(); g.ellipse(x + 5, y - o.h / 2 - 3, 6, o.h / 2, 0, 0, 7); g.fill(); g.strokeStyle = "#5e3527"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x + 5, y - o.h / 2 - 3, 3, o.h / 4, 0, 0, 7); g.stroke(); if (neige) { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(x + 8, y - o.h - 6, o.l - 9, 6, 3); g.fill(); } }
      else for (const [d, h] of o.type === "duo" ? [[0, o.h - 4], [31, o.h]] : [[0, o.h]]) { const X = x + d; g.fillStyle = "#7b688e"; g.beginPath(); g.moveTo(X - 3, y); g.lineTo(X + 4, y - h * 0.72); g.lineTo(X + 14, y - h - 4); g.lineTo(X + 25, y - h * 0.66); g.lineTo(X + 33, y); g.fill(); g.fillStyle = neige ? "#fff" : "#d3c6df"; g.beginPath(); g.moveTo(X + 4, y - h * 0.72); g.lineTo(X + 14, y - h - 4); g.lineTo(X + 25, y - h * 0.66); g.lineTo(X + 15, y - h * 0.56); g.fill(); }
    }
    // Balises
    for (const b of s.bal) { const x = b.x - cx; if (b.pris || x < -20 || x > LARGE + 20) continue; const y = Y(b.x) - b.h + Math.sin(s.temps * 4 + b.x) * 2.5; g.fillStyle = "rgba(255,210,94,.28)"; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = "#ffd25e"; g.strokeStyle = "#1d1429"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 7, y); g.lineTo(x, y + 8); g.lineTo(x - 7, y); g.closePath(); g.fill(); g.stroke(); }
    const met = (x, y, L, r = 0, e = 1.35) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(e, e); enCanvas(g, L); g.restore(); };
    const pente = (x) => Math.atan2(sol(x + 14) - sol(x - 14), 28) * 0.6;
    // Ta meilleure trace du jour
    if (fantome) { const j = Math.min(fantome.length - 1, s.temps * 10), a = fantome[Math.floor(j)], b = fantome[Math.min(fantome.length - 1, Math.ceil(j))], z = j % 1, gx = a[0] + (b[0] - a[0]) * z, gh = a[1] + (b[1] - a[1]) * z; if (j < fantome.length - 1 && Math.abs(gx - s.x) < 280) { g.globalAlpha = 0.38; met(gx - cx, Y(gx) - gh, traits(pose(gx / 19, gh > 4 ? "saut" : "court"), "#fff", "#fff")); g.globalAlpha = 1; } }
    // Serre-file
    const vise = s.fini ? ICI - 16 : s.avance >= 3 ? -60 : s.avance === 2 ? 22 : 64; derriere += (vise - derriere) * Math.min(1, dt * (s.fini ? 5 : 2.2));
    if (derriere > -40) { const x = cx + derriere; let h = 0; for (const o of s.obst) { const c = o.x + o.l / 2, R = o.l / 2 + 62, d = Math.abs(x - c); if (d < R) h = Math.max(h, 66 * (1 - (d / R) ** 2)); } met(derriere, Y(x) - h, serreFile(x / 19, h > 5 ? "saut" : "court"), pente(x), 1.42); }
    // Coureur
    const py = s.y + oy;
    if (s.mult > 1) { trainee.push([s.x, s.y - 24]); if (trainee.length > 9 + s.mult * 4) trainee.shift(); g.lineCap = "round"; for (let n = 1; n < trainee.length; n++) { g.globalAlpha = (n / trainee.length) * 0.75; g.strokeStyle = ["", "", "#ffe2b8", "#ffc48a", "#ff8f5e", "#ff6a3d"][s.mult]; g.lineWidth = (n / trainee.length) * (3 + s.mult * 2.2); g.beginPath(); g.moveTo(trainee[n - 1][0] - cx, trainee[n - 1][1] + oy); g.lineTo(trainee[n][0] - cx, trainee[n][1] + oy); g.stroke(); } g.globalAlpha = 1; } else trainee.length = 0;
    if (noir > 0.3 && gear.frontale) { gr = g.createLinearGradient(ICI, 0, ICI + 210, 0); gr.addColorStop(0, `rgba(255,244,184,${0.5 * noir})`); gr.addColorStop(1, "rgba(255,244,184,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(ICI + 10, py - 58); g.lineTo(ICI + 220, py - 78); g.lineTo(ICI + 220, py + 66); g.fill(); }
    if (!s.inv || Math.floor(s.temps * 14) % 2 || s.fini) met(ICI, py, traits(pose(s.t, s.auSol ? "court" : "saut"), couleur, noir > 0.4 || !neige ? "#fff" : "#1d1429", gear), s.auSol ? pente(s.x) : Math.max(-0.25, Math.min(0.35, s.vy / 1500)));
    for (let n = pouf.length; n--; ) { const q = pouf[n]; q.v -= dt * 1.7; if (q.v <= 0) { pouf.splice(n, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; g.globalAlpha = q.v; g.fillStyle = q.c; g.beginPath(); g.arc(q.x - cx, q.y + oy, q.r, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.font = "700 24px 'Barlow Condensed'"; g.textAlign = "center"; g.lineJoin = "round";
    for (let n = textes.length; n--; ) { const q = textes[n]; q.v -= dt * 1.3; if (q.v <= 0) { textes.splice(n, 1); continue; } g.globalAlpha = Math.min(1, q.v * 2); g.strokeStyle = "#1d1429"; g.lineWidth = 5; g.fillStyle = q.c; g.strokeText(q.t, ICI + 6, py - 84 - (1 - q.v) * 34); g.fillText(q.t, ICI + 6, py - 84 - (1 - q.v) * 34); } g.globalAlpha = 1;
    if (!calme && (meteo === "neige" || meteo === "averse")) { g.fillStyle = "#fff"; g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.4; for (let n = 0; n < 40; n++) { const z = 0.5 + (n % 5) * 0.2, x = (((n * 97.3 - cx * z * 0.6 - s.temps * 22) % 410) + 410) % 410 - 10, y = (n * 61.7 + s.temps * (meteo === "neige" ? 70 : 620) * z) % H; if (meteo === "neige") { g.beginPath(); g.arc(x, y, 1.2 + z * 1.7, 0, 7); g.fill(); } else { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 17); g.stroke(); } } }
    if (eclat > 0) { g.fillStyle = `rgba(255,255,255,${eclat * 0.35})`; g.fillRect(0, 0, LARGE, H); }
    box.classList.toggle("sombre", noir > 0.4 || (i % 4 === 2 && !f));
  }
  const pose0 = {};
  const ecrit = (id, v) => { if (pose0[id] !== v) { pose0[id] = v; $(id).textContent = v; } };
  function tableau() {
    ecrit("cm", s.metres().toLocaleString("fr-FR")); ecrit("cs", s.score().toLocaleString("fr-FR")); ecrit("cx", s.mult > 1 ? `points, balises ×${s.mult}` : "points");
    if (pose0.a !== s.avance) { pose0.a = s.avance; $("ca").innerHTML = Array.from({ length: s.plein }, (_, i) => `<i class="${i < s.avance ? "on" : ""}"></i>`).join(""); $("ca").classList.toggle("chaud", s.avance === 1); }
  }
  const evenements = () => {
    for (const e of s.ev.splice(0)) {
      const terre = neige ? "#fff" : "#e8b98c";
      if (e.type === "saut") poudre(s.x - 6, s.y, 5, terre, 0.6);
      if (e.type === "pose") poudre(s.x, s.y, e.fort ? 11 : 5, terre, e.fort ? 0.9 : 0.5);
      if (e.type === "balise") poudre(e.x, e.y, 6, "#ffd25e", 0.7);
      if (e.type === "frole") textes.push({ t: `Frôlé +${e.n}`, v: 1, c: "#8fd0c0" });
      if (e.type === "mult") { crie(`Balises ×${s.mult}`); poudre(s.x, s.y - 30, 16, "#ff6a3d", 1.3); }
      if (e.type === "porte") { crie(`${e.m.toLocaleString("fr-FR")} m`); eclat = 1; }
      if (e.type === "chute") { secousse = 1; poudre(s.x, s.y - 10, 18, terre, 1.4); navigator.vibrate?.(60); if (s.avance === 1) crie("Il est juste derrière"); }
      if (e.type === "fin") crie("Rattrapé");
    }
  };
  function boucle(t) {
    if (!vivant) return;
    if (!box.isConnected) return stop();
    const dt = Math.min(0.034, (t - prec) / 1000 || 0); prec = t;
    if (!pause) {
      const e = dt * (s.fini ? 0.45 : 1); s.pas(e / 2); s.pas(e / 2); evenements(); tableau();
      if (s.auSol && !s.fini && Math.random() < dt * 14) poudre(s.x - 8, s.y, 1, neige ? "#fff" : "#e8b98c", 0.5);
      while (trace.length <= s.temps * 10 && trace.length < 3000) trace.push([Math.round(s.x), Math.max(0, Math.round(sol(s.x) - s.y))]);
      if (s.fini && (retard += dt) > 1.5) { stop(); fin({ m: s.metres(), s: s.score(), b: s.prises, trace }); return; }
    }
    secousse = Math.max(0, secousse - dt * 2.6); eclat = Math.max(0, eclat - dt * 2.5);
    dessine(dt); raf = requestAnimationFrame(boucle);
  }
  const bas = (e) => { e.preventDefault(); if (!pause) s.presse(); }, haut = () => s.lache();
  const touche = (e) => { if (![" ", "ArrowUp", "Enter"].includes(e.key) || e.target.closest?.("button")) return; e.preventDefault(); if (e.type === "keyup") haut(); else if (!e.repeat && !pause) s.presse(); };
  cv.addEventListener("pointerdown", bas); addEventListener("pointerup", haut); addEventListener("pointercancel", haut); addEventListener("keydown", touche); addEventListener("keyup", touche);
  cv.addEventListener("contextmenu", (e) => e.preventDefault());
  function stop() { vivant = false; cancelAnimationFrame(raf); removeEventListener("resize", taille); removeEventListener("pointerup", haut); removeEventListener("pointercancel", haut); removeEventListener("keydown", touche); removeEventListener("keyup", touche); document.removeEventListener("visibilitychange", cache); }
  async function compte() { for (const n of ["3", "2", "1", "Va !"]) { if (!vivant) return; crie(n); await new Promise((r) => setTimeout(r, n === "Va !" ? 60 : 620)); } pause = false; }
  // Un appel ou une notification ne coûte pas la partie.
  const cache = () => { if (!document.hidden || pause || s.fini) return; pause = true; s.lache(); const b = document.createElement("button"); b.className = "cta reprendre"; b.textContent = "Reprendre"; b.onclick = () => { b.remove(); compte(); }; box.appendChild(b); };
  document.addEventListener("visibilitychange", cache);
  camY = sol(70); tableau(); raf = requestAnimationFrame((t) => { prec = t; boucle(t); }); compte();
  return { fin: attend, stop, etat: s };
}
