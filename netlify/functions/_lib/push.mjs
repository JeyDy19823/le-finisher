// Notifications Web Push. Les clés du site sont créées au premier usage et gardées dans le stockage.
import webpush from "web-push";
import { db } from "./store.mjs";
export async function cles() {
  let k = await db.get("config/push");
  if (!k?.privateKey) { await db.set("config/push", webpush.generateVAPIDKeys()); k = await db.get("config/push"); }
  return k;
}
// Uniquement les services de notification des navigateurs : l'adresse vient du téléphone.
const OK = [/(^|\.)push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
export function abonnement(s) {
  let u; try { u = new URL(s?.endpoint); } catch { return null; }
  if (u.protocol !== "https:" || u.port || !OK.some((r) => r.test(u.hostname)) || s.endpoint.length > 900) return null;
  const p256dh = String(s.keys?.p256dh || ""), auth = String(s.keys?.auth || "");
  return /^[\w-]{80,100}=?$/.test(p256dh) && /^[\w-]{20,30}={0,2}$/.test(auth) ? { endpoint: s.endpoint, keys: { p256dh, auth } } : null;
}
// Envoie à tous les appareils ; rend ceux qui existent encore.
export async function pousser(abos, charge) {
  const envoyer = globalThis.__FDJ_PUSH || webpush.sendNotification, k = await cles(), gardes = [];
  let recus = 0;
  for (const a of abos) {
    try { await envoyer(a, JSON.stringify(charge), { TTL: 3600, urgency: "high", timeout: 8000, vapidDetails: { subject: process.env.URL || "https://le-finisher.netlify.app", publicKey: k.publicKey, privateKey: k.privateKey } }); recus++; gardes.push(a); }
    catch (e) { if (![404, 410].includes(e.statusCode)) { gardes.push(a); console.error("push", e.statusCode || e.message); } }
  }
  return { gardes, recus };
}
