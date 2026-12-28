// Personnage 3D de Sizelle : un corps continu, en centimètres, façonné par les mesures.
// creer(adresse de three.js) rend un objet { toile, montre, photo, angle, tour }.
export async function creer(source) {
const T = await import(source);
const doux = matchMedia('(prefers-reduced-motion: reduce)');
const S = {};
let P; // corps courant
let E = [0.6, 0.6, 0.6], coul = [0, 0, 0];

// ---------- Corps ----------
const hyp = Math.hypot, mn = Math.min, mx = Math.max, cl = (x, a, b) => mx(a, mn(b, x));
const smin = (a, b, k) => { const h = mx(k - Math.abs(a - b), 0) / k; return mn(a, b) - h * h * k / 4; };
const smax = (a, b, k) => -smin(-a, -b, k);
const cone = (x, y, z, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const t = cl((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return hyp(px - dx * t, py - dy * t, pz - dz * t) - (a[3] + (b[3] - a[3]) * t); };
const ell = (x, y, z, a, b, c) => { const p = hyp(x / a, y / b, z / c), q = hyp(x / a / a, y / b / b, z / c / c); return q < 1e-9 ? -mn(a, b, c) : p * (p - 1) / q; };

function table(rings) { // coupes [y, demi-largeur, demi-épaisseur, décalage z] lissées tous les 0,5 cm
  const y0 = rings[0][0], y1 = rings.at(-1)[0], n = Math.ceil((y1 - y0) / 0.5) + 1, t = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for (let i = 0, k = 0; i < n; i++) { const y = mn(y1, y0 + i * 0.5); while (k < rings.length - 2 && y > rings[k + 1][0]) k++;
    const a = rings[k - 1] || rings[k], b = rings[k], c = rings[k + 1], d = rings[k + 2] || c, u = (y - b[0]) / (c[0] - b[0]), L = c[0] - b[0];
    for (let j = 1; j < 4; j++) { const m1 = (c[j] - a[j]) / (c[0] - a[0]) * L, m2 = (d[j] - b[j]) / (d[0] - b[0]) * L, u2 = u * u, u3 = u2 * u; t[j - 1][i] = (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c[j] + (u3 - u2) * m2; } }
  return { y0, y1, t, n };
}
function colonne(R, x, y, z, e) { // distance à une colonne de coupes ovales
  const f = cl((y - R.y0) * 2, 0, R.n - 1.001), i = f | 0, u = f - i, g = (j) => R.t[j][i] + (R.t[j][i + 1] - R.t[j][i]) * u;
  const a = g(0) + e, b = g(1) + e, dz = z - g(2), r = hyp(x, dz), q = hyp(x / a, dz / b), d = q < 1e-6 ? -mn(a, b) : (q - 1) * r / q, v = mx(y - R.y1, R.y0 - y) - e * 0.4;
  return d > 0 && v > 0 ? hyp(d, v) : mx(d, v);
}
// Bras baissés, légèrement pliés, écartés juste assez pour ne pas toucher les hanches.
function membre(K, s, o, ab, aw, ah) {
  const pt = (a, l) => { const A = a * Math.PI / 180, B = mn(88, a + 13) * Math.PI / 180, u = mn(l, 25), v = mx(0, l - 25); return [K.sh + (u * Math.cos(A) + v * Math.cos(B)) * s, (136.5 - u * Math.sin(A) - v * Math.sin(B)) * s]; };
  let a = S.illu ? 0 : S.zone ? 46 : 68; const e = S.illu ? 0 : 1;
  while (e && a > 20 && (pt(a, 55)[0] - 3.4 * s < ah + 6 * s || pt(a, 25)[0] - 4 * s < mx(aw, ab * 0.92) + 3.5 * s)) a -= 2;
  const p = (l, z, r) => [...(S.illu ? [K.sh + l * s, 136.5 * s] : pt(a, l)), z, r * s], A = a * Math.PI / 180, B = S.illu ? 0 : mn(88, a + 13) * Math.PI / 180;
  return { bras: [[K.sh - 1.5 * mn(1, s * 1.4), 136.5 * s, -0.4, (o ? 6.3 : 4.7) * s], p(25, -0.6, o ? 4.8 : 3.7), p(47, 0.6 * s, o ? 3.3 : 2.6), p(55, 1.2 * s, o ? 3.8 : 3.1)], pouce: [p(50, 2.4 * s, 1.5), p(54, 5.2 * s, 1.35)], main: p(55, 0, 0)[0], long: [Math.cos(A), -Math.sin(A), Math.cos(B), -Math.sin(B)] };
}
// Distance parcourue le long du bras depuis l'épaule, et proximité du bras plutôt que du buste.
const manchon = (x, y) => { const s = P.s, L = P.long, px = x - P.K.sh, py = y - 136.5 * s, u = px * L[0] + py * L[1]; if (u < 25 * s) return u; const [ex, ey] = P.bras[1]; return 25 * s + mx(0, (x - ex) * L[2] + (y - ey) * L[3]); };
function corps() {
  const K = S.K, [B, W, Hc] = S.m, s = K.H, f = S.qui === 'femme', o = S.qui === 'homme', fe = f || o ? S.fesses : 0.6;
  const C = [B, W, Hc];
  const batir = () => { const a = (c, r) => c / (2 * Math.PI * Math.sqrt((1 + r * r) / 2));
    const rb = f ? 0.78 : o ? 0.62 : 0.67, rw = o ? 0.72 : 0.76, rh = o ? 0.9 : 0.8, ab = a(C[0], rb), aw = a(C[1], rw), ah = a(C[2], rh);
    const dos = ((S.illu ? [0, 1.5, 3.6] : [0, 1.1, 2.4])[fe] ?? 0.4) * (o ? 0.6 : 1);
    const torse = table([[78, ah * 0.86, ah * 0.6, -0.6], [83, ah * 0.97, ah * (rh - 0.05), -1 - dos * 0.5], [89, ah, ah * rh, -1 - dos * 0.6], [97, ah * 0.7 + aw * 0.33, ah * 0.4 + aw * 0.4, -0.7 - dos * 0.2], [106, aw, aw * rw, 0], [115, (aw + ab) * 0.5, (aw * rw + ab * rb) * 0.49, 0.2], [124, ab, ab * rb, f ? 1.5 : o ? 0.3 : 0.6], [131, mx(ab * (o ? 0.98 : 0.92), K.sh * 0.88), ab * 0.58, o ? 0 : 0.2], [137, K.sh / s, 6.8, -0.4], [141, K.sh / s * (o ? 0.66 : 0.62), o ? 6.4 : 5.6, -0.6], [144, o ? 7.4 : 5.4, o ? 6.2 : 5, -0.6]].map((r) => [r[0] * s, r[1] * (r[0] > 135 ? s : 1), r[2] * (r[0] > 135 ? s : 1), r[3] * s]));
    const hx = ah * 0.5, ax = hx + 10 * s, l = (t) => hx + (ax - hx) * t;
    return { K, s, f, o, ab, aw, ah, torse, dos: dos * s, C,
      jambe: [[hx, 82 * s, -0.8, ah * 0.5], [l(0.45), 47 * s, 0.4, mx(ah * (o ? 0.36 : 0.31), 4.2 * s)], [l(0.62), 35 * s, -1, mx(ah * (o ? 0.36 : 0.3), 4 * s)], [l(1), 8 * s, -0.6, (o ? 4.1 : 3.5) * s]],
      pied: [[ax, 3.6 * s, -1.4, 3.6 * s], [ax + 2.2 * s, 3 * s, (o ? 13 : 11) * s, (o ? 3.8 : 3.3) * s]],
      ...membre(K, s, o, ab, aw, ah),
      hy: 143 * s + K.tete * (o ? 1.12 : 1.06) + 2.5 * s, R: K.tete, Y: { b: 124 * s, w: 106 * s, h: 88 * s } }; };
  P = batir();
  for (let k = 0; k < 4; k++) { const y = [P.Y.b, P.Y.w, P.Y.h], but = [B, W, Hc]; for (let i = 0; i < 3; i++) C[i] *= but[i] / tour(y[i]); P = batir(); }
}
const fesse = (x, y, z) => P.dos < 0.1 ? 99 : ell(x - P.ah * 0.44, y - 86.5 * P.s, z + P.ah * 0.42 + P.dos * 0.9, P.ah * 0.5, P.ah * 0.52, P.ah * 0.42);
const tronc = (x, y, z, e = 0) => { const s = P.s; let d = smin(colonne(P.torse, x, y, z, e), fesse(x, y, z) - e, 3 * s); const J = P.jambe; const j = mn(cone(x, y, z, J[0], J[1]), cone(x, y, z, J[1], J[2]), cone(x, y, z, J[2], J[3])) - e; return smin(d, j, 4 * s); };
const bras = (x, y, z) => mn(cone(x, y, z, P.bras[0], P.bras[1]), cone(x, y, z, P.bras[1], P.bras[2]), cone(x, y, z, P.bras[2], P.bras[3]));
const peau = (x, y, z) => { x = Math.abs(x); const s = P.s; let d = tronc(x, y, z); d = smin(d, smin(bras(x, y, z), cone(x, y, z, P.pouce[0], P.pouce[1]), 1.4 * s), 5 * s); return smin(d, cone(x, y, z, [0, 138 * s, -0.8, (P.o ? 6.5 : 4.9) * s], [0, 150 * s, -0.4, (P.o ? 6 : 4.6) * s]), 4 * s); };
const pied = (x, y, z) => { x = Math.abs(x); return smax(cone(x, y, z, P.pied[0], P.pied[1]) - 0.5, -y, 1); };
function tour(y) { let t = 0, px, pz, ox, oz; const N = 96; for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, c = Math.sin(a), s = Math.cos(a); let r0 = 0, r1 = 70; for (let k = 0; k < 18; k++) { const r = (r0 + r1) / 2; tronc(Math.abs(c * r), y, s * r) < 0 ? r0 = r : r1 = r; } px = c * r0; pz = s * r0; if (i) t += hyp(px - ox, pz - oz); ox = px; oz = pz; } return t; }


// ---------- Vêtements : le corps, écarté selon l'aisance de la taille ----------
const aise = (y) => { const Y = P.Y; return y > Y.w ? E[1] + (E[0] - E[1]) * cl((y - Y.w) / (Y.b - Y.w), 0, 1) : E[2] + (E[1] - E[2]) * cl((y - Y.h) / (Y.w - Y.h), 0, 1); };
const col = (x, y, z, r) => { const s = P.s; return hyp(x, (z - 1.5 * s) * 0.9, y > 139 * s ? 0 : (139 * s - y) * 1.5) - r * s; };
// Chaque vêtement : [forme du tissu, distance à ses bords (positif = coupé)]
const jeanF = (x, y, z) => { x = Math.abs(x); const s = P.s; return tronc(x, y, z) - aise(mx(y, P.Y.h)) - (P.o ? 1.5 : 0.4) * s * cl((78 * s - y) / (30 * s), 0, 1); };
const hautF = (plus) => (x, y, z) => { x = Math.abs(x); return smin(tronc(x, y, z) - aise(y) - plus, bras(x, y, z) - plus - 0.7 * P.s, 5 * P.s); };
const jupe = (x, y, z) => { const s = P.s, t = cl((90 * s - y) / (42 * s), 0, 1.1), e = E[2] + 0.6, pli = t * t * 1.3 * s * Math.cos(Math.atan2(x, z) * 11), A = P.ah + e + t * 11 * s + pli, B = P.ah * 0.82 + P.dos * 0.7 + e + t * 10 * s + pli, zz = z + (1.4 + P.dos * 0.6) * (1 - t), q = hyp(x / A, zz / B), g = hyp(x, zz), j = q < 1e-6 ? -9 : (q - 1) * g / q * 0.9; return smax(j, y - 92 * s, 2 * s); };
const robeF = (x, y, z) => { const s = P.s, h = hautF(0.4)(x, y, z); return smin(smax(h, 80 * s - y, 1), jupe(x, y, z), 4 * s); };
const bord = (manche, bas, enc) => (x, y, z) => { x = Math.abs(x); const s = P.s, b = mn(manchon(x, y) - (mx(manche, 2) + (manche > 0 && manche < 20 ? 10 * mx(0, 1 - s) : 0)) * s, tronc(x, y, z) - bras(x, y, z)); return mx(manche > 0 ? b : mx(b, mn(x - P.K.sh - manche * s, y - 121 * s)), bas * P.s - y, -col(x, y, z, enc)); };
const culF = (plus) => (x, y, z) => tronc(Math.abs(x), y, z) - aise(y) - plus;
const VET = { short: [culF(0.5), (x, y) => mx(y - 99 * P.s, 62 * P.s - y)],  jean: [jeanF, (x, y) => mx(y - 103 * P.s, 7.5 * P.s - y)], tshirt: [hautF(0.4), bord(9, 98, 7.6)], pull: [hautF(1), bord(46, 92, 7)], robe: [robeF, bord(7, 48, 8.8)], base: [hautF(0.2), bord(-1.6, 66, 9)], tshirtH: [hautF(0.9), bord(15, 90, 7.9)], boxer: [culF(0.5), (x, y) => mx(y - 99 * P.s, 64 * P.s - y)] };


// ---------- Maillage : on enveloppe la forme d'une surface lisse ----------
function maille(f, bx, pas, teinte, coupe) {
  const [x0, x1, y0, y1, z0, z1] = bx, nx = Math.ceil((x1 - x0) / pas) + 1, ny = Math.ceil((y1 - y0) / pas) + 1, nz = Math.ceil((z1 - z0) / pas) + 1, v = new Float32Array(nx * ny * nz), sx = 1, sy = nx, sz = nx * ny;
  for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) { const y = y0 + j * pas, z = z0 + k * pas; for (let h = 0; h < nx;) { const d = f(x0 + h * pas, y, z); let saut = d > pas * 4 ? mn(nx - h, Math.floor((d * 0.55) / pas)) : 1; saut = mx(1, saut); while (saut--) { v[i++] = d; h++; } } }
  const pos = [], idx = [], id = new Int32Array(v.length).fill(-1), co = [0, sx, sy, sx + sy, sz, sz + sx, sz + sy, sz + sx + sy];
  const ar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let h = 0; h < nx - 1; h++) { const c = h + j * sy + k * sz; let m = 0; for (let q = 0; q < 8; q++) if (v[c + co[q]] < 0) m |= 1 << q; if (!m || m === 255) continue;
    let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b] of ar) { if ((m >> a & 1) === (m >> b & 1)) continue; const A = v[c + co[a]], B = v[c + co[b]], t = A / (A - B); X += (a & 1) + ((b & 1) - (a & 1)) * t; Y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    id[c] = pos.length / 3; pos.push(x0 + (h + X / n) * pas, y0 + (j + Y / n) * pas, z0 + (k + Z / n) * pas); }
  const quad = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; inv ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let h = 1; h < nx - 1; h++) { const c = h + j * sy + k * sz, n = v[c] < 0;
    if (n !== v[c + sx] < 0) quad(id[c - sy - sz], id[c - sz], id[c], id[c - sy], !n);
    if (n !== v[c + sy] < 0) quad(id[c - sx - sz], id[c - sx], id[c], id[c - sz], !n);
    if (n !== v[c + sz] < 0) quad(id[c - sx - sy], id[c - sy], id[c], id[c - sx], !n); }
  const N = new Float32Array(pos.length), Cc = teinte && new Float32Array(pos.length), e = pas * 0.35;
  for (let i = 0; i < pos.length; i += 3) { let x = pos[i], y = pos[i + 1], z = pos[i + 2]; for (let r = 0; r < 2; r++) { const d = f(x, y, z); const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = hyp(gx, gy, gz) || 1; if (!r) { const t = cl(d, -pas * 0.5, pas * 0.5) * 0.9; x -= gx / l * t; y -= gy / l * t; z -= gz / l * t; } else { N[i] = gx / l; N[i + 1] = gy / l; N[i + 2] = gz / l; } } pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; if (Cc) { const q = teinte(x, y, z); Cc[i] = q.r; Cc[i + 1] = q.g; Cc[i + 2] = q.b; } }
  const g = new T.BufferGeometry(); if (coupe) { const q = new Float32Array(pos.length / 3); for (let i = 0; i < q.length; i++) q[i] = coupe(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); g.setAttribute('coupe', new T.BufferAttribute(q, 1)); } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); if (Cc) g.setAttribute('color', new T.BufferAttribute(Cc, 3)); g.setIndex(idx); return g;
}


// ---------- Scène ----------
const toile = document.createElement('canvas');
const R = new T.WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
const dpr = () => mn(2, window.devicePixelRatio || 1);
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 10, 1600), G = new T.Group(); sc.add(G);
sc.add(new T.HemisphereLight('#ffffff', '#8a78c8', 1.9));
const L = new T.DirectionalLight('#fff3dc', 2.1); L.position.set(110, 260, 210); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -110, right: 110, top: 120, bottom: -110, near: 50, far: 650 }); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.9; L.target.position.set(0, 80, 0); sc.add(L, L.target);
const L2 = new T.DirectionalLight('#ff9ecb', 1.3); L2.position.set(-180, 140, -160); sc.add(L2);
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.72, ...o });
const piste = document.createElement('canvas'); piste.width = 2048; piste.height = 64; { const x = piste.getContext('2d'); x.fillStyle = '#ffd42e'; x.fillRect(0, 0, 2048, 64); x.fillStyle = '#1d1a16'; for (let i = 0; i < 96; i++) x.fillRect(i * 2048 / 96, 0, i % 4 ? 2 : 4, i % 4 ? 26 : 46); }
const tx = new T.CanvasTexture(piste); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
const socle = new T.Mesh(new T.CylinderGeometry(62, 62, 7, 96), [mat('#ffffff', { map: tx }), mat('#ffd42e'), mat('#ffd42e')]); socle.position.y = -3.6; socle.receiveShadow = true; G.add(socle);
const ombre = new T.Mesh(new T.CircleGeometry(150, 48), new T.ShadowMaterial({ opacity: 0.2 })); ombre.rotation.x = -Math.PI / 2; ombre.position.y = -0.1; ombre.receiveShadow = true; sc.add(ombre);
const M = {}; const pose = (n, g, m) => { if (M[n]) { M[n].geometry.dispose(); G.remove(M[n]); } M[n] = null; if (!g) return; const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); M[n] = o; };
const cache = {}; const mt = (n, c, o) => { const k = cache[n] ??= mat('#fff', o); k.color.set(c); return k; };
const visage = new T.Group(); G.add(visage); let yeux = [];
function tete() {
  visage.traverse((o) => o.geometry?.dispose()); visage.clear(); yeux = [];
  const { K, R: r, hy } = P, q = S.qui, co = K.coif, pk = mt('peau', K.peau), noir = mt('noir', '#1d1a16', { roughness: 0.25 }), ck = mt('chev', K.chev, { roughness: 0.6 });
  const a = (g, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; visage.add(o); return o; };
  visage.position.y = hy;
  const H = q === 'homme', pave = (x, y, z, a, b, c, e) => { const X = Math.abs(x) - a, Y = Math.abs(y) - b, Z = Math.abs(z) - c; return hyp(mx(X, 0), mx(Y, 0), mx(Z, 0)) + mn(0, mx(X, Y, Z)) - e; };
  const fT = (x, y, z) => { if (H) { let d = ell(x, y - r * 0.04, z, r * 0.95, r * 1.08, r * 0.95); d = smin(d, pave(x, y + r * 0.58, z - r * 0.1, r * 0.4, r * 0.2, r * 0.4, r * 0.36), r * 0.22); d = smin(d, ell(x, y + r * 0.14, z - r * 0.95, r * 0.12, r * 0.17, r * 0.13), r * 0.14); return smin(d, ell(Math.abs(x) - r * 0.96, y + r * 0.08, z + r * 0.04, r * 0.12, r * 0.22, r * 0.17), r * 0.08); } let d = ell(x, y, z, r, r * 1.05, r * 0.95); d = smin(d, ell(x, y + r * 0.45, z - r * 0.12, r * 0.78, r * 0.66, r * 0.8), r * 0.3); d = smin(d, hyp(x, (y + r * 0.16) * 1.1, z - r * 0.97) - r * 0.085, r * 0.16); return smin(d, ell(Math.abs(x) - r * 0.98, y + r * 0.08, z + r * 0.04, r * 0.11, r * 0.21, r * 0.16), r * 0.08); };
  const zf = (x, y) => { let z = r * 1.4; for (let i = 0; i < 40; i++) z -= fT(x, y, z) * 0.8; return z; };
  const tm = a(maille(fT, [-r * 1.25, r * 1.25, -r * 1.3, r * 1.2, -r * 1.1, r * 1.25], r / 13), pk, 0, 0, 0); tm.receiveShadow = true;
  const fC = (x, y, z) => {
    if (co === 'courts') { let d = ell(x, y - r * 0.1, z + r * 0.06, r * (H ? 1.03 : 1.08), r * (H ? 1.14 : 1.12), r * (H ? 1.03 : 1.06)); d = smax(d, -(y + r * (q === 'bebe' ? -0.05 : 0.22) + mx(0, -z) * 0.35), r * 0.1); d = smax(d, -ell(x, y + r * 0.6, z - r * 0.92, r * (H ? 0.98 : 1), r * (q === 'bebe' ? 1.3 : 1.16), r * 0.98), r * 0.07); return q === 'bebe' ? smin(d, ell(x + r * 0.05, y - r * 1.08, z - r * 0.35, r * 0.3, r * 0.2, r * 0.3), r * 0.2) : smin(d, ell(x + r * 0.1, y - r * 0.98, z - r * 0.38, r * 0.72, r * 0.3, r * 0.56), r * 0.22); }
    const c = ell(x, y - r * 0.05, z + r * 0.05, r * 1.13, r * (H ? 1.2 : 1.17), r * 1.1), v = ell(x - r * 0.12, y + r * 0.5, z - r * 0.95, r * 0.84, r * 1, r * 0.86);
    let d = c;
    if (co === 'longs') { const l = ell(x, y + r * 0.95, z + r * 0.42, r * 1.06, r * 1.35, r * 0.62); d = smin(c, l, r * 0.4); d = smax(d, -(y + r * 2.02), r * 0.3); } else d = smax(d, -(y + r * 0.5 + mx(0, -z) * 0.15), r * 0.12);
    d = smax(d, -v, r * 0.09);
    if (co === 'couettes') { const X = Math.abs(x); d = mn(d, ell(X - r * 1.28, y - r * 0.32, z + r * 0.2, r * 0.42, r * 0.44, r * 0.42)); }
    return d; };
  a(maille(fC, [-r * 1.8, r * 1.8, -r * 2.3, r * 1.4, -r * 1.35, r * 1.35], r / 12), ck, 0, 0, 0).receiveShadow = true;
  if (co === 'couettes') for (const g of [-1, 1]) a(new T.TorusGeometry(r * 0.16, r * 0.06, 10, 20), mt('noeud', '#ff5c9a'), g * r * 1.0, r * 0.3, -r * 0.16).rotation.y = Math.PI / 2;
  const sp = new T.SphereGeometry(1, 28, 20), blanc = mt('blanc', '#ffffff', { roughness: 0.3 });
  for (const g of [-1, 1]) { const o = new T.Group(); o.position.set(g * r * 0.36, -r * 0.04, zf(r * 0.36, -r * 0.04) - r * 0.005); o.rotation.y = g * 0.36; const e = new T.Mesh(sp, noir); e.scale.set(r * (H ? 0.1 : 0.115), r * (H ? 0.145 : 0.18), r * 0.06); const l = new T.Mesh(sp, blanc); l.scale.setScalar(r * 0.042); l.position.set(-r * 0.03, r * 0.075, r * 0.05); o.add(e, l); visage.add(o); yeux.push(o);
    const s = a(new T.CapsuleGeometry(r * (H ? 0.05 : 0.03), r * (H ? 0.25 : 0.2), 4, 10), ck, g * r * 0.38, r * 0.27, zf(r * 0.38, r * 0.27) + r * 0.012); s.rotation.set(0, g * 0.4, Math.PI / 2 - g * (H ? 0.04 : 0.14));
    if (H) continue; const j = a(sp, mt('joue', '#ee8f7c'), g * r * 0.55, -r * 0.36, zf(r * 0.55, -r * 0.36), r * 0.13, r * 0.085, r * 0.03); j.rotation.y = g * 0.7; j.castShadow = false; }
  const cb = new T.CatmullRomCurve3([-1, -0.5, 0, 0.5, 1].map((t) => new T.Vector3(t * r * 0.24, -r * (H ? 0.6 : 0.55) + t * t * r * (H ? 0.08 : 0.12), zf(t * r * 0.24, -r * (H ? 0.6 : 0.55) + t * t * r * (H ? 0.08 : 0.12)) + r * 0.006))); a(new T.TubeGeometry(cb, 20, r * 0.03, 8), mt('bouche', '#7a2a33'), 0, 0, 0);
}
const net = (m, ourlet) => { m.onBeforeCompile = (h) => { h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute float coupe; varying float vCoupe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoupe = coupe;'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCoupe;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCoupe > 0.0) discard;'); if (ourlet) h.fragmentShader = h.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - 0.13 * smoothstep(-1.5, -1.3, vCoupe);'); }; return m; };
const ombreNet = net(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }));
const cR = new T.Color('#ff3d8b'), cB = new T.Color('#69bdff');

function tissu(base) { const b = new T.Color(base), Y = P.Y, yy = [Y.b, Y.w, Y.h], larg = [8, 7.5, 9]; return (x, y, z) => { const c = b.clone(); for (let i = 0; i < 3; i++) { if (!coul[i]) continue; if (Math.abs(x) > [P.ab * 1.2, P.aw * 1.28, P.ah * 1.25][i]) continue; const k = Math.exp(-(((y - yy[i]) / (larg[i] * P.s)) ** 2)); c.lerp(coul[i] < 0 ? cR : cB, k * mn(0.95, 0.35 + Math.abs(coul[i]) * 0.5)); } return c; }; }
const tis = (n) => { if (!cache[n]) net(mt(n, '#ffffff', { vertexColors: true, roughness: 0.85, side: T.DoubleSide, shadowSide: T.DoubleSide }), true); return cache[n]; };
const ZONES = { jean: [1, 2], robe: [0, 1, 2], pull: [0], base: [] };

function construire(rapide) {
  corps(); const s = P.s, K = P.K, pas = (rapide ? 2.5 : 1.45) * mx(0.42, s), ec = S.ec, z = ZONES[S.tenue], ado = S.qui === 'femme' || S.qui === 'homme';
  E = [0, 1, 2].map((i) => cl((ec?.[i] ?? 2) / (2 * Math.PI) * 1.7, 0, 5) * (ado ? 1 : mx(0.4, s)) + 0.55 * mx(0.6, s));
  coul = [0, 1, 2].map((i) => { const d = ec?.[i]; return d == null || !z.includes(i) ? 0 : d < -1 ? -cl(-d / 5, 0.3, 1.2) : d > 5 ? cl((d - 3) / 6, 0.3, 1.2) : 0; });
  const xb = P.main + 9 * s, zp = P.ah * 0.8 + 9 * s + P.dos * 2, xt = mx(P.ah, P.ab) + 14 * s, zt = mx(zp, P.ab * 0.8 + 8 * s);
  pose('corps', maille(peau, [-xb, xb, 5 * s, 152 * s, -zt, zt], pas), mt('peau', K.peau));
  const semelle = S.tenue === 'jean' ? '#ffffff' : S.qui === 'homme' ? '#4a3226' : '#c2185b';
  pose('pieds', maille(pied, [-P.pied[1][0] - 6 * s, P.pied[1][0] + 6 * s, -1.5, 9 * s, -7 * s, 17 * s], pas * 0.7, (x, y) => new T.Color(y < 1.5 * s ? '#ffffff' : semelle)), mt('pieds', '#ffffff', { vertexColors: true }));
  const habit = (n, v, bx, c) => { const [f, b] = VET[v], g = pas * 1.6; pose(n, maille((x, y, zz) => mx(f(x, y, zz), b(x, y, zz) - g), bx, pas, c, b), tis(n)); M[n].customDepthMaterial = ombreNet; };
  const xj = P.jambe[3][0] + 9 * s, c0 = coul, petit = !ado && S.tenue === 'base';
  if (S.tenue === 'jean' || S.tenue === 'pull') habit('bas', 'jean', [-mx(xj, xt), mx(xj, xt), 2 * s, 109 * s, -zt - 3, zt + 3], tissu(S.tenue === 'jean' ? S.bas : '#3a3f55'));
  else if (petit) habit('bas', 'short', [-mx(xj, xt), mx(xj, xt), 56 * s, 104 * s, -zt - 3, zt + 3], tissu('#3a3f55')); else pose('bas', null);
  const v = S.tenue === 'jean' ? (P.o ? 'tshirtH' : 'tshirt') : S.tenue === 'base' ? (P.o ? 'boxer' : petit ? 'tshirt' : 'base') : S.tenue;
  const y0 = { jean: P.o ? 85 : 93, pull: 82, robe: 43, base: petit ? 93 : 59 }[S.tenue] * s, xx = mx(P.main + 8 * s, P.ah + 22 * s), zz = S.tenue === 'robe' ? zt + 15 * s : zt + 4;
  if (S.tenue === 'jean') coul = [0, 0, 0];
  habit('haut', v, [-xx, xx, y0, 149 * s, -zz, zz], tissu(S.tenue === 'base' && !petit ? '#1d1a16' : S.haut)); coul = c0;
  tete(); ruban();
}

// ---------- Mètre ruban sur la zone à mesurer ----------
const rose = mat('#ff3d8b', { roughness: 0.5 }), jaune = mat('#ffd42e', { roughness: 0.5 });
const HAUTEUR = { b: 124, d: 116.5, w: 106, h: 88 };
function ruban() {
  if (M.ruban) { M.ruban.geometry.dispose(); G.remove(M.ruban); M.ruban = null; }
  const k = S.zone, s = P.s; if (!k) return;
  const pose1 = (g, m) => { const o = new T.Mesh(g, m); G.add(o); M.ruban = o; };
  const bande = (pts, ferme, l) => { const n = pts.length, v = [], ix = []; pts.forEach(([x, y, z]) => v.push(x, y - l, z, x, y + l, z)); for (let i = 0; i < (ferme ? n : n - 1); i++) { const a = i * 2, b = ((i + 1) % n) * 2; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  rose.side = jaune.side = T.DoubleSide;
  if (HAUTEUR[k]) { const y = HAUTEUR[k] * s, p = []; for (let i = 0; i < 96; i++) { const a = i / 96 * 2 * Math.PI, c = Math.sin(a), d = Math.cos(a); let r0 = 0, r1 = 80; for (let j = 0; j < 16; j++) { const r = (r0 + r1) / 2; tronc(Math.abs(c * r), y, d * r) < 0 ? r0 = r : r1 = r; } const r = r0 + 1.3 + (S.tenue === 'base' ? 0.6 : 2); p.push([c * r, y, d * r]); } pose1(bande(p, true, 1.5 * s), rose); }
  if (k === 'tete') { const r = P.R, p = []; for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * Math.PI; p.push([Math.sin(a) * r * 1.17, P.hy + r * 0.42, Math.cos(a) * r * 1.13]); } pose1(bande(p, true, 1.3 * mx(0.6, s)), rose); }
  if (k === 'pied') { const g = new T.BoxGeometry(2.4 * s, 0.8, 19 * s); g.rotateY(0.17); g.translate(P.pied[0][0] + 6.6 * s, 0.4, 4.6 * s); pose1(g, rose); }
  if (k === 'st') { const H = P.hy + P.R * 1.12, g = new T.BoxGeometry(4 * s, H, 0.8); g.translate(-P.main - 10 * s, H / 2, 0); pose1(g, rose); }
  if (M.ruban) M.ruban.castShadow = false;
}

// ---------- Personne : du profil enregistré au corps ----------
const STAT = [[45, 32, 32, 32], [50, 34, 34, 34], [60, 41, 41, 42], [74, 47, 46, 48], [86, 50, 48, 53], [104, 54, 52, 57], [116, 58, 55, 62], [128, 64, 57, 69], [140, 69, 61, 76], [152, 77, 65, 83], [164, 85, 69, 91], [185, 94, 78, 98]];
const parStature = (st) => { let i = 0; while (i < STAT.length - 2 && st > STAT[i + 1][0]) i++; const [a, b] = [STAT[i], STAT[i + 1]], u = cl((st - a[0]) / (b[0] - a[0]), 0, 1.2); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * u); };
function profil(p, o) {
  const q = p.type === 'femme' || p.type === 'homme' ? p.type : p.type === 'bebe' ? 'bebe' : 'enfant', m = p.m || {};
  const st = cl(m.st || { femme: 168, homme: 181, enfant: 122, bebe: 76 }[q], 45, 205);
  const t = q === 'femme' ? 12.2 : q === 'homme' ? 11.7 : q === 'enfant' ? cl(10.4 + (st - 85) / 80 * 1.5, 9.6, 12.1) : cl(8 + (st - 50) / 40 * 2.2, 7.6, 10.4);
  const H = (st - 2.11 * t) / 145.5, d = q === 'femme' ? [90, 72, 98] : q === 'homme' ? [104, 86, 98] : parStature(st);
  const sh = q === 'femme' ? 16.6 * H : q === 'homme' ? 21.1 * H : 15.9 * H;
  S.qui = q; S.K = { H, sh, tete: t, peau: p.peau, chev: p.chev, coif: p.coif || (q === 'femme' ? 'longs' : p.type === 'fille' ? 'couettes' : 'courts') };
  S.m = [cl(m.b || d[0], 30, 175), cl(m.w || d[1], 30, 165), cl(m.h || d[2], 30, 185)];
  S.fesses = p.fesses ?? 1; S.tenue = o.tenue || 'jean'; S.haut = o.haut || p.haut || '#2fa58d'; S.bas = o.bas || '#3f78bd'; S.ec = o.ec || null; S.zone = o.zone || null; S.illu = !!o.illu;
}

// ---------- Cadrage et mouvement ----------
let ang = -0.4, vit = 0, but = null, prise = null, vue = 'plein', actif = false;
function cadre(w, h) {
  cam.aspect = w / h; const tan = Math.tan(cam.fov * Math.PI / 360), s = P.s, H = P.hy + P.R * 1.25; let cy = H / 2, ht = H * 1.1, lg = 0, plonge = 0;
  if (vue === 'scene') { cy = H * 0.49; ht = H + 26; lg = mx(134 * mx(0.75, s), 2 * (P.main + 8 * s)); plonge = 0.1; }
  else if (vue === 'plein') { cy = H * 0.5; ht = H * 1.08; lg = 2 * (P.main + 8 * s); plonge = 0.04; }
  else if (vue === 'buste') { cy = P.hy - P.R * 0.42; ht = P.R * 4; }
  else if (vue === 'profil') { cy = 82 * s; ht = 112 * s; }
  else if (vue === 'tete') { cy = P.hy; ht = P.R * 3.6; }
  else if (vue === 'pied') { cy = 9 * s; ht = 46 * s; lg = 56 * s; plonge = 0.35; }
  else if (vue === 'tronc') { cy = { b: 118, d: 114, w: 106, h: 94 }[S.zone] * s; ht = 92 * s; }
  socle.visible = vue === 'scene'; ombre.visible = vue === 'plein' || vue === 'pied';
  const D = mx(ht / 2 / tan, lg / 2 / tan / cam.aspect) + 12 * s; cam.position.set(0, cy + D * plonge, D); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
}
let tw = 0, th = 0;
function taille(force) { const w = toile.clientWidth, h = toile.clientHeight; if (!w || !h || !P || (!force && w === tw && h === th)) return; tw = w; th = h; R.setPixelRatio(dpr()); R.setSize(w, h, false); cadre(w, h); }
new ResizeObserver(() => taille()).observe(toile);
toile.addEventListener('pointerdown', (e) => { if (vue === 'profil' || vue === 'buste') return; prise = { x: e.clientX, a: ang, t: performance.now() }; but = null; vit = 0; toile.setPointerCapture(e.pointerId); });
toile.addEventListener('pointermove', (e) => { if (!prise) return; const n = prise.a + (e.clientX - prise.x) * 0.011, t = performance.now(); vit = (n - ang) / mx(8, t - prise.t) * 16; prise.t = t; ang = n; });
for (const n of ['pointerup', 'pointercancel']) toile.addEventListener(n, () => { prise = null; });
let clin = 2500;
function boucle(t) {
  requestAnimationFrame(boucle); if (document.hidden || !actif || !toile.isConnected || !toile.clientWidth) return;
  if (but) { const u = cl((t - but.t) / 1300, 0, 1), k = u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2; ang = but.a + (but.b - but.a) * k; if (u === 1) { ang = but.a; but = null; } }
  else if (!prise) { ang += doux.matches ? 0 : vit; vit *= 0.94; if (Math.abs(vit) < 0.0004) vit = 0; }
  G.rotation.y = ang;
  if (!doux.matches) { const q = Math.sin(t / 900); G.scale.set(1, 1 + q * 0.0022, 1); visage.rotation.z = Math.sin(t / 1700) * 0.022; visage.rotation.y = Math.sin(t / 2300) * 0.05; const c = t - clin; if (c > 160) clin = t + 2200 + Math.random() * 2600; for (const o of yeux) o.scale.y = c > 0 && c < 150 ? 0.12 : 1; }
  R.render(sc, cam);
}
requestAnimationFrame(boucle);

let dernier = null;
// Affiche une personne sur la toile. options : { tenue, haut, bas, ec, zone, vue, angle, rapide }
function montre(p, o = {}) { dernier = [p, o]; profil(p, o); const v = o.vue || 'plein', change = v !== vue; vue = v; construire(o.rapide); if (o.angle != null) { ang = o.angle; vit = 0; but = null; } actif = true; taille(true); if (change) taille(true); }
// Portrait immobile, rendu en image. La toile reprend ensuite son personnage.
function photo(p, o, w, h) {
  const garde = dernier, a0 = ang, v0 = vue; profil(p, o); vue = o.vue || 'buste'; construire(true);
  R.setPixelRatio(2); R.setSize(w, h, false); cadre(w, h); G.rotation.y = o.angle ?? -0.35; G.scale.set(1, 1, 1); visage.rotation.set(0, 0, 0); for (const y of yeux) y.scale.y = 1;
  R.render(sc, cam); const u = toile.toDataURL('image/png'); vue = v0; ang = a0; tw = 0;
  if (garde && toile.isConnected) montre(garde[0], { ...garde[1], angle: a0 }); return u;
}
const tourne = () => { if (doux.matches) ang += Math.PI / 4; else but = { a: ang, b: ang + Math.PI * 2, t: performance.now() }; };
return { toile, montre, photo, tourne, angle: (a) => { ang = a; vit = 0; but = null; }, pause: () => { actif = false; }, tour: (k) => tour(P.Y[k]), parStature };
}
