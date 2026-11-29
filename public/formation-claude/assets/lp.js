/* Page d'arrivée AXEM par métier : simulateur de reste à charge, formulaire, pixel Meta (après accord), animations.
   Barèmes : repris tels quels du simulateur de la page « Les aides à la formation, mails et démarches (28-11-2026) »
   (05-Formations/Offre-et-catalogue/_travail/page-aides-mails-2811/script.js). Changer un barème ici ET là-bas. */
(function () {
  'use strict';
  var CFG = JSON.parse(document.getElementById('lp-config').textContent);
  var PRIX_7H = 990; // € HT par personne pour 7 h (décision du 21/10/2026)
  var $ = function (i) { return document.getElementById(i); };
  var eu = function (v) { return Math.round(v).toLocaleString('fr-FR').replace(/ /g, ' ') + ' €'; };
  var lie = function (t) { return String(t).replace(/(\d) (?=\d{3})/g, '$1 ').replace(/(\d) (?=€|%|h\b)/g, '$1 ').replace(/€ (?=HT|TTC)/g, '€ '); };
  document.documentElement.classList.add('js');

  /* ---------- 1. Pixel Meta, chargé seulement après accord ---------- */
  var PIXEL = CFG.pixel || '';
  var pixelPret = /^\d{10,20}$/.test(PIXEL);
  var accord = null;
  try { accord = localStorage.getItem('axem-mesure'); } catch (e) {}
  function chargerPixel() {
    if (!pixelPret || window.fbq) return;
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL);
    window.fbq('track', 'PageView');
  }
  function suivre(ev, data) { if (window.fbq) window.fbq('track', ev, data || {}); }
  var cookie = $('cookie');
  if (pixelPret) {
    if (accord === 'oui') chargerPixel();
    else if (accord !== 'non' && cookie) cookie.classList.add('on');
  }
  if (cookie) {
    cookie.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-mesure]'); if (!b) return;
      var v = b.getAttribute('data-mesure');
      try { localStorage.setItem('axem-mesure', v); } catch (e) {}
      cookie.classList.remove('on');
      if (v === 'oui') chargerPixel();
    });
  }

  /* ---------- 2. Simulateur ---------- */
  var EQS = CFG.equipes || {}; // formules d'équipe (décisions du 28/11/2026) déclarées dans metiers.json, valables sur toutes les pages
  var EQ = null;
  function enEquipe(f, t, n) { EQ = EQS[f] || null; return !!EQ && n >= EQ.min && (!EQ.tailles || EQ.tailles.indexOf(t) >= 0); }
  // 02/12/2026 : dernier dépôt (15 jours) pour des matinées les 17 et 18/12, avant la fermeture de PKF. Même date dans api/inscription.js.
  var PERIME_BTP = new Date() > new Date('2026-12-02T23:59:59+01:00');
  var OPCO = ['inconnu', 'atlas-pdc', 'atlas-mf', 'akto', 'akto-hcr', 'ep', 'ep-av', 'constructys', 'o2i', 'opcommerce', 'uniformation'];
  // Règle du 29/11/2026 : aucun montant n'est présenté comme acquis. Tout financement « peut » être accordé, après accord écrit.
  function calc(f, t, n, h, budgetUtilise) {
    var p = PRIX_7H * h / 7, tot = p * n, pris = 0, regle = '', cert = 'ecrit', subro = false, jours = h / 7, equipe = false, court = '';
    if (f === 'akto-hcr' && n >= 3 && t !== 'p50') {
      equipe = true; tot = 1500 * jours;
      court = 'Prise en charge à vérifier avec AKTO.';
      regle = "Journée d'équipe réservée à votre établissement, en visio, dès 3 personnes : " + eu(1500) + " HT la journée. Aucune prise en charge n'est calculée ici : pour un hôtel ou un restaurant, ses conditions sont à vérifier avec AKTO. Dépôt 30 jours avant. Effectif maximal précisé au devis.";
    } else if (f === 'inconnu') {
      regle = "Votre OPCO dépend de votre convention collective, écrite sur le bulletin de paie. Aucune prise en charge n'est calculée tant qu'il n'est pas connu.";
      court = 'Prise en charge à vérifier avec votre OPCO.';
    } else if (f === 'constructys' && PERIME_BTP && t !== 'p50') {
      if (enEquipe(f, t, n)) { equipe = true; tot = EQ.prix_jour * jours; }
      court = 'Prise en charge à vérifier avec Constructys.';
      regle = "Le barème 2027 de Constructys n'est pas encore publié : aucune prise en charge n'est calculée ici." + (equipe ? " Journée d'équipe réservée à votre entreprise : " + eu(EQ.prix_jour) + " HT. Effectif maximal précisé au devis." : '');
    } else if (enEquipe(f, t, n)) {
      equipe = true; tot = EQ.prix_jour * jours; pris = EQ.pris_jour * jours;
      regle = "Journée d'équipe réservée à votre entreprise, dès " + EQ.min + " personnes : " + eu(EQ.prix_jour) + " HT la journée. " + (CFG.noms[f] || 'Le financeur') + " peut prendre en charge jusqu'à " + eu(EQ.pris_jour) + " HT par journée pour le groupe. " + (EQ.note || '') + " Effectif maximal précisé au devis.";
      court = EQ.court || '';
    } else if (t === 'p50' && OPCO.indexOf(f) >= 0) {
      court = 'Dès 50 salariés : aucune prise en charge calculée ici.';
      regle = "À partir de 50 salariés, les règles changent d'un financeur à l'autre : aucune prise en charge n'est calculée ici. À confirmer par écrit avec le vôtre.";
    } else if (f === 'atlas-pdc') {
      var env = budgetUtilise ? 0 : (t === 'lt11' ? 2500 : 3000);
      pris = Math.min(env, tot);
      regle = budgetUtilise ? "Budget annuel déjà utilisé : regardez l'aide européenne FSE+ d'Atlas, dans la liste des financeurs." :
        "Si votre entreprise relève de la convention Syntec (bureaux d'études, conseil, numérique) : Atlas prévoit " + eu(t === 'lt11' ? 2500 : 3000) + " HT par an pour une entreprise de " + (t === 'lt11' ? 'moins de 11' : '11 à 49') + " salariés. S'il n'a pas encore servi, il peut couvrir la formation, en tout ou partie. Les autres branches d'Atlas ont d'autres plafonds : sinon, choisissez votre OPCO.";
      court = budgetUtilise ? '' : 'Pour la convention Syntec, si le budget annuel n\'a pas servi.';
    } else if (f === 'atlas-mf') {
      var emf = budgetUtilise ? 0 : (t === 'lt11' ? 2500 : 4000);
      pris = Math.min(emf, tot);
      regle = budgetUtilise ? "Budget annuel déjà utilisé : regardez l'aide européenne FSE+ d'Atlas, dans la liste des financeurs." :
        "Marchés financiers : Atlas prévoit " + eu(t === 'lt11' ? 2500 : 4000) + " HT par an au plan de formation (" + (t === 'lt11' ? 'moins de 11' : '11 à 49') + " salariés). L'IA n'est pas citée dans les critères. Banque : plafonds différents. Sociétés financières (convention 478) : l'IA générative est exclue, choisissez le FSE+.";
    } else if (f === 'atlas-fse' || f === 'atlas-fse70') {
      var r = f === 'atlas-fse' ? 0.5 : 0.7; pris = tot * r; subro = true;
      regle = "L'aide européenne FSE+ d'Atlas peut prendre en charge " + Math.round(r * 100) + " % du coût hors taxes et paie alors l'organisme. Vous versez le reste, la TVA et 4 % de frais (TVA en plus) avant l'accord. Salariés seulement, sans cumul avec un autre financement Atlas, dans la limite des fonds disponibles.";
    } else if (f === 'courtage') {
      pris = 90 * Math.min(h, 14) * n; regle = "Branche du courtage, soutien « Transition numérique » : jusqu'à 90 € HT de l'heure par personne entre plusieurs entreprises, 14 h au plus. Vous réglez, puis Atlas rembourse. Critères 2027 en discussion.";
    } else if (f === 'akto') {
      pris = 30 * h * n; regle = "Entreprises sans convention collective, moins de 50 salariés : AKTO peut prendre en charge jusqu'à 30 € HT de l'heure par personne, dans la limite du budget annuel. Les branches ont leurs propres taux. Seules les heures suivies sont payées. Dépôt 30 jours avant. Dossiers 2026 clos le 20/11 ; règles 2027 à vérifier.";
      court = 'Sans convention collective. Règles 2027 à vérifier.';
      pris = Math.min(pris, t === 'lt11' ? 2500 : 4000);
    } else if (f === 'akto-hcr') {
      pris = Math.min(15 * h * n, t === 'lt11' ? 2000 : 3000);
      court = 'Seulement si le thème n\'est pas au catalogue AKTO ; règles 2027 à vérifier.';
      regle = "Hôtels, cafés et restaurants de moins de 50 salariés : AKTO peut prendre en charge 15 € HT de l'heure par personne à distance, entre plusieurs entreprises, seulement si le thème n'est pas déjà au catalogue AKTO, dans la limite du budget annuel. Barème 2026 ; règles 2027 à vérifier. Dépôt 30 jours avant." + (n >= 3 ? " Pour une journée dans votre établissement (1 500 € HT), la prise en charge se calcule autrement : demandez-la." : '');
    } else if (f === 'ep' || f === 'ep-av') {
      var tx = f === 'ep' ? 30 : 60; pris = tx * h * n; regle = "L'OPCO EP peut prendre en charge " + tx + " € HT de l'heure par personne, selon votre branche.";
    } else if (f === 'constructys') {
      var tx2 = t === 'lt11' ? 24 : 19; pris = tx2 * h * n;
      regle = "Constructys peut prendre en charge " + tx2 + " € HT de l'heure par personne (" + (t === 'lt11' ? 'moins de 11' : '11 à 49') + " salariés). Barème 2026, pour une formation commencée avant le 31/12/2026 ; celui de 2027 n'est pas encore publié.";
      court = 'Barème 2026 : formation commencée avant le 31/12/2026.';
    } else if (f === 'o2i') {
      pris = 30 * h * n; regle = "Environ 30 € HT de l'heure : l'OPCO 2i ne publie pas son barème, il dépend de votre convention collective.";
    } else if (f === 'opcommerce') {
      var en = t === 'lt11' ? 2500 : 3300; pris = Math.min(en, tot);
      regle = "Enveloppe annuelle de " + eu(en) + " si elle n'a pas encore servi. Montant à confirmer avec l'Opcommerce.";
    } else if (f === 'uniformation') {
      pris = Math.min(5000, tot); regle = "Une demande d'aide par an, jusqu'à 5 000 €, selon Uniformation.";
    } else if (f === 'fafcea') {
      pris = Math.min(600, tot); regle = "Artisan gérant : jusqu'à 600 € par an si votre contribution formation est de 85 € ou moins.";
    } else if (f === 'fifpl') {
      var j = Math.floor(h / 6); pris = Math.min(300 * j, 900, p) * n; regle = "Profession libérale : les montants changent d'une profession à l'autre ; le calcul prend jusqu'à 300 € par jour de formation de 6 h au moins et 900 € par an. À vérifier pour la vôtre, comme la date limite de dépôt.";
    } else if (f === 'agefice') {
      pris = Math.min(35 * h, 3000, p) * n; regle = "Dirigeant non salarié : jusqu'à 35 € HT de l'heure à distance en direct, jusqu'à 3 000 € par an selon votre contribution.";
    } else {
      regle = "Sans financeur, l'entreprise paie le prix ; c'est une charge déductible, sans dossier ni délai d'accord."; cert = '';
    }
    pris = Math.min(pris, tot);
    // à une ou deux personnes, on annonce le chiffre de la journée d'équipe au lieu d'un « ça change »
    var q = EQS[f];
    if (!equipe && q && n < q.min && (!q.tailles || q.tailles.indexOf(t) >= 0) && f === 'constructys' && PERIME_BTP) court = "Dès " + q.min + " personnes : journée d'équipe à " + eu(q.prix_jour) + " HT. " + court;
    else if (!equipe && q && n < q.min && (!q.tailles || q.tailles.indexOf(t) >= 0)) court = "Dès " + q.min + " personnes, le reste calculé passe à " + eu((q.prix_jour - q.pris_jour) * jours) + " HT pour toute l'équipe, sous conditions." + (court ? ' ' + court : '');
    if (!equipe && f === 'akto-hcr' && t !== 'p50') court = "Dès 3 personnes : journée d'équipe à " + eu(1500) + " HT. " + court;
    if (subro) court = 'À verser à Atlas avant l\'accord : ' + eu(tot - pris + tot * 0.2) + ' TTC, plus 4 % de frais (TVA en plus).';
    var reste = tot - pris;
    return { tot: tot, pris: pris, reste: reste, regle: regle, cert: cert, subro: subro, equipe: equipe, court: court };
  }

  var S = { f: CFG.financeur, t: CFG.taille, n: Math.max(1, parseInt(CFG.n, 10) || 1), h: 7, u: false };
  var dernier = null, vu = false;
  function anim(el, from, to) {
    if (el.__tw) { el.__tw.kill(); el.__tw = null; }
    el.classList.toggle('txt', Math.round(to) <= 0);
    if (Math.round(to) <= 0) { el.textContent = 'À confirmer'; return; } // jamais de montant nul affiché pour la formation
    if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = eu(to); return; }
    var o = { v: from }; el.__tw = gsap.to(o, { v: to, duration: 0.9, ease: 'expo.out', onUpdate: function () { el.textContent = eu(o.v); } });
  }
  function rendre() {
    var r = calc(S.f, S.t, S.n, S.h, S.u);
    anim($('r-reste'), dernier === null ? r.tot : dernier, r.reste); dernier = r.reste;
    $('r-pp').textContent = r.reste <= 0 ? 'La prise en charge peut couvrir toute la formation : à confirmer par écrit avec votre financeur.' : r.equipe ? (r.pris > 0 ? 'HT pour toute l\'équipe de ' + S.n + ' personnes' : 'HT la journée pour l\'équipe, avant toute prise en charge') : (S.n > 1 ? eu(r.reste / S.n) + ' HT par personne' : 'HT, pour une personne');
    $('r-tot').textContent = eu(r.tot) + ' HT';
    $('r-pris').textContent = eu(r.pris);
    $('r-av-t').textContent = r.subro ? 'Vous versez à Atlas' : 'Vous avancez';
    $('r-av').textContent = lie(r.cert === '' ? eu(r.tot * 1.2) + ' TTC' : r.subro ? eu(r.reste + r.tot * 0.2) + ' TTC, plus 4 % de frais (TVA en plus)'
      : r.pris <= 0 ? eu(r.tot * 1.2) + ' TTC, sans prise en charge calculée' : eu(r.tot * 1.2) + ' TTC ; remboursement possible jusqu\'à ' + eu(r.pris) + ' HT');
    var couvre = r.reste <= 0, sans = r.pris <= 0; // reste nul : ni barre ni ligne ; prise en charge nulle : jamais « 0 € » affiché
    [].forEach.call(document.querySelectorAll('.res .barre,.res .leg,#r-pris,#r-pris-t'), function (el) { el.style.display = (couvre || sans) ? 'none' : ''; });
    $('r-court').textContent = lie(r.court); $('r-court').hidden = !r.court;
    document.body.classList.toggle('fse', S.f.indexOf('atlas-fse') === 0);
    var depot = (S.f === 'akto' || S.f === 'akto-hcr') ? '30' : (S.f === CFG.financeur ? CFG.depot : '15');
    [].forEach.call(document.querySelectorAll('[data-depot]'), function (el) { el.textContent = depot; });
    $('r-bp').style.width = (r.tot ? r.pris / r.tot * 100 : 0) + '%';
    $('r-br').style.width = (r.tot ? r.reste / r.tot * 100 : 0) + '%';
    $('r-regle').textContent = lie(r.regle);
    var c = $('r-cert');
    c.style.display = r.cert ? '' : 'none';
    c.className = 'cert' + (r.cert === 'ecrit' ? ' ecrit' : '');
    c.textContent = S.f === 'atlas-pdc' ? 'Montant possible, à confirmer par écrit avec votre conseiller Atlas' : 'Montant possible, à confirmer par écrit par votre financeur';
    $('s-budget-l').hidden = S.f !== 'atlas-pdc' && S.f !== 'atlas-mf';
    $('go').querySelector('span').textContent = S.f === 'aucun' ? 'Recevoir le devis et les dates' : (CFG.guide ? 'Recevoir mon guide et mes étapes' : 'Recevoir mes étapes');
    // champs cachés du formulaire
    $('h-fin').value = S.f; $('h-taille').value = S.t; $('h-duree').value = S.h; $('h-reste').value = Math.round(r.reste);
    $('c-n').value = S.n;
    var cs = $('c-sal'); if (cs && !cs.dataset.touche) cs.value = ({ lt11: '2-10', m49: '11-49', p50: '50-249' })[S.t];
    return r;
  }
  // une offre datée bascule seule quand sa date limite est passée
  var offre = document.querySelector('.offre[data-expire]');
  if (offre && new Date() > new Date(offre.getAttribute('data-expire') + 'T23:59:59')) {
    var ap = JSON.parse(offre.getAttribute('data-apres'));
    offre.querySelector('.o-eye').textContent = ap.eyebrow; offre.querySelector('.o-gros b').textContent = lie(ap.gros);
    offre.querySelector('.o-gros span').textContent = ap.gros_sous; offre.querySelector('.o-txt').textContent = ap.texte; offre.querySelector('.o-plus p').textContent = ap.ensuite;
  }
  function lier(id, cle, num) {
    var el = $(id); if (!el) return;
    el.addEventListener('change', function () {
      S[cle] = num ? Math.max(1, Math.min(40, parseInt(el.value, 10) || 1)) : el.value;
      if (num) el.value = S[cle];
      rendre();
      if (!vu) { vu = true; suivre('ViewContent', { content_name: 'simulateur', content_category: CFG.slug }); }
    });
  }
  lier('s-fin', 'f'); lier('s-taille', 't'); lier('s-n', 'n', true);
  $('s-h').addEventListener('change', function () { S.h = parseFloat($('s-h').value) || 7; rendre(); });
  $('s-budget').addEventListener('change', function () { S.u = $('s-budget').checked; rendre(); });
  [].forEach.call(document.querySelectorAll('[data-pas]'), function (b) {
    b.addEventListener('click', function () {
      var i = $('s-n'); i.value = Math.max(1, Math.min(40, (parseInt(i.value, 10) || 1) + parseInt(b.getAttribute('data-pas'), 10)));
      i.dispatchEvent(new Event('change'));
    });
  });
  rendre();

  /* ---------- 3. Formulaire (étape 2 dans la carte) ---------- */
  var form = $('form'), sim = $('sim-zone'), merci = $('merci');
  $('go').addEventListener('click', function () {
    sim.style.display = 'none'; form.classList.add('on');
    montrerCarte();
    setTimeout(function () { $('c-prenom').focus({ preventScroll: true }); }, 60);
    suivre('InitiateCheckout', { content_category: CFG.slug });
  });
  function montrerCarte() {
    var c = document.querySelector('.carte'), y = c.getBoundingClientRect().top;
    if (y < 64 || y > innerHeight * 0.35) c.scrollIntoView({ block: 'start' });
  }
  function faute(sel, msg) {
    var el = form.querySelector(sel); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'c-err');
    $('c-err').textContent = msg; el.focus();
    el.addEventListener('input', function () { el.removeAttribute('aria-invalid'); }, { once: true });
  }
  $('c-sal').addEventListener('change', function () { this.dataset.touche = '1'; });
  $('c-consent').addEventListener('change', function () { $('h-consent-le').value = this.checked ? new Date().toISOString() : ''; });
  $('retour').addEventListener('click', function () { form.classList.remove('on'); sim.style.display = ''; });
  var q = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'].forEach(function (k) { var el = form.querySelector('[name="' + k + '"]'); if (el) el.value = q.get(k) || ''; });
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var err = $('c-err'); err.textContent = '';
    var d = {}; new FormData(form).forEach(function (v, k) { d[k] = String(v).trim(); });
    if (d.site) return; // pot de miel
    [].forEach.call(form.querySelectorAll('[aria-invalid]'), function (el) { el.removeAttribute('aria-invalid'); });
    if (!d.prenom) return faute('[name=prenom]', 'Indiquez votre prénom.');
    if (!d.entreprise) return faute('[name=entreprise]', 'Indiquez le nom de votre entreprise.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return faute('[name=email]', 'Cette adresse mail ne semble pas complète.');
    if (String(d.telephone || '').replace(/\D/g, '').length < 9) return faute('[name=telephone]', 'Indiquez votre numéro de téléphone (9 chiffres au moins).');
    d.rappel = $('c-consent').checked ? 'oui' : 'non'; if (!$('c-consent').checked) d.consentement_le = '';
    var bt = form.querySelector('button[type=submit]'); bt.disabled = true; bt.querySelector('span').textContent = 'Envoi…';
    d.page = CFG.slug;
    fetch('/api/inscription', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) { if (!x.ok) throw new Error('refus'); fini(d, x.j); })
      .catch(function () {
        bt.disabled = false; bt.querySelector('span').textContent = CFG.guide ? 'Recevoir mon guide' : 'Recevoir la marche à suivre';
        err.innerHTML = "L'envoi n'est pas passé. Écrivez-nous à <a href=\"mailto:contact@axem-ia.fr?subject=Formation%20Claude%20" + encodeURIComponent(CFG.titre) + "\">contact@axem-ia.fr</a>, on vous répond dans la journée ouvrée.";
      });
  });
  function fini(d, j) {
    form.classList.remove('on'); merci.classList.add('on'); document.body.classList.add('envoye'); montrerCarte();
    $('m-prenom').textContent = d.prenom;
    $('m-fin').textContent = CFG.noms[d.financeur] || 'votre financeur';
    if (j && j.envoye === false) { // envoi automatique pas encore branché : on ne promet pas un mail immédiat
      merci.querySelector('h3 em').textContent = 'votre demande est reçue.';
      merci.querySelector('.sous').innerHTML = 'Clément ou Alexis vous envoie ' + (CFG.guide ? 'le ' + CFG.guide + ', puis ' : '') + 'la marche à suivre avec <b>' + (CFG.noms[d.financeur] || 'votre financeur') + '</b> et le devis de PKF Arsilon Academy, dans la journée ouvrée.';
    }
    suivre('Lead', { content_category: CFG.slug, content_name: d.financeur });
  }

  /* ---------- 4. Barre du haut, bouton collant ---------- */
  var top = document.querySelector('.top'), colle = $('colle'), carte = document.querySelector('.carte');
  function surDefil() {
    top.classList.toggle('sc', scrollY > 8);
    if (colle) {
      var rc = carte.getBoundingClientRect();
      var horsCarte = rc.bottom < 80 || rc.top > innerHeight - 80;
      colle.classList.toggle('on', scrollY > 160 && horsCarte && !(cookie && cookie.classList.contains('on')));
    }
  }
  addEventListener('scroll', surDefil, { passive: true }); surDefil();
  [].forEach.call(document.querySelectorAll('[data-vers-sim]'), function (a) {
    a.addEventListener('click', function (ev) { ev.preventDefault(); carte.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); });
  });

  /* ---------- 5. Animations (un seul système : montée + fondu, expo.out) ---------- */
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    [].forEach.call(document.querySelectorAll('.rv'), function (e) { e.style.opacity = 1; e.style.transform = 'none'; });
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  gsap.to('.hero .rv', { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07, delay: 0.05 });
  gsap.utils.toArray('.sec .rv, .fin .rv').forEach(function (el) {
    gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  // le prix qui fond jusqu'au reste à payer, au défilement
  var p0 = document.querySelector('.fonte .p0 span');
  if (p0) { // la valeur finale est dans le HTML ; à l'entrée, le prix fond de 990 jusqu'au reste
    var de = +p0.getAttribute('data-de'), a = +p0.getAttribute('data-a');
    ScrollTrigger.create({ trigger: '.fonte', start: 'top 80%', once: true, onEnter: function () {
      var o = { v: de }; gsap.to(o, { v: a, duration: 1.6, ease: 'expo.out', onUpdate: function () { p0.textContent = Math.round(o.v).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' '); } });
    } });
  }
  // le trait de feutre se dessine autour du reste à payer, une fois, quand il arrive à l'écran
  var trait = document.querySelector('.feutre path');
  if (trait) {
    var L = trait.getTotalLength(); trait.style.strokeDasharray = L; trait.style.strokeDashoffset = L;
    ScrollTrigger.create({ trigger: '.res', start: 'top 75%', once: true, onEnter: function () { gsap.to(trait, { strokeDashoffset: 0, duration: 1.1, ease: 'expo.out', delay: 0.35 }); } });
  }
  var ta = document.querySelector('.feutre-a path');
  if (ta) {
    var La = ta.getTotalLength() * 1.6; ta.style.strokeDasharray = La; ta.style.strokeDashoffset = La;
    ScrollTrigger.create({ trigger: '.demo-a', start: 'top 82%', once: true, onEnter: function () { gsap.to(ta, { strokeDashoffset: 0, duration: 1.3, ease: 'expo.out', delay: 0.4 }); } });
  }
  // l'exemple : la demande, puis la réponse ligne par ligne
  if (document.querySelector('.demo')) {
    gsap.from('.demo .pas-demo', { opacity: 0, y: 18, duration: 0.9, ease: 'expo.out', stagger: 0.28, scrollTrigger: { trigger: '.demo', start: 'top 72%', once: true } });
  }
  // les feuilles des 3 tâches se recouvrent (ordinateur seulement)
  ScrollTrigger.matchMedia({
    '(min-width: 1000px)': function () {
      var fs = gsap.utils.toArray('.taches.pile .tache');
      fs.forEach(function (t, i) {
        if (i === fs.length - 1) return;
        gsap.to(t, { scale: 0.95, ease: 'none', scrollTrigger: { trigger: fs[i + 1], start: 'top 85%', end: 'top 120px', scrub: true } });
      });
    }
  });
})();
