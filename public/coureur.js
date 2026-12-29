// Le coureur : un squelette animé sur un vrai cycle de foulée, habillé de formes pleines.
// Partagé par la carte (SVG) et la descente (canvas) : chaque forme est un tracé { d, c }.
const RAD = Math.PI / 180;
const pt = ([x, y], a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];
const r1 = (n) => Math.round(n * 100) / 100;

// Foulée en huit temps : [flexion de hanche, flexion du genou, inclinaison du pied], en degrés, du contact au contact.
const FOULEE = [[34, 14, -8], [22, 38, 0], [2, 28, 4], [-22, 14, 48], [-14, 72, 78], [16, 108, 52], [44, 96, 22], [50, 48, -6]];
function cycle(p, k) {
  const u = (((p / (Math.PI * 2)) % 1) + 1) % 1 * 8, i = Math.floor(u), t = u - i, v = (n) => FOULEE[(i + n + 8) % 8][k], a = v(-1), b = v(0), c = v(1), d = v(2);
  return (b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) * RAD;
}
// Une pose : les articulations, pieds posés sur y = 0. Modes : court, pose, saut, chute, glisse, boule.
export function pose(t, mode = "court") {
  const run = mode === "court", w = Math.sin(t);
  const P = {
    court: { dos: 0.17 + 0.02 * Math.sin(2 * t), tete: 0.05 },
    pose: { dos: 0.03, tete: 0.02 + 0.015 * w, j: [[0.1, 0.05, 0], [-0.12, 0.05, 0]], b: [[0.12 + 0.03 * w, 0.3], [-0.16 - 0.03 * w, 0.35]] },
    saut: { dos: 0.26, tete: -0.02, j: [[1.35, 1.25, 0.25], [-0.55, 0.55, 0.95]], b: [[-1.15, 0.9], [1.5, 1.15]] },
    chute: { dos: 0.12, tete: 0.1, j: [[0.75, 0.75, -0.1], [-0.1, 0.95, 0.55]], b: [[-1.9, 0.5], [1.95, 0.55]] },
    glisse: { dos: -0.85, tete: 0.5, j: [[1.42, 0.06, -1.1], [1.75, 2.35, 0.9]], b: [[-0.35, 0.3], [1.5, 0.5]] },
    boule: { dos: 0.75, tete: 0.35, j: [[2, 2.1, 0.5], [1.75, 2.15, 0.55]], b: [[1.25, 1], [1.05, 1.1]] },
  }[mode];
  const hip = [0, -24.5], ep = pt(hip, Math.PI - P.dos, 15.5), cou = pt(ep, Math.PI - P.dos - 0.12, 3), at = P.dos * 0.35 + P.tete;
  const J = [0, 1].map((k) => { const q = t + k * Math.PI, [h, g, f] = run ? [cycle(q, 0), cycle(q, 1), cycle(q, 2)] : P.j[k], ge = pt(hip, h, 12), ch = pt(ge, h - g, 12.6); return { hip, ge, ch, c: h - g, pied: f }; });
  const B = [0, 1].map((k) => { const q = t + k * Math.PI + 0.45, [a, f] = run ? [-0.15 - 0.78 * Math.cos(q), 1.5 + 0.28 * Math.cos(q)] : P.b[k], co = pt(ep, a + P.dos * 0.4, 8.2); return { ep, co, ma: pt(co, a + P.dos * 0.4 + f, 7.6), f: a + f }; });
  // Le pied le plus bas touche le sol ; en course, le corps s'allège entre deux appuis.
  const bas = Math.max(...J.map((j) => j.ch[1] + Math.max(4.6, 4.2 * Math.cos(j.pied) + 6.6 * Math.sin(j.pied), 4.4 * Math.cos(j.pied) - 3.2 * Math.sin(j.pied))), mode === "glisse" ? hip[1] + 4.4 : -99);
  const dy = -bas - (run ? 1.5 * Math.max(0, Math.sin(2 * t - 2.1)) : 0), m = (p) => [p[0], p[1] + dy];
  return { t, mode, dos: P.dos, at, hip: m(hip), ep: m(ep), cou: m(cou), J: J.map((j) => ({ ...j, hip: m(j.hip), ge: m(j.ge), ch: m(j.ch) })), B: B.map((b) => ({ ...b, ep: m(b.ep), co: m(b.co), ma: m(b.ma) })) };
}
// Pose un dessin local (nombres par paires) à l'endroit et à l'angle voulus.
const colle = ([ox, oy], a, d, e = 1) => { const c = Math.cos(a) * e, s = Math.sin(a) * e; return d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, x, y) => `${r1(ox + x * c - y * s)} ${r1(oy + x * s + y * c)}`); };
// Membre effilé entre deux articulations.
function fuseau(a, b, ra, rb, bombe = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2, q = ra * 0.56, z = rb * 0.56;
  return colle(a, k, `M${r1(ra)} 0C${r1(ra)} ${r1(-q * 1.7)} ${r1(-ra)} ${r1(-q * 1.7)} ${r1(-ra)} 0C${r1(-ra - bombe)} ${r1(L * 0.4)} ${r1(-rb - bombe * 0.4)} ${r1(L * 0.7)} ${r1(-rb)} ${r1(L)}C${r1(-rb)} ${r1(L + z * 1.7)} ${r1(rb)} ${r1(L + z * 1.7)} ${r1(rb)} ${r1(L)}C${r1(rb + 0.2)} ${r1(L * 0.7)} ${r1(ra + 0.3)} ${r1(L * 0.4)} ${r1(ra)} 0z`);
}
const rond = ([x, y], r) => `M${r1(x - r)} ${r1(y)}C${r1(x - r)} ${r1(y - r * 1.33)} ${r1(x + r)} ${r1(y - r * 1.33)} ${r1(x + r)} ${r1(y)}C${r1(x + r)} ${r1(y + r * 1.33)} ${r1(x - r)} ${r1(y + r * 1.33)} ${r1(x - r)} ${r1(y)}z`;

export const PEAUX = ["#f3c7a5", "#dda27a", "#a96d4a", "#6b412d"];
export const CHEVEUX = ["#2b1c1c", "#6b4027", "#c08a4a", "#a9a3ad"];
export const COIFFES = { court: "Courts", mi: "Mi-longs", queue: "Attachés", rase: "Rasés", bonnet: "Bonnet", casquette: "Casquette" };
export const PAR_DEFAUT = { peau: 0, cheveux: 1, coiffe: "court", barbe: false };

// L : { veste, peau, cheveux, coiffe, barbe, froid, equip, contour }
export function traits(p, L = {}) {
  const O = [], g = L.equip || {}, peau = PEAUX[L.peau] || PEAUX[0], ombre = mix(peau, "#6b2f3a", 0.3), poil = CHEVEUX[L.cheveux] || CHEVEUX[1];
  const veste = g.dossard ? "#f2bb3c" : L.veste || "#ff6a3d", vesteO = mix(veste, "#4a1838", 0.32), vesteC = mix(veste, "#ffffff", 0.42), bas = "#2f2b52", basO = "#211d3d", basC = "#4b467a", semelle = "#fff6ea", chauss = g.chaussures ? "#19b39b" : "#e9e2f0", chaussO = g.chaussures ? "#0f7f74" : "#b9aec6";
  const met = (d, c) => O.push({ d, c }), dosA = p.dos;
  if (g.cape) {
    const v = (n) => Math.sin(p.t * 1.6 - n * 1.1) * (1 + n * 0.8), f = p.mode === "saut" || p.mode === "chute" ? 1.25 : p.mode === "pose" ? 0.25 : 1, [x, y] = p.ep, q = (n, h) => `${r1(x - 1 - n * 7 * f)} ${r1(y + h * (1 - n * 0.16) + (n * 4.6) / (0.35 + f) + v(n) * 0.8)}`;
    met(`M${r1(x + 1.5)} ${r1(y - 1)}C${q(1, -2)} ${q(2, -3)} ${q(3.2, -3)}L${q(3.3, 8)}C${q(2.2, 12)} ${q(1, 14)} ${r1(x - 2)} ${r1(y + 13)}z`, "#1c8f86");
    met(`M${q(1.6, 4)}C${q(2.2, 3)} ${q(2.7, 3)} ${q(3.25, 3)}L${q(3.3, 8)}C${q(2.7, 10)} ${q(2, 11)} ${q(1.3, 12)}z`, "#14706b");
  }
  const bras = (b, loin) => {
    const c1 = loin ? vesteO : veste, nu = loin ? ombre : peau;
    if (g.batons) { const [x, y] = b.ma, a = p.mode === "court" ? -0.5 : -0.75; O.push({ d: colle([x, y], -a, "M0 -4L0 20"), s: loin ? "#b98a55" : "#ffcf8a", w: 1.1 }); }
    if (L.froid) { met(fuseau(b.co, b.ma, 1.95, 1.5), c1); met(fuseau(b.ep, b.co, 2.7, 2.1), c1); if (!loin) met(fuseau(pt2(b.co, b.ma, 0.72), b.ma, 1.62, 1.55), vesteO); met(rond(b.ma, 1.75), loin ? basO : bas); }
    else { met(fuseau(b.co, b.ma, 1.75, 1.2), nu); met(rond(b.ma, 1.6), nu); met(fuseau(b.ep, b.co, 2.3, 1.8), nu); met(fuseau(b.ep, pt2(b.ep, b.co, 0.55), 2.8, 2.6), c1); }
  };
  const jambe = (j, loin) => {
    const tissu = loin ? basO : bas, nu = loin ? ombre : peau, mollet = L.froid ? tissu : nu;
    met(fuseau(j.ge, j.ch, 2.7, 1.45, 1.15), mollet);
    if (!L.froid) met(fuseau(pt2(j.ge, j.ch, 0.72), j.ch, 1.95, 1.6), loin ? "#cfc6dc" : "#ffffff");
    met(colle(j.ch, j.pied, "M-2.4 -1.4C-3.2 .6 -3.6 2.4 -3.2 3.6L6.9 3.6C7.5 2.7 6.6 1.7 5 1.3C3.4 .9 2.3 0 1.9 -1.5z"), loin ? chaussO : chauss);
    met(colle(j.ch, j.pied, "M-3.4 3C-3.6 4.6 -3 4.9 -2.2 4.7L.4 4.3L6 4.7C7.4 4.7 7.7 3.6 7 3z"), loin ? "#c9bfd2" : semelle);
    if (!loin) met(colle(j.ch, j.pied, "M.6 .6L2.6 2.6L1.5 2.7L-.5 1z"), g.chaussures ? "#ffffff" : veste);
    met(fuseau(j.hip, j.ge, 4.2, 2.75), L.froid ? tissu : nu);
    if (L.froid && !loin) met(fuseau(pt2(j.hip, j.ge, 0.35), pt2(j.hip, j.ge, 0.95), 0.55, 0.45), basC);
    if (!L.froid) met(fuseau(j.hip, pt2(j.hip, j.ge, 0.62), 4.4, 4.05), tissu);
  };
  bras(p.B[1], true); jambe(p.J[1], true); jambe(p.J[0], false);
  // Buste
  const T = (d) => colle(p.hip, dosA, d);
  met(T("M-4 1.6C-4.7 -4 -4.9 -10.5 -3.6 -15C-2.4 -17.9 2 -18 3.3 -15.4C5 -11.4 4.3 -4.6 4 1.6C1.6 2.7 -1.8 2.7 -4 1.6z"), veste);
  met(T("M-4 1.6C-4.7 -4 -4.9 -10.5 -3.6 -15C-3.2 -16.2 -2.4 -17 -1.4 -17.3C-2.4 -11 -2 -4 -1 2.4C-2.2 2.4 -3.2 2.1 -4 1.6z"), vesteO);
  met(T("M4.35 -8.4L-1.9 -5.4L-1.7 -3.6L4.25 -6.5z"), vesteC);
  if (g.gourde || g.dossard) { met(T("M-3.9 -14.4C-5.6 -13 -6 -7.4 -4.5 -4.6L-.4 -5.6C-1.2 -9 -.8 -13.4 1.6 -16.9L-.2 -17.5z"), "#3a3560"); met(T("M1.2 -13.4C2.6 -14 3.9 -13.4 4.2 -12.4L4.4 -8.2C3.4 -7.4 2 -7.4 1.2 -8z"), "#8fe0ef"); met(T("M1.9 -15L3.4 -15.2L3.6 -13.4L1.9 -13.2z"), "#fff"); }
  // Tête
  const C = (d) => colle(p.cou, p.at, d.replace(/@/g, ""));
  met(C("M-1.9 2.6L-1.7 -1.6L1.9 -1.2L2.2 2.4z"), ombre);
  met(T("M-2.6 -16.4C-1.4 -18.3 1.9 -18.4 3 -16.2L3 -14.9C1.2 -16 -1 -16 -2.8 -14.9z"), L.froid ? vesteC : vesteO);
  if (L.coiffe === "queue") { const k = p.mode === "pose" ? 0.2 : 1, v = Math.sin(2 * p.t) * 1.4 * k; met(C(`M-3.4 -8.4C-6 ${r1(-9.4 + v)} -8.4 ${r1(-7.4 + v)} ${r1(-7.4 - 2.6 * k)} ${r1(-2.6 - 2 * k + v)}C-7.4 ${r1(-3.6 + v)} -5 -4.6 -3.4 -5.4z`), poil); }
  met(C("M-3.9 -5.6C-4.3 -10.6 3.4 -11.4 4 -6.6L4.1 -5.6L5.1 -3.9C5.3 -3.4 4.7 -3.2 4.3 -3.1L4.3 -1.9C4.3 -.6 3.4 .1 2.2 0C.6 0 -.8 -.9 -1.4 -2C-3 -2.2 -3.8 -3.4 -3.9 -5.6z"), peau);
  if (L.barbe) met(C("M-1.5 -4.6C-.9 -3.4 .4 -2.9 1.7 -3L4.3 -2.9L4.3 -1.9C4.3 -.5 3.4 .3 2.2 .2C.5 .2 -.9 -.8 -1.5 -2z"), poil);
  met(C("M2.7 -6.1C3.4 -6.3 3.8 -5.9 3.7 -5.1C3.4 -4.7 2.9 -4.8 2.7 -5.2z"), "#24182f");
  if (!L.barbe) met(C("M2.2 -2.6C2.9 -1.9 3.6 -2 4.3 -2.8L4.25 -2.2C3.6 -1.3 2.6 -1.4 2.2 -2.6z"), ombre);
  const co = L.coiffe || "court";
  if (co === "bonnet") { met(C("M-4.7 -5.9C-5.4 -12 4.2 -13.2 4.7 -7.1C1.6 -7.7 -1.8 -7.3 -4.7 -5.9z"), vesteO); met(C("M-4.9 -5C-2 -6.6 1.6 -7 4.9 -6.4L4.8 -8.3C1.4 -8.8 -2 -8.4 -5 -6.9z"), vesteC); met(rond(ptc(p, -0.6, -12.2), 1.5), vesteC); }
  else if (co === "casquette") { met(C("M-4.4 -5.4C-5.2 -11.6 3.8 -12.6 4.3 -7.2C1.4 -7.6 -1.6 -7 -4.4 -5.4z"), vesteO); met(C("M1.6 -8.3C4.4 -8.7 7.4 -8 8.8 -6.8C6.4 -7 4 -7 1.4 -7z"), vesteC); met(C("M-4.3 -5.4C-3.4 -4.2 -2.9 -3.6 -2.6 -3.6L-1.7 -5.6L-1.8 -6.9z"), poil); }
  else if (co === "rase") met(C("M-3.95 -5C-4.6 -10.9 3.3 -11.7 4 -7.4C2.4 -8.6 .4 -8.4 -.8 -7.2C-1 -6 -1.6 -5 -2.4 -4.6z"), mix(poil, peau, 0.45));
  else { met(C(co === "mi" ? "M-3.4 .6C-6.2 -1.4 -5.6 -11.8 .6 -12.2C4 -12.4 5.6 -9.6 4.6 -7.2C3 -8.8 1 -8.6 -.2 -7.6C.2 -5.6 -1 -4.2 -1.4 -3C-1.6 -1.2 -2.2 .4 -3.4 .6z" : "M-3.7 -3.2C-6 -7 -4.6 -12 .2 -12.2C2.6 -13 5.6 -11 4.7 -7.4C3.4 -8.8 1.2 -8.6 0 -7.6C0 -6.4 -.9 -5.4 -1.6 -5.2C-1.8 -4 -2.6 -3 -3.7 -3.2z"), poil); met(C("M-2.6 -10.2C-.8 -11.9 2 -12 3.6 -10.8C1.6 -11 -.6 -10.6 -2.2 -9.4z"), mix(poil, "#ffffff", 0.2)); }
  if (co !== "bonnet") met(C("M-1.7 -5.8C-.7 -6.4 .1 -5.6 -.3 -4.6C-.7 -3.8 -1.6 -4 -1.8 -4.7z"), ombre);
  if (g.frontale) { met(C(co === "bonnet" ? "M-4.9 -7C-2 -8.6 1.6 -9 4.8 -8.4L4.7 -9.6C1.4 -10.2 -2 -9.8 -4.9 -8.2z" : "M-4.7 -6.8C-2 -8.4 1.6 -8.8 4.5 -8.2L4.3 -9.7C1.4 -10.3 -2.2 -9.9 -4.8 -8.3z"), "#19b39b"); met(C("M3.7 -10L5.9 -9.9L6.1 -7.7L3.9 -7.6z"), "#2b1e3a"); met(rond(ptc(p, 6, -8.8), 1.1), "#fff4b8"); }
  bras(p.B[0], false);
  return O;
}
const pt2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const ptc = (p, x, y) => { const c = Math.cos(p.at), s = Math.sin(p.at); return [p.cou[0] + x * c - y * s, p.cou[1] + x * s + y * c]; };

export const enSvg = (O, contour) => (contour ? O.map((s) => `<path d="${s.d}" fill="none" stroke="${contour}" stroke-width="${(s.w || 0) + 1.8}" stroke-linejoin="round" stroke-linecap="round"/>`).join("") : "") + O.map((s) => (s.s ? `<path d="${s.d}" fill="none" stroke="${s.s}" stroke-width="${s.w}" stroke-linecap="round"/>` : `<path d="${s.d}" fill="${s.c}"/>`)).join("");
export function enCanvas(g, O, contour) {
  const P = O.map((s) => new Path2D(s.d)); g.lineJoin = g.lineCap = "round";
  if (contour) { g.strokeStyle = contour; O.forEach((s, i) => { g.lineWidth = (s.w || 0) + 1.8; g.stroke(P[i]); }); }
  O.forEach((s, i) => { if (s.s) { g.strokeStyle = s.s; g.lineWidth = s.w; g.stroke(P[i]); } else { g.fillStyle = s.c; g.fill(P[i]); } });
}
export const figure = (t, mode, L) => enSvg(traits(pose(t, mode), L), L?.contour);
// Le serre-file : une grande cape sombre à capuche, deux yeux, une lanterne.
export function serreFile(t, mode) {
  const p = pose(t, mode), O = traits(p, { froid: true }).map((s) => (s.s ? s : { d: s.d, c: "#17101f" })), v = (n) => Math.sin(t * 1.4 - n) * 1.6, [x, y] = p.ep, f = mode === "pose" ? 0.35 : 1, ma = p.B[0].ma, C = (d) => colle(p.cou, p.at, d);
  O.unshift({ d: `M${r1(x + 2)} ${r1(y - 1)}C${r1(x - 7 * f)} ${r1(y + 2)} ${r1(x - 16 * f)} ${r1(y + 9 + v(1))} ${r1(x - 25 * f - 3)} ${r1(y + 17 + v(2))}L${r1(x - 17 * f - 3)} ${r1(y + 20 + v(2.6))}L${r1(x - 16 * f - 2)} ${r1(y + 27 + v(3))}L${r1(x - 8 * f)} ${r1(y + 23)}L${r1(x + 1)} ${r1(y + 25)}z`, c: "#2a1b3d" });
  O.push({ d: C("M-6.2 1.6C-8.4 -8 -3.4 -14.6 3 -13C6.4 -12 6.4 -8.4 5.4 -7.6C2.8 -9.4 .6 -7 1 -3.4C1.2 -.8 2.4 .8 4.4 2z"), c: "#33224a" }, { d: rond(ptc(p, 2.7, -5.6), 0.75), c: "#ffc48a" }, { d: rond(ptc(p, 4.5, -5.5), 0.6), c: "#ffc48a" }, { d: rond([ma[0] + 2, ma[1] + 5], 8.5), c: "rgba(255,196,138,.2)" }, { d: rond([ma[0] + 2, ma[1] + 5], 5), c: "rgba(255,196,138,.35)" }, { d: colle([ma[0] + 2, ma[1] + 5], 0, "M-2 -3L2 -3L2.4 2.6L-2.4 2.6z"), c: "#ffe2a8" }, { d: colle([ma[0] + 2, ma[1] + 5], 0, "M-2.6 -4L2.6 -4L2.2 -2.8L-2.2 -2.8z"), c: "#5a3a2a" });
  return O;
}

// ---------- Couleurs ----------
export const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
// Lever et coucher du soleil en France, heure légale, par mois.
const LEVER = [8.6, 8, 7.1, 7.2, 6.5, 6.2, 6.5, 7, 7.6, 8.2, 7.9, 8.5], COUCHER = [17.6, 18.3, 19, 20.6, 21.2, 21.7, 21.6, 21, 20, 19, 17.4, 17.2];
export function moment(d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60, m = d.getMonth();
  return h < LEVER[m] - 0.7 || h > COUCHER[m] + 0.7 ? "nuit" : h < LEVER[m] + 0.9 ? "aube" : h > COUCHER[m] - 0.9 ? "soir" : "jour";
}
// [ciel haut, milieu, horizon, astre, crête 1, crête 2, crête 3, sol]
export function eclaire(p, quand) {
  const R = { nuit: [["#130c20", "#2a2049", "#55406f", "#f3ecff"], "#1a1230", 0.72], aube: [["#8d8bbd", "#eeb3a6", "#ffe0bd", "#fff4dc"], "#7a4a6d", 0.18], soir: [["#54427e", "#d2716c", "#ffbf86", "#ffe9c4"], "#4a2850", 0.42] }[quand];
  return R ? [...R[0], ...p.slice(4).map((c) => mix(c, R[1], R[2]))] : p;
}
