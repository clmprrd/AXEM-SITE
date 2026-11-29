// Fonction Vercel : reçoit le formulaire des pages /formation-claude/<métier> ; envoie au prospect le mail de son financeur
// (avec le guide Claude du métier quand il existe) et, à AXEM, une notification qui dit en tête « À RAPPELER » ou « GUIDE SEULEMENT ».
// Prête à brancher, rien ne part tant que les variables ne sont pas posées dans Vercel (Settings > Environment Variables) :
//   RESEND_API_KEY  clé d'envoi (Resend, ou adapter envoyer() à un autre service)
//   MAIL_FROM       expéditeur vérifié, ex. "Clément Predo <contact@axem-ia.fr>"
//   NOTIFY_TO       adresse qui reçoit chaque demande (copie cachée + notification)
//   ENVOI_ACTIF     "oui" pour écrire au prospect ; sinon seule la notification interne part (mode essai)
//   GUIDE_BTP, GUIDE_RH, GUIDE_BUREAUX_ETUDES_CONSEIL  adresse (https) du guide du métier, une par page qui annonce un guide
// Généré par generer.py (décisions de Clément du 29/11/2026). Mails : page des aides du 28/11/2026.
import { MAILS, MAIL_DE, NOMS, EQUIPES, GUIDES } from './_mails.js';

const propre = (v, n = 120) => String(v ?? '').replace(/[\r\n<>]/g, ' ').trim().slice(0, n);
const html = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FIN_CONSTRUCTYS = '2026-12-02T23:59:59+01:00'; // même date que lp.js
const SALARIES = { seul: 'seul(e)', '2-10': '2 à 10 salariés', '11-49': '11 à 49 salariés', '50-249': '50 à 249 salariés', '250+': '250 salariés et plus' };
const TAILLE_DE = { seul: 'lt11', '2-10': 'lt11', '11-49': 'm49', '50-249': 'p50', '250+': 'p50' };

async function envoyer({ to, bcc, subject, htmlBody, text }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], bcc: bcc ? [bcc] : undefined, reply_to: 'contact@axem-ia.fr', subject, html: htmlBody, text }),
  });
  if (!r.ok) throw new Error('envoi refusé ' + r.status);
}

// Le bloc « guide » du mail : seulement si la page annonce un guide ET que son adresse est posée dans Vercel.
export function blocGuide(slug, env = process.env) {
  const g = GUIDES[slug];
  const url = g && String(env[g.env] || '').trim();
  if (!g || !/^https:\/\/\S+$/.test(url || '')) return { html: '', texte: '', ok: !g, manque: g ? g.env : '' };
  return {
    ok: true, manque: '',
    html: `<div style="margin:0 0 18px;padding:14px 16px;background:#FAF6EA;border-left:4px solid #2349FF"><p style="margin:0 0 6px;font:900 20px/1.2 Georgia,'Times New Roman',serif;color:#0B0D12">${html(g.nom)}</p><p style="margin:0;font:16px/1.5 Arial,Helvetica,sans-serif"><a href="${html(url)}" style="color:#2349FF">Ouvrir le guide</a>, offert pour votre demande.</p></div>`,
    texte: `\n${g.nom}, offert pour votre demande : ${url}\n`,
  };
}

// Construit tout ce qui part, sans rien envoyer (testable seul).
export function preparer(b, env = process.env, maintenant = new Date()) {
  const d = {
    prenom: propre(b.prenom, 60), email: propre(b.email, 160), entreprise: propre(b.entreprise), telephone: propre(b.telephone, 30), metier: propre(b.metier, 80),
    salaries: SALARIES[b.salaries] ? b.salaries : '', personnes: Math.max(1, Math.min(40, parseInt(b.personnes, 10) || 1)), financeur: propre(b.financeur, 20),
    duree: propre(b.duree, 4), reste: propre(b.reste, 10), page: propre(b.page, 60),
    rappel: b.rappel === 'oui', consentement_client: propre(b.consentement_le, 40),
    suivi: ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'].map((k) => `${k}=${propre(b[k], 120)}`).join('\n'),
  };
  const tel = d.telephone.replace(/\D/g, '');
  if (!d.prenom || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email) || !d.entreprise || tel.length < 9 || !d.salaries) return { erreur: true };
  d.taille = TAILLE_DE[d.salaries];
  const seul = d.salaries === 'seul';

  let cle = MAIL_DE[d.financeur] || 'direct';
  const eq = EQUIPES[d.financeur];
  if (eq && d.personnes >= eq.min && (!eq.tailles || eq.tailles.includes(d.taille)) && MAILS[eq.mail]) cle = eq.mail; // journée d'équipe
  else if (cle === 'constructys' && d.taille === 'm49') cle = 'constructys-m49';
  // courtage et finance : les mails Atlas génériques parlent des bureaux d'études, on envoie celui de la page
  const ATLAS_PAGE = { courtiers: 'atlas-courtage', finance: 'atlas-finance' };
  if ((cle === 'atlas' || cle === 'atlas-fse') && ATLAS_PAGE[d.page]) cle = ATLAS_PAGE[d.page];
  // hôtellerie, 3 personnes ou plus : le mail parle de la journée d'équipe, sans prise en charge annoncée
  if (cle === 'akto-hcr' && d.personnes >= 3) cle = 'akto-hcr-equipe';
  // dès 50 salariés les règles changent d'un financeur à l'autre : on n'envoie pas un barème calculé pour les moins de 50
  if (d.taille === 'p50' && ['atlas', 'akto', 'akto-hcr', 'akto-hcr-equipe', 'ep-av', 'ep', 'constructys', 'o2i', 'opcommerce', 'uniformation'].includes(cle)) cle = 'p50';
  // barème Constructys 2026 : après le dernier jour de dépôt pour une session avant la fermeture de PKF, plus aucun montant
  if (cle.startsWith('constructys') && maintenant > new Date(FIN_CONSTRUCTYS)) cle = 'constructys-2027';
  const m = MAILS[cle] || MAILS.direct;
  const g = blocGuide(d.page, env);
  const prenom = d.prenom.charAt(0).toUpperCase() + d.prenom.slice(1);
  const corpsHtml = m.html.split('{{prenom}}').join(html(prenom)).split('{{personnes}}').join(String(d.personnes)).split('{{guide_html}}').join(g.html);
  const corpsTexte = m.texte.split('{{prenom}}').join(prenom).split('{{personnes}}').join(String(d.personnes)).split('{{guide_texte}}').join(g.texte);

  // la règle du 29/11/2026 : au moins 2 salariés = à rappeler ; seul = guide seulement
  const tete = seul ? 'GUIDE SEULEMENT (seul, pas de rappel)' : (d.rappel ? 'À RAPPELER (consentement au rappel donné)' : 'À RAPPELER PAR MAIL SEULEMENT (consentement au rappel NON donné : ne pas téléphoner)');
  const consent = d.rappel ? `OUI, case cochée le ${d.consentement_client || 'heure non transmise'} (reçu par le serveur le ${maintenant.toISOString()})` : 'NON, case non cochée';
  const guideLigne = !GUIDES[d.page] ? 'Pas de guide pour cette page : rien à envoyer.' : (g.ok ? 'Guide envoyé dans le mail.' : `GUIDE À ENVOYER À LA MAIN : l'adresse ${g.manque} n'est pas posée dans Vercel.`);
  const recap = `${tete}\n\nPage ${d.page} · ${d.metier}\n${d.prenom} <${d.email}>, ${d.entreprise}\nTéléphone : ${d.telephone}\nEntreprise : ${SALARIES[d.salaries]} · ${d.personnes} personne(s) à former · ${d.duree} h\nFinanceur : ${NOMS[d.financeur] || d.financeur} · reste affiché ${d.reste} € HT\nConsentement au rappel : ${consent}\nTexte accepté : « J'accepte d'être rappelé(e) au sujet de ma demande par un conseiller AXEM ou par son assistant IA. »\nMail envoyé : ${cle}\n${guideLigne}\n\n${d.suivi}`;
  return { d, m, cle, corpsHtml, corpsTexte, recap, tete, guideOk: g.ok };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }
  let b;
  try { b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch { return res.status(400).json({ ok: false, erreur: 'corps' }); }
  if (b.site) return res.status(200).json({ ok: true }); // pot de miel : robot
  const p = preparer(b);
  if (p.erreur) return res.status(400).json({ ok: false, erreur: 'champs' });
  const { d, m, corpsHtml, corpsTexte, recap, tete } = p;

  const pret = process.env.RESEND_API_KEY && process.env.MAIL_FROM;
  if (!pret) { console.log('[inscription] non branché\n' + recap); return res.status(200).json({ ok: true, envoye: false }); }
  try {
    if (process.env.ENVOI_ACTIF === 'oui') {
      await envoyer({ to: d.email, bcc: process.env.NOTIFY_TO, subject: m.objet, htmlBody: corpsHtml, text: corpsTexte });
    }
    if (process.env.NOTIFY_TO) {
      await envoyer({ to: process.env.NOTIFY_TO, subject: `[Pub] ${tete.split(' (')[0]} · ${d.entreprise} · ${d.metier} · ${SALARIES[d.salaries]}`, htmlBody: `<pre style="font:14px/1.5 monospace;white-space:pre-wrap">${html(recap)}</pre>`, text: recap });
    }
    return res.status(200).json({ ok: true, envoye: process.env.ENVOI_ACTIF === 'oui' });
  } catch (err) {
    console.error('[inscription]', err.message, '\n' + recap);
    return res.status(502).json({ ok: false });
  }
}
