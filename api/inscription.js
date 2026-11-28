// Fonction Vercel : reçoit le formulaire des pages /formation-claude/<métier> et envoie le mail du financeur choisi.
// Prête à brancher, rien ne part tant que les variables ne sont pas posées dans Vercel (Settings > Environment Variables) :
//   RESEND_API_KEY  clé d'envoi (Resend, ou adapter envoyer() à un autre service)
//   MAIL_FROM       expéditeur vérifié, ex. "Clément Predo <contact@axem-ia.fr>"
//   NOTIFY_TO       adresse qui reçoit chaque demande (copie cachée + récapitulatif)
//   ENVOI_ACTIF     "oui" pour envoyer au prospect ; sinon seul le récapitulatif interne part (mode essai)
// Généré par generer.py (Page d'arrivée par métier, 28/11/2026). Mails : page des aides du 28/11/2026.
import { MAILS, MAIL_DE, NOMS, EQUIPES } from './_mails.js';

const propre = (v, n = 120) => String(v ?? '').replace(/[\r\n<>]/g, ' ').trim().slice(0, n);
const html = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function envoyer({ to, bcc, subject, htmlBody, text }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], bcc: bcc ? [bcc] : undefined, reply_to: 'contact@axem-ia.fr', subject, html: htmlBody, text }),
  });
  if (!r.ok) throw new Error('envoi refusé ' + r.status);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (b.site) return res.status(200).json({ ok: true }); // pot de miel : robot
  const d = {
    prenom: propre(b.prenom, 60), email: propre(b.email, 160), entreprise: propre(b.entreprise), metier: propre(b.metier, 80),
    personnes: Math.max(1, Math.min(40, parseInt(b.personnes, 10) || 1)), financeur: propre(b.financeur, 20), taille: propre(b.taille, 6),
    duree: propre(b.duree, 4), reste: propre(b.reste, 10), page: propre(b.page, 60),
    utm: ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid'].map((k) => `${k}=${propre(b[k], 120)}`).join(' '),
  };
  if (!d.prenom || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email) || !d.entreprise) return res.status(400).json({ ok: false, erreur: 'champs' });

  let cle = MAIL_DE[d.financeur] || 'direct';
  const eq = EQUIPES[d.financeur];
  if (eq && d.personnes >= eq.min && (!eq.tailles || eq.tailles.includes(d.taille)) && MAILS[eq.mail]) cle = eq.mail; // journée d'équipe
  else if (cle === 'constructys' && d.taille === 'm49') cle = 'constructys-m49';
  const m = MAILS[cle] || MAILS.direct;
  const prenom = d.prenom.charAt(0).toUpperCase() + d.prenom.slice(1);
  const corpsHtml = m.html.split('{{prenom}}').join(html(prenom)).split('{{personnes}}').join(String(d.personnes));
  const corpsTexte = m.texte.split('{{prenom}}').join(prenom).split('{{personnes}}').join(String(d.personnes));
  const recap = `Nouvelle demande, page ${d.page}\n${d.prenom} <${d.email}>, ${d.entreprise}\nMétier : ${d.metier} · ${d.personnes} personne(s) · ${d.duree} h · taille ${d.taille}\nFinanceur : ${NOMS[d.financeur] || d.financeur} · reste affiché ${d.reste} € HT\nMail envoyé : ${cle}\n${d.utm}`;

  const pret = process.env.RESEND_API_KEY && process.env.MAIL_FROM;
  if (!pret) { console.log('[inscription] non branché\n' + recap); return res.status(200).json({ ok: true, envoye: false }); }
  try {
    if (process.env.ENVOI_ACTIF === 'oui') {
      await envoyer({ to: d.email, bcc: process.env.NOTIFY_TO, subject: m.objet, htmlBody: corpsHtml, text: corpsTexte });
    }
    if (process.env.NOTIFY_TO) {
      await envoyer({ to: process.env.NOTIFY_TO, subject: `[Pub Meta] ${d.entreprise} · ${d.metier} · ${NOMS[d.financeur] || d.financeur}`, htmlBody: `<pre style="font:14px/1.5 monospace">${html(recap)}</pre>`, text: recap });
    }
    return res.status(200).json({ ok: true, envoye: process.env.ENVOI_ACTIF === 'oui' });
  } catch (err) {
    console.error('[inscription]', err.message, '\n' + recap);
    return res.status(502).json({ ok: false });
  }
}
