// Salon Salman — Cloud Functions (plan Blaze requis).
// Envoie les notifications push aux téléphones, même écran éteint :
//  • au client appelé : « C'est votre tour ! »
//  • au client suivant : « Préparez-vous, vous êtes le prochain » (une seule fois)
//  • au coiffeur : « Nouveau client » quand quelqu'un prend un numéro
//  • à l'équipe, chaque matin : « N messages prêts » (anniversaires, relances, récompenses…)
const { onDocumentUpdated, onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { setGlobalOptions } = require('firebase-functions/v2');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();
setGlobalOptions({ region: 'europe-west1', maxInstances: 5 });
const db = getFirestore();

async function send(token, title, body, data) {
  if (!token) return false;
  try {
    await getMessaging().send({
      token,
      notification: { title, body },
      data: Object.assign({ view: 'client' }, data || {}),
      android: { priority: 'high', notification: { channelId: 'turn', sound: 'default', color: '#D42F26', icon: 'ic_stat_salman' } },
      apns: { headers: { 'apns-priority': '10' }, payload: { aps: { sound: 'default' } } }
    });
    return true;
  } catch (e) {
    console.warn('push failed', e.code || e.message);
    return e.code === 'messaging/registration-token-not-registered' ? 'gone' : false;
  }
}

exports.onTicketUpdate = onDocumentUpdated('shops/{shopId}/tickets/{ticketId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (!before || !after || before.status === after.status) return;
  const { shopId, ticketId } = event.params;
  const shop = (await db.doc(`shops/${shopId}`).get()).data() || {};
  const name = shop.name || 'le salon';

  if (after.status === 'called') {
    const pref = db.doc(`shops/${shopId}/private/${ticketId}`);
    const p = (await pref.get()).data() || {};
    await send(p.push, "C'est votre tour !", `N° ${after.n} · ${name} vous attend. Venez maintenant.`, { ticket: ticketId });
  }

  // Someone left the queue: warn the next waiting client once.
  if (before.status === 'waiting' || after.status === 'called') {
    const q = await db.collection(`shops/${shopId}/tickets`).where('day', '==', after.day).where('status', '==', 'waiting').get();
    const next = q.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (a.order || 0) - (b.order || 0))[0];
    if (next) {
      const nref = db.doc(`shops/${shopId}/private/${next.id}`);
      const np = (await nref.get()).data() || {};
      if (np.push && !np.soonSent) {
        await send(np.push, 'Préparez-vous', `N° ${next.n} · Vous êtes le prochain chez ${name}. Revenez au salon.`, { ticket: next.id });
        await nref.update({ soonSent: true });
      }
    }
  }
});

exports.onTicketCreate = onDocumentCreated('shops/{shopId}/tickets/{ticketId}', async (event) => {
  const t = event.data && event.data.data();
  if (!t || t.src === 'walkin') return;
  const { shopId } = event.params;
  const admins = await db.collection(`shops/${shopId}/admins`).get();
  await Promise.all(admins.docs.map(async d => {
    const r = await send(d.id, 'Nouveau client', `N° ${t.n} · ${t.svcName || ''}`, { view: 'admin' });
    if (r === 'gone') await d.ref.delete();
  }));
});

// ---------- Résumé du matin : messages d'automatisation prêts à envoyer ----------
// Même logique que l'onglet Marketing de l'app (les messages WhatsApp restent envoyés à la main).
const DAY = 864e5;
const daysSince = ms => ms ? Math.floor((Date.now() - ms) / DAY) : 9999;
function bdayIn(c) {
  if (!c.bday || !/^\d\d-\d\d$/.test(c.bday)) return null;
  const now = new Date(), [mm, dd] = c.bday.split('-').map(Number);
  let d = new Date(now.getFullYear(), mm - 1, dd); const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (d < t0) d = new Date(now.getFullYear() + 1, mm - 1, dd);
  return Math.round((d - t0) / DAY);
}
function due(k, c, L, info) {
  const a = c.auto || {}, ds = daysSince(c.lastAt);
  if (k === 'welcome') return c.visits === 1 && ds <= 3 && !a.welcome;
  if (k === 'reward') return c.rewards > 0 && a.reward !== (c.rewardAt || 1);
  if (k === 'bday') { const d = bdayIn(c); return d != null && d <= 3 && a.bday !== new Date().getFullYear(); }
  if (k === 'winback') {
    const ts = (c.hist || []).map(h => h.at).sort((x, y) => x - y), gaps = [];
    for (let i = 1; i < ts.length; i++) gaps.push((ts[i] - ts[i - 1]) / DAY);
    gaps.sort((x, y) => x - y); const iv = gaps.length ? Math.max(3, Math.round(gaps[gaps.length >> 1])) : 21;
    return c.visits >= 2 && ds < 90 && ds > Math.max(21, iv * 1.5) && a.winback !== c.lastAt;
  }
  if (k === 'review') return !!info.review && ds <= 2 && c.visits >= 1 && !a.review;
  if (k === 'expiry') { const e = L.expiry > 0 && c.lastAt && (c.stamps > 0 || c.points > 0) ? c.lastAt + L.expiry * 30 * DAY : 0; return !!e && e > Date.now() && e - Date.now() < 14 * DAY && a.expiry !== c.lastAt; }
  return false;
}
exports.dailyDigest = onSchedule({ schedule: 'every day 10:00', timeZone: 'Africa/Casablanca' }, async () => {
  const shops = await db.collection('shops').get();
  const tokens = new Set();
  for (const s of shops.docs) (await s.ref.collection('admins').get()).docs.forEach(d => tokens.add(d.id));
  for (const s of shops.docs) {
    const sh = s.data() || {}, L = Object.assign({ expiry: 12 }, sh.loy || {}), info = sh.info || {}, auto = sh.auto || {};
    const cs = await s.ref.collection('customers').get();
    if (cs.empty) continue;
    let n = 0;
    cs.docs.forEach(d => {
      const c = d.data();
      if (!c.consent || !c.phone) return;
      if (['welcome', 'reward', 'bday', 'winback', 'review', 'expiry'].some(k => (auto[k] ? auto[k].on !== false : k !== 'expiry') && due(k, c, L, info))) n++;
    });
    if (!n) continue;
    for (const tk of tokens) {
      const r = await send(tk, 'Messages prêts', `${n} client${n > 1 ? 's' : ''} à contacter aujourd'hui (Marketing).`, { view: 'admin' });
      if (r === 'gone') await Promise.all(shops.docs.map(x => x.ref.collection('admins').doc(tk).delete().catch(() => {})));
    }
  }
});
