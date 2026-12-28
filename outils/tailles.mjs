// Transforme donnees/*.csv en www/tailles.json (téléchargé par l'appli) et www/tailles.js (copie livrée avec l'appli).
import fs from 'node:fs';
const racine = new URL('..', import.meta.url);
const lire = (nom) => {
  const t = fs.readFileSync(new URL('donnees/' + nom, racine), 'utf8'), L = [];
  let l = [''], q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { l[l.length - 1] += '"'; i++; } else q = false; } else l[l.length - 1] += c; }
    else if (c === '"') q = true;
    else if (c === ',') l.push('');
    else if (c === '\n') { L.push(l); l = ['']; }
    else if (c !== '\r') l[l.length - 1] += c;
  }
  if (l.length > 1) L.push(l);
  const [h, ...r] = L;
  return r.map((x, i) => {
    if (x.length !== h.length) throw new Error(`${nom}, ligne ${i + 2} : ${x.length} colonnes au lieu de ${h.length}`);
    return Object.fromEntries(h.map((k, j) => [k, x[j].trim()]));
  });
};
const nb = (v, ou) => { if (v === '') return null; const n = Number(v); if (!Number.isFinite(n) || n <= 0 || n > 250) throw new Error(`Nombre illisible « ${v} » : ${ou}`); return n; };
const marques = new Map(), grille = (m, p, r) => {
  if (!marques.has(m)) marques.set(m, { n: m, g: [] });
  const M = marques.get(m); let g = M.g.find((x) => x.p === p && x.r === r);
  if (!g) M.g.push(g = { p, r, s: [], q: 1, d: '', z: [] });
  return g;
};
const PUBLICS = ['Femme', 'Homme', 'Adulte', 'Enfant', 'Fille', 'Garçon', 'Bébé'], FIAB = { 'Site de la marque': 1, 'Repris par un tiers': 0 };
let lignes = 0;
const pose = (g, l, z) => {
  if (!/^https:\/\//.test(l.source)) throw new Error('Source manquante : ' + l.marque + ' ' + l.taille);
  if (!l.releve) throw new Error('Date manquante : ' + l.marque + ' ' + l.taille);
  if (!g.s.includes(l.source)) g.s.push(l.source);
  if (!FIAB[l.fiabilite]) g.q = 0;
  if (l.remarque && !(g.m ??= []).includes(l.remarque)) g.m.push(l.remarque);
  if (l.releve > g.d) g.d = l.releve;
  g.z.push(z); lignes++;
};
for (const l of lire('grilles.csv')) {
  if (!(l.fiabilite in FIAB)) continue; // « À confirmer » : gardé dans le fichier, masqué dans l'appli
  if (!PUBLICS.includes(l.public)) throw new Error('Public inconnu : ' + l.public);
  const ou = l.marque + ' ' + l.taille;
  pose(grille(l.marque, l.public, l.rayon), l, [l.taille, ...['poitrine_min', 'poitrine_max', 'taille_min', 'taille_max', 'hanches_min', 'hanches_max', 'stature_min', 'stature_max', 'pied', 'tete'].map((k) => nb(l[k], ou))]);
}
for (const l of lire('dessous.csv')) {
  if (!(l.fiabilite in FIAB)) continue;
  const ou = l.marque + ' ' + l.taille;
  if (l.type === 'Soutien-gorge') pose(grille(l.marque, 'Femme', 'Soutien-gorge'), l, [l.taille, nb(l.dos, ou), l.bonnet, ...['dessous_min', 'dessous_max', 'poitrine_min', 'poitrine_max'].map((k) => nb(l[k], ou))]);
  else pose(grille(l.marque, 'Femme', 'Culottes'), l, [l.taille, null, null, nb(l.taille_min, ou), nb(l.taille_max, ou), nb(l.hanches_min, ou), nb(l.hanches_max, ou), null, null, null, null]);
}
// Collants : une ligne par case (hauteur, poids). Une même taille occupe souvent plusieurs cases.
for (const l of lire('collants.csv')) {
  if (!(l.fiabilite in FIAB)) continue;
  const ou = l.marque + ' ' + l.taille, g = grille(l.marque, 'Femme', 'Collants'), deja = g.z.some((z) => z[0] === l.taille);
  pose(g, l, [l.taille, null, null, null, null, null, null, ...['hauteur_min', 'hauteur_max', 'poids_min', 'poids_max'].map((k) => nb(l[k], ou))]); if (deja) lignes--;
}
// Sites : w = adresse du site, l = recherche directe quand elle est connue et vérifiée ({q} = les mots cherchés).
for (const l of lire('sites.csv')) {
  const m = marques.get(l.marque); if (!m) throw new Error('Marque inconnue dans sites.csv : ' + l.marque);
  if (!/^[a-z0-9.-]+$/.test(l.site)) throw new Error('Site illisible : ' + l.marque); m.w = l.site;
  if (l.recherche) { if (!/^https:\/\/[^ ]*\{q\}/.test(l.recherche)) throw new Error('Recherche illisible : ' + l.marque); m.l = l.recherche; }
}
const M = [...marques.values()].sort((a, b) => a.n.localeCompare(b.n, 'fr'));
const maj = M.flatMap((m) => m.g.map((g) => g.d)).sort().at(-1);
const j = JSON.stringify({ format: 1, maj, marques: M });
fs.writeFileSync(new URL('www/tailles.json', racine), j);
fs.writeFileSync(new URL('www/tailles.js', racine), '// Fichier produit par outils/tailles.mjs : ne pas modifier à la main.\nwindow.TAILLES = ' + j + ';\n');
console.log(`${M.length} marques, ${M.reduce((n, m) => n + m.g.length, 0)} grilles, ${lignes} tailles, ${(j.length / 1024).toFixed(0)} Ko`);
