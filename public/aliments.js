// Valeurs moyennes pour 100 g : nom | portion en g | kcal | protéines | glucides | lipides | fibres | sucres | saturés | L = légume ou fruit entier compté dans les légumes à zéro point
const T = `Œuf dur ou au plat|60|150|12.6|0.7|10.8|0|0.7|3.2
Omelette nature|120|165|11|1|13|0|1|4
Blanc de poulet cuit|130|150|30|0|2.5|0|0|0.8
Cuisse de poulet rôtie|130|205|25|0|11.5|0|0|3.2
Escalope de dinde|130|145|30|0|2|0|0|0.6
Steak haché 5 %|125|155|26|0|5.5|0|0|2.4
Steak haché 15 %|125|230|24|0|15|0|0|6.5
Entrecôte|180|230|26|0|14|0|0|6
Filet mignon de porc|130|160|27|0|5.5|0|0|1.9
Jambon blanc|45|115|20|1|3.5|0|1|1.2
Jambon cru|40|230|27|0.5|13|0|0|4.7
Saucisse|110|300|15|2|26|0|1|10
Lardons|50|270|17|1|22|0|0.5|8
Confit de canard|180|310|27|0|22|0|0|6.5
Magret de canard|150|220|27|0|12|0|0|3.8
Saumon|130|205|21|0|13.5|0|0|2.7
Saumon fumé|60|175|23|0.5|9|0|0.5|1.7
Cabillaud ou poisson blanc|150|90|20|0|0.9|0|0|0.2
Thon en boîte au naturel|100|110|26|0|0.8|0|0|0.3
Sardines à l'huile|90|210|24|0|12.5|0|0|2.9
Maquereau en boîte|90|230|19|1|17|0|1|4
Crevettes|100|95|21|0.5|1|0|0|0.2
Moules|200|100|16|4|2.5|0|0|0.5
Huîtres|100|65|8|4|2|0|0|0.5
Tofu nature|120|130|14|2|7.5|1|0.5|1.1
Falafels|100|300|11|28|15|7|2|1.8
Riz blanc cuit|180|145|3|31|0.4|0.5|0.1|0.1
Riz complet cuit|180|150|3.3|31|1|2|0.3|0.2
Pâtes cuites|200|150|5.5|30|0.7|1.8|0.8|0.1
Pâtes complètes cuites|200|145|6|27|1.1|4.5|1|0.2
Semoule cuite|180|150|5|30|0.8|2|0.5|0.1
Quinoa cuit|180|130|4.8|22|2.1|3|0.9|0.3
Pommes de terre vapeur|200|80|1.9|17|0.1|1.8|0.8|0
Patate douce cuite|180|80|1.6|17|0.1|3|6|0
Purée maison|200|105|2|14|4.5|1.4|1.2|2.7
Frites|150|290|3.7|36|14|4|0.6|1.5
Gnocchis cuits|200|160|4|34|0.6|2|1|0.2
Lentilles cuites|180|115|9|17|0.5|6|0.8|0.1
Pois chiches cuits|150|140|8|19|2.8|7|1|0.3
Haricots rouges cuits|150|115|8.5|15|0.5|8|0.6|0.1
Pain de campagne|50|255|8.5|50|1.4|4|2.5|0.3
Baguette|60|280|9|57|1.3|3|2.8|0.3
Pain complet|50|245|9.5|43|2|7|3|0.4
Pain de mie|50|275|8|49|4|3|5|0.6
Galette de riz|10|385|8|80|3|3|0.5|0.6
Wrap de blé|60|310|8|50|8|3|2.5|2.5
Flocons d'avoine|60|370|13.5|59|7|10|1|1.2
Muesli|60|380|10|62|8.5|8|18|2
Céréales sucrées|40|385|7|80|3|5|28|1
Croissant|55|420|8|44|23|2.5|8|14
Pain au chocolat|70|420|7.5|45|23|3|14|13
Brioche|50|370|8.5|50|14|2|14|7
Skyr nature|150|60|10.5|4|0.2|0|4|0.1
Fromage blanc 0 %|150|48|8|4|0.1|0|4|0.1
Fromage blanc 3 %|150|75|7.5|4|3|0|4|2
Yaourt nature|125|60|4|5|2.8|0|5|1.8
Yaourt aux fruits|125|95|3.6|15|2.4|0.2|14|1.6
Yaourt grec|150|115|5|4.5|8.5|0|4.5|5.6
Lait demi-écrémé|200|46|3.3|4.8|1.5|0|4.8|1
Emmental ou comté|30|400|28|0.5|32|0|0.3|20
Camembert|30|280|20|0.5|22|0|0.5|14
Chèvre|30|300|19|1|24|0|1|16
Mozzarella|60|250|18|1.5|19|0|1|12.5
Feta|40|270|15|1.5|23|0|1|15.5
Parmesan|15|400|34|0|29|0|0|19
Raclette ou reblochon|60|340|23|0.5|27|0|0.5|18
Burrata|100|270|13|1.5|23.5|0|1.5|15.5
Tartiflette|350|170|7.5|11|10.5|1|1|6
Beurre|10|745|0.7|0.6|82|0|0.6|55
Huile d'olive|10|900|0|0|100|0|0|14.5
Crème fraîche 30 %|30|295|2.3|2.7|30|0|2.7|20
Mayonnaise|15|690|1.3|1.5|75|0|1.3|6
Ketchup|15|105|1.2|24|0.2|0.8|22|0
Vinaigrette|20|450|0.6|3|48|0|2.5|5.5
Avocat|100|165|1.8|2|15.5|6|0.5|3.2
Houmous|50|300|7.5|13|23|5|1|2.8
Amandes, noix, noisettes|25|620|18|9|55|10|4.5|5
Beurre de cacahuète|20|620|26|14|50|7|6|9
Salade verte|80|15|1.3|1.5|0.2|1.5|1|0|L
Tomates|150|19|0.8|2.7|0.2|1.2|2.6|0|L
Concombre|150|13|0.7|2|0.1|0.7|1.8|0|L
Carottes|150|38|0.7|7|0.3|2.7|5|0|L
Haricots verts|200|30|2|4|0.2|3.5|1.7|0|L
Brocoli|200|32|2.8|3|0.5|3|1.4|0.1|L
Courgettes|200|19|1|2.2|0.4|1.3|1.9|0.1|L
Épinards|200|27|3|1.4|0.4|2.7|0.5|0.1|L
Champignons|150|27|3|1.5|0.4|1.8|1|0.1|L
Poivrons|150|28|0.9|5|0.3|1.8|4.5|0|L
Chou-fleur|200|25|1.9|2.6|0.3|2.3|2|0.1|L
Poireaux|200|27|1|3.7|0.2|3|2.5|0|L
Betterave|120|45|1.7|8|0.2|2.5|7.5|0|L
Potiron ou butternut|200|35|1|6.5|0.2|2|3|0|L
Ratatouille|200|55|1.2|5|3|2.2|4|0.4|L
Poêlée de légumes|200|45|2|5.5|1.3|3|3.5|0.2|L
Petits pois|150|80|5.5|10.5|0.5|5.5|3.5|0.1
Soupe de légumes|300|38|1|5|1.4|1.2|2.3|0.5
Pomme|150|54|0.3|11.7|0.2|2|10|0
Banane|120|90|1.1|20|0.3|2.3|16|0.1
Orange ou clémentines|150|47|0.9|9|0.2|2|8.5|0
Kiwi|90|60|1.1|11|0.6|2.4|9|0.1
Fruits rouges|125|42|0.9|7|0.4|4.5|6|0
Raisin|120|70|0.7|16|0.3|1.2|15.5|0.1
Poire|150|55|0.4|11.5|0.2|3|9.5|0
Mangue ou ananas|130|60|0.7|13|0.3|1.7|12|0
Dattes ou fruits secs|30|285|2.5|65|0.4|7|60|0.1
Compote sans sucre ajouté|100|52|0.3|11.5|0.2|1.6|10|0
Miel ou confiture|20|290|0.4|71|0.1|0.5|68|0
Chocolat noir 70 %|20|575|8.5|34|43|11|28|26
Chocolat au lait|20|545|7.5|57|31|2.5|55|19
Pâte à tartiner|20|540|6|57|31|3.5|56|10.5
Biscuits|30|480|6.5|66|21|3|30|9
Part de gâteau|90|400|6|48|20|2|28|10
Bûche de Noël|100|340|4|40|18|1.5|32|11
Glace|100|205|3.5|25|10|0.8|22|6.5
Chips|30|540|6|50|34|4.5|0.6|3.5
Pizza|350|240|10.5|29|9|2|3|4
Burger|250|250|13|23|12|1.5|4.5|4.8
Kebab|350|225|12|21|10|1.5|2|3.5
Sushis|200|150|6.5|25|2.5|1|4|0.5
Quiche lorraine|180|285|10|19|19|1|2|9
Lasagnes|350|145|7.5|13|7|1.2|2.5|3.3
Salade composée|300|110|6|7|6.5|1.8|2|1.5
Sandwich jambon beurre|200|265|12|32|10|2|2.5|5
Couscous complet|450|135|7.5|15|4.8|2|1.7|1.3
Hachis parmentier|350|130|7|11|6.3|1.3|1|3
Blanquette de veau|300|125|12|4|7|0.6|1|3.5
Bœuf bourguignon|300|135|14|4|6.5|0.7|1.5|2.4
Whey ou protéine en poudre|30|390|78|7|6|1|5|2.5
Barre protéinée|50|360|38|32|11|8|4|5
Gel énergétique|40|260|0|65|0|0|25|0
Boisson énergétique d'effort|500|28|0|7|0|0|5|0
Soda|330|42|0|10.5|0|0|10.5|0
Jus de fruits|200|45|0.6|10|0.1|0.3|9.5|0
Bière|250|43|0.4|3.3|0|0|0.3|0
Vin|120|83|0.1|2.5|0|0|0.6|0
Champagne|120|80|0.2|1.5|0|0|1.2|0
Foie gras|40|500|8|3|51|0|2|20
Café ou thé sans sucre|200|1|0.1|0.1|0|0|0|0`;
export const ALIMENTS = T.split("\n").map((l) => { const [n, g, ...v] = l.split("|"), [kcal, prot, glu, lip, fib, suc, sat] = v.map(Number); return { n, g: Number(g), cent: { kcal, prot, glu, lip, fib, suc, sat }, leg: v[7] === "L" }; });
const PAR = Object.fromEntries(ALIMENTS.map((a) => [a.n, a]));
export function portion(a, g = a.g) { const o = { n: a.n, g: Math.round(g), leg: a.leg }; for (const [k, v] of Object.entries(a.cent)) o[k] = Math.round((v * g) / 10) / 10; o.kcal = Math.round(o.kcal); return o; }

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
