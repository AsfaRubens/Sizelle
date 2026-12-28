// Écrans de Sizelle. Les données de la famille restent dans le stockage de l'appareil.
(() => {
const M = window.Moteur, CFG = window.SIZELLE || {}, app = document.getElementById('app');
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const vg = (n) => String(n).replace('.', ','), $ = (s) => app.querySelector(s);
const lis = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const ecris = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const jour = () => new Date().toISOString().slice(0, 10);
const enDate = (d) => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', ...(d.slice(0, 4) !== jour().slice(0, 4) && { year: 'numeric' }) }).replace(/^1 /, '1er ');

// ---------- Tailles : la copie livrée, puis la plus récente reçue ----------
M.charger(window.TAILLES);
{ const r = lis('sizelle-tailles'); if (M.valide(r) && r.maj > M.donnees.maj) M.charger(r); }
async function rafraichir() {
  if (!CFG.tailles) return 'absent';
  try {
    const r = await fetch(CFG.tailles, { cache: 'no-cache' }); if (!r.ok) return 'erreur';
    const d = await r.json(); if (!M.valide(d)) return 'erreur';
    if (d.maj < M.donnees.maj || JSON.stringify(d) === JSON.stringify(M.donnees)) return 'ajour';
    M.charger(d); ecris('sizelle-tailles', d); return 'nouveau';
  } catch (e) { return 'erreur'; }
}

// ---------- Famille ----------
const VIDE = () => ({ v: 1, gens: [], actuel: null, masque: false, sys: 'fr', favs: [] });
const PEAUX = [['Très claire', '#f6d3b8'], ['Claire', '#efc3a0'], ['Mate', '#d99f72'], ['Brune', '#a86d45'], ['Foncée', '#7a4a2e'], ['Très foncée', '#54301e']];
const CHEVEUX = [['Noirs', '#1f1713'], ['Bruns', '#4a2b1d'], ['Châtains', '#8a5530'], ['Blonds', '#dcae58'], ['Roux', '#b84f22'], ['Gris', '#b9b4ac']];
const COIFS = [['longs', 'Longs'], ['courts', 'Courts'], ['couettes', 'Couettes']], FONDS = ['#ffe98f', '#d9e8f7', '#fbdbe7', '#dff0dc', '#ece6da'], HAUTS = ['#c2185b', '#2c7a6b', '#e8743b', '#5a4a9c', '#2f5d9b'];
const BORNES = { b: [30, 175], w: [30, 165], h: [30, 185], d: [50, 130], st: [40, 215], pied: [7, 34], tete: [32, 66], poids: [30, 180] };
const propre = (d) => { // ne garde que des données au bon format, venues du stockage ou d'une sauvegarde collée
  if (!d || d.v !== 1 || !Array.isArray(d.gens)) return null;
  const o = VIDE(); o.masque = !!d.masque; if (Array.isArray(d.favs)) o.favs = [...new Set(d.favs.filter((n) => typeof n === 'string').map((n) => n.slice(0, 60)))].slice(0, 300); o.sys = ['fr', 'eu', 'uk'].includes(d.sys) ? d.sys : 'fr';
  for (const g of d.gens.slice(0, 60)) {
    if (!g || !M.TYPES[g.type]) continue; const m = {}, est = {};
    for (const k in BORNES) { const v = +g.m?.[k]; if (g.m?.[k] != null && v >= BORNES[k][0] && v <= BORNES[k][1]) { m[k] = v; if (g.est?.[k]) est[k] = 1; } }
    const avis = {}; for (const [k, a] of Object.entries(g.avis || {})) if (['petit', 'parfait', 'grand'].includes(a?.r)) avis[k] = { r: a.r, t: String(a.t || '').slice(0, 30), d: /^\d{4}-\d\d-\d\d$/.test(a.d) ? a.d : jour(), e: Math.abs(a.e) < 30 ? +a.e : 0 };
    o.gens.push({ id: String(g.id || Math.random()).replace(/[^\w-]/g, '').slice(0, 24), nom: String(g.nom || 'Sans nom').slice(0, 14), type: g.type, peau: /^#[0-9a-f]{6}$/.test(g.peau) ? g.peau : PEAUX[1][1], chev: /^#[0-9a-f]{6}$/.test(g.chev) ? g.chev : CHEVEUX[1][1], coif: COIFS.some((c) => c[0] === g.coif) ? g.coif : 'courts', m, est, avis,
      date: /^\d{4}-\d\d-\d\d$/.test(g.date) ? g.date : null, fesses: [0, 1, 2].includes(g.fesses) ? g.fesses : 1, baille: [0, 1, 2].includes(g.baille) ? g.baille : null, croissance: !!g.croissance });
  }
  o.actuel = o.gens.some((g) => g.id === d.actuel) ? d.actuel : o.gens[0]?.id || null; return o;
};
let D = propre(lis('sizelle-famille')) || VIDE(), stocke = true;
const sauve = () => { stocke = ecris('sizelle-famille', D); };
const moi = () => D.gens.find((g) => g.id === D.actuel) || D.gens[0];
const adulte = (p) => !!M.TYPES[p.type].adulte;
const EXEMPLE = { nom: 'Claire', type: 'femme', peau: '#e3a77c', chev: '#4a2b1d', coif: 'longs', m: { b: 90, w: 72, h: 98, d: 76, pied: 24, tete: 56.5, st: 168 }, est: {}, avis: {}, fesses: 1, baille: null };
const nouveau = (o) => { const p = { id: Date.now().toString(36) + D.gens.length, date: null, m: {}, est: {}, avis: {}, fesses: 1, baille: null, croissance: false, ...o }; D.gens.push(p); D.actuel = p.id; sauve(); return p; };

// ---------- Mesures ----------
const MESURES = {
  b: { nom: 'Poitrine', titre: 'Tour de poitrine', aide: 'Au plus fort, mètre bien horizontal, sans serrer.', def: { femme: 92, homme: 100 }, pas: 1, vue: 'tronc' },
  d: { nom: 'Dessous', titre: 'Sous la poitrine', aide: 'Juste sous les seins, mètre bien horizontal et ajusté.', def: { femme: 77 }, pas: 1, vue: 'tronc' },
  w: { nom: 'Taille', titre: 'Tour de taille', aide: 'Au creux, là où le corps plie quand on se penche de côté.', def: { femme: 75, homme: 88 }, pas: 1, vue: 'tronc' },
  h: { nom: 'Hanches', titre: 'Tour de hanches', aide: 'Au plus large, en passant sur le haut des fesses. Pieds joints.', def: { femme: 100, homme: 100 }, pas: 1, vue: 'tronc' },
  st: { nom: 'Stature', titre: 'Hauteur, sans chaussures', aide: 'Debout contre un mur, du sol au sommet de la tête.', def: { femme: 165, homme: 178, fille: 116, garcon: 116, bebe: 74 }, pas: 1, vue: 'plein' },
  pied: { nom: 'Pied', titre: 'Longueur du pied', aide: 'Talon contre un mur, jusqu’au bout du plus long orteil. Gardez le plus grand des deux pieds.', def: { femme: 24, homme: 27, fille: 18, garcon: 18, bebe: 12 }, pas: 0.1, vue: 'pied' },
  tete: { nom: 'Tête', titre: 'Tour de tête', aide: 'Un centimètre au-dessus des oreilles et des sourcils.', def: { femme: 56, homme: 58, fille: 52, garcon: 52, bebe: 46 }, pas: 0.5, vue: 'tete' },
  poids: { nom: 'Poids', titre: 'Poids', aide: 'Les marques de collants choisissent la taille selon la hauteur et le poids. Il ne sert qu’à ça, reste sur ce téléphone et n’apparaît pas sur la fiche.', def: { femme: 62 }, pas: 1, vue: 'plein', u: 'kg' } };
const rayons = (p) => M.rayonsDe(p.type).filter((r) => M.couvre(p.type, r).length);
const mesuresDe = (p) => (p.type === 'femme' ? ['b', 'd', 'w', 'h', 'pied', 'st', 'tete'] : p.type === 'homme' ? ['b', 'w', 'h', 'pied', 'st', 'tete'] : ['st', 'pied', 'tete']).filter((k) => k !== 'tete' || rayons(p).includes('chapeaux'));
const bebeLong = (p) => p.type === 'bebe' ? 'Pour un bébé : allongé, du talon au sommet de la tête.' : null;
const defaut = (p, k) => MESURES[k].def[p.type];
const pose = (p, k, v) => { const [a, z] = BORNES[k]; p.m[k] = Math.round(Math.max(a, Math.min(z, v)) * 10) / 10; delete p.est[k]; p.date = jour(); };
const aRemesurer = (p) => !adulte(p) && p.date && (Date.now() - new Date(p.date)) / 864e5 > (p.type === 'bebe' ? 90 : 180);

// ---------- Personnage 3D ----------
let AV = null, avEtat = 'attente', avCle = '';
const portraits = new Map();
const avatarPret = (async () => {
  try { const m = await (CFG.module ? CFG.module() : import(new URL('avatar.js', document.baseURI).href)); AV = await m.creer(CFG.three || new URL('three.module.min.js', document.baseURI).href); avEtat = 'pret'; }
  catch (e) { console.warn('Personnage 3D indisponible :', e); avEtat = 'echec'; }
})();
const sans3D = () => D.masque || avEtat === 'echec';
const scene = (o, cls = '', plus = '') => sans3D() ? '' : (vueAv = o, `<div class="av ${cls}" role="img" aria-label="${h(o.alt)}"><p class="prepare">Le personnage se prépare…</p>${plus}</div>`);
let vueAv = null;
const cleP = (p) => JSON.stringify([p.type, p.peau, p.chev, p.coif, p.m.b, p.m.w, p.m.h, p.m.st, p.fesses]);
function monter() {
  const c = $('.av'); if (!AV) return; if (!c || !vueAv) { AV.pause(); avCle = ''; return; }
  const v = vueAv, k = cleP(v.p) + JSON.stringify(v.o); c.prepend(AV.toile); const neuf = k !== avCle;
  if (neuf) { const lent = !avCle || v.o.rapide; AV.montre(v.p, { ...v.o, rapide: v.o.rapide }); avCle = k; } c.classList.add('pret');
}
const portrait = (p, i, o = {}) => { const k = cleP(p) + JSON.stringify(o); const u = portraits.get(k); return u ? `<img src="${u}" alt="">` : `<span class="rond" aria-hidden="true" style="background:${o.fond || 'none'}" data-portrait="${h(p.id)}">${h(p.nom.trim()[0] || '?')}</span>`; };
async function portraitsManquants() {
  if (sans3D()) return; await avatarPret; if (!AV) return;
  const L = [...app.querySelectorAll('[data-portrait]')]; if (!L.length) return;
  for (const e of L) { const p = D.gens.find((g) => g.id === e.dataset.portrait); if (!p || !e.isConnected) continue; const k = cleP(p) + '{}'; if (!portraits.has(k)) { portraits.set(k, AV.photo(p, { tenue: 'pull', haut: HAUTS[D.gens.indexOf(p) % 5] }, 170, 142)); avCle = ''; await new Promise((r) => setTimeout(r)); } if (e.isConnected) { const img = new Image(); img.src = portraits.get(k); img.alt = ''; e.replaceWith(img); } }
}

// ---------- Morceaux d'écran ----------
const retour = (txt, a) => `<button class="retour" data-a="${a}">${h(txt)}</button>`;
const seg = (nom, L, val, a) => `<div class="seg" role="group" aria-label="${h(nom)}">${L.map(([v, t]) => `<button data-a="${a}:${h(v)}" aria-pressed="${v === val}">${h(t)}</button>`).join('')}</div>`;
const puces = (nom, L, val, a) => `<div class="puces" role="group" aria-label="${h(nom)}">${L.map(([v, t]) => `<button data-a="${a}:${h(v)}" aria-pressed="${v === val}">${h(t)}</button>`).join('')}</div>`;
const estFav = (n) => D.favs.includes(n);
const etoile = (n) => `<button class="fav" data-a="fav:${h(n)}" aria-pressed="${estFav(n)}" aria-label="${h(n)} en favori"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17.1l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z"/></svg></button>`;
const choixMarques = (N, sel) => { const o = (L) => L.map((n) => `<option ${n === sel ? 'selected' : ''}>${h(n)}</option>`).join(''), F = N.filter(estFav), A = N.filter((n) => !estFav(n)); return F.length ? `<optgroup label="Vos favorites">${o(F)}</optgroup><optgroup label="Les autres">${o(A)}</optgroup>` : o(N); };
// ---------- Recherche : des mots, puis un lien vers la marque ----------
// Vêtement, genre (m, f, mp et fp au pluriel), rayon qui donne la taille.
const ARTICLES = [['Robe', 'f', 'robes'], ['T-shirt', 'm', 'hauts'], ['Chemise', 'f', 'hauts'], ['Pull', 'm', 'hauts'], ['Veste', 'f', 'manteaux'], ['Manteau', 'm', 'manteaux'], ['Jean', 'm', 'bas'], ['Pantalon', 'm', 'bas'], ['Jupe', 'f', 'bas'], ['Short', 'm', 'bas'], ['Baskets', 'fp', 'chaussures'], ['Soutien-gorge', 'm', 'soutiens'], ['Culotte', 'f', 'culottes'], ['Collants', 'mp', 'collants']];
const FEMME = ['Robe', 'Jupe', 'Soutien-gorge', 'Culotte', 'Collants'];
const TEINTES = [['Noir', '#1d1a16', 'noire'], ['Blanc', '#ffffff', 'blanche'], ['Gris', '#9a9a9a', 'grise'], ['Bleu', '#2f5d9b', 'bleue'], ['Rouge', '#c8202f', 'rouge'], ['Rose', '#f28bb5', 'rose'], ['Vert', '#3f7d55', 'verte'], ['Beige', '#d9c3a0', 'beige']];
const articlesDe = (type) => {
  const L = type === 'bebe' ? [['Body', 'm', ''], ['Pyjama', 'm', ''], ['T-shirt', 'm', ''], ['Pull', 'm', ''], ['Pantalon', 'm', ''], ['Robe', 'f', ''], ['Manteau', 'm', ''], ['Chaussures', 'fp', 'chaussures']] : ARTICLES.filter(([n, , r]) => (!['homme', 'garcon'].includes(type) || !FEMME.includes(n)) && (type === 'femme' || !['soutiens', 'culottes', 'collants'].includes(r)));
  return M.TYPES[type].adulte ? L : L.map(([n, g, r]) => [n, g, r === 'chaussures' ? r : 'vetements']);
};
const ch = { a: 'Robe', c: 'Noir', p: '' };
const motsCh = (p) => {
  const a = articlesDe(p.type).find((x) => x[0] === ch.a) || articlesDe(p.type)[0], t = TEINTES.find((x) => x[0] === ch.c), c = !t ? '' : a[1][0] === 'm' ? t[0].toLowerCase() + (a[1] === 'mp' && !/s$/.test(t[0]) ? 's' : '') : t[2] + (a[1] === 'fp' ? 's' : '');
  const titre = [a[0], c, ch.p.trim()].filter(Boolean).join(' '), qui = M.TYPES[p.type].adulte && FEMME.includes(a[0]) ? '' : M.TYPES[p.type].nom.toLowerCase();
  return { titre, q: (titre[0].toLowerCase() + titre.slice(1) + ' ' + qui).trim() };
};
const lienCh = (p, n) => {
  const { q } = motsCh(p), e = encodeURIComponent, G = 'https://www.google.com/search?'; if (!n) return G + 'tbm=shop&q=' + e(q);
  const m = M.donnees.marques.find((x) => x.n === n) || {};
  if (/^https:\/\/[^ ]*\{q\}/.test(m.l || '')) return m.l.replace('{q}', () => e(q));
  return G + 'q=' + e(/^[a-z0-9.-]+$/.test(m.w || '') ? q + ' site:' + m.w : q + ' ' + n);
};
const nav = (ou) => `<nav aria-label="Navigation">${[['fiche', 'Fiche'], ['rayon', 'Rayons'], ['chercher', 'Chercher'], ['essayage', 'Essayage'], ['marque', 'Marques']].map(([r, t]) => `<button data-a="va:${r}"${r === ou ? ' aria-current="page"' : ''}>${t}</button>`).join('')}</nav>`;
const cm = (p, k) => `${p.est[k] ? 'env. ' : ''}${vg(p.m[k])} ${MESURES[k].u || 'cm'}`;
const manqueTxt = (p, r) => { const L = M.manque(p, r).map((k) => MESURES[k].titre.toLowerCase()); return L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L.at(-1) : L[0] || ''; };
const resume = (p) => { if (aRemesurer(p)) return ['À remesurer', 1]; const t = adulte(p) ? (p.type === 'femme' && M.frequente(p, 'robes')) || M.frequente(p, 'bas') || M.frequente(p, 'hauts') : p.m.st && M.frequente(p, 'vetements'), s = p.m.pied && M.frequente(p, 'chaussures'); return t || s ? [[t, s && 'pointure ' + s].filter(Boolean).join(', '), 0] : ['À mesurer', 1]; };

// État passager des écrans
let ecran = { n: 'famille' }, br = null, mes = 'b', articles = [], ouvert = '', favSeul = false, ray = 'hauts', ess = { t: 'jean', m: null, i: null }, mq = null, av = null, msg = '', confirme = '';

const ECRANS = {
famille() {
  const n = D.gens.length;
  return `<header class="jaune fam"><div><div><h1>Sizelle</h1><p>Ma vraie taille</p></div><button class="lien" data-a="va:reglages">Réglages</button></div></header>
<main>${n ? '' : `<div class="plein" style="padding-bottom:0"><h2>La bonne taille, marque par marque, pour toute la famille</h2><p>Commencez par ajouter une personne. Ses mesures restent sur ce téléphone.</p></div>`}
<div class="cartes">${D.gens.map((p, i) => { const [t, al] = resume(p); return `<button class="carte" style="background:${FONDS[i % 5]}" data-a="ouvre:${h(p.id)}">${portrait(p, i)}<span><strong>${h(p.nom)}</strong><small class="${al ? 'alerte' : ''}">${h(t)}</small></span></button>`; }).join('')}
<button class="carte ajout" data-a="ajouter"><i class="plus" aria-hidden="true"></i>Ajouter une personne</button>
${n ? '' : '<button class="carte ajout" data-a="exemple">Voir d’abord un exemple</button>'}</div>${stocke ? '' : '<p class="note" style="padding:0 20px 20px">Attention : ce navigateur n’enregistre rien. Tout sera perdu en fermant la page.</p>'}</main>`;
},

personne() {
  const neuf = !br.id, t = br.nom.trim();
  return `<section class="jaune"><div class="barre">${retour(neuf ? 'Famille' : t || 'Fiche', neuf ? 'va:famille' : 'va:fiche')}</div>
<h1 style="padding:0 20px 10px" id="titre">${t ? 'Voici ' + h(t) : 'Qui est-ce ?'}</h1>${scene({ p: { ...br, m: br.m || {} }, o: { tenue: 'jean', haut: '#ffffff', vue: 'plein', rapide: true }, alt: 'Aperçu du personnage' }).replace('class="av "', 'class="av" style="height:240px"')}</section>
<main class="plein"><label class="champ">Prénom ou surnom<input id="nom" maxlength="14" autocomplete="off" value="${h(br.nom)}"></label>
${seg('Type de personne', Object.entries(M.TYPES).map(([k, v]) => [k, v.nom]), br.type, 'br-type')}
<div><h3>Couleur de peau</h3><div class="coul" role="group" aria-label="Couleur de peau">${PEAUX.map(([n, c]) => `<button data-a="br-peau:${c}" aria-label="${n}" aria-pressed="${br.peau === c}" style="background:${c}"></button>`).join('')}</div></div>
<div><h3>Couleur des cheveux</h3><div class="coul" role="group" aria-label="Couleur des cheveux">${CHEVEUX.map(([n, c]) => `<button data-a="br-chev:${c}" aria-label="${n}" aria-pressed="${br.chev === c}" style="background:${c}"></button>`).join('')}</div></div>
<div><h3 style="margin-bottom:8px">Coiffure</h3>${seg('Coiffure', COIFS, br.coif, 'br-coif')}</div>
<p id="err" role="alert" style="color:#a3134b;font-weight:500" ${msg ? '' : 'hidden'}>${h(msg)}</p>
<button class="gros" data-a="br-ok">${neuf ? 'Prendre ses mesures' : 'Enregistrer'}</button>
${neuf ? '<p class="note" style="text-align:center">Tout reste sur ce téléphone.</p>' : confirme === 'suppr' ? `<div class="conseil"><p>Supprimer ${h(t || 'cette fiche')} et toutes ses mesures ?</p><div class="duo" style="margin-top:10px"><button class="gros" data-a="suppr-oui">Supprimer</button><button class="gros vide" data-a="suppr-non">Garder</button></div></div>` : '<button class="lien" data-a="suppr">Supprimer cette fiche</button>'}</main>`;
},

fiche() {
  const p = moi(), a = adulte(p), bulle = (k, st) => `<button class="mes" style="${st}" data-a="mesurer:${k}">${MESURES[k].nom}<strong>${p.m[k] != null ? h(cm(p, k)) : 'À mesurer'}</strong></button>`;
  const tt = mesuresDe(p).includes('tete') ? bulle('tete', 'right:14px;top:27%') : '';
  const bulles = a ? bulle('b', 'left:14px;top:52%') + bulle('h', 'left:14px;top:68%') + tt + bulle('w', 'right:14px;top:52%') + bulle('pied', 'right:14px;top:80%') : bulle('st', 'left:14px;top:62%') + tt + bulle('pied', 'right:14px;top:80%');
  const R = rayons(p), masque = sans3D();
  return `<section class="jaune ${masque ? '' : 'heros'}"><div class="barre">${retour('Famille', 'va:famille')}<button class="lien" data-a="modifier">Modifier</button></div>
<h1 style="font-size:40px;padding:0 20px">${h(p.nom)}</h1><p class="date" style="padding:2px 20px ${masque ? 14 : 0}px">${p.date ? (aRemesurer(p) ? 'À remesurer, dernière fois le ' : 'Mesures du ') + enDate(p.date) : 'Pas encore de mesures'}</p>
${masque ? `<div style="padding:0 20px 18px;display:flex;flex-wrap:wrap;gap:8px">${mesuresDe(p).map((k) => bulle(k, 'position:static')).join('')}</div>` : scene({ p, o: { tenue: 'jean', haut: HAUTS[D.gens.indexOf(p) % 5], vue: 'plein' }, alt: 'Personnage de ' + p.nom + '' }) + bulles}</section>
<main class="plein" style="gap:12px"><h2>${R.length > 3 ? 'Ses tailles les plus fréquentes' : 'Ses tailles'}</h2>
<div class="lignes">${R.map((r) => { const t = M.manque(p, r).length === M.RAYONS[r].m.length ? '' : M.frequente(p, r); return `<button data-a="rayon:${r}"><span>${M.RAYONS[r].nom}</span><strong>${h(M.nette(t || '–'))}</strong></button>`; }).join('')}</div>
${a ? '' : `<label class="coche"><input type="checkbox" data-c="croissance" ${p.croissance ? 'checked' : ''}>Prévoir la croissance</label>`}
<div class="duo"><button class="gros" data-a="va:essayage">Essayer</button>${a ? '<button class="gros vide" data-a="va:silhouette">Sa silhouette</button>' : `<button class="gros vide" data-a="mesurer:st">Remesurer</button>`}</div></main>${nav('fiche')}`;
},

mesurer() {
  const p = moi(), L = mes === 'poids' && p.type === 'femme' ? ['poids'] : mesuresDe(p); if (!L.includes(mes)) mes = L[0];
  const m = MESURES[mes], v = p.m[mes] ?? defaut(p, mes), i = L.indexOf(mes), fin = i === L.length - 1;
  return `<div class="barre">${retour(p.nom, 'va:fiche')}<span>${L.length > 1 ? `Mesure ${i + 1} sur ${L.length}` : 'Pour les collants'}</span></div>
${scene({ p, o: { tenue: 'base', zone: mes === 'poids' ? null : mes, vue: m.vue, angle: mes === 'pied' ? -0.5 : mes === 'h' ? -0.6 : -0.3, rapide: true }, alt: mes === 'poids' ? 'Personnage de ' + p.nom : 'Le ruban rose montre où mesurer' }, 'cadre')}
<main class="plein" style="gap:14px"><div><h1>${m.titre}</h1><p style="margin-top:4px">${mes === 'st' && bebeLong(p) || m.aide}</p></div>
<div class="reg ${p.m[mes] == null ? 'neuf' : ''}"><button data-b="-1" aria-label="Moins">−</button><label><input id="val" ${MESURES[mes].pas < 1 ? 'style="width:4ch"' : ''} inputmode="decimal" autocomplete="off" aria-label="${h(m.titre)}, en ${m.u ? 'kilos' : 'centimètres'}" value="${vg(v)}">${m.u || 'cm'}</label><button data-b="1" aria-label="Plus">+</button></div>
<p id="err" role="alert" class="note" style="text-align:center">${h(msg || (p.m[mes] == null ? 'Pas encore mesuré : ajustez le chiffre, puis validez.' : p.est[mes] ? 'Estimé d’après ses vêtements.' : ''))}</p>
<button class="gros" data-a="mes-ok">${mes === 'poids' ? 'Valider' : fin ? 'Valider et voir ses tailles' : 'Valider et continuer'}</button>
${L.length < 2 ? '' : puces('Choisir la mesure', L.map((k) => [k, (p.m[k] != null ? '✓ ' : '') + MESURES[k].nom]), mes, 'mesurer')}
<div class="duo"><button class="lien" data-a="mes-passe">${fin ? 'Terminer sans' : 'Passer'}</button>${adulte(p) && ['b', 'w', 'h'].includes(mes) ? '<button class="lien" data-a="va:sansmetre">Je n’ai pas de mètre</button>' : '<span></span>'}</div></main>`;
},

sansmetre() {
  const p = moi(), X = articles, ded = M.deduire(X), pub = M.TYPES[p.type].pub;
  const G = M.donnees.marques.flatMap((m) => m.g.map((g, i) => ({ m, g, i })).filter(({ g }) => pub.includes(g.p) && g.r !== 'Soutien-gorge' && g.z.some((z) => ['b', 'w', 'h'].some((k) => M.mil(z, k) != null))));
  const s = br?.art || (br = { art: { g: 0, t: 0 } }).art, cur = G[s.g] || G[0];
  return `<div class="barre">${retour('Mesures', 'mesurer:' + mes)}</div><main class="plein"><h1>Sans mètre ruban</h1><p>Indiquez deux ou trois vêtements qui vont bien à ${h(p.nom)}. Sizelle en déduit ses mesures.</p>
<label class="champ">Marque<select data-c="art-g">${G.map((x, i) => `<option value="${i}" ${i === s.g ? 'selected' : ''}>${h(x.m.n)}, ${h(x.g.r.toLowerCase())}</option>`).join('')}</select></label>
<label class="champ">Taille<select data-c="art-t">${cur.g.z.map((z, i) => `<option value="${i}" ${i === s.t ? 'selected' : ''}>${h(M.nette(z[0]))}</option>`).join('')}</select></label>
<button class="gros vide" data-a="art-plus">Ajouter ce vêtement</button>
<div>${X.map((x, i) => { const g = M.donnees.marques.find((m) => m.n === x.marque)?.g[x.g]; return `<div class="article"><span>${h(x.marque)}, ${h(g?.r.toLowerCase())}, ${h(M.nette(g?.z[x.t][0] || ''))}</span><button class="lien" data-a="art-moins:${i}">Retirer</button></div>`; }).join('')}</div>
${Object.keys(ded).length ? `<div class="conseil" aria-live="polite"><h3>Mesures estimées</h3><p>${['b', 'w', 'h'].filter((k) => ded[k]).map((k) => MESURES[k].nom + ' ' + ded[k] + ' cm').join(', ')}</p></div><button class="gros" data-a="art-ok">Utiliser ces mesures</button>` : ''}
<p class="note">C’est moins précis qu’un mètre ruban. Le pied et le dessous de poitrine ne se devinent pas à partir d’un vêtement.</p></main>`;
},

rayon() {
  const p = moi(), R = rayons(p); if (!R.includes(ray)) ray = R[0];
  const r = M.RAYONS[ray], man = M.manque(p, ray), rien = ray === 'bas' || ray === 'robes' ? man.length === r.m.length : man.length > 0;
  const L = rien ? [] : M.toutes(p, ray), dispo = M.couvre(p.type, ray), H = M.MARGE;
  const mt = r.m.filter((k) => p.m[k] != null && k !== 'poids').map((k) => MESURES[k].nom + ' ' + cm(p, k)).join(', ');
  const note = { manteaux: `Avec ${H} cm de plus, pour la place d’un pull.`, chaussures: 'Entre deux pointures, prenez la plus grande.', soutiens: 'En gris, la taille voisine à essayer.', collants: 'Chaque marque a sa propre grille, selon la hauteur et le poids.', vetements: p.croissance ? 'Avec une marge pour la croissance.' : 'La taille s’arrête à la stature indiquée par la marque.' }[ray] || `La flèche rose, c’est ${h(p.nom)}.`;
  const sg = ray === 'soutiens' ? `${scene({ p, o: { tenue: 'base', zone: 'd', vue: 'tronc', angle: -0.3, rapide: true }, alt: 'Le ruban rose montre où mesurer' }, 'cadre').replace('class="av cadre"', 'class="av cadre" style="margin:0 0 14px;height:200px;min-height:0"')}<div class="duo" style="gap:24px;margin-bottom:14px">${['d', 'b'].map((k) => `<div><h3>${k === 'd' ? 'Sous la poitrine' : 'Poitrine'}</h3><div class="reg petit"><button data-b="-1" data-k="${k}" aria-label="Moins">−</button><strong style="font-size:30px">${p.m[k] != null ? vg(p.m[k]) : '?'}</strong><button data-b="1" data-k="${k}" aria-label="Plus">+</button></div></div>`).join('')}</div>${seg('Système de tailles', [['fr', 'France'], ['eu', 'Europe'], ['uk', 'Royaume-Uni']], D.sys, 'sys')}<div style="height:14px"></div>` : '';
  return `<header class="jaune tete"><div class="barre">${retour(p.nom, 'va:fiche')}<span>${h(mt)}</span></div>${puces('Rayon', R.map((k) => [k, M.RAYONS[k].nom]), ray, 'rayon')}</header>
<main class="plein" style="gap:0"><h1 style="font-size:26px">${r.nom}, par marque</h1><p class="note" style="margin:5px 0 12px">${rien && dispo.length ? '' : dispo.length ? note : 'Aucune marque relevée ici pour l’instant.'}</p>
${sg}${rien && dispo.length && ray !== 'soutiens' ? `<div class="conseil"><h3>À compléter : ${h(manqueTxt(p, ray))}</h3><p>${dispo.length} marque${dispo.length > 1 ? 's' : ''} dans ce rayon.</p><button class="gros" style="margin-top:12px" data-a="mesurer:${man[0]}">Mesurer</button></div>` : ''}
${L.length && D.favs.length ? `<label class="coche" style="font-size:17px;padding-bottom:6px"><input type="checkbox" data-c="favseul" ${favSeul ? 'checked' : ''}>Mes favorites seulement</label>` : ''}
${favSeul && D.favs.length && L.length && !L.some((x) => estFav(x.marque)) ? '<p>Aucune de vos marques favorites dans ce rayon.</p>' : ''}
${[...L.filter((x) => estFav(x.marque)), ...(favSeul && D.favs.length ? [] : L.filter((x) => !estFav(x.marque)))].map((x) => ligne(p, x)).join('')}</main>${nav('rayon')}`;
},

chercher() {
  const p = moi(), A = articlesDe(p.type); if (!A.some((x) => x[0] === ch.a)) ch.a = A[0][0];
  const a = A.find((x) => x[0] === ch.a), r = a[2], L = M.toutes(p, r), man = M.manque(p, r), vus = new Set(L.map((x) => x.marque));
  const T = [...L.map((x) => [x.marque, x]), ...M.couvre(p.type, r).map((m) => m.n || m).filter((n) => !vus.has(n)).map((n) => [n, null])];
  const F = T.filter(([n]) => estFav(n)), N = favSeul && D.favs.length ? F : [...F, ...T.filter(([n]) => !estFav(n))];
  return `<header class="jaune tete"><div class="barre">${retour(p.nom, 'va:fiche')}<span>Que cherche-t-on ?</span></div>${puces('Vêtement', A.map(([n]) => [n, n]), ch.a, 'ch-a').replace('class="puces"', 'class="puces defile"')}
<div class="teintes" role="group" aria-label="Couleur">${TEINTES.map(([n, c]) => `<button data-a="ch-c:${n}" aria-label="${n}" aria-pressed="${ch.c === n}" style="background:${c}"></button>`).join('')}</div>
<label class="precis"><span>Préciser</span><input id="precis" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="longue, en lin, à fleurs…" value="${h(ch.p)}"></label></header>
<main class="plein" style="gap:0"><h1 style="font-size:28px" id="ch-titre" aria-live="polite">${h(motsCh(p).titre)}</h1><p class="note" style="margin:4px 0 10px">La taille ${h(/^[aeiouyhéèêâî]/i.test(p.nom) ? 'd’' : 'de ')}${h(p.nom)} dans chaque marque. « Voir » ouvre la recherche sur le site de la marque, ou sur Google.</p>
${!L.length && man.length ? `<div class="conseil" style="margin-bottom:12px"><h3>Pour connaître la taille : ${h(manqueTxt(p, r))}</h3><button class="gros" style="margin-top:12px" data-a="mesurer:${man[0]}">Mesurer</button></div>` : ''}
${T.length && D.favs.length ? `<label class="coche" style="font-size:17px;padding-bottom:6px"><input type="checkbox" data-c="favseul" ${favSeul ? 'checked' : ''}>Mes favorites seulement</label>` : ''}
${N.length ? '' : '<p>Aucune de vos marques favorites ici.</p>'}
${N.map(([n, x]) => `<div class="cherche">${etoile(n)}<h3>${h(n)}</h3><strong${!x || x.hors ? ' class="hors"' : ''}>${h(!x ? '–' : x.hors ? 'Hors grille' : r === 'soutiens' ? M.systeme(x.g.z[x.on[0]], D.sys) : M.nom(x))}</strong><a data-lien="${h(n)}" href="${h(lienCh(p, n))}" target="_blank" rel="noopener noreferrer" aria-label="Voir chez ${h(n)}">Voir</a></div>`).join('')}
<a class="gros vide" style="margin-top:18px" data-lien="" href="${h(lienCh(p, ''))}" target="_blank" rel="noopener noreferrer">Comparer les prix sur Google</a></main>${nav('chercher')}`;
},

essayage() {
  const p = moi(), a = adulte(p), P = [['jean', 'Jean'], ...(p.type === 'homme' || p.type === 'garcon' ? [] : [['robe', 'Robe']]), ['pull', 'Pull']]; if (!P.some((x) => x[0] === ess.t)) ess.t = 'jean';
  const r = a ? { jean: 'bas', robe: 'robes', pull: 'hauts' }[ess.t] : 'vetements', L = M.toutes(p, r), x = L.find((y) => y.marque === ess.m) || L.find((y) => !y.hors) || L[0];
  const tete = `<div class="barre">${retour(p.nom, 'va:fiche')}<span>Aperçu indicatif</span></div>`;
  if (!x) { const k = M.manque(p, r)[0] || 'b'; return `<section class="nuit">${tete}${scene({ p, o: { tenue: ess.t, vue: 'scene' }, alt: 'Personnage de ' + p.nom })}</section><div class="feuille"><h1>Il manque des mesures</h1><p>Pour essayer, Sizelle a besoin de : ${h(manqueTxt(p, r))}.</p><button class="gros" data-a="mesurer:${k}">Mesurer</button></div>${nav('essayage')}`; }
  const z = x.g.z, n = z.length, c = x.on[0]; let i = ess.i != null && ess.m === x.marque ? Math.min(ess.i, n - 1) : c; const d = Math.max(0, Math.min(n - 3, c - 1)), T = z.slice(d, d + 3).map((t, j) => [d + j, t[0]]); if (!T.some((t) => t[0] === i)) i = c;
  const v = verdict(p, x, i, r), nom = P.find((q) => q[0] === ess.t)[1] + ' ' + x.marque + ' en ' + M.nette(z[i][0]);
  return `<section class="nuit">${tete}${scene({ p, o: { tenue: ess.t, vue: 'scene', haut: { jean: '#ffffff', robe: '#ef7a3a', pull: '#2fa58d' }[ess.t], ec: v.ec }, alt: `Personnage de ${p.nom}, ${nom}` }, '', '<button class="tourne" data-a="tourne">Faire un tour</button>')}</section>
<div class="feuille"><div aria-live="polite"><h1>${h(v.t)}</h1><p style="margin-top:4px">${h(nom + '. ' + v.d)}</p></div>
${puces('Vêtement', P, ess.t, 'ess-t')}
<label class="champ">Marque<select data-c="ess-m">${choixMarques(L.map((y) => y.marque), x.marque)}</select></label>
<div class="tailles" role="group" aria-label="Taille">${T.map(([j, t]) => `<button data-a="ess-i:${j}" aria-pressed="${j === i}">${h(M.nette(t))}</button>`).join('')}</div>
<p class="note">Vêtement type : ce n’est pas l’article réel de la marque.</p></div>${nav('essayage')}`;
},

marque() {
  const N = M.donnees.marques.map((m) => m.n); if (!N.includes(mq)) mq = N.includes('H&M') ? 'H&M' : N[0];
  const m = M.donnees.marques.find((x) => x.n === mq);
  const gens = D.gens.map((p, i) => { const R = M.rayonsDe(p.type).filter((r) => M.grillesDe(m, p.type, r)); if (!R.length) return ''; const F = R.map((r) => { const x = M.pour(p, m, r); return [M.RAYONS[r].nom, !x ? '–' : x.hors || !x.on.length ? 'Hors grille' : r === 'soutiens' ? M.systeme(x.g.z[x.on[0]], D.sys) : M.nom(x)]; }); return `<section>${sans3D() ? '' : portrait(p, i)}<div style="flex:1"><h3 style="font-weight:600">${h(p.nom)}</h3><div class="trois">${F.map(([a, b]) => `<div><small>${a}</small><strong>${h(b)}</strong></div>`).join('')}</div></div></section>`; }).join('');
  return `<header class="jaune tete"><div class="barre">${retour('Famille', 'va:famille')}</div><div class="titre-fav"><h1 style="font-size:36px">Chez ${h(mq)}</h1>${etoile(mq)}</div><p>Toutes les tailles de la famille, à montrer en magasin.</p>
<label class="champ">Changer de marque<select data-c="mq">${choixMarques(N, mq)}</select></label></header>
<main class="plein gens" style="gap:0">${gens || `<p>Sizelle n’a pas encore de grille ${h(mq)} pour les personnes de votre famille.</p>`}</main>${nav('marque')}`;
},

silhouette() {
  const p = moi(), f = p.fesses, b = p.baille;
  const conseil = b === 0 ? (f === 2 ? 'Choisir la taille selon les hanches, puis une taille haute ou un tissu extensible. Une retouche à la ceinture règle le reste.' : 'Choisir une taille haute ou un tissu extensible, et prévoir une petite retouche à la ceinture.') : f === 0 ? 'Choisir la taille selon le tour de taille. Une coupe droite évitera les plis derrière.' : f === 2 ? 'Choisir la taille selon les hanches. Les coupes droites peuvent serrer derrière.' : 'La taille habituelle convient à la plupart des coupes.';
  const N = ['Plutôt plate', 'Moyenne', 'Rebondie'], img = (i) => { if (sans3D()) return ''; const k = 'f' + i + cleP({ ...p, fesses: i }); const u = portraits.get(k); return u ? `<img src="${u}" alt="">` : `<span style="display:block;height:200px" data-forme="${i}"></span>`; };
  return `<div class="barre">${retour(p.nom, 'va:fiche')}<span>Facultatif</span></div><main class="plein"><div><h1>Quelle forme lui ressemble ?</h1><p style="margin-top:8px">Vu de profil. Deux personnes au même tour de hanches peuvent avoir besoin de coupes différentes.</p></div>
<div class="formes" role="group" aria-label="Forme des fesses">${N.map((n, i) => `<button data-a="fesses:${i}" aria-pressed="${i === f}">${img(i)}${n}</button>`).join('')}</div>
<div><h3 style="font-weight:600;margin-bottom:8px">Ses pantalons bâillent à la taille ?</h3>${seg('Pantalons qui bâillent', [[0, 'Souvent'], [1, 'Parfois'], [2, 'Jamais']], b, 'baille')}</div>
<div class="conseil" aria-live="polite"><h3 style="font-weight:600">Notre conseil</h3><p>${conseil}</p></div><button class="gros" data-a="va:fiche">Terminer</button></main>`;
},

avis() {
  const p = moi(), N = [['petit', 'Trop petit'], ['parfait', 'Parfait'], ['grand', 'Trop grand']], ef = { petit: `La prochaine fois, Sizelle conseillera un peu plus grand à ${p.nom} chez ${av.m}.`, parfait: `Merci. Sizelle garde ce repère pour ${p.nom} chez ${av.m}.`, grand: `La prochaine fois, Sizelle conseillera un peu plus petit à ${p.nom} chez ${av.m}.` }[av.r];
  const art = { hauts: 'ce haut', bas: 'ce bas', robes: 'cette robe', manteaux: 'ce manteau', vetements: 'ce vêtement', culottes: 'cette culotte', chaussures: 'ces chaussures' }[av.ray];
  return `<div class="barre">${retour(M.RAYONS[av.ray].nom, 'va:rayon')}</div><main class="plein"><div><h1>Alors, ${art} ?</h1><p style="margin-top:6px">${h(av.m)}, taille ${h(av.t)}, conseillée par Sizelle.</p></div>
${seg('Votre avis', N, av.r, 'avis-r')}<p aria-live="polite" style="min-height:48px">${h(ef || 'Choisissez une réponse : Sizelle s’en servira pour cette marque.')}</p>
<p class="note">Cet avis reste sur ce téléphone.</p>
<button class="gros" data-a="avis-ok" ${av.r ? '' : 'disabled style="opacity:.45"'}>Enregistrer mon avis</button>${p.avis[M.cle(av.m, av.ray)] ? '<button class="lien" data-a="avis-non">Oublier l’avis précédent</button>' : ''}</main>`;
},

reglages() {
  const natif = !!window.Capacitor?.isNativePlatform?.(), inst = natif || navigator.standalone || matchMedia('(display-mode: standalone)').matches, T = M.donnees, nb = T.marques.reduce((n, m) => n + m.g.reduce((a, g) => a + new Set(g.z.map((z) => z[0])).size, 0), 0);
  return `<div class="barre">${retour('Famille', 'va:famille')}</div><main class="plein"><h1>Réglages</h1>
<label class="coche"><input type="checkbox" data-c="masque" ${D.masque ? 'checked' : ''}>Masquer les personnages</label>
<section class="bloc"><h2>Les tailles</h2><p>${T.marques.length} marques et ${nb.toLocaleString('fr-FR')} tailles, relevées jusqu’au ${enDate(T.maj)}.</p>${CFG.tailles ? '<button class="gros vide" data-a="maj">Chercher de nouvelles tailles</button>' : ''}</section>
<section class="bloc"><h2>Sauvegarde</h2><p>Il n’y a pas de compte : si vous changez de téléphone, copiez la sauvegarde, envoyez-la-vous, puis collez-la sur le nouveau.</p><button class="gros vide" data-a="copie">Copier la sauvegarde</button>
<label class="champ">Coller une sauvegarde<textarea id="colle" rows="2" autocomplete="off"></textarea></label><button class="gros vide" data-a="restaure">Remplacer par cette sauvegarde</button></section>
<section class="bloc"><h2>Donner votre avis sur Sizelle</h2><p>Le message contient la version et vos avis par marque. Aucun prénom, aucune mesure.</p>${CFG.depot ? '<button class="gros vide" data-a="github">Écrire sur GitHub (public)</button>' : ''}<button class="gros vide" data-a="retour-copie">Copier un message</button></section>
${inst || !CFG.depot ? '' : `<section class="bloc"><h2>Installer</h2><p>Sur Android, téléchargez l’application. Sur iPhone, ouvrez cette page dans Safari, touchez Partager, puis « Sur l’écran d’accueil ».</p><a class="gros vide" href="https://github.com/${h(CFG.depot)}/releases/latest/download/sizelle.apk">Télécharger pour Android</a></section>`}
<section class="bloc"><h2>Vie privée</h2><p>Les prénoms, les mesures et les avis restent sur ce téléphone. Sizelle n’a ni compte, ni publicité, ni suivi.</p>${CFG.page ? '' : '<a class="lien" style="text-align:left" href="confidentialite.html">Lire le détail</a>'}
${confirme === 'tout' ? `<div class="conseil"><p>Effacer toute la famille ? C’est définitif.</p><div class="duo" style="margin-top:10px"><button class="gros" data-a="efface-oui">Tout effacer</button><button class="gros vide" data-a="suppr-non">Garder</button></div></div>` : '<button class="gros vide" data-a="efface">Tout effacer</button>'}</section>
<p id="err" role="status" style="font-weight:500">${h(msg)}</p><p class="note">Projet indépendant, sans lien avec les marques citées. Version ${h(CFG.version || 'locale')}.</p></main>`;
} };

function verdict(p, x, i, r) {
  const z = x.g.z;
  if (r === 'vetements') { const e = z[i][8] - p.m.st, prec = i ? z[i][8] - z[i - 1][8] : 8; return { ec: null, ...(e < -0.5 ? { t: 'Trop court', d: `Cette taille s’arrête à ${vg(z[i][8])} cm.` } : e > prec + 0.5 ? { t: 'De la place pour grandir', d: `Prévue jusqu’à ${vg(z[i][8])} cm.` } : { t: 'Cette taille lui va bien', d: `Prévue jusqu’à ${vg(z[i][8])} cm.` }) }; }
  const Z = { jean: [1, 2], robe: [0, 1, 2], pull: [0] }[ess.t], N = ['à la poitrine', 'à la taille', 'aux hanches'], ec = M.ecarts(x.g, i, p), S = [['b', 1], ['w', 3], ['h', 5]];
  // Une fourchette comme 88-92 convient d'un bout à l'autre : l'écart se compte depuis son bord.
  const e2 = ec.map((e, k) => { if (e == null) return null; const [m, c] = S[k], a = z[i][c] ?? z[i][c + 1], b = z[i][c + 1] ?? z[i][c], v = p.m[m]; return v < a ? Math.max(a - v, 2) : v > b ? b - v : 2; });
  const li = (f) => Z.filter((k) => e2[k] != null && f(e2[k])).map((k) => N[k]).join(', ').replace(/, ([^,]*)$/, ' et $1'), se = li((d) => d < -1), fl = li((d) => d > 5), vu = Z.filter((k) => e2[k] != null);
  if (!vu.length) return { ec: null, t: 'Impossible à dire', d: 'La marque ne donne pas ces mesures.' };
  return { ec: e2, ...(se ? { t: 'Ça serre ' + se, d: 'En rose, il manque de la place.' } : fl ? { t: 'Ça flotte ' + fl, d: 'En bleu, il y a du tissu en trop.' } : { t: 'Cette taille lui va bien', d: vu.length < Z.length ? 'La marque ne donne pas toutes les mesures.' : 'Rien ne serre, rien ne flotte.' }) };
}

function ligne(p, x) {
  const z = x.g.z, c = ouvert === x.marque, sg = ray === 'soutiens' || ray === 'collants', nm = (i) => ray === 'soutiens' ? M.systeme(z[i], D.sys) : M.nette(z[i][0]);
  const t = x.hors ? `<strong class="hors">${sg ? 'Hors grille' : (x.hors > 0 ? 'Au-delà du ' : 'En dessous du ') + h(nm(x.hors > 0 ? z.length - 1 : 0))}</strong>` : `<span>${sg && x.voisine != null ? `<small>ou ${h(nm(x.voisine))}</small>` : ''}<strong>${h(x.on.map(nm).join(' ou '))}</strong></span>`;
  const a = p.avis[M.cle(x.marque, ray)];
  return `<article class="r">${etoile(x.marque)}<button class="ouvre" data-a="detail:${h(x.marque)}" aria-expanded="${c}"><div class="l"><h3>${h(x.marque)}</h3>${t}</div>${sg ? '' : `<div class="rib" aria-hidden="true"><div style="transform:translateX(${-(x.p + 0.5) * 66}px)">${z.map((q, i) => `<span class="${x.on.includes(i) && !x.hors ? 'on' : ''}">${h(nm(i))}</span>`).join('')}</div></div>`}</button>
${c ? `<div class="plus-info">${x.partiel ? '<p>Conseil partiel : il manque une mesure, chez la personne ou chez la marque.</p>' : ''}${a ? `<p>Votre avis du ${enDate(a.d)} : ${{ petit: 'trop petit', parfait: 'parfait', grand: 'trop grand' }[a.r]}. Le conseil en tient compte.</p>` : ''}
<p class="note">${x.g.q ? 'Guide publié par la marque' : 'Source indirecte : guide repris par un autre site'}, relevé le ${enDate(x.g.d)}. ${(x.g.m || []).map((s) => h(s) + '.').join(' ')} ${x.g.s.map((u, i) => `<a href="${h(u)}" target="_blank" rel="noopener noreferrer">Voir la source${x.g.s.length > 1 ? ' ' + (i + 1) : ''}</a>`).join(', ')}</p>
<div class="duo">${['hauts', 'bas', 'robes', 'vetements'].includes(ray) ? `<button class="gros vide" data-a="essaie:${h(x.marque)}">Essayer</button>` : ''}${x.hors || sg || ray === 'chapeaux' ? '' : `<button class="gros vide" data-a="avis:${h(x.marque)}">Donner un avis</button>`}</div></div>` : ''}</article>`;
}

// ---------- Affichage et navigation ----------
let prec = '';
function rendre(garde) {
  const act = document.activeElement, foc = garde && act && app.contains(act) ? (act.id ? '#' + act.id : act.dataset.a ? `[data-a="${CSS.escape(act.dataset.a)}"]` : act.dataset.c ? `[data-c="${act.dataset.c}"]` : act.dataset.b ? `[data-b="${act.dataset.b}"]${act.dataset.k ? `[data-k="${act.dataset.k}"]` : ''}` : '') : '';
  if (!['famille', 'personne', 'reglages'].includes(ecran.n) && !moi()) ecran = { n: 'famille' };
  if (ecran.n === 'personne' && !br?.type) ecran = { n: 'famille' }; if (ecran.n === 'avis' && !av) ecran = { n: 'rayon' };
  const y = scrollY, dx = $('.defile')?.scrollLeft; vueAv = null; AV?.toile.remove(); app.innerHTML = ECRANS[ecran.n]();
  { const d = $('.defile'), s = d?.querySelector('[aria-pressed=true]'); if (d) { d.scrollLeft = garde && dx || 0; if (s) { const a = s.offsetLeft - 20, z = s.offsetLeft + s.offsetWidth + 20 - d.clientWidth; if (d.scrollLeft > a) d.scrollLeft = a; else if (d.scrollLeft < z) d.scrollLeft = z; } } }
  if (garde) { scrollTo(0, y); if (foc) $(foc)?.focus({ preventScroll: true }); } else { scrollTo(0, 0); if (prec && prec !== ecran.n) { const t = $('h1'); if (t) { t.tabIndex = -1; t.style.outline = 'none'; t.focus({ preventScroll: true }); } } }
  prec = ecran.n; const e = ecran.n;
  requestAnimationFrame(() => setTimeout(async () => { if (sans3D()) return; if (!AV) { await avatarPret; if (avEtat === 'echec') return rendre(true); } if (ecran.n !== e) return; monter(); if (e === 'silhouette') formes(); portraitsManquants(); }));
}
function formes() { const p = moi(); for (const s of app.querySelectorAll('[data-forme]')) { const i = +s.dataset.forme, k = 'f' + i + cleP({ ...p, fesses: i }); if (!portraits.has(k)) portraits.set(k, AV.photo({ ...p, fesses: i }, { tenue: 'jean', haut: '#c2185b', vue: 'profil', illu: true, angle: Math.PI / 2 }, 110, 200)); const m = new Image(); m.src = portraits.get(k); m.alt = ''; s.replaceWith(m); } }
const va = (n, rempl) => { msg = ''; confirme = ''; ecran = { n }; try { history[rempl ? 'replaceState' : 'pushState']({ n }, ''); } catch (e) {} rendre(); };
addEventListener('popstate', (e) => { msg = ''; confirme = ''; ecran = { n: ECRANS[e.state?.n] ? e.state.n : 'famille' }; rendre(); });

const copier = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (f) {} x.remove(); return ok; } };
const texteRetour = () => ['Mon retour sur Sizelle :', '', '', 'Avis par marque :', ...(D.gens.filter(adulte).flatMap((p) => Object.entries(p.avis).map(([k, a]) => `- ${k.replace('|', ', ')}, taille ${a.t} : ${a.r === 'parfait' ? 'parfait' : 'trop ' + a.r}`)).concat([]).slice(0, 40)), '', `Version ${CFG.version || 'locale'}, tailles du ${M.donnees.maj}`].join('\n');
const lire = () => { const v = parseFloat(($('#val')?.value || '').replace(',', '.')); const [a, z] = BORNES[mes]; if (!(v >= a && v <= z)) { msg = `Entre ${a} et ${z} ${MESURES[mes].u || 'cm'}.`; $('#err').textContent = msg; $('#val').focus(); return null; } return v; };
const suivante = () => { const L = mesuresDe(moi()), i = L.indexOf(mes); msg = ''; if (mes === 'poids') { mes = 'b'; ray = 'collants'; ouvert = ''; return va('rayon'); } if (i === L.length - 1) return va('fiche'); mes = L[i + 1]; rendre(); };
const COIF = { femme: 'longs', homme: 'courts', fille: 'couettes', garcon: 'courts', bebe: 'courts' };

const ACTIONS = {
  va: (n) => va(n), ouvre: (id) => { D.actuel = id; ouvert = ''; ess.i = null; sauve(); va(Object.keys(moi().m).length ? 'fiche' : 'fiche'); },
  ajouter: () => { br = { nom: '', type: 'femme', peau: PEAUX[1][1], chev: CHEVEUX[1][1], coif: 'longs', m: {}, fesses: 1 }; va('personne'); },
  modifier: () => { const p = moi(); br = { ...p }; va('personne'); },
  exemple: () => { nouveau({ ...structuredClone(EXEMPLE), date: jour() }); va('fiche'); },
  'br-type': (v) => { br.type = v; br.coif = COIF[v]; if (!br.id) br.m = {}; rendre(1); }, 'br-peau': (v) => { br.peau = v; rendre(1); }, 'br-chev': (v) => { br.chev = v; rendre(1); }, 'br-coif': (v) => { br.coif = v; rendre(1); },
  'br-ok': () => { const nom = br.nom.trim(); if (!nom) { msg = 'Indiquez un prénom ou un surnom.'; rendre(1); $('#nom').focus(); return; } if (br.id) { const p = moi(); Object.assign(p, { nom, type: br.type, peau: br.peau, chev: br.chev, coif: br.coif }); sauve(); va('fiche'); } else { nouveau({ nom, type: br.type, peau: br.peau, chev: br.chev, coif: br.coif }); mes = mesuresDe(moi())[0]; va('mesurer'); } br = null; },
  suppr: () => { confirme = 'suppr'; rendre(1); }, 'suppr-non': () => { confirme = ''; rendre(1); }, 'suppr-oui': () => { D.gens = D.gens.filter((g) => g.id !== D.actuel); D.actuel = D.gens[0]?.id || null; br = null; sauve(); va('famille'); },
  mesurer: (k) => { mes = k; msg = ''; if (ecran.n === 'mesurer') rendre(1); else va('mesurer'); },
  'mes-ok': () => { const v = lire(); if (v == null) return; pose(moi(), mes, v); sauve(); suivante(); }, 'mes-passe': suivante,
  'art-plus': () => { const p = moi(), pub = M.TYPES[p.type].pub, G = M.donnees.marques.flatMap((m) => m.g.map((g, i) => ({ m, g, i })).filter(({ g }) => pub.includes(g.p) && g.r !== 'Soutien-gorge' && g.z.some((z) => ['b', 'w', 'h'].some((k) => M.mil(z, k) != null)))), x = G[br.art.g]; articles.push({ marque: x.m.n, g: x.i, t: br.art.t }); rendre(1); },
  'art-moins': (i) => { articles.splice(+i, 1); rendre(1); },
  'art-ok': () => { const p = moi(); for (const [k, v] of Object.entries(M.deduire(articles))) { pose(p, k, v); p.est[k] = 1; } articles = []; br = null; sauve(); va('fiche'); },
  'ch-a': (a) => { ch.a = a; rendre(1); }, 'ch-c': (c) => { ch.c = ch.c === c ? '' : c; rendre(1); },
  fav: (n) => { D.favs = estFav(n) ? D.favs.filter((x) => x !== n) : [...D.favs, n]; if (!D.favs.length) favSeul = false; sauve(); rendre(1); },
  rayon: (r) => { ray = r; ouvert = ''; if (ecran.n === 'rayon') rendre(1); else va('rayon'); }, detail: (m) => { ouvert = ouvert === m ? '' : m; rendre(1); }, sys: (s) => { D.sys = s; sauve(); rendre(1); },
  essaie: (m) => { ess = { t: { hauts: 'pull', bas: 'jean', robes: 'robe', vetements: 'pull' }[ray], m, i: null }; va('essayage'); }, 'ess-t': (t) => { ess.t = t; ess.i = null; rendre(1); AV?.tourne(); }, 'ess-i': (i) => { ess.i = +i; ess.m = $('[data-c=ess-m]').value; rendre(1); }, tourne: () => AV?.tourne(),
  fesses: (i) => { moi().fesses = +i; sauve(); rendre(1); }, baille: (i) => { moi().baille = +i; sauve(); rendre(1); },
  avis: (m) => { const p = moi(), x = M.toutes(p, ray).find((y) => y.marque === m); av = { m, ray, t: M.nom(x), r: p.avis[M.cle(m, ray)]?.r || null }; va('avis'); }, 'avis-r': (r) => { av.r = r; rendre(1); }, 'avis-ok': () => { if (!av.r) return; const p = moi(), e = M.regler(p, M.donnees.marques.find((x) => x.n === av.m), av.ray, av.r); p.avis[M.cle(av.m, av.ray)] = { r: av.r, t: av.t, d: jour(), e }; sauve(); ouvert = av.m; ray = av.ray; va('rayon'); }, 'avis-non': () => { delete moi().avis[M.cle(av.m, av.ray)]; sauve(); va('rayon'); },
  maj: async () => { msg = 'Recherche…'; rendre(1); const r = await rafraichir(); msg = { nouveau: 'De nouvelles tailles sont arrivées.', ajour: 'Vous avez déjà les dernières tailles.', erreur: 'Impossible pour l’instant. Vérifiez la connexion.' }[r] || ''; rendre(1); },
  copie: async () => { msg = await copier(JSON.stringify(D)) ? 'Sauvegarde copiée. Elle contient les prénoms et les mesures : ne l’envoyez qu’à vous-même.' : 'La copie n’a pas marché.'; rendre(1); },
  restaure: () => { let d = null; try { d = propre(JSON.parse($('#colle').value.trim())); } catch (e) {} if (!d || !d.gens.length) { msg = 'Ce texte n’est pas une sauvegarde de Sizelle.'; rendre(1); return; } D = d; sauve(); va('famille'); },
  github: () => { open(`https://github.com/${CFG.depot}/issues/new?title=${encodeURIComponent('Retour sur Sizelle')}&body=${encodeURIComponent(texteRetour())}`, '_blank', 'noopener'); }, 'retour-copie': async () => { msg = await copier(texteRetour()) ? 'Message copié. Collez-le dans un SMS ou un e-mail, et complétez-le.' : 'La copie n’a pas marché.'; rendre(1); },
  efface: () => { confirme = 'tout'; rendre(1); }, 'efface-oui': () => { D = VIDE(); portraits.clear(); try { localStorage.removeItem('sizelle-famille'); } catch (e) {} va('famille'); } };
app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, ...r] = b.dataset.a.split(':'); ACTIONS[a]?.(r.join(':')); });
app.addEventListener('change', (e) => { const c = e.target.dataset.c, v = e.target.value; if (!c) return;
  if (c === 'masque') { D.masque = e.target.checked; sauve(); } if (c === 'croissance') { moi().croissance = e.target.checked; sauve(); } if (c === 'favseul') favSeul = e.target.checked; if (c === 'mq') mq = v; if (c === 'ess-m') { ess.m = v; ess.i = null; } if (c === 'art-g') br.art = { g: +v, t: 0 }; if (c === 'art-t') br.art.t = +v; rendre(1); });
app.addEventListener('input', (e) => { if (e.target.id === 'nom') { br.nom = e.target.value; msg = ''; $('#titre').textContent = br.nom.trim() ? 'Voici ' + br.nom.trim() : 'Qui est-ce ?'; $('#err').hidden = true; } if (e.target.id === 'precis') { ch.p = e.target.value; const p = moi(); $('#ch-titre').textContent = motsCh(p).titre; for (const l of app.querySelectorAll('[data-lien]')) l.href = lienCh(p, l.dataset.lien); }
  if (e.target.id === 'val') { $('.reg').classList.remove('neuf'); apercu(); } });
app.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; if (e.target.id === 'nom') ACTIONS['br-ok'](); if (e.target.id === 'precis') e.target.blur(); if (e.target.id === 'val') ACTIONS['mes-ok'](); });

// Boutons + et − : un appui, ou un appui maintenu.
let rep = null;
const pas = (b) => { const p = moi(), s = +b.dataset.b; if (b.dataset.k) { const k = b.dataset.k; pose(p, k, (p.m[k] ?? defaut(p, k)) + (p.m[k] == null ? 0 : s)); sauve(); rendre(1); return; } const i = $('#val'), v = parseFloat(i.value.replace(',', '.')); const [a, z] = BORNES[mes]; i.value = vg(Math.round(Math.max(a, Math.min(z, (Number.isFinite(v) ? v : defaut(p, mes)) + s * MESURES[mes].pas)) * 10) / 10); $('.reg').classList.remove('neuf'); $('#err').textContent = ''; apercu(); };
app.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-b]'); if (!b || b.dataset.k) return; rep = setTimeout(function f() { pas(b); rep = setTimeout(f, 90); b.tenu = true; }, 420); });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) addEventListener(n, () => clearTimeout(rep), true);
app.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (!b) return; if (b.tenu) { b.tenu = false; return; } pas(b); });
let apT = 0; function apercu() { if (!AV || sans3D() || !['b', 'w', 'h', 'd', 'st'].includes(mes)) return; clearTimeout(apT); apT = setTimeout(() => { const v = parseFloat($('#val')?.value.replace(',', '.')), [a, z] = BORNES[mes]; if (ecran.n !== 'mesurer' || !(v >= a && v <= z)) return; const p = moi(); vueAv = { ...vueAv, p: { ...p, m: { ...p.m, [mes]: v } } }; monter(); }, 60); }

try { history.replaceState({ n: 'famille' }, ''); } catch (e) {}
rendre();
rafraichir().then((r) => { if (r === 'nouveau' && !['mesurer', 'personne', 'sansmetre', 'avis', 'reglages'].includes(ecran.n)) rendre(1); });
if (!window.Capacitor?.isNativePlatform?.() && !CFG.page && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.essai = { get D() { return D; }, set D(d) { D = propre(d); sauve(); rendre(); }, va, get AV() { return AV; } };
})();
