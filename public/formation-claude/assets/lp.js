/* Page d'arrivée AXEM par métier : simulateur de reste à charge, formulaire, pixel Meta (après accord), animations.
   Barèmes : repris tels quels du simulateur de la page « Les aides à la formation, mails et démarches (28-11-2026) »
   (05-Formations/Offre-et-catalogue/_travail/page-aides-mails-2811/script.js). Changer un barème ici ET là-bas. */
(function () {
  'use strict';
  var CFG = JSON.parse(document.getElementById('lp-config').textContent);
  var PRIX_7H = 990; // € HT par personne pour 7 h (décision du 21/10/2026)
  var $ = function (i) { return document.getElementById(i); };
  var eu = function (v) { return Math.round(v).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' €'; };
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
  var OPCO = ['atlas-pdc', 'atlas-mf', 'akto', 'ep', 'ep-av', 'constructys', 'o2i', 'opcommerce', 'uniformation'];
  function calc(f, t, n, h, budgetUtilise) {
    var p = PRIX_7H * h / 7, tot = p * n, pris = 0, regle = '', cert = 'ok', subro = false, jours = h / 7, equipe = false;
    if (enEquipe(f, t, n)) {
      equipe = true; tot = EQ.prix_jour * jours; pris = EQ.pris_jour * jours;
      regle = "Formule équipe, dès " + EQ.min + " personnes : " + eu(EQ.prix_jour) + " HT la journée pour tout le groupe. " + (CFG.noms[f] || 'Le financeur') + " prend en charge " + eu(EQ.pris_jour) + " par journée pour le groupe.";
    } else if (t === 'p50' && OPCO.indexOf(f) >= 0) {
      regle = "À partir de 50 salariés, l'OPCO ne finance plus le plan de formation, sauf versement volontaire de l'entreprise."; cert = 'ok';
    } else if (f === 'atlas-pdc') {
      var env = budgetUtilise ? 0 : (t === 'lt11' ? 2500 : 3000);
      pris = Math.min(env, tot);
      regle = budgetUtilise ? "Budget annuel déjà utilisé : regardez l'aide européenne FSE+ d'Atlas, dans la liste des financeurs." :
        "Atlas prévoit " + eu(t === 'lt11' ? 2500 : 3000) + " HT par an pour le plan de formation d'une entreprise de " + (t === 'lt11' ? 'moins de 11' : '11 à 49') + " salariés. S'il n'a pas encore servi, il peut couvrir la formation.";
      cert = 'ecrit';
    } else if (f === 'atlas-mf') {
      var emf = budgetUtilise ? 0 : (t === 'lt11' ? 2500 : 4000);
      pris = Math.min(emf, tot);
      regle = budgetUtilise ? "Budget annuel déjà utilisé : regardez l'aide européenne FSE+ d'Atlas, dans la liste des financeurs." :
        "Marchés financiers : Atlas prévoit " + eu(t === 'lt11' ? 2500 : 4000) + " HT par an au plan de formation (" + (t === 'lt11' ? 'moins de 11' : '11 à 49') + " salariés) ; les plafonds de la banque diffèrent. L'IA n'est pas citée dans les critères. Sociétés financières (convention 478) : l'IA générative est exclue, choisissez le FSE+.";
      cert = 'ecrit';
    } else if (f === 'atlas-fse' || f === 'atlas-fse70') {
      var r = f === 'atlas-fse' ? 0.5 : 0.7; pris = tot * r; subro = true;
      regle = "L'aide européenne FSE+ d'Atlas prend " + Math.round(r * 100) + " % du coût hors taxes et paie directement l'organisme. Vous versez le reste et la TVA, plus 4 % de frais sur ce versement.";
      cert = 'ecrit';
    } else if (f === 'courtage') {
      pris = 90 * Math.min(h, 14) * n; regle = "Branche du courtage, soutien « Transition numérique » : jusqu'à 90 € HT de l'heure par personne en inter, 14 h au plus. Vous réglez, puis Atlas rembourse. Critères 2027 en discussion."; cert = 'ecrit';
    } else if (f === 'akto') {
      pris = 30 * h * n; regle = "AKTO prend en charge 30 € HT de l'heure par personne. Il ne paie que les heures suivies. Formations 2027 : budget de l'an prochain.";
    } else if (f === 'ep' || f === 'ep-av') {
      var tx = f === 'ep' ? 30 : 60; pris = tx * h * n; regle = "L'OPCO EP prend en charge " + tx + " € HT de l'heure par personne, selon votre branche.";
    } else if (f === 'constructys') {
      var tx2 = t === 'lt11' ? 24 : 19; pris = tx2 * h * n;
      regle = "Constructys prend en charge " + tx2 + " € HT de l'heure par personne (" + (t === 'lt11' ? 'moins de 11' : '11 à 49') + " salariés). Une formation de 2027 suivra le barème 2027, pas encore publié.";
    } else if (f === 'o2i') {
      pris = 30 * h * n; regle = "Environ 30 € HT de l'heure : l'OPCO 2i ne publie pas son barème, il dépend de votre convention collective."; cert = 'ecrit';
    } else if (f === 'opcommerce') {
      var en = t === 'lt11' ? 2500 : 3300; pris = Math.min(en, tot);
      regle = "Enveloppe annuelle de " + eu(en) + " si elle n'a pas encore servi. Ses services en ligne sont fermés pour l'instant."; cert = 'ecrit';
    } else if (f === 'uniformation') {
      pris = Math.min(5000, tot); regle = "Une demande d'aide par an, jusqu'à 5 000 €, mêmes règles en 2027."; cert = 'ecrit';
    } else if (f === 'fafcea') {
      pris = Math.min(600, tot); regle = "Artisan gérant : jusqu'à 600 € par an si votre contribution formation est de 85 € ou moins.";
    } else if (f === 'fifpl') {
      var j = Math.floor(h / 6); pris = Math.min(300 * j, 900, p) * n; regle = "Profession libérale : 300 € par jour de formation de 6 h au moins, 900 € par an au plus, selon votre profession.";
    } else if (f === 'agefice') {
      pris = Math.min(35 * h, 3000, p) * n; regle = "Dirigeant non salarié : 35 € HT de l'heure pour une formation à distance en direct, jusqu'à 3 000 € par an selon votre contribution.";
    } else {
      regle = "Sans financeur, l'entreprise paie le prix ; c'est une charge déductible, sans dossier ni délai d'accord."; cert = '';
    }
    pris = Math.min(pris, tot);
    var reste = tot - pris;
    var avance = subro ? (reste + tot * 0.2) * 1.04 : tot * 1.2;
    return { tot: tot, pris: pris, reste: reste, regle: regle, cert: cert, subro: subro, avance: avance, equipe: equipe };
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
    $('r-pp').textContent = r.reste <= 0 ? 'La prise en charge peut couvrir toute la formation : à confirmer par écrit avec votre financeur.' : r.equipe ? 'HT pour toute l\'équipe de ' + S.n + ' personnes' : (S.n > 1 ? eu(r.reste / S.n) + ' HT par personne' : 'HT, pour une personne');
    $('r-tot').textContent = eu(r.tot) + ' HT';
    $('r-pris').textContent = eu(r.pris);
    $('r-av').textContent = r.cert === '' ? eu(r.tot * 1.2) + ' TTC' : (r.subro ? eu(r.avance) + ' (versement à Atlas)' : eu(r.avance) + ' TTC, puis remboursé');
    $('r-bp').style.width = (r.tot ? r.pris / r.tot * 100 : 0) + '%';
    $('r-br').style.width = (r.tot ? r.reste / r.tot * 100 : 0) + '%';
    $('r-regle').textContent = r.regle;
    var c = $('r-cert');
    c.style.display = r.cert ? '' : 'none';
    c.className = 'cert' + (r.cert === 'ecrit' ? ' ecrit' : '');
    c.textContent = r.cert === 'ecrit' ? (S.f === 'atlas-pdc' ? 'Montant possible, à confirmer par écrit avec votre conseiller Atlas' : 'Montant possible, à confirmer par écrit par votre financeur') : 'Barème officiel, après accord écrit du financeur';
    $('s-budget-l').hidden = S.f !== 'atlas-pdc' && S.f !== 'atlas-mf';
    var nom = (CFG.noms[S.f] || 'votre financeur');
    $('go').querySelector('span').textContent = S.f === 'aucun' ? 'Recevoir le devis et les dates' : (CFG.guide ? 'Recevoir mon guide et mes étapes' : 'Recevoir mes étapes ' + (CFG.prep[S.f] || 'pour ') + nom);
    // champs cachés du formulaire
    $('h-fin').value = S.f; $('h-taille').value = S.t; $('h-duree').value = S.h; $('h-reste').value = Math.round(r.reste);
    $('c-n').value = S.n;
    var cs = $('c-sal'); if (cs && !cs.dataset.touche) cs.value = ({ lt11: '2-10', m49: '11-49', p50: '50-249' })[S.t];
    return r;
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
    setTimeout(function () { $('c-prenom').focus(); }, 60);
    suivre('InitiateCheckout', { content_category: CFG.slug });
  });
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
    if (!d.prenom || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email) || !d.entreprise) { err.textContent = 'Il manque votre prénom, votre mail ou votre entreprise.'; return; }
    if (String(d.telephone || '').replace(/\D/g, '').length < 9) { err.textContent = 'Il manque votre numéro de téléphone (9 chiffres au moins).'; return; }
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
    form.classList.remove('on'); merci.classList.add('on');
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
    a.addEventListener('click', function (ev) { ev.preventDefault(); carte.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); setTimeout(function () { $('s-n').focus({ preventScroll: true }); }, 700); });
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
