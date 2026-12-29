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
  const main3 = !S.illu;
  let a = S.illu ? 0 : S.zone ? 46 : main3 ? 67 : 68; const e = S.illu ? 0 : 1;
  while (e && a > 20 && (pt(a, 55)[0] - 3.4 * s < ah + 6 * s || pt(a, 25)[0] - 4 * s < mx(aw, ab * 0.92) + 3.5 * s)) a -= 2;
  const p = (l, z, r) => [...(S.illu ? [K.sh + l * s, 136.5 * s] : pt(a, l)), z, r * s], A = a * Math.PI / 180, B = S.illu ? 0 : mn(88, a + 13) * Math.PI / 180;
  const g = S.qui === 'bebe' ? 1.45 : 1, R0 = { bras: [[K.sh - 1.5 * mn(1, s * 1.4), 136.5 * s, -0.4, (o ? 6.2 : 4.5) * s], p(25, -0.6, o ? 4.6 : 3.4), p(47, 0.6 * s, o ? 3 : 2.3), main3 ? p(48, 0.6 * s, o ? 2.9 : 2.2) : p(55, 1.2 * s, o ? 3.8 : 3.1)], pouce: main3 ? [p(46, 0.6 * s, 1), p(47, 0.6 * s, 1)] : [p(50, 2.4 * s, 1.5), p(54, 5.2 * s, 1.35)], poignet: p(46, 0.6 * s, 1), main: p(55, 0, 0)[0], long: [Math.cos(A), -Math.sin(A), Math.cos(B), -Math.sin(B)] };
  R0.bras.forEach((q) => { q[3] *= g; }); return R0;
}
// Distance parcourue le long du bras depuis l'épaule, et proximité du bras plutôt que du buste.
const manchon = (x, y) => { const s = P.s, L = P.long, px = x - P.K.sh, py = y - 136.5 * s, u = px * L[0] + py * L[1]; if (u < 25 * s) return u; const [ex, ey] = P.bras[1]; return 25 * s + mx(0, (x - ex) * L[2] + (y - ey) * L[3]); };
function corps() {
  const K = S.K, [B, W, Hc] = S.m, s = K.H, f = S.qui === 'femme', o = S.qui === 'homme', fe = f || o ? S.fesses : 0.6;
  const C = [B, W, Hc];
  const batir = () => { const a = (c, r) => c / (2 * Math.PI * Math.sqrt((1 + r * r) / 2));
    const rb = f ? 0.78 : o ? 0.62 : 0.67, rw = o ? 0.72 : 0.76, rh = o ? 0.9 : 0.8, ab = a(C[0], rb), aw = a(C[1], rw), ah = a(C[2], rh);
    const dos = ((S.illu ? [0, 1.5, 3.6] : [0, 1.1, 2.4])[fe] ?? 0.4) * (o ? 0.6 : 1);
    const torse = table([[78, ah * 0.86, ah * 0.6, -0.6], [83, ah * 0.97, ah * (rh - 0.05), -1 - dos * 0.5], [89, ah, ah * rh, -1 - dos * 0.6], [97, ah * 0.7 + aw * 0.33, ah * 0.4 + aw * 0.4, -0.7 - dos * 0.2], [106, aw, aw * rw, 0], [115, (aw + ab) * 0.5, (aw * rw + ab * rb) * 0.49, 0.2], [124, ab, ab * rb, f ? 1.5 : o ? 0.3 : 0.6], [131, mx(ab * (o ? 0.98 : 0.92), K.sh * 0.88), ab * 0.58, o ? 0 : 0.2], [137, K.sh / s, 6.8, -0.4], [141, K.sh / s * (o ? 0.6 : 0.62), o ? 6.1 : 5.6, -0.6], [144, o ? 6.3 : f ? 4.8 : 5.4, o ? 5.7 : f ? 4.5 : 5, -0.6]].map((r) => [r[0] * s, r[1] * (r[0] > 135 ? s : 1), r[2] * (r[0] > 135 ? s : 1), r[3] * s]));
    const hx = ah * 0.5, ax = hx + 10 * s, l = (t) => hx + (ax - hx) * t;
    return { K, s, f, o, ab, aw, ah, torse, dos: dos * s, C,
      jambe: [[hx, 82 * s, -0.8, ah * 0.5], [l(0.45), 47 * s, 0.4, mx(ah * (o ? 0.36 : 0.31), 4.2 * s)], [l(0.62), 35 * s, -1, mx(ah * (o ? 0.32 : 0.27), 3.8 * s)], [l(1), 8 * s, -0.6, (o ? 4.1 : 3.5) * s]],
      pied: [[ax, 3.6 * s, -1.4, 3.6 * s], [ax + 2.2 * s, 3 * s, (o ? 13 : 11) * s, (o ? 3.8 : 3.3) * s]],
      ...membre(K, s, o, ab, aw, ah),
      hy: 147.4 * s + K.tete * (f || o ? 1 : S.qui === 'bebe' ? 0.7 : 0.88), cou: mx((o ? 5.7 : f ? 4.4 : 4.9) * s, f || o ? 0 : K.tete * 0.4), R: K.tete, Y: { b: 124 * s, w: 106 * s, h: 88 * s } }; };
  P = batir();
  for (let k = 0; k < 4; k++) { const y = [P.Y.b, P.Y.w, P.Y.h], but = [B, W, Hc]; for (let i = 0; i < 3; i++) C[i] *= but[i] / tour(y[i]); P = batir(); }
}
const fesse = (x, y, z) => P.dos < 0.1 ? 99 : ell(x - P.ah * 0.44, y - 86.5 * P.s, z + P.ah * 0.42 + P.dos * 0.9, P.ah * 0.5, P.ah * 0.52, P.ah * 0.42);
const tronc = (x, y, z, e = 0) => { const s = P.s; let d = smin(colonne(P.torse, x, y, z, e), fesse(x, y, z) - e, 3 * s);
  if (P.f) d = smin(d, ell(x - P.ab * 0.45, y - 122 * s, z - P.ab * 0.42, P.ab * 0.4, P.ab * 0.42, P.ab * 0.42) - e, 5 * s);
  if (P.o) { d = smin(d, ell(x - P.ab * 0.4, y - 127 * s, z - P.ab * 0.27, P.ab * 0.44, 7.5 * s, P.ab * 0.27) - e, 7 * s); d = smin(d, cone(x, y, z, [3 * s, 144 * s, -2.5 * s, 3 * s], [P.K.sh * 0.8, 138.6 * s, -1.6 * s, 3.2 * s]) - e, 5 * s); }
  if (s > 0.55) d = smin(d, ell(x - P.jambe[1][0] - (P.jambe[2][0] - P.jambe[1][0]) * 0.8, y - 33 * s, z + 2.6 * s, P.jambe[2][3] * 0.82, 10 * s, P.jambe[2][3] * 0.9) - e, 4 * s); const J = P.jambe; const j = mn(cone(x, y, z, J[0], J[1]), cone(x, y, z, J[1], J[2]), cone(x, y, z, J[2], J[3])) - e; return smin(d, j, 4 * s); };
const bras = (x, y, z) => mn(cone(x, y, z, P.bras[0], P.bras[1]), cone(x, y, z, P.bras[1], P.bras[2]), cone(x, y, z, P.bras[2], P.bras[3]));
const peau = (x, y, z) => { x = Math.abs(x); const s = P.s; let d = tronc(x, y, z); d = smin(d, smin(bras(x, y, z), cone(x, y, z, P.pouce[0], P.pouce[1]), 1.4 * s), 5 * s); return smin(d, cone(x, y, z, [0, 138 * s, -0.8, P.cou], [0, P.f || P.o ? 153 * s : P.hy - P.R * 0.5, -0.4, P.cou * 0.94]), 4 * s); };
const pied = (x, y, z) => { x = Math.abs(x);
  { const s = P.s, [a, b] = P.pied, dx = x - a[0], sem = 1.9 * s; const c = Math.cos(0.17), n = Math.sin(0.17), u = dx * c - (z - 4.4 * s) * n, v = dx * n + (z - 4.4 * s) * c, L = (P.o ? 11.2 : 9.7) * s, l = (P.o ? 4.5 : 3.9) * s * (1 - 0.16 * cl(-v / L, -1, 1) * 1 - 0.05), q = hyp(u / l, v / L), g = hyp(u, v), plan = q < 1e-6 ? -l : (q - 1) * g / q * 0.92;
    const base = smax(plan, Math.abs(y - sem * 0.5) - sem * 0.55, 0.8 * s); let h = smax(plan + 0.35 * s, y - (4.4 - 1.5 * cl(v / L, -0.2, 1)) * s - 0.9 * s * (1 - (u / l) ** 2), 2.6 * s); h = smin(h, cone(x, y, z, [a[0], 4 * s, -1.6 * s, 3.5 * s], [a[0], 11 * s, -0.8 * s, (P.o ? 5 : 4.4) * s]), 2.5 * s); h = smax(h, y - 9.6 * s - 0.12 * (z + s), 0.7 * s); return smax(mn(base, h), -y, 0.4); } return smax(cone(x, y, z, P.pied[0], P.pied[1]) - 0.5, -y, 1); };
function tour(y) { let t = 0, px, pz, ox, oz; const N = 96; for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, c = Math.sin(a), s = Math.cos(a); let r0 = 0, r1 = 70; for (let k = 0; k < 18; k++) { const r = (r0 + r1) / 2; tronc(Math.abs(c * r), y, s * r) < 0 ? r0 = r : r1 = r; } px = c * r0; pz = s * r0; if (i) t += hyp(px - ox, pz - oz); ox = px; oz = pz; } return t; }


// ---------- Vêtements : le corps, écarté selon l'aisance de la taille ----------
const aise = (y) => { const Y = P.Y; return y > Y.w ? E[1] + (E[0] - E[1]) * cl((y - Y.w) / (Y.b - Y.w), 0, 1) : E[2] + (E[1] - E[2]) * cl((y - Y.h) / (Y.w - Y.h), 0, 1); };
const col = (x, y, z, r) => { const s = P.s; return hyp(x, (z - 1.5 * s) * 0.9, y > 139 * s ? 0 : (139 * s - y) * 1.5) - mx(r * s, P.cou + 1.2); };
// Chaque vêtement : [forme du tissu, distance à ses bords (positif = coupé)]
const bosse = (y, c, l) => Math.exp(-(((y - c) / l) ** 2));
const pliJ = (x, y, z) => { const s = P.s, Y = y / s, X = x / s, Z = z / s; return s * (0.24 * Math.sin(Y * 0.8 + 1.9 * Math.sin(Z * 0.4 + X * 0.3) + X * 0.5) * bosse(Y, 45, 6) + 0.42 * Math.sin(Y * 1.15 + 1.6 * Math.sin(Z * 0.4 + X * 0.35 + 1)) * bosse(Y, 11, 5) + 0.05 * Math.sin(Y * 0.95 - X * 0.85 + 2) * bosse(Y, 79, 6) * cl(Z / 4 + 0.4, 0, 1)); };
const pliH = (x, y, z) => { const s = P.s, Y = y / s, X = x / s, u = manchon(Math.abs(x), y) / s, b = Math.abs(x) > P.K.sh ? cl(u / 8, 0, 1) : 0; return s * ((1 - b) * (0.26 * Math.sin(X * 0.62 + 0.9 * Math.sin(Y * 0.17) + (z > 0 ? 0 : 2)) * bosse(Y, 97, 11) + 0.2 * Math.sin(Y * 0.8 + X * 0.5) * bosse(Y, 107, 7) * cl(Math.abs(X) / 8 - 0.4, 0, 1)) + b * (0.26 * Math.sin(u * 0.9 + 1.5 * Math.sin(z * 0.6)) * bosse(u, 25, 6) + 0.28 * Math.sin(u * 1.1 + 1.4 * Math.sin(z * 0.6 + 1)) * bosse(u, 42, 5))); };
const jeanF = (x, y, z) => { const pl = pliJ(x, y, z); x = Math.abs(x); const s = P.s; return pl + tronc(x, y, z) - aise(mx(y, P.Y.h)) - (P.o ? 1.5 : 0.4) * s * cl((78 * s - y) / (30 * s), 0, 1); };
const hautF = (plus) => (x, y, z) => { const pl = plus > 0.3 ? pliH(x, y, z) : 0; x = Math.abs(x); return pl + smin(tronc(x, y, z) - aise(y) - plus, bras(x, y, z) - plus - 0.7 * P.s, 5 * P.s); };
const jupe = (x, y, z) => { const s = P.s, t = cl((90 * s - y) / (42 * s), 0, 1.1), e = E[2] + 0.6, pli = t * t * 1.3 * s * Math.cos(Math.atan2(x, z) * 11), A = P.ah + e + t * 11 * s + pli, B = P.ah * 0.82 + P.dos * 0.7 + e + t * 10 * s + pli, zz = z + (1.4 + P.dos * 0.6) * (1 - t), q = hyp(x / A, zz / B), g = hyp(x, zz), j = q < 1e-6 ? -9 : (q - 1) * g / q * 0.9; return smax(j, y - 92 * s, 2 * s); };
const robeF = (x, y, z) => { const s = P.s, h = hautF(0.4)(x, y, z); return smin(smax(h, 80 * s - y, 1), jupe(x, y, z), 4 * s); };
const bord = (manche, bas, enc) => (x, y, z) => { x = Math.abs(x); const s = P.s, b = mn(manchon(x, y) - (mx(manche, 2) + (manche > 0 && manche < 20 ? 10 * mx(0, 1 - s) : 0)) * s, tronc(x, y, z) - bras(x, y, z)); return mx(manche > 0 ? b : mx(mn(b, mx(y - 117 * s, x - P.K.sh - 3 * s)), mn(x - P.K.sh - manche * s, y - 121 * s)), bas * P.s - y, -col(x, y, z, enc)); };
const culF = (plus) => (x, y, z) => tronc(Math.abs(x), y, z) - aise(y) - plus;
const VET = { short: [culF(0.5), (x, y) => mx(y - 99 * P.s, 62 * P.s - y)],  jean: [jeanF, (x, y) => mx(y - 103 * P.s, 7.5 * P.s - y)], tshirt: [hautF(0.4), bord(9, 98, 7.6)], pull: [hautF(1), bord(46, 92, 6.6)], robe: [robeF, bord(7, 48, 8.8)], base: [hautF(0.2), bord(-1.6, 66, 9)], tshirtH: [hautF(0.9), bord(15, 90, 7.1)], boxer: [culF(0.5), (x, y) => mx(y - 99 * P.s, 64 * P.s - y)] };


// ---------- Maillage : on enveloppe la forme d'une surface lisse ----------
// Occlusion : un creux (aisselle, entrejambe, sous le menton) reçoit moins de lumière.
let creux = null;
const occl = (x, y, z) => { const d = peau(x, y, z); return mn(d, ell(x, y - P.hy + P.R * 0.1, z - P.R * 0.05, P.R * 0.7, P.R * 1.02, P.R * 0.85)); };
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
  const N = new Float32Array(pos.length), Cc = (teinte || creux) && new Float32Array(pos.length), e = pas * 0.35;
  for (let i = 0; i < pos.length; i += 3) { let x = pos[i], y = pos[i + 1], z = pos[i + 2]; for (let r = 0; r < 2; r++) { const d = f(x, y, z); const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = hyp(gx, gy, gz) || 1; if (!r) { const t = cl(d, -pas * 0.5, pas * 0.5) * 0.9; x -= gx / l * t; y -= gy / l * t; z -= gz / l * t; } else { N[i] = gx / l; N[i + 1] = gy / l; N[i + 2] = gz / l; } } pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; if (Cc) { const q = teinte ? teinte(x, y, z) : { r: 1, g: 1, b: 1 }; let o = 1; if (creux) { const d0 = creux(x, y, z); let t = 0; for (const [h, w] of [[2.5, 0.45], [8, 0.55]]) t += w * cl((h - creux(x + N[i] * h, y + N[i + 1] * h, z + N[i + 2] * h) + d0) / h, 0, 1); o = 1 - 0.62 * cl(t * 1.15, 0, 1); } Cc[i] = q.r * o; Cc[i + 1] = q.g * mn(1, o * 0.985 + 0.005); Cc[i + 2] = q.b * o; } }
  const g = new T.BufferGeometry(); if (coupe) { const q = new Float32Array(pos.length / 3); for (let i = 0; i < q.length; i++) q[i] = coupe(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); g.setAttribute('coupe', new T.BufferAttribute(q, 1)); } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); if (Cc) g.setAttribute('color', new T.BufferAttribute(Cc, 3)); g.setIndex(idx); return g;
}


// ---------- Scène ----------
const toile = document.createElement('canvas');
const R = new T.WebGLRenderer({ canvas: toile, antialias: true, alpha: true });
const dpr = () => mn(2, window.devicePixelRatio || 1);
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping;
const sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 10, 1600), G = new T.Group(); sc.add(G);
sc.add(new T.HemisphereLight('#ffffff', '#a58d98', 0.7));
{ const st = new T.Scene(), boite = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
  st.background = new T.Color('#8d8791'); boite('#fff6ea', 7, 5, 5, 6, 6, 5); boite('#e9f0ff', 3.5, -8, 2, 2, 4, 8); boite('#ffffff', 3, 0, 9, 0, 9, 9); boite('#ffdce9', 4, -4, 3, -8, 5, 7);
  const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(st, 0.03).texture; sc.environmentIntensity = 0.4; pm.dispose(); }
const L = new T.DirectionalLight('#fff1de', 1.75); L.position.set(110, 260, 210); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -110, right: 110, top: 120, bottom: -110, near: 50, far: 650 }); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.9; L.shadow.radius = 5; L.target.position.set(0, 80, 0); sc.add(L, L.target);
const L2 = new T.DirectionalLight('#ffd9e6', 1.5); L2.position.set(-180, 140, -160); sc.add(L2);
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.72, ...o });
const piste = document.createElement('canvas'); piste.width = 2048; piste.height = 64; { const x = piste.getContext('2d'); x.fillStyle = '#ffd42e'; x.fillRect(0, 0, 2048, 64); x.fillStyle = '#1d1a16'; for (let i = 0; i < 96; i++) x.fillRect(i * 2048 / 96, 0, i % 4 ? 2 : 4, i % 4 ? 26 : 46); }
const tx = new T.CanvasTexture(piste); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
const socle = new T.Mesh(new T.CylinderGeometry(62, 62, 7, 96), [mat('#ffffff', { map: tx }), mat('#ffd42e'), mat('#ffd42e')]); socle.position.y = -3.6; socle.receiveShadow = true; G.add(socle);
const ombre = new T.Mesh(new T.CircleGeometry(150, 48), new T.ShadowMaterial({ opacity: 0.2 })); ombre.rotation.x = -Math.PI / 2; ombre.position.y = -0.1; ombre.receiveShadow = true; sc.add(ombre);
const M = {}; const pose = (n, g, m) => { if (M[n]) { M[n].geometry.dispose(); G.remove(M[n]); } M[n] = null; if (!g) return; const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); M[n] = o; };
const cache = {}; const mt = (n, c, o) => { const k = cache[n] ??= mat('#fff', o); k.color.set(c); return k; };
const veloute = (m, c, f) => { const av = m.onBeforeCompile; m.onBeforeCompile = (h, g) => { av?.call(m, h, g); h.fragmentShader = h.fragmentShader.replace('#include <opaque_fragment>', 'float cont = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0); outgoingLight += diffuseColor.rgb * vec3(' + c + ') * cont * ' + f + ';\n#include <opaque_fragment>'); }; return m; };
const pk0 = (n, c) => { if (!cache[n]) veloute(mt(n, c, { roughness: 0.52, vertexColors: true }), '1.0,0.55,0.42', '0.55'); return mt(n, '#ffffff'); };
const visage = new T.Group(); G.add(visage); let yeux = [];
const tetes = new Map(); // têtes déjà faites, gardées pour ne pas les refaire à chaque changement de taille
function tete(rapide) {
  const { K, R: r, hy } = P, H = S.qui === 'homme', B = S.qui === 'bebe', N = B || S.qui === 'enfant', co = K.coif, cp = new T.Color(K.peau), ck = new T.Color(K.chev);
  visage.position.y = hy; const cle = [S.qui, K.peau, K.chev, co, r.toFixed(2), !!rapide].join();
  const pau = mt('paupiere', cp.clone().multiply(new T.Color(0.95, 0.84, 0.8)), { roughness: 0.55 }), mS = mt('sourcil', ck.clone().multiplyScalar(0.8), { roughness: 0.8 });
  visage.clear(); let fait = tetes.get(cle); if (fait) { visage.add(fait.g); yeux = fait.yeux; return; }
  yeux = []; const gr = new T.Group(); visage.add(gr); tetes.set(cle, { g: gr, yeux });
  if (tetes.size > 8) { const [k, v] = tetes.entries().next().value; v.g.traverse((o) => o.geometry?.dispose()); tetes.delete(k); }
  const a = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; gr.add(o); return o; };
  const e = (x, y, z, X, Y, Z, A, B, C) => ell(x - X * r, y - Y * r, z - Z * r, A * r, B * r, C * r), c = (x, y, z, p, q) => cone(x, y, z, p.map((v) => v * r), q.map((v) => v * r));
  const fT = (x, y, z) => { const X = Math.abs(x);
    let d = e(x, y, z, 0, 0.2, -0.1, 0.735, 0.8, 0.87);
    d = smin(d, e(x, y, z, 0, -0.27, 0.14, H ? 0.535 : N ? 0.57 : 0.52, N ? 0.66 : 0.73, 0.64), r * 0.2);
    if (!N) d = smin(d, H ? e(X, y, z, 0.27, -0.63, 0.16, 0.2, 0.2, 0.3) : e(X, y, z, 0.22, -0.62, 0.22, 0.2, 0.2, 0.28), r * 0.3);
    d = smin(d, e(x, y, z, 0, H ? -0.9 : N ? -0.78 : -0.87, 0.5, H ? 0.21 : 0.13, 0.13, 0.16), r * 0.3);
    d = smin(d, N ? e(X, y, z, 0.35, -0.38, 0.42, 0.2, 0.2, 0.2) : e(X, y, z, 0.35, -0.23, 0.48, 0.16, 0.14, 0.17), r * 0.24);
    if (H) d = smin(d, e(X, y, z, 0.24, 0.2, 0.62, 0.24, 0.07, 0.12), r * 0.16);
    d = smax(d, -e(X, y, z, 0.29, -0.01, 0.84, 0.19, 0.12, 0.15), r * 0.13);
    d = smin(d, c(x, y, z, [0, N ? -0.04 : 0.08, N ? 0.66 : 0.7, 0.035], [0, -0.26, H ? 0.86 : N ? 0.77 : 0.82, H ? 0.06 : 0.045]), r * 0.11);
    d = smin(d, e(x, y, z, 0, -0.27, H ? 0.88 : N ? 0.8 : 0.855, H ? 0.08 : 0.062, 0.065, 0.075), r * 0.06);
    d = smin(d, e(X, y, z, H ? 0.09 : 0.07, -0.3, 0.78, 0.045, 0.045, 0.07), r * 0.05);
    d = smin(d, e(x, y - 0.012 * r * Math.cos(X / r * 26) - 1.5 * X * X / r, z, 0, -0.55, 0.675, N ? 0.155 : 0.19, H ? 0.03 : 0.04, 0.09), r * 0.045);
    d = smin(d, e(x, y - 1.35 * X * X / r, z, 0, -0.63, 0.665, N ? 0.12 : 0.155, H ? 0.042 : 0.052, 0.095), r * 0.045);
    const o = smax(e(X, y, z, 0.735, -0.06, -0.08, 0.055, 0.19, 0.12), -e(X, y, z, 0.8, -0.04, -0.05, 0.045, 0.12, 0.07), r * 0.03);
    return smin(d, o, r * 0.05); };
  const zf = (x, y) => { let z = r * 1.3; for (let i = 0; i < 50; i++) z -= fT(x, y, z) * 0.8; return z; };
  const lev = cp.clone().multiply(new T.Color(H ? 0.86 : 0.8, H ? 0.62 : 0.4, H ? 0.6 : 0.42)), jou = cp.clone().multiply(new T.Color(1, 0.72, 0.68));
  const doux1 = (d, l) => cl(1 - d / l, 0, 1);
  const teint = (x, y, z) => { const X = Math.abs(x), q = cp.clone(); q.lerp(jou, 0.42 * Math.exp(-((X / r - 0.42) ** 2 + (y / r + 0.28) ** 2) / 0.035) * (z > 0 ? 1 : 0) * (H ? 0.55 : 1)); q.lerp(jou, 0.25 * doux1(e(x, y, z, 0, -0.27, 0.87, 0.07, 0.06, 0.07), r * 0.07));
    const l = mn(e(x, y - 1.5 * X * X / r, z, 0, -0.55, 0.7, 0.2, 0.04, 0.12), e(x, y - 1.35 * X * X / r, z, 0, -0.633, 0.69, 0.165, 0.052, 0.12)); q.lerp(lev, (H ? 0.7 : N ? 0.6 : 0.95) * cl(1 - l / (r * 0.018), 0, 1) * (z > r * 0.5 ? 1 : 0)); q.multiplyScalar(1 - 0.45 * Math.exp(-(((y / r - 1.42 * (x / r) ** 2 + 0.59) / 0.012) ** 2)) * (X < r * (N ? 0.155 : 0.19) && z > r * 0.5 ? 1 : 0)); return q; };
  creux = fT; const g0 = maille(fT, [-r * 0.9, r * 0.9, -r * 1.25, r * 1.1, -r * 1.1, r * 1.1], r / (rapide ? 17 : 24), teint); creux = null;
  a(g0, pk0('peau2'));
  // yeux
  const sp = (m, R0, t0, t1) => new T.Mesh(new T.SphereGeometry(R0 * r, 32, 16, 0, Math.PI * 2, t0, t1), m), RO = H ? 0.146 : N ? 0.182 : 0.158, YE = N ? -0.05 : -0.01, ZE = zf(r * 0.29, YE * r) / r - RO * 0.7;
  const blanc = mt('blanc2', '#f4efe9', { roughness: 0.25 }), iris = mt('iris', '#5a3a22', { roughness: 0.2 }), pup = mt('pupille', '#120d0a', { roughness: 0.12 }), ecl = cache.eclat ??= new T.MeshBasicMaterial({ color: '#ffffff' }), cil = mt('cil', '#1c1310', { roughness: 0.6 });
  for (const g of [-1, 1]) { const o = new T.Group(); o.position.set(g * r * 0.29, YE * r, ZE * r); gr.add(o); o.add(sp(blanc, RO, 0, Math.PI));
    const reg = new T.Group(); reg.rotation.set(Math.PI / 2 - 0.03, 0, g * -0.04); const i1 = sp(iris, RO * 1.012, 0, 0.56), i2 = sp(pup, RO * 1.02, 0, 0.27); reg.add(i1, i2); o.add(reg);
    const ec = sp(ecl, 0.015, 0, Math.PI); ec.position.set(r * 0.03 - g * r * 0.0, r * 0.04, r * RO * 0.96); o.add(ec);
    const T0 = H ? 1.16 : N ? 0.98 : 1.1, hautP = new T.Group(); hautP.add(sp(pau, RO * 1.07, 0, T0)); const l = new T.Mesh(new T.TorusGeometry(RO * 1.075 * Math.sin(T0) * r, (H || N ? 0.007 : 0.014) * r, 6, 40), cil); l.rotation.x = Math.PI / 2; l.position.y = RO * 1.075 * Math.cos(T0) * r; hautP.add(l); hautP.rotation.z = g * 0.1; hautP.paup = true; hautP.repos = 0; hautP.rotation.x = hautP.repos; o.add(hautP); yeux.push(hautP);
    const bas = sp(pau, RO * 1.05, 2.0, Math.PI - 2.0); bas.rotation.z = g * 0.08; o.add(bas); }
  // sourcils
  const pt = (x, y, k) => [x * r, y * r, zf(x * r, y * r) + (0.022 - k * 0.55) * r, k * r], [s1, s2, s3] = H ? [pt(0.15, 0.25, 0.024), pt(0.35, 0.278, 0.024), pt(0.49, 0.22, 0.01)] : [pt(0.15, 0.25, N ? 0.016 : 0.02), pt(0.35, 0.285, N ? 0.016 : 0.018), pt(0.5, 0.215, 0.008)];
  const fS = (x, y, z) => { const X = Math.abs(x); return smin(cone(X, y, z, s1, s2), cone(X, y, z, s2, s3), 0.03 * r); };
  a(maille(fS, [-r * 0.6, r * 0.6, r * 0.1, r * 0.38, r * 0.3, r * 0.95], r / 60), mS).castShadow = false;
  // cheveux : un volume, creusé de mèches
  const meche = (x, y, z, k) => { const t = Math.atan2(x, z + 0.1 * r), b = cl(hyp(x, z + 0.1 * r) / (0.5 * r), 0, 1), Y = y / r; return r * k * b * (Math.sin(t * 19 + 2.2 * Math.sin(Y * 1.6 + t * 2)) * 0.6 + Math.sin(t * 43 + 3 * Math.sin(Y * 2.1)) * 0.4); };
  let fC, bC = [-r * 1.25, r * 1.25, -r * 2.2, r * 1.3, -r * 1.3, r * 1.1];
  if (co === 'courts' && (H || N)) fC = (x, y, z) => { let d = e(x, y, z, 0, 0.215, -0.105, 0.748, 0.83, 0.888); d = smin(d, e(x, y, z, 0.04, B ? 0.7 : N ? 0.8 : 0.86, B ? 0.1 : N ? 0.2 : 0.16, 0.52, 0.2, 0.52), r * 0.28); d = smax(d, -(y + r * (0.06 + 0.42 * cl(-z / r - 0.15, 0, 1))), r * 0.07); d = smax(d, -e(x, y, z, 0, -0.28, 0.84, 0.66, 1.0, 0.68), r * 0.06); return d + r * 0.017 * Math.sin((x * 1 + z * 0.35) / r * 34 + 2 * Math.sin(z / r * 3)) * cl(y / r - 0.35, 0, 1) + meche(x, y, z, 0.006); };
  else fC = (x, y, z) => { const ct = co === 'courts'; let d = e(x, y, z, 0, 0.23, -0.12, 0.86, 0.9, 0.97);
    if (co === 'longs') { d = smin(d, e(x, y, z, 0, -0.7, -0.36, 0.86 + 0.05 * Math.sin(y / r * 4), 1.45, 0.5), r * 0.35); d = smax(d, -(y + r * (1.78 + 0.05 * Math.sin(x / r * 9))), r * 0.22); }
    else d = smax(d, -(y + r * (ct ? 0.62 : 0.4)), r * 0.16);
    { const u = x / r - 0.16; d = smax(d, -e(x, y, z, 0.03, -0.42, 0.86, 0.63, 1.12 - 0.35 * mx(0, Math.abs(u) - 0.1), 0.72), r * 0.09); } d = smax(d, -e(x, y, z, 0, -1.15, 0.6, 0.6, 0.9, 0.75), r * 0.1);
    if (co === 'couettes') { const X = Math.abs(x); d = smin(d, e(X, y, z, 1.03, -0.2, -0.22, 0.23, 0.5, 0.24), r * 0.05); }
    return d + meche(x, y, z, 0.021) + r * 0.035 * Math.exp(-(((x / r - 0.16) / 0.035) ** 2)) * cl(y / r * 3 - 1.6, 0, 1) * cl(z / r * 3 + 1.4, 0, 1); };
  const clair = ck.clone().multiplyScalar(1.25), sombre = ck.clone().multiplyScalar(0.55);
  const tC = (x, y, z) => { const t = Math.atan2(x, z + 0.1 * r), n = 0.5 + 0.5 * Math.sin(t * 43 + 3 * Math.sin(y / r * 2.1)), n2 = 0.5 + 0.5 * Math.sin(t * 19 + 2.2 * Math.sin(y / r * 1.6 + t * 2)); return sombre.clone().lerp(clair, cl(0.25 + 0.4 * n + 0.45 * n2, 0, 1)); };
  creux = fC; if (co === 'couettes') for (const g of [-1, 1]) { const n = a(new T.TorusGeometry(r * 0.15, r * 0.055, 10, 20), mt('noeud', '#ff5c9a'), g * r * 0.95, r * 0.2, -r * 0.22); n.rotation.set(Math.PI / 2 - 0.5, g * 0.5, 0); }
  a(maille(fC, bC, r / (rapide ? 14 : 19), tC), mt('chev2', '#ffffff', { roughness: 0.58, vertexColors: true, envMapIntensity: 0.45 })); creux = null;
}
const net = (m, ourlet) => { m.onBeforeCompile = (h) => { h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute float coupe; varying float vCoupe; varying vec3 vGrain;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoupe = coupe; vGrain = position;'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCoupe; varying vec3 vGrain; float hs(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5);} float br(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCoupe > 0.0) discard;'); if (ourlet) h.fragmentShader = h.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - 0.13 * smoothstep(-1.5, -1.3, vCoupe); diffuseColor.rgb *= 0.93 + 0.09 * br(vGrain * vec3(1.6, 0.35, 1.6)) + 0.06 * br(vGrain * 0.22);'); }; return m; };
const ombreNet = net(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }));
const cR = new T.Color('#ff3d8b'), cB = new T.Color('#69bdff');

function tissu(base) { const b = new T.Color(base), Y = P.Y, yy = [Y.b, Y.w, Y.h], larg = [8, 7.5, 9]; return (x, y, z) => { const c = b.clone(); for (let i = 0; i < 3; i++) { if (!coul[i]) continue; if (Math.abs(x) > [P.ab * 1.2, P.aw * 1.28, P.ah * 1.25][i]) continue; const k = Math.exp(-(((y - yy[i]) / (larg[i] * P.s)) ** 2)); c.lerp(coul[i] < 0 ? cR : cB, k * mn(0.95, 0.35 + Math.abs(coul[i]) * 0.5)); } return c; }; }
const tis = (n) => { if (!cache[n]) net(mt(n, '#ffffff', { vertexColors: true, roughness: 0.92, side: T.DoubleSide, shadowSide: T.DoubleSide }), true), veloute(cache[n], '1.0,1.0,1.0', '0.35'); return cache[n]; };
const ZONES = { jean: [1, 2], robe: [0, 1, 2], pull: [0], base: [] };

// ---------- Mains : paume, quatre doigts à demi pliés, pouce ----------
function mains(rapide, cp) {
  pose('main1', null); pose('main2', null); if (S.illu) return;
  const s = P.s * (P.o ? 1.08 : P.f ? 0.94 : S.qui === 'bebe' ? 1.3 : 1.08), w = P.poignet, [, , c, n] = P.long, pave = (x, y, z, a, b, d, e) => { const X = Math.abs(x) - a, Y = Math.abs(y) - b, Z = Math.abs(z) - d; return hyp(mx(X, 0), mx(Y, 0), mx(Z, 0)) + mn(0, mx(X, Y, Z)) - e; };
  const doigts = [[-2.75, 5.6, 0.68], [-0.95, 7.2, 0.76], [0.9, 7.7, 0.79], [2.7, 6.9, 0.76]].map(([z, l, r], i) => { const a = 0.2 + (3 - i) * 0.07, b = a + 0.42, d = b + 0.3, p0 = [8.2, 0.1, z * 0.94, r * 1.08], p1 = [p0[0] + l * 0.46 * Math.cos(a), p0[1] + l * 0.46 * Math.sin(a), z, r], p2 = [p1[0] + l * 0.3 * Math.cos(b), p1[1] + l * 0.3 * Math.sin(b), z * 0.97, r * 0.94], p3 = [p2[0] + l * 0.2 * Math.cos(d), p2[1] + l * 0.2 * Math.sin(d), z * 0.95, r * 0.82]; return [p0, p1, p2, p3]; });
  const loc = (u, t, z) => { let d = pave(u - 4.6, t, z + (u - 4.6) * 0.02, 3.4, 0.35, 2.55 - 0.05 * mx(0, 4 - u), 0.98); d = smin(d, cone(u, t, z, [-4, 0, 0, P.o ? 2.75 : 2.35], [0.6, 0, 0, P.o ? 2.05 : 1.85]), 2.2); for (const q of doigts) { const e = mn(cone(u, t, z, q[0], q[1]), cone(u, t, z, q[1], q[2]), cone(u, t, z, q[2], q[3])); d = smin(d, e, 0.55); }
    return smin(d, mn(cone(u, t, z, [1.8, 0.5, 2.1, 1.35], [4.6, 1.3, 4.3, 1.05]), cone(u, t, z, [4.6, 1.3, 4.3, 1.02], [7, 1.75, 4.9, 0.9]), cone(u, t, z, [7, 1.75, 4.9, 0.9], [8.9, 2, 4.8, 0.74])), 1); };
  // repère : u le long de l'avant-bras, t vers le corps, z vers l'avant
  const f = (x, y, z) => { const a = x - w[0], b = y - w[1]; return loc((a * c + b * n) / s, (a * n - b * c) / s, (z - w[2]) / s) * s; };
  const B = [[-4, 17], [-3, 7]], X = [], Yy = []; for (const u of B[0]) for (const t of B[1]) { X.push(w[0] + (u * c + t * n) * s); Yy.push(w[1] + (u * n - t * c) * s); }
  const g = maille(f, [mn(...X) - 1, mx(...X) + 1, mn(...Yy) - 1, mx(...Yy) + 1, w[2] - 5.5 * s, w[2] + 7.5 * s], (rapide ? 0.75 : 0.5) * s, () => cp), m = pk0('peau2');
  pose('main1', g, m); pose('main2', g, m); M.main2.scale.x = -1;
}

function construire(rapide) {
  corps(); const s = P.s, K = P.K; let pas = (rapide ? 2.5 : 1.45) * mx(0.42, s); const ec = S.ec, z = ZONES[S.tenue], ado = S.qui === 'femme' || S.qui === 'homme';
  E = [0, 1, 2].map((i) => cl((ec?.[i] ?? 2) / (2 * Math.PI) * 1.7, 0, 5) * (ado ? 1 : mx(0.4, s)) + 0.55 * mx(0.6, s));
  coul = [0, 1, 2].map((i) => { const d = ec?.[i]; return d == null || !z.includes(i) ? 0 : d < -1 ? -cl(-d / 5, 0.3, 1.2) : d > 5 ? cl((d - 3) / 6, 0.3, 1.2) : 0; });
  const xb = P.main + 9 * s, zp = P.ah * 0.8 + 9 * s + P.dos * 2, xt = mx(P.ah, P.ab) + 14 * s, zt = mx(zp, P.ab * 0.8 + 8 * s);
  const cp = new T.Color(K.peau); creux = occl; pas *= 0.95;
  pose('corps', maille(peau, [-xb, xb, 5 * s, (ado ? 157 * s : P.hy), -zt, zt], pas, () => cp), pk0('peau2', K.peau)); mains(rapide, cp);
  const semelle = S.tenue === 'jean' ? '#ffffff' : S.qui === 'homme' ? '#4a3226' : '#c2185b';
  pose('pieds', maille(pied, [-P.pied[1][0] - 6 * s, P.pied[1][0] + 6 * s, -1.5, 14 * s, -8 * s, 18 * s], pas * 0.5, (x, y) => new T.Color(y < 1.95 * s ? '#ffffff' : S.tenue === 'jean' && !P.o ? '#e9e4da' : semelle)), mt('pieds', '#ffffff', { vertexColors: true }));
  const habit = (n, v, bx, c) => { const [f, b] = VET[v], g = pas * 1.6; pose(n, maille((x, y, zz) => mx(f(x, y, zz), b(x, y, zz) - g), bx, pas, c, b), tis(n)); M[n].customDepthMaterial = ombreNet; };
  const xj = P.jambe[3][0] + 9 * s, c0 = coul, petit = !ado && S.tenue === 'base';
  if (S.tenue === 'jean' || S.tenue === 'pull') habit('bas', 'jean', [-mx(xj, xt), mx(xj, xt), 2 * s, 109 * s, -zt - 3, zt + 3], tissu(S.tenue === 'jean' ? S.bas : '#3a3f55'));
  else if (petit) habit('bas', 'short', [-mx(xj, xt), mx(xj, xt), 56 * s, 104 * s, -zt - 3, zt + 3], tissu('#3a3f55')); else pose('bas', null);
  const v = S.tenue === 'jean' ? (P.o ? 'tshirtH' : 'tshirt') : S.tenue === 'base' ? (P.o ? 'boxer' : petit ? 'tshirt' : 'base') : S.tenue;
  const y0 = { jean: P.o ? 85 : 93, pull: 82, robe: 43, base: petit ? 93 : 59 }[S.tenue] * s, xx = mx(P.main + 8 * s, P.ah + 22 * s), zz = S.tenue === 'robe' ? zt + 15 * s : zt + 4;
  if (S.tenue === 'jean') coul = [0, 0, 0];
  habit('haut', v, [-xx, xx, y0, 149 * s, -zz, zz], tissu(S.tenue === 'base' && !petit ? '#1d1a16' : S.haut)); coul = c0;
  creux = null; tete(rapide); ruban();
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
  if (k === 'tete') { const r = P.R, p = []; for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * Math.PI; const ad = true; p.push([Math.sin(a) * r * (ad ? 0.93 : 1.17), P.hy + r * (ad ? 0.5 : 0.42), Math.cos(a) * r * (ad ? 1.06 : 1.13) - (ad ? r * 0.1 : 0)]); } pose1(bande(p, true, 1.3 * mx(0.6, s)), rose); }
  if (k === 'pied') { const g = new T.BoxGeometry(2.4 * s, 0.8, 19 * s); g.rotateY(0.17); g.translate(P.pied[0][0] + 8 * s, 0.4, 4.6 * s); pose1(g, rose); }
  if (k === 'st') { const H = P.hy + P.R * 1.12, g = new T.BoxGeometry(4 * s, H, 0.8); g.translate(-P.main - 10 * s, H / 2, 0); pose1(g, rose); }
  if (M.ruban) M.ruban.castShadow = false;
}

// ---------- Personne : du profil enregistré au corps ----------
const STAT = [[45, 32, 32, 32], [50, 34, 34, 34], [60, 41, 41, 42], [74, 47, 46, 48], [86, 50, 48, 53], [104, 54, 52, 57], [116, 58, 55, 62], [128, 64, 57, 69], [140, 69, 61, 76], [152, 77, 65, 83], [164, 85, 69, 91], [185, 94, 78, 98]];
const parStature = (st) => { let i = 0; while (i < STAT.length - 2 && st > STAT[i + 1][0]) i++; const [a, b] = [STAT[i], STAT[i + 1]], u = cl((st - a[0]) / (b[0] - a[0]), 0, 1.2); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * u); };
function profil(p, o) {
  const q = p.type === 'femme' || p.type === 'homme' ? p.type : p.type === 'bebe' ? 'bebe' : 'enfant', m = p.m || {};
  const st = cl(m.st || { femme: 168, homme: 181, enfant: 122, bebe: 76 }[q], 45, 205);
  const t = q === 'femme' ? 10.4 : q === 'homme' ? 10.8 : q === 'enfant' ? cl(9.5 + (st - 85) / 80 * 0.9, 9.2, 10.4) : cl(7.6 + (st - 50) / 40 * 1.7, 7.3, 9.4);
  const H = (st - (q === 'femme' || q === 'homme' ? 2.05 : q === 'bebe' ? 1.72 : 1.93) * t) / 147.4, d = q === 'femme' ? [90, 72, 98] : q === 'homme' ? [104, 86, 98] : parStature(st);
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
  else if (vue === 'buste') { cy = P.hy - P.R * 0.42; ht = P.R * 4.3; }
  else if (vue === 'profil') { cy = 82 * s; ht = 112 * s; }
  else if (vue === 'tete') { cy = P.hy; ht = P.R * 3.6; lg = P.R * 2.9; }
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
  if (!doux.matches) { const q = Math.sin(t / 900); G.scale.set(1, 1 + q * 0.0022, 1); visage.rotation.z = Math.sin(t / 1700) * 0.022; visage.rotation.y = Math.sin(t / 2300) * 0.05; const c = t - clin; if (c > 160) clin = t + 2200 + Math.random() * 2600; for (const o of yeux) o.paup ? o.rotation.x = o.repos + (c > 0 && c < 150 ? 0.82 * Math.sin(c / 150 * Math.PI) : 0) : o.scale.y = c > 0 && c < 150 ? 0.12 : 1; }
  R.render(sc, cam);
}
requestAnimationFrame(boucle);

let dernier = null;
// Affiche une personne sur la toile. options : { tenue, haut, bas, ec, zone, vue, angle, rapide }
function montre(p, o = {}) { dernier = [p, o]; profil(p, o); const v = o.vue || 'plein', change = v !== vue; vue = v; construire(o.rapide); if (o.angle != null) { ang = o.angle; vit = 0; but = null; } actif = true; taille(true); if (change) taille(true); }
// Portrait immobile, rendu en image. La toile reprend ensuite son personnage.
function photo(p, o, w, h) {
  const garde = dernier, a0 = ang, v0 = vue; profil(p, o); vue = o.vue || 'buste'; construire(true);
  R.setPixelRatio(2); R.setSize(w, h, false); cadre(w, h); G.rotation.y = o.angle ?? -0.35; G.scale.set(1, 1, 1); visage.rotation.set(0, 0, 0); for (const y of yeux) y.paup ? y.rotation.x = y.repos : y.scale.y = 1;
  R.render(sc, cam); const u = toile.toDataURL('image/png'); vue = v0; ang = a0; tw = 0;
  if (garde && toile.isConnected) montre(garde[0], { ...garde[1], angle: a0 }); return u;
}
const tourne = () => { if (doux.matches) ang += Math.PI / 4; else but = { a: ang, b: ang + Math.PI * 2, t: performance.now() }; };
return { toile, montre, photo, tourne, angle: (a) => { ang = a; vit = 0; but = null; }, pause: () => { actif = false; }, tour: (k) => tour(P.Y[k]), parStature };
}
