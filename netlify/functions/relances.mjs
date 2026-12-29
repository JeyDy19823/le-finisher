// Toutes les 15 minutes : le coach prend des nouvelles de ceux qui ont activé les notifications.
import { ensureSecret, users, db } from "./_lib/store.mjs";
import { FIL_VIDE, etat, heureLocale, veille } from "../../public/relance.js";
import { pousser } from "./_lib/push.mjs";
export default async () => {
  await ensureSecret();
  const idx = (await db.get("push/index")) || { ids: [] };
  for (const id of idx.ids.slice(0, 200)) {
    try {
      const u = await users.get(id), fil = { ...FIL_VIDE, ...((await db.get(`fil/${id}`)) || {}) };
      if (!u?.profile || !fil.abos.length) continue;
      const { today, min } = heureLocale(u.profile.tz), avant = JSON.stringify(fil);
      const m = veille(fil, etat(u, await db.get(`food/${id}`), today), min);
      if (m) fil.abos = (await pousser(fil.abos, { title: "Le coach", body: m.txt, url: "/?coach=1", tag: m.slot })).gardes;
      if (JSON.stringify(fil) !== avant) await db.set(`fil/${id}`, fil);
    } catch (e) { console.error("relance", e.message); }
  }
  return new Response("ok");
};
export const config = { schedule: "*/15 * * * *" };
