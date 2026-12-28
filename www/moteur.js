// Moteur de Sizelle : des mesures et des grilles vers une taille. Aucun affichage ici.
window.Moteur = (() => {
  // Colonnes d'une taille : [nom, poitrine min, max, taille min, max, hanches min, max, stature min, max, pied, tête]
  const COL = { b: 1, w: 3, h: 5 };
  const TYPES = {
    femme: { nom: 'Femme', pub: ['Femme', 'Adulte'], adulte: true },
    homme: { nom: 'Homme', pub: ['Homme', 'Adulte'], adulte: true },
    fille: { nom: 'Fille', pub: ['Enfant', 'Fille'] },
    garcon: { nom: 'Garçon', pub: ['Enfant', 'Garçon'] },
    bebe: { nom: 'Bébé', pub: ['Bébé', 'Enfant'] } };
  const RAYONS = {
    hauts: { nom: 'Hauts', de: ['Vêtements', 'Hauts', 'Robes et hauts', 'Pulls et vestes', 'Chemises'], m: ['b'] },
    bas: { nom: 'Bas', de: ['Vêtements', 'Pantalons'], m: ['w', 'h'] },
    robes: { nom: 'Robes', de: ['Vêtements', 'Robes et hauts'], m: ['b', 'w', 'h'] },
    manteaux: { nom: 'Manteaux', de: ['Vêtements', 'Vestes', 'Pulls et vestes', 'Hauts'], m: ['b'] },
    vetements: { nom: 'Vêtements', de: ['Vêtements'], m: ['st'] },
    soutiens: { nom: 'Soutiens-gorge', de: ['Soutien-gorge'], m: ['d', 'b'] },
    culottes: { nom: 'Culottes', de: ['Culottes', 'Gaines et panties'], m: ['h'] },
    collants: { nom: 'Collants', de: ['Collants'], m: ['st', 'poids'] },
    chaussures: { nom: 'Chaussures', de: ['Chaussures'], m: ['pied'] },
    chapeaux: { nom: 'Chapeaux', de: ['Chapeaux'], m: ['tete'] } };
  const PAR_TYPE = { femme: ['hauts', 'bas', 'robes', 'manteaux', 'soutiens', 'culottes', 'collants', 'chaussures', 'chapeaux'], homme: ['hauts', 'bas', 'manteaux', 'chaussures', 'chapeaux'] };
  const rayonsDe = (type) => PAR_TYPE[type] || ['vetements', 'chaussures', 'chapeaux'];
  const MARGE = 4; // place d'un pull sous un manteau, en cm

  let T = { marques: [], maj: '' };
  const charger = (d) => { T = d; };
  const valide = (d) => !!d && d.format === 1 && typeof d.maj === 'string' && Array.isArray(d.marques) && d.marques.length > 0
    && d.marques.every((m) => typeof m.n === 'string' && Array.isArray(m.g) && m.g.every((g) => Array.isArray(g.z) && g.z.length && Array.isArray(g.s) && g.s.every((u) => /^https:\/\//.test(u)) && g.z.every((z) => Array.isArray(z) && typeof z[0] === 'string' && z.slice(1).every((v) => v === null || typeof v === 'number' || (typeof v === 'string' && /^[A-Z]$/.test(v))))));

  const mil = (z, m) => { const c = COL[m]; if (z[c] == null && z[c + 1] == null) return null; return ((z[c] ?? z[c + 1]) + (z[c + 1] ?? z[c])) / 2; };
  // Place décimale d'une valeur dans une suite croissante ; prolongée au-delà des deux bouts.
  const place = (v, x) => { let i = 0; while (i < v.length - 2 && x > v[i + 1]) i++; const e = v[i + 1] - v[i]; return e > 0 ? i + (x - v[i]) / e : i; };

  // Deux grilles d'une même marque pour un même rayon (ex. hauts et chemises) sont départagées par l'ordre de RAYONS.de ; bébé et enfant se suivent.
  const grillesDe = (marque, type, rayon) => {
    const R = RAYONS[rayon], pub = TYPES[type].pub, L = [];
    if (rayon === 'vetements') {
      const g = pub.map((p) => marque.g.find((x) => x.p === p && x.r === 'Vêtements')).filter(Boolean); if (!g.length) return null;
      const z = []; for (const x of g) for (const t of x.z) { if (t[8] == null) continue; if (!z.length || t[8] > z.at(-1)[8]) z.push(t); }
      return z.length > 1 ? { z, s: [...new Set(g.flatMap((x) => x.s))], q: Math.min(...g.map((x) => x.q)), m: g.flatMap((x) => x.m || []), d: g[0].d } : null;
    }
    const enfant = !TYPES[type].adulte, pubs = enfant ? ['Enfant', 'Bébé'] : pub;
    for (const r of R.de) for (const p of pubs) { const g = marque.g.find((x) => x.p === p && x.r === r); if (g) L.push(g); }
    return L.find((g) => ['soutiens', 'collants', 'chaussures', 'chapeaux'].includes(rayon) || R.m.some((m) => g.z.filter((z) => mil(z, m) != null).length > 1)) || null;
  };

  const HORS = 0.8;
  const manque = (p, rayon) => RAYONS[rayon].m.filter((m) => p.m[m] == null);

  // Résultat : { on: [indices conseillés], p: place sur le ruban, hors: -1 | 0 | 1 }
  function conseil(g, p, rayon, decal = 0) {
    const R = RAYONS[rayon], n = g.z.length, m = p.m;
    if (rayon === 'soutiens') return soutien(g, p);
    if (rayon === 'collants') return collant(g, p);
    if (rayon === 'vetements') {
      const s = m.st + (p.croissance ? 6 : 0) + decal * 6, mx = g.z.map((z) => z[8]); let i = mx.findIndex((x) => s <= x + 0.5);
      if (i < 0) return { on: [n - 1], p: n - 1, hors: 1 };
      const bas = i ? mx[i - 1] : g.z[0][7] !== g.z[0][8] ? g.z[0][7] : mx[0] - (mx[1] - mx[0]);
      if (!i && s < bas - 6) return { on: [0], p: 0, hors: -1 };
      return { on: [i], p: i - 0.5 + Math.max(0, Math.min(1, (s - bas) / (mx[i] - bas || 1))), hors: 0 };
    }
    if (rayon === 'chaussures' || rayon === 'chapeaux') {
      const k = rayon === 'chaussures' ? 9 : 10, v = g.z.map((z) => z[k]);
      if (n === 1) return { on: [0], p: 0, hors: m.tete > v[0] + 1 ? 1 : 0 };
      const q = place(v, m[rayon === 'chaussures' ? 'pied' : 'tete']) + decal;
      const hors = q > n - 1 + 0.35 ? 1 : q < -HORS ? -1 : 0, i = Math.max(0, Math.min(n - 1, q - Math.floor(q) < 0.25 ? Math.floor(q) : Math.ceil(q)));
      return { on: [i], p: Math.max(0, Math.min(n - 1, q)), hors };
    }
    let ks = R.m.filter((k) => m[k] != null && g.z.filter((z) => mil(z, k) != null).length > 1);
    if (rayon === 'bas' && ks.length > 1 && (p.baille === 0 || p.fesses === 2)) ks = ['h'];
    if (!ks.length) return null;
    const ps = ks.map((k) => { const J = g.z.map((z, i) => [i, mil(z, k)]).filter((x) => x[1] != null), q = place(J.map((x) => x[1]), m[k] + (rayon === 'manteaux' ? MARGE : 0)), a = Math.max(0, Math.min(J.length - 1, Math.floor(q))); return J[a][0] + (q - a); });
    const q = (Math.max(...ps) + ps.reduce((a, b) => a + b) / ps.length) / 2 + decal, hors = q > n - 1 + HORS ? 1 : q < -HORS ? -1 : 0, c = Math.max(0, Math.min(n - 1, q)), i = Math.floor(c), f = c - i;
    return { on: i < n - 1 && Math.abs(f - 0.5) < 0.13 ? [i, i + 1] : [Math.round(c)], p: c, hors, partiel: ks.length < R.m.length && !(rayon === 'bas' && ks[0] === 'h' && ks.length === 1 && (p.baille === 0 || p.fesses === 2)) };
  }

  // Soutien-gorge : le dos d'abord, puis le bonnet. Colonnes : [nom, dos, bonnet, dessous min, max, poitrine min, max]
  function soutien(g, p) {
    const { d, b } = p.m, dos = [...new Set(g.z.map((z) => z[1]))].sort((a, c) => a - c);
    const ecart = (z, x, i) => (x < z[i] ? z[i] - x : x > z[i + 1] ? x - z[i + 1] : 0), ligne = (D) => g.z.find((z) => z[1] === D);
    const tri = dos.map((D) => { const z = ligne(D); return [ecart(z, d, 3) + Math.abs(d - (z[3] + z[4]) / 2) / 1000, D]; }).sort((a, c) => a[0] - c[0]);
    if (tri[0][0] > 1.5) return { on: [], hors: d > ligne(dos.at(-1))[4] ? 1 : -1 };
    const D = tri[0][1], B = g.z.map((z, i) => [z, i]).filter(([z]) => z[1] === D).map(([z, i]) => [ecart(z, b, 5) + Math.abs(b - (z[5] + z[6]) / 2) / 1000, i, z]).sort((a, c) => a[0] - c[0]);
    if (B[0][0] > 1.01) return { on: [], hors: b > B[0][2][6] ? 1 : -1 };
    const z = B[0][2], L = 'ABCDEFGHIJ', voisine = (e) => g.z.findIndex((t) => t[1] === D + 5 * e && t[2] === L[L.indexOf(z[2]) - e]);
    const v = voisine(1) >= 0 ? voisine(1) : voisine(-1);
    return { on: [B[0][1]], hors: 0, voisine: v >= 0 ? v : null };
  }
  // Collants : la case qui contient la hauteur et le poids. À la limite de deux cases, la plus grande, comme le conseillent les marques.
  function collant(g, p) {
    const s = Math.round(p.m.st), k = Math.round(p.m.poids);
    const C = g.z.map((z, i) => [z, i]).filter(([z]) => s >= z[7] && s <= z[8] && k >= z[9] && k <= z[10]);
    if (!C.length) return { on: [], hors: k > Math.max(...g.z.map((z) => z[10])) || s > Math.max(...g.z.map((z) => z[8])) ? 1 : -1 };
    const D = C.filter(([z]) => s < z[8] && k < z[10]), L = (D.length ? D : [C.sort((a, b) => ORDRE(b[0][0]) - ORDRE(a[0][0]))[0]]).sort((a, b) => ORDRE(a[0][0]) - ORDRE(b[0][0]));
    const v = L.find(([z]) => z[0] !== L[0][0][0]);
    return { on: [L[0][1]], hors: 0, voisine: v ? v[1] : null };
  }
  const ORDRE = (t) => parseInt(t) || ['XS', 'S', 'M', 'L', 'XL', 'XXL'].indexOf(t) + 1;
  const UK = ['A', 'B', 'C', 'D', 'DD', 'E', 'F', 'FF', 'G'];
  const systeme = (z, s) => s === 'fr' ? z[0] : s === 'eu' ? z[1] - 15 + z[2] : (z[1] - 80) / 5 * 2 + 30 + UK['ABCDEFGHI'.indexOf(z[2])];

  const cle = (marque, rayon) => marque + '|' + rayon;
  function pour(p, marque, rayon) {
    const g = grillesDe(marque, p.type, rayon); if (!g) return null;
    if (rayon !== 'bas' && rayon !== 'robes' ? manque(p, rayon).length : RAYONS[rayon].m.every((m) => p.m[m] == null)) return null;
    const c = conseil(g, p, rayon, p.avis?.[cle(marque.n, rayon)]?.e || 0);
    return c && { marque: marque.n, g, ...c };
  }
  // Décalage à retenir après un avis, pour que le prochain conseil change bien d'une taille. « Parfait » garde le décalage en cours.
  function regler(p, marque, rayon, avis) {
    const e = p.avis?.[cle(marque.n, rayon)]?.e || 0, r = pour(p, marque, rayon); if (!r || !r.on.length || avis === 'parfait') return e;
    const i = avis === 'petit' ? r.on.at(-1) + 1 : r.on[0] - 1, z = r.g.z, n = z.length;
    if (rayon === 'vetements') { const mx = (k) => k < 0 ? z[0][8] - 14 : k >= n ? z[n - 1][8] + 6 : z[k][8]; return (mx(i) - 1 - p.m.st - (p.croissance ? 6 : 0)) / 6; }
    return e + i - r.p;
  }
  const toutes = (p, rayon) => T.marques.map((m) => pour(p, m, rayon)).filter(Boolean);
  const couvre = (type, rayon) => T.marques.filter((m) => grillesDe(m, type, rayon)).map((m) => m.n);
  const nette = (s) => s === 'TU' ? 'Unique' : s.replace('.', ',');
  const nom = (r) => r.on.map((i) => nette(r.g.z[i][0])).join(' ou ');

  // Tailles les plus fréquentes d'un rayon : le chiffre et la lettre qui reviennent le plus.
  function frequente(p, rayon) {
    const N = {}, L = {}, X = {};
    for (const r of toutes(p, rayon)) {
      if (r.hors) continue; const t = r.g.z[r.on[0]][0];
      if (rayon === 'collants') { const c = parseInt(t); if (c) X[c] = (X[c] || 0) + 1; continue; }
      if (rayon === 'soutiens' || rayon === 'vetements') { X[t] = (X[t] || 0) + 1; continue; }
      const n = t.match(/(?:^|\()(\d{2}(?:[.,]\d|[⅓⅔])?)/), l = t.match(/^(X{0,3}[SL]|M|TU|\dXL)(?![\w])/);
      if (n && +n[1].slice(0, 2) >= 16) { const k = rayon === 'chaussures' ? n[1].slice(0, 2) : n[1]; N[k] = (N[k] || 0) + 1; }
      if (l) L[l[1]] = (L[l[1]] || 0) + 1;
    }
    const top = (O) => Object.entries(O).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (rayon === 'culottes') return top(N) || top(L) || null;
    return top(X) || [top(N), rayon === 'chaussures' ? null : top(L)].filter(Boolean).join(' / ') || null;
  }

  // Mesures déduites d'articles qui vont bien.
  function deduire(articles) {
    const S = {};
    for (const a of articles) { const g = T.marques.find((m) => m.n === a.marque)?.g[a.g], z = g?.z[a.t]; if (!z) continue; for (const k of ['b', 'w', 'h']) { const v = mil(z, k); if (v != null) (S[k] ??= []).push(v); } }
    return Object.fromEntries(Object.entries(S).map(([k, v]) => [k, Math.round(v.reduce((x, y) => x + y) / v.length)]));
  }

  // Écart entre une taille et le corps, en cm, pour l'essayage : [poitrine, taille, hanches], null si inconnu.
  const ecarts = (g, i, p) => ['b', 'w', 'h'].map((k) => { const v = g.z[i] && mil(g.z[i], k); return v == null || p.m[k] == null ? null : v - p.m[k]; });

  return { TYPES, RAYONS, rayonsDe, charger, valide, get donnees() { return T; }, grillesDe, pour, regler, toutes, couvre, nom, nette, manque, frequente, deduire, ecarts, systeme, cle, mil, MARGE };
})();
