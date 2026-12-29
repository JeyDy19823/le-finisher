// Le coureur, articulé, partagé par la carte (SVG) et la descente (canvas).
// Une pose donne les traits à dessiner, les pieds posés sur y = 0.
const pt = ([x, y], a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];
export function pose(t, mode = "court") {
  const s = Math.sin(t), c = Math.cos(t), run = mode === "court", air = mode === "saut";
  const jambe = (k) => (run ? [0.22 + 0.82 * k * s, 0.22 + 1.25 * Math.max(0, k * c)] : air ? (k > 0 ? [1.05, 1.15] : [-0.35, 0.75]) : [k * 0.16 + 0.02, 0.06 + 0.02 * s]);
  const bras = (k) => (run ? [-0.95 * k * s - 0.05, 1.45] : air ? (k > 0 ? [-1.5, 0.5] : [1.7, 0.6]) : [k * 0.14 - 0.05, 0.35 + 0.04 * s]);
  let hip = [0, -21], ep = pt(hip, Math.PI - (run ? 0.24 : air ? 0.3 : 0.05), 15.5);
  const tete = pt(ep, Math.PI - (run ? 0.4 : 0.12), 9);
  const J = [1, -1].map((k) => { const [a, f] = jambe(k), g = pt(hip, a, 10.5), p = pt(g, a - f, 11); return [hip, g, p, pt(p, a - f + 1.45, 4)]; });
  const B = [1, -1].map((k) => { const [a, f] = bras(k), co = pt(ep, a, 8.5); return [ep, co, pt(co, a + f, 8)]; });
  const dy = -Math.max(...J.map((j) => Math.max(j[2][1], j[3][1]))) - (run ? Math.abs(c) * 2.2 : 0);
  const m = (p) => [p[0], p[1] + dy];
  return { J: J.map((j) => j.map(m)), B: B.map((b) => b.map(m)), hip: m(hip), ep: m(ep), tete: m(tete), t, mode };
}
// Liste de traits : { p: points, w: épaisseur, c: couleur } ou { o: centre, r, c } ou { f: polygone, c }.
export function traits(p, col, ink = "#fff", gear = {}) {
  const L = [], loin = ink === "#fff" ? "#cfc3da" : "#4a3759", or = gear.dossard ? "#ffd25e" : col;
  if (gear.cape) { const k = p.mode === "saut" ? 1 : 0.45, v = Math.sin(p.t * 1.3) * 2.5, [x, y] = p.ep; L.push({ f: [[x + 1, y], [x - 11 - 9 * k, y + 13 - 14 * k + v], [x - 14 - 6 * k, y + 22 - 15 * k - v], [x - 3, y + 14]], c: "#8fd0c0" }); }
  const baton = (b) => gear.batons && L.push({ p: [[b[2][0] + 3, b[2][1] - 5], [b[2][0] - 9, b[2][1] + 17]], w: 1.8, c: "#ffc48a" });
  baton(p.B[1]);
  L.push({ p: p.B[1], w: 4, c: loin }, { p: p.J[1], w: 5, c: loin });
  if (gear.chaussures) L.push({ p: p.J[1].slice(2), w: 6, c: "#ff6a3d" });
  L.push({ p: p.J[0], w: 5, c: ink });
  if (gear.chaussures) L.push({ p: p.J[0].slice(2), w: 6, c: "#ff8f5e" });
  L.push({ p: [p.hip, p.ep], w: 9, c: or });
  if (gear.gourde) L.push({ p: [[p.hip[0] - 5, p.hip[1] - 1], [p.hip[0] - 6, p.hip[1] + 4]], w: 4.5, c: "#ffe2b8" });
  L.push({ o: p.tete, r: 5.2, c: ink });
  if (gear.frontale) L.push({ p: [[p.tete[0] - 4.6, p.tete[1] - 2], [p.tete[0] + 4.6, p.tete[1] - 2]], w: 2.2, c: "#ff6a3d" }, { o: [p.tete[0] + 5.5, p.tete[1] - 2], r: 2.2, c: "#fff4b8" });
  baton(p.B[0]);
  L.push({ p: p.B[0], w: 4, c: ink });
  return L;
}
const f1 = (n) => n.toFixed(1);
export const enSvg = (L) => L.map((s) => (s.o ? `<circle cx="${f1(s.o[0])}" cy="${f1(s.o[1])}" r="${s.r}" fill="${s.c}"/>` : s.f ? `<path d="M${s.f.map((q) => q.map(f1).join(" ")).join("L")}z" fill="${s.c}"/>` : `<path d="M${s.p.map((q) => q.map(f1).join(" ")).join("L")}" fill="none" stroke="${s.c}" stroke-width="${s.w}" stroke-linecap="round" stroke-linejoin="round"/>`)).join("");
export function enCanvas(g, L) {
  g.lineCap = g.lineJoin = "round";
  for (const s of L) {
    g.beginPath();
    if (s.o) { g.arc(s.o[0], s.o[1], s.r, 0, 7); g.fillStyle = s.c; g.fill(); continue; }
    (s.f || s.p).forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    if (s.f) { g.closePath(); g.fillStyle = s.c; g.fill(); } else { g.strokeStyle = s.c; g.lineWidth = s.w; g.stroke(); }
  }
}
export const figure = (t, mode, col, ink, gear) => enSvg(traits(pose(t, mode), col, ink, gear));
// Le serre-file : silhouette sombre, sa lanterne à la main.
export const serreFile = (t, mode) => {
  const p = pose(t, mode), main = p.B[0][2];
  return [...traits(p, "#0f0a16", "#0f0a16"), { o: [main[0] + 3, main[1] + 3], r: 9, c: "rgba(255,196,138,.25)" }, { o: [main[0] + 3, main[1] + 3], r: 3.2, c: "#ffc48a" }];
};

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
