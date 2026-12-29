#!/usr/bin/env python3
"""Reconstruit public/ciqual.json et recale les valeurs de public/aliments.js.
Source : Anses, table de composition nutritionnelle Ciqual 2025 (Licence Ouverte Etalab).
Usage : python3 scripts/aliments-ciqual.py ciqual_2025_complete.json"""
import json, re, sys, unicodedata
def v(s):
    s = str(s or "").strip().replace(",", ".")
    if s in ("", "-"): return None
    if s.lower().startswith("trace"): return 0.0
    try: return float(s.replace("<", "").strip())
    except ValueError: return None
def pick(c, deb): return next((v(x["valeur"]) for k, x in c.items() if k.startswith(deb)), None)
R = {}
for a in json.load(open(sys.argv[1])):
    c = a["composition"]; ss = a["alim_ssssgrp_code"] if a["alim_ssssgrp_code"] not in ("", "000000") else a["alim_ssgrp_code"]
    R[a["alim_code"]] = dict(n=a["alim_nom_fr"].strip(), s=ss, q=[pick(c, k) for k in ("Energie, Règlement UE N° 1169/2011 (kcal", "Protéines, N x facteur", "Glucides (g", "Lipides (g", "Fibres", "Sucres (g", "AG saturés (g")])
f = lambda x: f"{round(x, 1 if x < 100 else 0):g}"

# Liste courte : nom simple -> codes Ciqual (moyenne s'il y en a plusieurs).
C = {"Œuf dur ou au plat": "22010 22505", "Omelette nature": "22500", "Blanc de poulet cuit": "36018", "Cuisse de poulet rôtie": "36004", "Escalope de dinde": "36306 36308", "Steak haché 5 %": "6251", "Steak haché 15 %": "6255", "Entrecôte": "6100", "Filet mignon de porc": "28203", "Jambon blanc": "28900 28906", "Jambon cru": "28800", "Saucisse": "30005 30011", "Lardons": "28725 28504", "Confit de canard": "8110", "Magret de canard": "36205", "Saumon": "25996", "Saumon fumé": "26037", "Cabillaud ou poisson blanc": "25997", "Thon en boîte au naturel": "26039 26181", "Sardines à l'huile": "26034", "Crevettes": "10007", "Moules": "10013", "Huîtres": "10035", "Tofu nature": "20904", "Falafels": "25590 25571",
"Riz blanc cuit": "9104", "Riz complet cuit": "9103", "Pâtes cuites": "9811", "Pâtes complètes cuites": "9871", "Semoule cuite": "9683", "Quinoa cuit": "9341", "Pommes de terre vapeur": "4003 4014", "Patate douce cuite": "4102", "Purée maison": "4040 4018", "Frites": "4032", "Gnocchis cuits": "25510", "Lentilles cuites": "20360", "Pois chiches cuits": "20507 20532", "Haricots rouges cuits": "20503 20524", "Pain de campagne": "7100", "Baguette": "7001 7007", "Pain complet": "7110", "Pain de mie": "7200", "Galette de riz": "7352", "Wrap de blé": "7815", "Flocons d'avoine": "32140", "Muesli": "32141", "Céréales sucrées": "32003", "Croissant": "7615 7620", "Pain au chocolat": "7730", "Brioche": "7746",
"Fromage blanc 0 %": "19644", "Fromage blanc 3 %": "19646", "Yaourt nature": "19593", "Yaourt aux fruits": "19628", "Yaourt grec": "19860", "Lait demi-écrémé": "19033", "Emmental ou comté": "12110 12115", "Camembert": "12001", "Chèvre": "12812 12830", "Mozzarella": "19590", "Feta": "12066", "Parmesan": "12120", "Raclette ou reblochon": "12749 12045", "Burrata": "12072", "Tartiflette": "25137", "Beurre": "16400", "Huile d'olive": "17270", "Crème fraîche 30 %": "19410", "Mayonnaise": "11054", "Ketchup": "11008", "Vinaigrette": "11110", "Avocat": "13004", "Houmous": "25621", "Amandes, noix, noisettes": "15000 15004 15005", "Beurre de cacahuète": "15202",
"Salade verte": "25604", "Tomates": "", "Concombre": "20019", "Carottes": "20009", "Haricots verts": "20030", "Brocoli": "20351", "Courgettes": "20021", "Épinards": "20027", "Champignons": "20010", "Poivrons": "20087 20088", "Chou-fleur": "20312 20017", "Poireaux": "", "Betterave": "20003", "Potiron ou butternut": "20096", "Ratatouille": "25018", "Poêlée de légumes": "20262 20498 20274", "Petits pois": "20037", "Soupe de légumes": "25903",
"Pomme": "13039", "Banane": "13005", "Orange ou clémentines": "13034 13024", "Kiwi": "13021", "Fruits rouges": "", "Raisin": "13395", "Poire": "13037", "Mangue ou ananas": "13002 13025", "Dattes ou fruits secs": "13996", "Compote sans sucre ajouté": "13187", "Miel ou confiture": "31008 30990", "Chocolat noir 70 %": "", "Chocolat au lait": "31004", "Pâte à tartiner": "31032", "Biscuits": "24000", "Part de gâteau": "23000", "Bûche de Noël": "23030", "Glace": "39515 39523", "Chips": "4004", "Pizza": "25516", "Burger": "25502", "Kebab": "25429 25428", "Sushis": "25456", "Quiche lorraine": "25405", "Lasagnes": "25081", "Salade composée": "25670 25666", "Sandwich jambon beurre": "25517", "Couscous complet": "25138 25029", "Hachis parmentier": "25009", "Blanquette de veau": "25001", "Bœuf bourguignon": "",
"Boisson énergétique d'effort": "18348", "Soda": "", "Jus de fruits": "2072", "Bière": "", "Vin": "5210", "Champagne": "5207", "Foie gras": "8321", "Café ou thé sans sucre": "18020"}
for n, t in {"Tomates": r"^Tomate, crue$|^Tomate, sans précision.*crue|^Tomate ronde.*crue|^Tomate cerise, crue", "Poireaux": r"^Poireau.*cuit", "Fruits rouges": r"^Fraise, crue|^Framboise, crue", "Chocolat noir 70 %": r"^Chocolat noir à 70|^Chocolat noir 70", "Soda": r"^Cola, sucré$|^Limonade, sucrée$", "Bière": r"^Bière .coeur de marché|^Bière \"coeur|^Bière blonde"}.items():
    C[n] = " ".join(k for k, r in R.items() if re.search(t, r["n"]))
src = open("public/aliments.js", encoding="utf8").read(); a, b = src.index("const T = `") + 11, src.index("`;")
L, rap = [], []
for l in src[a:b].split("\n"):
    p = l.split("|"); codes = C.get(p[0], "").split()
    if codes:
        m = []
        for i in range(7):
            x = [R[c]["q"][i] for c in codes if R[c]["q"][i] is not None]; m.append(sum(x) / len(x) if x else float(p[2 + i]))
        rap.append((round((m[0] - float(p[2])) / max(1, float(p[2])) * 100), p[0], p[2], f(m[0]), "; ".join(R[c]["n"] for c in codes)))
        p[2:9] = [f(x) for x in m]
    else: rap.append((None, p[0], p[2], "sans équivalent", ""))
    L.append("|".join(p))
open("public/aliments.js", "w", encoding="utf8").write(src[:a] + "\n".join(L) + src[b:])

# Table complète, chargée seulement quand on cherche.
PORT = {"0101": 150, "0102": 300, "0103": 300, "0104": 200, "0105": 200, "0106": 100, "020101": 100, "0201": 150, "0202": 200, "0203": 150, "020404": 30, "0204": 130, "0205": 25, "0301": 180, "0302": 50, "0303": 30, "0304": 20, "0305": 60, "0401": 130, "0402": 130, "0403": 50, "0404": 100, "0405": 130, "0406": 130, "0407": 100, "0408": 100, "0409": 80, "0410": 60, "0501": 200, "0502": 125, "0503": 30, "0504": 30, "0601": 250, "0602": 200, "060302": 250, "060303": 40, "0603": 120, "0701": 10, "0702": 25, "0703": 20, "0704": 20, "0705": 60, "0706": 25, "0707": 40, "0708": 30, "0709": 90, "08": 80, "0901": 10, "09": 10, "1001": 30, "1002": 20, "1007": 5, "1008": 50, "1009": 100, "1010": 40, "10": 5, "00": 100}
def portion(s): return next(PORT[s[:k]] for k in (6, 4, 2) if s[:k] in PORT)
def nom(n):
    n = re.sub(r"\s*\((aliment moyen)\)|,? préemballée?s?|, sans sel ajouté|, sans précision|, rayon (frais|ambiant)", "", n)
    n = re.sub(r"appertisée?s?", "en conserve", n); n = re.sub(r"non enrichie?s? en vitamines et minéraux", "", n).replace("Oeuf", "Œuf").replace("oeuf", "œuf").replace("Boeuf", "Bœuf").replace("boeuf", "bœuf").replace("bouillie/cuite", "cuite").replace("bouilli/cuit", "cuit").replace("bouillis/cuits", "cuits")
    n = re.sub(r"\s+", " ", re.sub(r"\(\s*\)", "", n)).strip(" ,"); return n[:1].upper() + n[1:]
out, vus = [], set()
for r in R.values():
    q, s = r["q"], r["s"]
    if any(x is None for x in q[1:4]) or s.startswith("11") or re.search(r"Martinique|bébé|\d+ mois", r["n"]) or (s == "0601" and "robinet" not in r["n"]): continue
    if q[0] is None: q[0] = 4 * q[1] + 4 * q[2] + 9 * q[3] + 2 * (q[4] or 0)
    n = nom(r["n"])
    if n.lower() in vus: continue
    vus.add(n.lower()); leg = s[:4] == "0201" and s != "020103" and q[0] < 60 and q[3] < 3
    out.append([n[:90], portion(s), *[float(f(x or 0)) for x in q], int(leg)])
json.dump(out, open("public/ciqual.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "aliments")
for d, *x in sorted((r for r in rap if r[0] is not None), key=lambda r: -abs(r[0])): print(f"{d:+d} %", *x, sep=" | ") if abs(d) >= 12 else None
print("sans source :", [r[1] for r in rap if r[0] is None]); print("médiane écart", sorted(abs(r[0]) for r in rap if r[0] is not None)[len(rap) // 2])
