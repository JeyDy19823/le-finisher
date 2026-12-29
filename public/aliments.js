// Liste courte : noms simples, valeurs recalées sur la table Ciqual 2025 de l’Anses (Licence Ouverte) par scripts/aliments-ciqual.py.
// Skyr, whey, barre, gel, maquereau en boîte et bourguignon maison : valeurs moyennes d’étiquettes, absents ou trop différents dans Ciqual.
// Valeurs moyennes pour 100 g : nom | portion en g | kcal | protéines | glucides | lipides | fibres | sucres | saturés | L = légume ou fruit entier compté dans les légumes à zéro point
const T = `Œuf dur ou au plat|60|146|14.1|1|9.5|0|0.4|3.2
Omelette nature|120|196|13.8|0.9|15.3|0|0.3|3.3
Blanc de poulet cuit|130|141|30.1|0|2|0|0|0.6
Cuisse de poulet rôtie|130|205|25.9|0|11.3|0|0|4.4
Escalope de dinde|130|132|29.3|0|1.6|0|0|0.6
Steak haché 5 %|125|155|25.5|0|5.8|0|0|2.9
Steak haché 15 %|125|239|23.6|0|16.1|0|0|5.9
Entrecôte|180|198|25.5|0|10.7|0|0|4.8
Filet mignon de porc|130|168|26.1|0|7.1|0|0|2.6
Jambon blanc|45|114|20.6|0.5|3.2|0.3|0.4|1.2
Jambon cru|40|239|25.9|4.3|13.2|0|0.8|5.1
Saucisse|110|281|18.8|1|22.2|0|0.5|8.2
Lardons|50|300|19.2|3.4|23.3|0|0.9|10.4
Confit de canard|180|273|25.7|0.1|18.8|0.4|0.1|7.3
Magret de canard|150|188|26.7|0|9.1|0|0|3.4
Saumon|130|205|23.2|0.6|12.2|0|0|2.5
Saumon fumé|60|184|22.2|0.1|10.5|0.3|0.1|1.8
Cabillaud ou poisson blanc|150|100|23.3|0|0.8|0|0|0.2
Thon en boîte au naturel|100|135|25.8|1.8|2.7|0|0|0.7
Sardines à l'huile|90|217|23.3|0.3|13.7|0|0|3.1
Maquereau en boîte|90|230|19|1|17|0|1|4
Crevettes|100|91.3|20.5|0.2|0.8|0|0|0.2
Moules|200|108|17.2|5.1|2.1|0|0|0.4
Huîtres|100|67.2|8.6|3.9|1.9|0|0|0.3
Tofu nature|120|147|13.4|2.9|8.5|0.5|0.6|1.4
Falafels|100|232|7.8|18.2|12.6|6.8|2.5|1.4
Riz blanc cuit|180|155|3.1|33.2|0.7|1.4|0|0.2
Riz complet cuit|180|187|3.9|37.6|1.8|2.1|0.1|0.4
Pâtes cuites|200|167|6.1|31.4|1.1|2.2|0.9|0.2
Pâtes complètes cuites|200|179|7.3|31.3|1.4|5.1|0.9|0.3
Semoule cuite|180|164|5.8|31|0.9|2.8|3.4|0.2
Quinoa cuit|180|149|4.7|27.9|1.1|3.8|0.9|0.1
Pommes de terre vapeur|200|78.5|1.8|16.3|0.3|1.9|0.7|0.1
Patate douce cuite|180|79.1|1.7|16.3|0.1|2.9|6.1|0
Purée maison|200|106|1.9|13.5|4.5|1.6|1.4|2.6
Frites|150|258|3.3|32.7|11.9|3.9|0.6|2.9
Gnocchis cuits|200|178|5|34.1|2|1.8|1.1|0.3
Lentilles cuites|180|125|10.1|16.2|0.6|8.4|0.2|0.1
Pois chiches cuits|150|135|7.5|16.4|2.8|6.8|0.4|0.4
Haricots rouges cuits|150|112|9|12.7|0.8|9.3|0.8|0.3
Pain de campagne|50|253|7.5|50|1.3|4.3|2.5|0.4
Baguette|60|283|8.2|57.5|1.2|3.2|2.2|0.4
Pain complet|50|234|8.7|41.2|1.7|7.3|2.4|0.6
Pain de mie|50|279|7.1|50.4|4.4|2.8|6.1|0.5
Galette de riz|10|381|8.4|77.9|3|3.4|0.6|0.8
Wrap de blé|60|320|8|53|7.5|2.9|2.1|1.4
Flocons d'avoine|60|369|10.6|57.7|7.8|11.2|1|1.4
Muesli|60|409|9.6|61.8|11.6|8.4|17.2|3.3
Céréales sucrées|40|402|8|73.2|7.2|6|21.2|2
Croissant|55|416|6.5|46.7|21.9|2.1|7.6|13.3
Pain au chocolat|70|423|7.5|45.4|22.5|3|12.8|14.7
Brioche|50|363|8.4|52.1|13|1.9|13.9|5.1
Skyr nature|150|60|10.5|4|0.2|0|4|0.1
Fromage blanc 0 %|150|48.4|7.3|4.2|0.1|0|3.3|0.1
Fromage blanc 3 %|150|75.7|7.3|3.9|3.2|0|3.9|2.1
Yaourt nature|125|50.1|3.8|4.3|1.7|0|4|1.1
Yaourt aux fruits|125|91.2|3.3|11.7|3.1|0.4|11|2
Yaourt grec|150|103|3|3.7|8.2|0.1|3.1|5.3
Lait demi-écrémé|200|47.5|3.5|5|1.6|0|4.9|1
Emmental ou comté|30|393|27.9|0|31.3|0|0|20.7
Camembert|30|280|19.5|0|22.5|0|0|15.8
Chèvre|30|295|19.1|0.8|24.1|0|0.2|17
Mozzarella|60|227|16.5|0.7|17.7|0|0.7|11.7
Feta|40|284|15.1|0.5|24.3|0.2|0|16.8
Parmesan|15|411|31.1|1.1|31|0|0|20.6
Raclette ou reblochon|60|332|21.9|0|27.2|0|0|18.8
Burrata|100|259|10.8|0.9|23.4|0|0.6|15.4
Tartiflette|350|161|6|13.5|8.9|0.8|1.2|4.5
Beurre|10|753|0.6|0.7|83|0|0.7|60
Huile d'olive|10|899|0.2|0|99.9|0|0|15.2
Crème fraîche 30 %|30|285|2.3|1.4|29.9|3|1.4|19.5
Mayonnaise|15|692|1.3|3.4|74.5|0.3|1.2|6.8
Ketchup|15|108|1.2|23.7|0.2|1.8|21.1|0
Vinaigrette|20|475|0.6|2.9|51|0.8|2.1|5.5
Avocat|100|203|1.6|0|20.6|3.6|0.4|4.5
Houmous|50|258|8.1|9|19.9|5.2|1.7|2
Amandes, noix, noisettes|25|652|15.5|7.9|58.5|10.3|4|5.1
Beurre de cacahuète|20|643|22.2|17.3|51.4|5|10.5|10.1
Salade verte|80|13.5|1|1.5|0.1|1.3|0.8|0|L
Tomates|150|24.6|0.9|4.5|0.5|1.1|3.9|0|L
Concombre|150|16.8|0.7|2.9|0.1|0.5|1.7|0|L
Carottes|150|30.2|0.8|5.2|0.5|2.9|4.8|0.1|L
Haricots verts|200|29.4|2|3|0.2|4|0|0|L
Brocoli|200|30|3.2|1.8|0.6|2.6|1.1|0.2|L
Courgettes|200|15.5|0.9|1.4|0.4|1.5|0|0.1|L
Épinards|200|19.6|3.2|0.2|0.1|2.7|0|0.1|L
Champignons|150|24.3|2.4|2.2|0.3|1.6|1.7|0.1|L
Poivrons|150|35.8|1.1|6.2|0.4|2.7|5.4|0.1|L
Chou-fleur|200|25.7|2.1|2.5|0.4|1.9|1.2|0.1|L
Poireaux|200|24.7|1.7|2.2|0.1|3.4|1.8|0|L
Betterave|120|41.5|1.4|7.1|0.4|2.5|6.7|0.1|L
Potiron ou butternut|200|26.1|0.8|4.5|0.1|2|3.1|0|L
Ratatouille|200|57.1|1.2|5|3.1|2|3.9|0.5|L
Poêlée de légumes|200|43.3|1.9|4.4|1.3|3.4|1.9|0.2|L
Petits pois|150|61.4|5.8|4.7|0.9|5.8|1.7|0.2
Soupe de légumes|300|36.8|0.8|4.5|1.4|1.2|1.6|0.6
Pomme|150|54|0.2|11.6|0.2|1.4|10.6|0.1
Banane|120|87.6|1.1|19.7|0.5|2.7|15.6|0
Orange ou clémentines|150|43.8|0.8|8.6|0.5|2.2|8.1|0
Kiwi|90|60.9|0.9|11|0.6|2.4|8.9|0.1
Fruits rouges|125|41.5|0.9|5.9|0.7|4|5.5|0.1
Raisin|120|71|0.7|16.3|0.2|1.1|15.4|0
Poire|150|56.6|0.4|12.3|0.3|2.9|9.8|0.1
Mangue ou ananas|130|61.3|0.4|13|0.5|1.4|11.7|0
Dattes ou fruits secs|30|267|2.1|61.3|0.6|6.4|52.1|0.2
Compote sans sucre ajouté|100|56.4|1.1|11.6|0.3|1.7|11.6|0.1
Miel ou confiture|20|288|0.5|70.2|0.3|0.7|69|0.2
Chocolat noir 70 %|20|591|10.4|26.9|46.3|12.8|17.9|28.7
Chocolat au lait|20|550|7.5|58.9|30.8|2.9|56.3|18.7
Pâte à tartiner|20|549|5|57.9|32.4|3.2|56.2|9.2
Biscuits|30|433|7.8|67.8|13.8|3|25|3.5
Part de gâteau|90|410|5.5|51.8|19.6|2.4|29.3|5.1
Bûche de Noël|100|363|4.2|39.8|20.4|1|31.8|11.1
Glace|100|212|3.1|24.7|11.1|1.9|20.4|7.3
Chips|30|532|6|51|32.7|4.7|1.5|2.9
Pizza|350|234|10|27.4|8.9|2.1|3.6|4.1
Burger|250|249|12.7|23.8|11|1.2|2.9|1.9
Kebab|350|252|15.1|23.4|10.4|2.1|2.2|4.3
Sushis|200|171|6.7|26.9|3.7|0.9|4.9|0.6
Quiche lorraine|180|269|8.4|21.5|16.4|1.4|2|9.2
Lasagnes|350|134|6.3|13.5|5.7|1.9|2.8|2.5
Salade composée|300|120|5.8|4.6|8.1|2.8|2.7|2
Sandwich jambon beurre|200|285|11.6|35.1|10.5|1.9|2.4|6.2
Couscous complet|450|140|7.9|13.9|5.5|1.4|2.1|1.2
Hachis parmentier|350|138|6|9.4|8.2|1.4|1.5|4.7
Blanquette de veau|300|113|15.4|3.1|4|0.8|0.3|2
Bœuf bourguignon|300|135|14|4|6.5|0.7|1.5|2.4
Whey ou protéine en poudre|30|390|78|7|6|1|5|2.5
Barre protéinée|50|360|38|32|11|8|4|5
Gel énergétique|40|260|0|65|0|0|25|0
Boisson énergétique d'effort|500|21.7|0|5.4|0|0|5|0
Soda|330|36.5|0|9.1|0|0.1|9.1|0
Jus de fruits|200|46.6|0.5|10.2|0.1|0.3|10|0
Bière|250|39|0.4|3.1|0|0|0.1|0
Vin|120|76.7|0.2|1|0.3|0.6|0.8|0
Champagne|120|76.1|0.3|1.4|0|0|1.4|0
Foie gras|40|526|8.4|0|54.6|0.3|0|23
Café ou thé sans sucre|200|0.4|0.1|0|0|0|0|0`;
export const ALIMENTS = T.split("\n").map((l) => { const [n, g, ...v] = l.split("|"), [kcal, prot, glu, lip, fib, suc, sat] = v.map(Number); return { n, court: true, g: Number(g), cent: { kcal, prot, glu, lip, fib, suc, sat }, leg: v[7] === "L" }; });
const PAR = Object.fromEntries(ALIMENTS.map((a) => [a.n, a]));
export function portion(a, g = a.g) { const o = { n: a.n, g: Math.round(g), leg: a.leg }; for (const [k, v] of Object.entries(a.cent)) o[k] = Math.round((v * g) / 10) / 10; o.kcal = Math.round(o.kcal); return o; }

// La table Ciqual complète (3 200 aliments), chargée la première fois qu'on cherche.
let base = null;
export const tout = () => (base ||= fetch("/ciqual.json").then((r) => { if (!r.ok) throw new Error("table absente"); return r.json(); }).then((l) => { const pris = new Set(ALIMENTS.map((a) => a.n.toLowerCase())); return [...ALIMENTS, ...l.filter((x) => !pris.has(x[0].toLowerCase())).map(([n, g, kcal, prot, glu, lip, fib, suc, sat, leg]) => ({ n, g, cent: { kcal, prot, glu, lip, fib, suc, sat }, leg: !!leg }))]; }).catch((e) => { base = null; throw e; }));

// Idées de repas : nom, moments, ce qu'il contient (v = viande ou poisson, p = porc, l = lactose, g = gluten), ingrédients en grammes.
const I = [
  ["Bol skyr, avoine et fruits rouges", "matin gouter", "l", ["Skyr nature", 200], ["Flocons d'avoine", 50], ["Fruits rouges", 125], ["Amandes, noix, noisettes", 10]],
  ["Œufs, pain complet et kiwi", "matin", "g", ["Œuf dur ou au plat", 120], ["Pain complet", 60], ["Kiwi", 90]],
  ["Tartines avocat et saumon fumé", "matin", "vg", ["Pain complet", 60], ["Avocat", 60], ["Saumon fumé", 60], ["Orange ou clémentines", 150]],
  ["Porridge banane et cacahuète", "matin", "", ["Flocons d'avoine", 60], ["Banane", 120], ["Beurre de cacahuète", 15]],
  ["Fromage blanc, muesli et pomme", "matin gouter", "lg", ["Fromage blanc 0 %", 200], ["Muesli", 40], ["Pomme", 150]],
  ["Poulet, riz et brocoli", "midi soir", "v", ["Blanc de poulet cuit", 150], ["Riz blanc cuit", 180], ["Brocoli", 200], ["Huile d'olive", 8]],
  ["Saumon, pommes de terre et haricots verts", "midi soir", "v", ["Saumon", 130], ["Pommes de terre vapeur", 200], ["Haricots verts", 200]],
  ["Salade lentilles, œufs et tomates", "midi soir", "", ["Lentilles cuites", 200], ["Œuf dur ou au plat", 120], ["Tomates", 150], ["Salade verte", 60], ["Huile d'olive", 8]],
  ["Pâtes complètes, bœuf et ratatouille", "midi soir", "vg", ["Pâtes complètes cuites", 200], ["Steak haché 5 %", 125], ["Ratatouille", 200]],
  ["Cabillaud, quinoa et courgettes", "midi soir", "v", ["Cabillaud ou poisson blanc", 180], ["Quinoa cuit", 160], ["Courgettes", 200], ["Huile d'olive", 10]],
  ["Bol tofu, riz complet et légumes", "midi soir", "", ["Tofu nature", 160], ["Riz complet cuit", 180], ["Poêlée de légumes", 250]],
  ["Wrap dinde et crudités", "midi", "vg", ["Wrap de blé", 60], ["Escalope de dinde", 120], ["Salade verte", 60], ["Carottes", 100], ["Houmous", 30]],
  ["Pois chiches, feta et concombre", "midi soir", "l", ["Pois chiches cuits", 180], ["Feta", 40], ["Concombre", 150], ["Tomates", 150], ["Huile d'olive", 6]],
  ["Omelette champignons et salade", "soir", "", ["Omelette nature", 180], ["Champignons", 150], ["Salade verte", 80], ["Pommes de terre vapeur", 150]],
  ["Soupe, jambon et fromage blanc", "soir", "vpl", ["Soupe de légumes", 350], ["Jambon blanc", 90], ["Fromage blanc 0 %", 150], ["Pomme", 150]],
  ["Filet mignon, patate douce et épinards", "midi soir", "vp", ["Filet mignon de porc", 140], ["Patate douce cuite", 220], ["Épinards", 200]],
  ["Crevettes, semoule et poivrons", "midi soir", "vg", ["Crevettes", 160], ["Semoule cuite", 180], ["Poivrons", 200], ["Huile d'olive", 8]],
  ["Chili de haricots rouges et riz", "midi soir", "", ["Haricots rouges cuits", 220], ["Riz blanc cuit", 150], ["Poivrons", 150], ["Tomates", 150]],
  ["Skyr et banane", "gouter", "l", ["Skyr nature", 150], ["Banane", 120]],
  ["Pomme et amandes", "gouter", "", ["Pomme", 150], ["Amandes, noix, noisettes", 20]],
  ["Œuf dur et clémentines", "gouter", "", ["Œuf dur ou au plat", 60], ["Orange ou clémentines", 150]],
  ["Shaker protéiné et poire", "gouter", "l", ["Whey ou protéine en poudre", 30], ["Poire", 150]],
];
// Trois idées calées sur les calories du repas. Les légumes ne bougent pas, le reste s'ajuste.
export function idees(slot, kcal, regime = [], tour = 0) {
  const non = { vege: "v", porc: "p", lactose: "l", gluten: "g" }, ok = I.filter(([, s, t]) => s.split(" ").includes(slot) && !regime.some((r) => t.includes(non[r])));
  return Array.from({ length: Math.min(3, ok.length) }, (_, i) => { const [n, , , ...ing] = ok[(tour * 3 + i) % ok.length], base = ing.map(([x, g]) => portion(PAR[x], g)), fixe = base.filter((a) => a.leg).reduce((t, a) => t + a.kcal, 0), var0 = base.reduce((t, a) => t + a.kcal, 0) - fixe, k = Math.min(1.7, Math.max(0.6, (kcal - fixe) / var0)); return { n, items: ing.map(([x, g]) => portion(PAR[x], PAR[x].leg ? g : Math.max(5, Math.round((g * k) / 5) * 5))) }; });
}

// Lit un repas écrit en toutes lettres : « 150 g de poulet, du riz et deux œufs ».
const nu = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/['’]/g, " ");
const VIDES = new Set("un une du de des la le les et avec au aux a en sans sucre cuit cuite cuits cuites nature maison ou part boite poudre".split(" "));
const COMBIEN = { deux: 2, trois: 3, quatre: 4, demi: 0.5, demie: 0.5 }, SYN = { patate: "pommes de terre", patates: "pommes de terre", cafe: "cafe", the: "cafe", poisson: "cabillaud", steak: "steak hache 5", viande: "steak hache 5", salade: "salade verte", fromage: "emmental", yaourt: "yaourt nature", yahourt: "yaourt nature", pain: "baguette", jambon: "jambon blanc", chocolat: "chocolat noir", coca: "soda", gateau: "part de gateau", legumes: "poelee de legumes", soupe: "soupe de legumes", oeufs: "oeuf dur", oeuf: "oeuf dur", clementine: "orange ou clementines", clementines: "orange ou clementines", mandarine: "orange ou clementines", noix: "amandes", hamburger: "burger", pates: "pates cuites", riz: "riz blanc", poulet: "blanc de poulet", dinde: "escalope de dinde", confiture: "miel ou confiture", miel: "miel ou confiture", ananas: "mangue ou ananas", mangue: "mangue ou ananas", fraises: "fruits rouges", framboises: "fruits rouges", comte: "emmental ou comte", whey: "whey" };
const racine = (m) => m.replace(/(x|s)$/, "");
export function analyse(texte) {
  const out = [];
  for (const bout of nu(String(texte)).split(/[,;+.\n]| et | avec | puis /)) {
    const mots = bout.match(/[a-z]+|\d+(?:[.,]\d+)?/g) || [], g = /(\d+)\s*(?:g|gr|grammes?)\b/.exec(bout), n = mots.map((m) => COMBIEN[m] || (/^\d/.test(m) ? Number(m.replace(",", ".")) : 0)).find(Boolean);
    const utiles = mots.filter((m) => m.length > 2 && !VIDES.has(m) && !COMBIEN[m] && !/^\d/.test(m)); if (!utiles.length) continue;
    let reste = utiles, premier = true;
    while (reste.length) {
      const essais = [reste, ...reste.filter((m) => SYN[m]).map((m) => SYN[m].split(" ").filter((x) => x.length > 2 || /\d/.test(x)))]; let best = null;
      for (const [k, w] of essais.entries()) for (const a of ALIMENTS) { const t = nu(a.n).match(/[a-z]+|\d+/g).map(racine), pris = w.filter((m) => t.includes(racine(m))), h = pris.length, s = h ? h / w.length + h * 0.12 + (t[0] === racine(w[0]) ? 0.3 : 0) - t.length * 0.02 - (!k && reste.length === 1 && SYN[reste[0]] ? 0.6 : 0) : 0; if (s > (best?.s || 0.45)) best = { s, a, mots: k ? [reste.filter((m) => SYN[m])[k - 1]] : pris }; }
      if (!best) break;
      if (!out.some((x) => x.n === best.a.n)) out.push(portion(best.a, premier && g ? Math.min(1500, Number(g[1])) : best.a.g * (premier ? Math.min(6, n || 1) : 1)));
      reste = reste.filter((m) => !best.mots.includes(m)); premier = false;
    }
  }
  return out.slice(0, 10);
}
