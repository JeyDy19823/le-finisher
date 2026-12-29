// La descente : un tracé par jour, le même pour tout le monde, le serre-file aux trousses.
// `partie` contient toutes les règles, sans écran (testée à part) ; `jouer` la dessine.
import { pose, traits, enCanvas, serreFile, mix, eclaire } from "./coureur.js";

export const M = 22; // pixels du tracé pour un mètre
const G = 2000, MAXI = 5, TOUR = 400; // TOUR : mètres par moment de la journée
const QUAND = ["aube", "jour", "soir", "nuit"];
export const sol = (x) => x * 0.16 + Math.sin(x / 210) * 26 + Math.sin(x / 97 + 1.3) * 13;
const allure = (x) => 245 + 190 * Math.min(1, x / M / 1800);
const hasard = (txt) => { let h = 2166136261; for (const c of txt) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// Ce qui se ramasse en chemin.
const OBJETS = ["turbo", "aimant", "bouclier"];
export function partie({ date, avance = 2, gear = {}, atelier = {} }) {
  const SAUT = 640 * (1 + 0.045 * (atelier.detente || 0)), portee = 24 + 9 * (atelier.aimant || 0), dureeTurbo = 2.4 + 0.5 * (atelier.turbo || 0), casque = atelier.casque || 0;
  const r = hasard("descente " + date), plein = Math.min(MAXI, avance);
  const s = { x: 0, y: sol(0), vy: 0, auSol: true, t: 0, temps: 0, avance: plein, plein, mult: 1, suite: 0, bonus: 0, prises: 0, inv: 0, lent: 0, fini: false, obst: [], bal: [], portes: 0, ev: [], appui: false, objets: [], glisse: 0, salto: 0, turbo: 0, aimant: 0, bouclier: casque > 0, propre: 0, st: { froles: 0, saltos: 0, glisses: 0, propre: 0, turbos: 0 } };
  const decalage = gear.chaussures ? 100 : 0;
  let gen = 640, tampon = 0, coyote = 0, sauts = 0;
  const suite = () => {
    const v = allure(gen), d = Math.min(1, gen / M / 1800), k = r(), x = gen, m = x / M;
    let o;
    if (m > 130 && k < 0.34) o = { type: "crevasse", x, l: v * (0.3 + 0.17 * r()) };
    else if (m > 190 && k < 0.46) o = { type: "branche", x, l: 58, h: 46 };
    else if (m > 300 && k < 0.55) o = { type: "tremplin", x, l: 62, h: 30 };
    else if (m > 420 && k < 0.66) o = { type: "duo", x, l: 62, h: 30 };
    else if (k < 0.83) o = { type: "tronc", x, l: 40, h: 21 };
    else o = { type: "rocher", x, l: 30, h: 26 + Math.round(r() * 10) };
    s.obst.push(o);
    const saute = v * (1.5 - 0.5 * d + r() * 0.7) + (o.type === "tremplin" ? v * 0.85 : 0);
    if (o.type === "branche") { if (r() < 0.7) for (let i = 0; i < 3; i++) s.bal.push({ x: x + 6 + i * 24, h: 14 }); r(); }
    else if (o.type === "tremplin") for (let i = 0; i < 6; i++) s.bal.push({ x: x + o.l + v * (0.12 + i * 0.14), h: 118 + 78 * Math.sin((i + 0.6) * 0.52) });
    else if (r() < 0.62) for (let i = -2; i <= 2; i++) s.bal.push({ x: x + o.l / 2 + i * v * 0.12, h: 104 - i * i * 13 });
    if (o.type !== "tremplin" && m > 60 && r() < 0.17) s.objets.push({ type: OBJETS[Math.floor(r() * 3)], x: x + o.l + saute * 0.62, h: 74 });
    else if (o.type !== "tremplin" && r() < 0.55) for (let i = 0; i < 4; i++) s.bal.push({ x: x + o.l + saute * 0.42 + i * 30, h: 26 });
    gen += o.l + saute;
  };
  const dit = (type, plus) => s.ev.push({ type, ...plus });
  const chute = () => {
    if (s.inv > 0 || s.fini || s.turbo > 0) return;
    if (s.bouclier) { s.bouclier = false; s.inv = 1.2; dit("pare"); return; }
    s.avance--; s.inv = 1.5; s.lent = 1; s.mult = 1; s.suite = 0; s.propre = 0; s.glisse = 0; dit("chute");
    if (s.avance <= 0) { s.fini = true; dit("fin"); }
  };
  const gagne = (n) => { const q = n * s.mult; s.bonus += q; s.prises++; return q; };
  s.metres = () => Math.floor(s.x / M) + decalage;
  s.score = () => Math.round((s.metres() + s.bonus) * (gear.dossard ? 1.2 : 1));
  s.nuit = () => Math.floor(s.x / M / TOUR) % 4 === 3;
  s.presse = () => { tampon = 0.13; s.appui = true; };
  s.lache = () => { s.appui = false; };
  // Vers le bas : glisse au sol, plonge en l'air puis glisse à la réception.
  s.baisse = () => { tampon = 0; s.appui = false; if (s.fini) return; if (s.auSol) { s.glisse = 0.62; dit("glisse"); } else { s.vy = Math.max(s.vy, 980); s.plonge = true; } };
  s.pas = (dt) => {
    while (gen < s.x + 1400) suite();
    s.temps += dt; s.inv = Math.max(0, s.inv - dt); s.lent = Math.max(0, s.lent - dt / 0.9); tampon -= dt; coyote -= dt; s.glisse = Math.max(0, s.glisse - dt); s.aimant = Math.max(0, s.aimant - dt);
    if (s.turbo > 0 && (s.turbo -= dt) <= 0) { s.turbo = 0; s.inv = Math.max(s.inv, 0.7); }
    const v = s.fini ? 60 : allure(s.x) * (1 - 0.45 * s.lent) * (s.turbo > 0 ? 1.75 : 1), x0 = s.x;
    s.x += v * dt; if (!s.fini) { s.propre += v * dt; s.st.propre = Math.max(s.st.propre, Math.floor(s.propre / M)); } s.t += (v * dt) / 19;
    const trou = s.obst.find((o) => o.type === "crevasse" && s.x > o.x && s.x < o.x + o.l && !(s.turbo > 0)), y0 = sol(s.x);
    if (tampon > 0 && (coyote > 0 || s.auSol || (gear.batons && sauts < 2)) && !s.fini) {
      const deux = !(coyote > 0 || s.auSol);
      s.vy = -SAUT * (deux ? 0.86 : 1); s.auSol = false; coyote = 0; tampon = 0; s.glisse = 0; s.plonge = false; sauts = deux ? 2 : 1; dit("saut");
    }
    const rampe = s.obst.find((o) => o.type === "tremplin" && x0 < o.x + o.l && s.x >= o.x + o.l);
    if (rampe && s.auSol && !s.fini) { s.vy = -880; s.y = y0 - rampe.h; s.auSol = false; sauts = 1; s.glisse = 0; s.plonge = false; s.salto = 0.0001; dit("tremplin"); }
    if (s.salto) { s.salto = Math.min(1, s.salto + dt / 0.72); }
    if (s.auSol) {
      if (trou) { s.auSol = false; s.vy = 40; coyote = 0.07; if (!sauts) sauts = 1; } else { s.y = y0; }
    } else {
      s.vy += G * (s.vy < 0 && s.appui ? 0.62 : 1) * dt;
      if (gear.cape && !s.plonge && s.appui && s.vy > 170) s.vy = 170;
      s.y += s.vy * dt;
      if (trou) { if (s.y > y0 + 78) { chute(); s.x = trou.x + trou.l + 14; s.y = sol(s.x) - 70; s.vy = 0; s.auSol = false; sauts = 2; } } else if (s.y >= y0 && s.vy > 0) {
        s.y = y0; s.auSol = true; coyote = 0.07; sauts = 0; dit("pose", { fort: s.vy > 560 }); s.vy = 0;
        if (s.salto) { if (s.salto >= 1 && !s.fini) { s.st.saltos++; dit("salto", { n: gagne(20) }); } s.salto = 0; }
        if (s.plonge) { s.plonge = false; s.glisse = 0.34; }
      } else if (s.y > y0) s.y = y0;
    }
    const haut = sol(s.x) - s.y;
    for (const o of s.obst) {
      if (o.type === "crevasse" || o.type === "tremplin" || o.vu) continue;
      if (s.turbo > 0 && s.x > o.x - 12 && s.x < o.x + o.l) { o.vu = o.casse = true; s.st.turbos++; dit("casse", { x: o.x + o.l / 2, n: gagne(8) }); continue; }
      if (o.type === "branche") {
        if (s.x > o.x + 4 && s.x < o.x + o.l - 4) { if (haut < 116 && !(s.glisse > 0 && haut < 30)) { if (!s.inv) o.vu = true; chute(); } else if (haut < 30) o.dessous = true; }
        else if (s.x >= o.x + o.l - 4) { o.vu = true; if (o.dessous && !s.fini) { s.st.glisses++; dit("dessous", { n: gagne(10) }); } }
        continue;
      }
      if (s.x > o.x - 6 && s.x < o.x + o.l + 4) { if (haut < o.h * 0.72) { if (!s.inv) o.vu = true; chute(); } else o.ras = Math.min(o.ras ?? 99, haut - o.h); }
      else if (s.x > o.x + o.l + 4) { o.vu = true; if (o.ras != null && o.ras < 13 && !s.fini) { s.st.froles++; dit("frole", { n: gagne(10) }); } }
    }
    for (const b of s.bal) {
      if (b.pris) continue;
      if (s.aimant > 0 && b.x - s.x < 175 && b.x > s.x - 40 && !b.vole) b.vole = 0.001;
      if (b.vole) { b.vole = Math.min(1, b.vole + dt * 4.5); b.x += (s.x - b.x) * b.vole * 0.35; b.h += (haut + 26 - b.h) * b.vole * 0.35; }
      if (Math.abs(b.x - s.x) > portee) continue;
      const by = sol(b.x) - b.h;
      if (by > s.y - 48 - portee && by < s.y + 8 + portee / 6 && !s.fini) { b.pris = true; gagne(5 * (gear.frontale && s.nuit() ? 2 : 1)); if (++s.suite % 10 === 0 && s.mult < 5) { s.mult++; dit("mult"); } dit("balise", { x: b.x, y: by }); }
    }
    for (const o of s.objets) if (!o.pris && Math.abs(o.x - s.x) < 26 && Math.abs(haut + 30 - o.h) < 58 && !s.fini) { o.pris = true; if (o.type === "turbo") { s.turbo = dureeTurbo; s.lent = 0; s.glisse = 0; } else if (o.type === "aimant") s.aimant = 7; else s.bouclier = true; dit("objet", { quoi: o.type }); }
    while (s.objets[0] && s.objets[0].x < s.x - 400) s.objets.shift();
    const porte = Math.floor(s.x / M / 500);
    if (porte > s.portes) { s.portes = porte; if (s.avance < s.plein && !s.fini) s.avance++; if (casque > 1 && (porte % (5 - casque) === 0)) s.bouclier = true; dit("porte", { m: porte * 500 + decalage }); }
    if (s.obst[0] && s.obst[0].x + s.obst[0].l < s.x - 500) s.obst.shift();
    while (s.bal[0] && s.bal[0].x < s.x - 400) s.bal.shift();
  };
  return s;
}

// ---------- À l'écran ----------
const LG = 390, ICI = 128;
function icone(g, t) {
  g.fillStyle = g.strokeStyle = "#1d1429"; g.lineCap = "butt"; g.beginPath();
  if (t === "turbo") { g.moveTo(3, -11); g.lineTo(-7, 2); g.lineTo(-1, 2); g.lineTo(-3, 11); g.lineTo(7, -3); g.lineTo(1, -3); g.closePath(); g.fill(); }
  else if (t === "aimant") { g.lineWidth = 5; g.arc(0, 0, 6.5, 0, Math.PI, false); g.moveTo(-6.5, 0); g.lineTo(-6.5, -8); g.moveTo(6.5, 0); g.lineTo(6.5, -8); g.stroke(); g.fillStyle = "#fff"; g.fillRect(-9, -9, 5, 4); g.fillRect(4, -9, 5, 4); }
  else { g.moveTo(0, -10); g.lineTo(8, -7); g.quadraticCurveTo(8, 6, 0, 11); g.quadraticCurveTo(-8, 6, -8, -7); g.closePath(); g.fill(); }
}
const crete = (x, s, a) => { const k = x / 150 + s, i = Math.floor(k), t = k - i, r = (n) => { const v = Math.sin(n * 91.7 + s) * 4375.5; return v - Math.floor(v); }; return a * (r(i) + (r(i + 1) - r(i)) * t); };
export function jouer(box, { date, avance, gear, atelier, look, saison, meteo, fantome, calme }) {
  const s = partie({ date, avance, gear, atelier }), PAL = QUAND.map((q) => eclaire(saison.sky, q)), neige = saison.snow;
  box.innerHTML = `<canvas aria-label="La descente. Touche pour sauter, glisse vers le bas pour passer dessous."></canvas><div class="tdb"><div><b id="cm">0</b><span>mètres</span></div><div id="ca" aria-label="Avance sur le serre-file"></div><div><b id="cs">0</b><span id="cx">points</span></div></div><div class="pouvoirs" id="cp"></div><div class="crie" id="crie" aria-live="polite"></div>`;
  const cv = box.querySelector("canvas"), g = cv.getContext("2d"), $ = (i) => box.querySelector("#" + i);
  let k = 1, H = 700, dpr = 1, raf = 0, vivant = true, pause = true, prec = 0, camY = 0, secousse = 0, derriere = -60, retard = 0, eclat = 0, gel = 0, flash = 0, zoom = 1;
  const pouf = [], textes = [], trace = [], trainee = [];
  const taille = () => { const w = box.clientWidth, h = box.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); k = w / LG; H = h / k; cv.width = w * dpr; cv.height = h * dpr; };
  taille(); addEventListener("resize", taille);
  const crie = (t) => { const e = $("crie"); e.textContent = t; e.classList.remove("on"); void e.offsetWidth; e.classList.add("on"); };
  const poudre = (x, y, n, c, f = 1) => { for (let i = 0; i < n; i++) pouf.push({ x, y, vx: (Math.random() - 0.6) * 170 * f, vy: -Math.random() * 190 * f, r: 1.5 + Math.random() * 3.5, v: 1, c }); };
  let fin; const attend = new Promise((r) => (fin = r));

  function dessine(dt) {
    const m = s.x / M, i = Math.floor(m / TOUR), f = Math.min(1, Math.max(0, (m - i * TOUR - (TOUR - 70)) / 70)), A = PAL[i % 4], Z = PAL[(i + 1) % 4], P = f ? A.map((c, j) => mix(c, Z[j], f)) : A;
    const noir = [0, 0, 0, 1][i % 4] * (1 - f) + [0, 0, 1, 0][i % 4] * f;
    const cx = s.x - ICI; camY += (sol(s.x + 70) - camY) * Math.min(1, dt * 7);
    const tr = secousse > 0 && !calme ? Math.sin(s.temps * 90) * secousse * 9 : 0, oy = H * 0.64 - camY + tr, Y = (x) => sol(x) + oy;
    // La caméra recule avec la vitesse et la hauteur, autour du coureur.
    const haut = sol(s.x) - s.y, zv = calme ? 1 : 1 - 0.1 * Math.min(1, s.turbo * 3) - Math.max(0, Math.min(0.12, (haut - 130) / 900)) + (s.fini ? 0.14 : 0); zoom += (zv - zoom) * Math.min(1, dt * 5);
    g.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); g.save();
    let gr = g.createLinearGradient(0, 0, 0, H * 0.75); gr.addColorStop(0, P[0]); gr.addColorStop(0.55, P[1]); gr.addColorStop(1, P[2]);
    g.fillStyle = gr; g.fillRect(0, 0, LG, H);
    if (noir > 0) { g.fillStyle = "#fff"; for (let n = 0; n < 46; n++) { g.globalAlpha = noir * (0.35 + 0.5 * Math.abs(Math.sin(s.temps * 1.4 + n * 2))); g.fillRect((Math.abs(Math.sin(n * 12.99) * 43758.5) % 1) * LG, (Math.abs(Math.sin(n * 78.2) * 24634.6) % 1) * H * 0.42, n % 5 ? 1.6 : 2.6, n % 5 ? 1.6 : 2.6); } g.globalAlpha = 1; }
    const av = (m % TOUR) / TOUR; g.fillStyle = P[3]; g.beginPath(); g.arc(300 - av * 40, H * (0.2 + 0.1 * av), noir > 0.5 ? 24 : 38, 0, 7); g.fill();
    const chaine = (v, b, a, c, sd, w) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= LG + 9; x += 9) g.lineTo(x, b - crete(x + cx * v, sd, a)); g.lineTo(LG + 9, H); g.fillStyle = c; g.fill(); if (w) { g.beginPath(); for (let x = 0; x <= LG + 9; x += 9) g.lineTo(x, b - crete(x + cx * v, sd, a) + 4); g.strokeStyle = w; g.lineWidth = 8; g.stroke(); } };
    const bl = (q) => neige && mix("#ffffff", P[q], 0.25 + noir * 0.35);
    chaine(0.05, H * 0.53, H * 0.2, P[4], 3, bl(4)); chaine(0.13, H * 0.6, H * 0.17, P[5], 8, bl(5)); chaine(0.32, H * 0.67, H * 0.13, P[6], 14);
    // Tout ce qui est proche suit le zoom.
    g.translate(ICI, H * 0.62); g.scale(zoom, zoom); g.translate(-ICI, -H * 0.62);
    const LARGE = Math.ceil(LG / Math.min(1, zoom)) + 8, H0 = -60;
    // Sapins derrière la piste
    g.fillStyle = mix(P[7], "#0f0a16", 0.35);
    for (let n = Math.floor(cx * 0.8 / 46) - 1; n < Math.floor(cx * 0.8 / 46) + 11; n++) { const q = Math.abs(Math.sin(n * 12.9) * 43758) % 1; if (q < 0.35) continue; const x = n * 46 - cx * 0.8 + q * 20, h = 34 + q * 44, y = Y(cx + x) + 6; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * 0.26, y); g.lineTo(x - h * 0.26, y); g.fill(); }
    // Sol
    gr = g.createLinearGradient(0, H * 0.5, 0, H); gr.addColorStop(0, P[7]); gr.addColorStop(1, "#1d1429");
    g.beginPath(); g.moveTo(H0, H * 1.3); for (let x = H0; x <= LARGE + 6; x += 6) g.lineTo(x, Y(cx + x)); g.lineTo(LARGE + 6, H * 1.3); g.fillStyle = gr; g.fill();
    const trous = s.obst.filter((o) => o.type === "crevasse" && o.x < cx + LARGE + 20 && o.x + o.l > cx - 20);
    g.strokeStyle = neige ? mix("#ffffff", P[7], noir * 0.4) : mix(P[2], "#ffffff", 0.35); g.lineWidth = neige ? 9 : 4; g.lineCap = "butt"; g.beginPath(); let leve = true;
    for (let x = H0; x <= LARGE + 6; x += 3) { if (trous.some((o) => cx + x > o.x && cx + x < o.x + o.l)) { leve = true; continue; } const y = Y(cx + x) + (neige ? 3 : 1); leve ? g.moveTo(x, y) : g.lineTo(x, y); leve = false; } g.stroke();
    for (const o of trous) { const a = o.x - cx, b = a + o.l; g.beginPath(); g.moveTo(a, Y(o.x) - 3); g.lineTo(b, Y(o.x + o.l) - 3); g.lineTo(b - 9, H * 0.86); g.lineTo(b - 15, H * 1.3); g.lineTo(a + 12, H * 1.3); g.lineTo(a + 7, H * 0.8); g.closePath(); gr = g.createLinearGradient(0, Y(o.x), 0, H); gr.addColorStop(0, mix(P[1], "#1d1429", 0.55)); gr.addColorStop(0.55, "#0c0812"); g.fillStyle = gr; g.fill(); }
    // Porte tous les 500 m
    for (let q = Math.max(1, Math.floor(cx / M / 500)); q * 500 * M < cx + LARGE + 60; q++) { const x = q * 500 * M - cx, y = Y(cx + x); if (x < -80) continue; g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 44, y + 4); g.lineTo(x - 44, y - 128); g.lineTo(x + 44, y - 128); g.lineTo(x + 44, y + 4); g.stroke(); g.fillStyle = "#ff6a3d"; g.fillRect(x - 50, y - 150, 100, 30); g.fillStyle = "#1d1429"; g.font = "700 22px 'Barlow Condensed'"; g.textAlign = "center"; g.fillText(`${(q * 500 + (gear.chaussures ? 100 : 0)).toLocaleString("fr-FR")} m`, x, y - 128); }
    for (const o of s.obst) {
      const x = o.x - cx; if (o.type === "crevasse" || x > LARGE + 60 || x < -90) continue; const y = Y(o.x + o.l / 2) + 5;
      if (o.casse) continue;
      if (o.type === "tremplin") { const y1 = Y(o.x) + 4, y2 = Y(o.x + o.l) + 4; g.fillStyle = neige ? "#e8eefb" : "#f7c98f"; g.beginPath(); g.moveTo(x - 14, y1); g.quadraticCurveTo(x + o.l * 0.62, y1 - 2, x + o.l, y2 - o.h - 6); g.lineTo(x + o.l + 4, y2 + 3); g.closePath(); g.fill(); g.strokeStyle = "#ff6a3d"; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(x + o.l * 0.55, y1 - 9); g.quadraticCurveTo(x + o.l * 0.85, y1 - 16, x + o.l, y2 - o.h - 6); g.stroke(); g.beginPath(); g.moveTo(x + o.l, y2 - o.h - 4); g.lineTo(x + o.l, y2 - o.h - 34); g.stroke(); g.fillStyle = "#ff6a3d"; g.beginPath(); g.moveTo(x + o.l, y2 - o.h - 36); g.lineTo(x + o.l + 18, y2 - o.h - 28 + Math.sin(s.temps * 9) * 2); g.lineTo(x + o.l, y2 - o.h - 20); g.fill(); continue; }
      if (o.type === "branche") {
        const b = y - 5 - o.h, vent = Math.sin(s.temps * 2 + o.x) * 1.5, V = noir > 0.5 ? "#2c5a52" : "#2f7a63", W = mix(V, "#0f0a16", 0.3);
        g.strokeStyle = "#4a2c26"; g.lineCap = "round"; g.lineWidth = 11; g.beginPath(); g.moveTo(x + o.l + 26, y + 4); g.quadraticCurveTo(x + o.l + 20, b - 40, x + o.l + 4, b - 62); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(x + o.l + 20, b - 34); g.quadraticCurveTo(x + o.l * 0.6, b - 34, x - 4, b - 14); g.stroke();
        for (const [d, h, w, c] of [[0.86, 62, 40, W], [0.5, 40, 46, W], [0.18, 14, 34, V], [0.52, 10, 38, V], [0.86, 14, 36, V], [0.3, 40, 30, V]]) { const X = x + o.l * d + vent, Z = b - h; g.fillStyle = c; g.beginPath(); g.moveTo(X, Z - 26); g.lineTo(X + w * 0.62, Z + h * 0.1 + 9); g.lineTo(X + w * 0.2, Z + 7); g.lineTo(X, Z + 14 > b ? b : Z + 14); g.lineTo(X - w * 0.2, Z + 7); g.lineTo(X - w * 0.62, Z + h * 0.1 + 9); g.closePath(); g.fill(); if (neige) { g.fillStyle = "#fff"; g.beginPath(); g.moveTo(X, Z - 27); g.lineTo(X + w * 0.3, Z - 8); g.lineTo(X + 3, Z - 12); g.lineTo(X - w * 0.3, Z - 8); g.closePath(); g.fill(); } }
        g.strokeStyle = "#ff6a3d"; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 6 + vent, b - 8); g.lineTo(x + 4 + vent * 2, b + 6); g.moveTo(x + 11 + vent, b - 8); g.lineTo(x + 14 + vent * 2, b + 5); g.stroke(); continue;
      }
      if (o.type === "tronc") { g.fillStyle = "#5e3527"; g.beginPath(); g.roundRect(x, y - o.h - 3, o.l, o.h, 9); g.fill(); g.fillStyle = "#e0a36c"; g.beginPath(); g.ellipse(x + 5, y - o.h / 2 - 3, 6, o.h / 2, 0, 0, 7); g.fill(); g.strokeStyle = "#5e3527"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x + 5, y - o.h / 2 - 3, 3, o.h / 4, 0, 0, 7); g.stroke(); if (neige) { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(x + 8, y - o.h - 6, o.l - 9, 6, 3); g.fill(); } }
      else for (const [d, h] of o.type === "duo" ? [[0, o.h - 4], [31, o.h]] : [[0, o.h]]) { const X = x + d; g.fillStyle = "#7b688e"; g.beginPath(); g.moveTo(X - 3, y); g.lineTo(X + 4, y - h * 0.72); g.lineTo(X + 14, y - h - 4); g.lineTo(X + 25, y - h * 0.66); g.lineTo(X + 33, y); g.fill(); g.fillStyle = neige ? "#fff" : "#d3c6df"; g.beginPath(); g.moveTo(X + 4, y - h * 0.72); g.lineTo(X + 14, y - h - 4); g.lineTo(X + 25, y - h * 0.66); g.lineTo(X + 15, y - h * 0.56); g.fill(); }
    }
    for (const o of s.objets) {
      const x = o.x - cx; if (o.pris || x < -30 || x > LARGE + 30) continue; const y = Y(o.x) - o.h + Math.sin(s.temps * 3.4) * 5, c = { turbo: "#ff6a3d", aimant: "#c9a7e8", bouclier: "#8fd0c0" }[o.type];
      g.save(); g.translate(x, y); g.fillStyle = c; g.globalAlpha = 0.25 + 0.1 * Math.sin(s.temps * 6); g.beginPath(); g.arc(0, 0, 25, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(0, 0, 16.5, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2.5; g.stroke(); icone(g, o.type); g.restore();
    }
    // Balises
    for (const b of s.bal) { const x = b.x - cx; if (b.pris || x < -20 || x > LARGE + 20) continue; const y = Y(b.x) - b.h + Math.sin(s.temps * 4 + b.x) * 2.5; g.fillStyle = "rgba(255,210,94,.28)"; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = "#ffd25e"; g.strokeStyle = "#1d1429"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 7, y); g.lineTo(x, y + 8); g.lineTo(x - 7, y); g.closePath(); g.fill(); g.stroke(); }
    const met = (x, y, L, r = 0, e = 1.5, cont = "", cy = 0) => { g.save(); g.translate(x, y + cy); g.rotate(r); g.translate(0, -cy); g.scale(e, e); enCanvas(g, L, cont); g.restore(); };
    const pente = (x) => Math.atan2(sol(x + 14) - sol(x - 14), 28) * 0.6;
    // Ta meilleure trace du jour
    if (fantome) { const j = Math.min(fantome.length - 1, s.temps * 10), a = fantome[Math.floor(j)], b = fantome[Math.min(fantome.length - 1, Math.ceil(j))], z = j % 1, gx = a[0] + (b[0] - a[0]) * z, gh = a[1] + (b[1] - a[1]) * z; if (j < fantome.length - 1 && Math.abs(gx - s.x) < 280) { g.globalAlpha = 0.38; met(gx - cx, Y(gx) - gh, traits(pose(gx / 19, gh > 4 ? "saut" : "court"), look).map((t) => ({ ...t, c: "#fff", s: t.s && "#fff" }))); g.globalAlpha = 1; } }
    // Serre-file
    const vise = s.fini ? ICI - 16 : s.avance >= 3 ? -60 : s.avance === 2 ? 22 : 64; derriere += (vise - derriere) * Math.min(1, dt * (s.fini ? 5 : 2.2));
    if (derriere > -40) { const x = cx + derriere; let h = 0; for (const o of s.obst) { const c = o.x + o.l / 2, R = o.l / 2 + 62, d = Math.abs(x - c); if (d < R) h = Math.max(h, 66 * (1 - (d / R) ** 2)); } met(derriere, Y(x) - h, serreFile(x / 19, h > 5 ? "saut" : "court"), pente(x), 1.6); }
    // Coureur
    const py = s.y + oy;
    if (s.mult > 1) { trainee.push([s.x, s.y - 24]); if (trainee.length > 9 + s.mult * 4) trainee.shift(); g.lineCap = "round"; for (let n = 1; n < trainee.length; n++) { g.globalAlpha = (n / trainee.length) * 0.75; g.strokeStyle = ["", "", "#ffe2b8", "#ffc48a", "#ff8f5e", "#ff6a3d"][s.mult]; g.lineWidth = (n / trainee.length) * (3 + s.mult * 2.2); g.beginPath(); g.moveTo(trainee[n - 1][0] - cx, trainee[n - 1][1] + oy); g.lineTo(trainee[n][0] - cx, trainee[n][1] + oy); g.stroke(); } g.globalAlpha = 1; } else trainee.length = 0;
    const mode = s.fini && s.auSol ? "court" : s.salto && s.salto < 1 ? "boule" : s.glisse > 0 && s.auSol ? "glisse" : s.auSol ? "court" : s.vy < 120 ? "saut" : "chute";
    const inc = mode === "boule" ? s.salto * Math.PI * 2 : mode === "glisse" ? pente(s.x) * 1.4 : s.auSol ? pente(s.x) : Math.max(-0.2, Math.min(0.28, s.vy / 1700)), centre = mode === "boule" ? -26 : 0, L = { ...look, equip: gear, froid: neige };
    if (noir > 0.3 && gear.frontale) { gr = g.createLinearGradient(ICI, 0, ICI + 230, 0); gr.addColorStop(0, `rgba(255,244,184,${0.5 * noir})`); gr.addColorStop(1, "rgba(255,244,184,0)"); g.fillStyle = gr; const t = py - (mode === "glisse" ? 26 : 74); g.beginPath(); g.moveTo(ICI + 14, t); g.lineTo(ICI + 240, t - 22); g.lineTo(ICI + 240, t + 122); g.fill(); }
    if (s.turbo > 0) { for (let n = 3; n; n--) { g.globalAlpha = 0.2 - n * 0.045; met(ICI - n * 17, Y(s.x - n * 17) - haut, traits(pose(s.t - n * 0.35, mode), L), inc); } g.globalAlpha = 1; const f = g.createLinearGradient(ICI - 90, 0, ICI + 30, 0); f.addColorStop(0, "rgba(255,106,61,0)"); f.addColorStop(1, "rgba(255,196,138,.75)"); g.fillStyle = f; g.beginPath(); g.ellipse(ICI - 22, py - 34, 72 + Math.sin(s.temps * 40) * 5, 32, 0, 0, 7); g.fill(); }
    if (!(s.inv > 0) || s.turbo > 0 || Math.floor(s.temps * 14) % 2 || s.fini) met(ICI, py, traits(pose(s.t, mode), L), inc, 1.5, noir > 0.4 ? "rgba(255,255,255,.55)" : "", centre);
    if (s.bouclier) { g.strokeStyle = "rgba(143,208,192,.9)"; g.fillStyle = "rgba(143,208,192,.16)"; g.lineWidth = 2.5; g.beginPath(); g.ellipse(ICI, py - 40, 43 + Math.sin(s.temps * 5) * 1.5, 54, 0, 0, 7); g.fill(); g.stroke(); }
    if (s.aimant > 0) { g.strokeStyle = "#c9a7e8"; g.lineWidth = 2; for (let n = 0; n < 2; n++) { const q = (s.temps * 1.4 + n / 2) % 1; g.globalAlpha = q * 0.8; g.beginPath(); g.arc(ICI, py - 34, 100 * (1 - q) + 24, 0, 7); g.stroke(); } g.globalAlpha = 1; }
    for (let n = pouf.length; n--; ) { const q = pouf[n]; q.v -= dt * 1.7; if (q.v <= 0) { pouf.splice(n, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; g.globalAlpha = q.v; g.fillStyle = q.c; g.beginPath(); g.arc(q.x - cx, q.y + oy, q.r, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.font = "700 24px 'Barlow Condensed'"; g.textAlign = "center"; g.lineJoin = "round";
    for (let n = textes.length; n--; ) { const q = textes[n]; q.v -= dt * 1.3; if (q.v <= 0) { textes.splice(n, 1); continue; } g.globalAlpha = Math.min(1, q.v * 2); g.strokeStyle = "#1d1429"; g.lineWidth = 5; g.fillStyle = q.c; g.strokeText(q.t, ICI + 6, py - 84 - (1 - q.v) * 34); g.fillText(q.t, ICI + 6, py - 84 - (1 - q.v) * 34); } g.globalAlpha = 1;
    g.restore();
    if (!calme && (meteo === "neige" || meteo === "averse")) { g.fillStyle = "#fff"; g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.4; for (let n = 0; n < 40; n++) { const z = 0.5 + (n % 5) * 0.2, x = (((n * 97.3 - cx * z * 0.6 - s.temps * 22) % 410) + 410) % 410 - 10, y = (n * 61.7 + s.temps * (meteo === "neige" ? 70 : 620) * z) % H; if (meteo === "neige") { g.beginPath(); g.arc(x, y, 1.2 + z * 1.7, 0, 7); g.fill(); } else { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 17); g.stroke(); } } }
    if (s.turbo > 0 && !calme) { g.strokeStyle = "rgba(255,255,255,.55)"; g.lineCap = "round"; for (let n = 0; n < 13; n++) { const y = (n * 0.077 + 0.04) * H, l = 50 + (n % 4) * 34, x = LG + 60 - ((s.temps * (900 + n * 60) + n * 131) % (LG + 260)); g.lineWidth = 1 + (n % 3) * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); } }
    if (flash > 0) { g.fillStyle = `rgba(232,81,63,${flash * 0.4})`; g.fillRect(0, 0, LG, H); }
    if (eclat > 0) { g.fillStyle = `rgba(255,255,255,${eclat * 0.35})`; g.fillRect(0, 0, LG, H); }
    box.classList.toggle("sombre", noir > 0.4 || (i % 4 === 2 && !f));
  }
  const pose0 = {};
  const ecrit = (id, v) => { if (pose0[id] !== v) { pose0[id] = v; $(id).textContent = v; } };
  function tableau() {
    ecrit("cm", s.metres().toLocaleString("fr-FR")); ecrit("cs", s.score().toLocaleString("fr-FR")); ecrit("cx", s.mult > 1 ? `points, balises ×${s.mult}` : "points");
    const po = [s.bouclier && ["bouclier", 1], s.turbo > 0 && ["turbo", s.turbo / 4], s.aimant > 0 && ["aimant", s.aimant / 7]].filter(Boolean), kp = po.map((x) => x[0]).join();
    if (pose0.p !== kp) { pose0.p = kp; $("cp").innerHTML = po.map(([n]) => `<span class="${n}">${{ bouclier: "Bouclier", turbo: "Turbo", aimant: "Aimant" }[n]}<i></i></span>`).join(""); }
    po.forEach(([, v], i) => { $("cp").children[i].lastChild.style.transform = `scaleX(${Math.min(1, v)})`; });
    if (pose0.a !== s.avance) { pose0.a = s.avance; $("ca").innerHTML = Array.from({ length: s.plein }, (_, i) => `<i class="${i < s.avance ? "on" : ""}"></i>`).join(""); $("ca").classList.toggle("chaud", s.avance === 1); }
  }
  const evenements = () => {
    for (const e of s.ev.splice(0)) {
      const terre = neige ? "#fff" : "#e8b98c";
      if (e.type === "saut") poudre(s.x - 6, s.y, 5, terre, 0.6);
      if (e.type === "pose") poudre(s.x, s.y, e.fort ? 11 : 5, terre, e.fort ? 0.9 : 0.5);
      if (e.type === "balise") poudre(e.x, e.y, 6, "#ffd25e", 0.7);
      if (e.type === "frole") textes.push({ t: `Frôlé +${e.n}`, v: 1, c: "#8fd0c0" });
      const dit = (t, c) => textes.push({ t, v: 1.2, c });
      if (e.type === "dessous") dit(`Dessous +${e.n}`, "#8fd0c0");
      if (e.type === "salto") { dit(`Salto +${e.n}`, "#ffd25e"); poudre(s.x, s.y, 22, terre, 1.5); secousse = 0.5; }
      if (e.type === "tremplin") { poudre(s.x, s.y + 6, 16, terre, 1.4); navigator.vibrate?.(20); }
      if (e.type === "glisse") poudre(s.x, s.y, 8, terre, 0.8);
      if (e.type === "casse") { gel = 0.045; secousse = 0.7; dit(`Pulvérisé +${e.n}`, "#ff8f5e"); poudre(e.x, sol(e.x) - 20, 26, "#8d6a5a", 2); poudre(e.x, sol(e.x) - 20, 12, "#ffd25e", 2); }
      if (e.type === "pare") { crie("Bouclier perdu"); eclat = 0.8; gel = 0.06; poudre(s.x, s.y - 30, 24, "#8fd0c0", 1.8); navigator.vibrate?.(40); }
      if (e.type === "objet") { crie({ turbo: "Turbo !", aimant: "Aimant", bouclier: "Bouclier" }[e.quoi]); eclat = 0.5; navigator.vibrate?.(25); }
      if (e.type === "mult") { crie(`Balises ×${s.mult}`); poudre(s.x, s.y - 30, 16, "#ff6a3d", 1.3); }
      if (e.type === "porte") { crie(`${e.m.toLocaleString("fr-FR")} m`); eclat = 1; }
      if (e.type === "chute") { secousse = 1; flash = 1; gel = 0.08; poudre(s.x, s.y - 10, 18, terre, 1.4); navigator.vibrate?.(60); if (s.avance === 1) crie("Il est juste derrière"); }
      if (e.type === "fin") crie("Rattrapé");
    }
  };
  function boucle(t) {
    if (!vivant) return;
    if (!box.isConnected) return stop();
    const dt = Math.min(0.034, (t - prec) / 1000 || 0); prec = t;
    if (!pause) {
      const e = gel > 0 ? 0 : dt * (s.fini ? 0.45 : 1); gel -= dt; if (e) { s.pas(e / 2); s.pas(e / 2); } evenements(); tableau();
      if (s.auSol && !s.fini && Math.random() < dt * 14) poudre(s.x - 8, s.y, 1, neige ? "#fff" : "#e8b98c", 0.5);
      while (trace.length <= s.temps * 10 && trace.length < 3000) trace.push([Math.round(s.x), Math.max(0, Math.round(sol(s.x) - s.y))]);
      if (s.fini && (retard += dt) > 1.5) { stop(); fin({ m: s.metres(), s: s.score(), b: s.prises, st: s.st, trace }); return; }
    }
    secousse = Math.max(0, secousse - dt * 2.6); eclat = Math.max(0, eclat - dt * 2.5); flash = Math.max(0, flash - dt * 3.4);
    dessine(dt); raf = requestAnimationFrame(boucle);
  }
  // Un appui saute tout de suite ; si le doigt part vers le bas, on plonge et on glisse.
  let y0 = null;
  const bas = (e) => { e.preventDefault(); if (pause) return; y0 = e.clientY; s.presse(); }, haut = () => { y0 = null; s.lache(); }, bouge = (e) => { if (y0 != null && e.clientY - y0 > 26) { y0 = null; s.baisse(); } };
  const touche = (e) => { if (e.key === "ArrowDown") { e.preventDefault(); if (e.type === "keydown" && !e.repeat && !pause) s.baisse(); return; } if (![" ", "ArrowUp", "Enter"].includes(e.key) || e.target.closest?.("button")) return; e.preventDefault(); if (e.type === "keyup") haut(); else if (!e.repeat && !pause) s.presse(); };
  cv.addEventListener("pointerdown", bas); cv.addEventListener("pointermove", bouge); addEventListener("pointerup", haut); addEventListener("pointercancel", haut); addEventListener("keydown", touche); addEventListener("keyup", touche);
  cv.addEventListener("contextmenu", (e) => e.preventDefault());
  function stop() { vivant = false; cancelAnimationFrame(raf); removeEventListener("resize", taille); removeEventListener("pointerup", haut); removeEventListener("pointercancel", haut); removeEventListener("keydown", touche); removeEventListener("keyup", touche); document.removeEventListener("visibilitychange", cache); }
  async function compte() { for (const n of ["3", "2", "1", "Va !"]) { if (!vivant) return; crie(n); await new Promise((r) => setTimeout(r, n === "Va !" ? 60 : 620)); } pause = false; }
  // Un appel ou une notification ne coûte pas la partie.
  const cache = () => { if (!document.hidden || pause || s.fini) return; pause = true; s.lache(); const b = document.createElement("button"); b.className = "cta reprendre"; b.textContent = "Reprendre"; b.onclick = () => { b.remove(); compte(); }; box.appendChild(b); };
  document.addEventListener("visibilitychange", cache);
  camY = sol(70); tableau(); raf = requestAnimationFrame((t) => { prec = t; boucle(t); }); compte();
  return { fin: attend, stop, etat: s };
}
