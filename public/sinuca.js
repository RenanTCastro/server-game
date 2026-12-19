// Sinuca (bola 8): lisas contra listradas, a 8 por ultimo. O mesmo arquivo roda no servidor (Node) e no navegador.
// A tacada e calculada inteira por quem comanda; cada tela repete a mesma conta a partir de S.t e ve o mesmo movimento.
export const CN = { L: 1.0, W: .5, r: .0285, passo: 1 / 240, vmax: 5.6, vez: 45, espera: 20, fim: 11, max: 10, alto: .84, boca: .072, meio: .064 };
export const ehSinuca = codigo => codigo[0] === 'S';           // salas de sinuca comecam com S
export const MESAS = [{ x: 4.5, z: -44.5, r: 48 * Math.PI / 180 }, { x: 27, z: 40.6, r: -.3217 }];
export const CACAPAS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (CN.L + .006), b * (CN.W + .006), .066]).concat([[0, -CN.W - .024, .054], [0, CN.W + .024, .054]]);
const BICOS = []; for (const a of [-1, 1]) for (const b of [-1, 1]) BICOS.push([a * (CN.L - CN.boca), b * CN.W], [a * CN.L, b * (CN.W - CN.boca)], [a * CN.meio, b * CN.W]);
export const grupo = n => n === 8 ? 2 : n < 8 ? 0 : 1;
const ehBot = id => id[0] === '~', R = Math.random, lim = (v, a, b) => Math.max(a, Math.min(b, v)), r4 = v => Math.round(v * 1e4) / 1e4, raiz = Math.sqrt;

// estado de uma tacada: p[n] = [x, z, vx, vz] ou null
export function novaTacada(b, d, v, e) { const p = b.map(q => q && [q[0], q[1], 0, 0]); if (p[0]) { p[0][2] = d[0] * v; p[0][3] = d[1] * v; } return { p, d, e, pri: -1, pot: [], n: 0, anda: true }; }
export function andaMesa(s, som) { // um passo de 1/240 s; usa so contas que dao igual em todo aparelho
  const { L, W, r, passo: dt } = CN, p = s.p; let vivo = false; s.n++;
  for (let i = 0; i < 16; i++) { const a = p[i]; if (!a) continue; const v2 = a[2] * a[2] + a[3] * a[3]; if (v2 === 0) continue;
    a[0] += a[2] * dt; a[1] += a[3] * dt; const v = raiz(v2), q = v - (.26 + v * .22) * dt; if (q <= .006) a[2] = a[3] = 0; else { a[2] *= q / v; a[3] *= q / v; vivo = true; }
    let caiu = false; for (const c of CACAPAS) { const x = a[0] - c[0], z = a[1] - c[1]; if (x * x + z * z < c[2] * c[2]) { caiu = true; s.pot.push(i); p[i] = null; som?.('c', v, i, c); break; } } if (caiu) continue;
    const ax = a[0] < 0 ? -a[0] : a[0], az = a[1] < 0 ? -a[1] : a[1];
    if (az > W - r && ax > CN.meio && ax < L - CN.boca) { const g = a[1] < 0 ? -1 : 1; a[1] = g * (W - r); if (a[3] * g > 0) { som?.('t', v, i); a[3] *= -.80; a[2] *= .97; } }
    if (ax > L - r && az < W - CN.boca) { const g = a[0] < 0 ? -1 : 1; a[0] = g * (L - r); if (a[2] * g > 0) { som?.('t', v, i); a[2] *= -.80; a[3] *= .97; } }
    for (const c of BICOS) { const x = a[0] - c[0], z = a[1] - c[1], d2 = x * x + z * z; if (d2 < r * r && d2 > 0) { const d = raiz(d2), nx = x / d, nz = z / d, vn = a[2] * nx + a[3] * nz; a[0] = c[0] + nx * r; a[1] = c[1] + nz * r; if (vn < 0) { a[2] -= 1.7 * vn * nx; a[3] -= 1.7 * vn * nz; som?.('t', -vn, i); } } }
  }
  for (let i = 0; i < 15; i++) { const a = p[i]; if (a) for (let j = i + 1; j < 16; j++) { const b = p[j]; if (!b) continue; const x = b[0] - a[0], z = b[1] - a[1], d2 = x * x + z * z; if (d2 >= 4 * r * r || d2 === 0) continue;
    const d = raiz(d2), nx = x / d, nz = z / d, f = (2 * r - d) / 2 + 1e-6; a[0] -= nx * f; a[1] -= nz * f; b[0] += nx * f; b[1] += nz * f; const vn = (a[2] - b[2]) * nx + (a[3] - b[3]) * nz; if (vn <= 0) continue;
    const va = i ? 0 : raiz(a[2] * a[2] + a[3] * a[3]), k = vn * .97; a[2] -= k * nx; a[3] -= k * nz; b[2] += k * nx; b[3] += k * nz; som?.('b', vn, i, j); vivo = true;
    if (i === 0 && s.pri < 0) { s.pri = j; const g = va * (.10 + s.e * .55); a[2] += s.d[0] * g; a[3] += s.d[1] * g; } } } // efeito: puxar ou seguir
  s.anda = vivo; return vivo;
}
export function rolaTudo(b, d, v, e) { const s = novaTacada(b, d, v, e); while (s.anda && s.n < 240 * 22) andaMesa(s); return s; }
export const livreEm = (b, x, z, r = CN.r) => Math.abs(x) <= CN.L - r && Math.abs(z) <= CN.W - r && !b.some((q, i) => i && q && (q[0] - x) ** 2 + (q[1] - z) ** 2 < 4.1 * r * r);
export const noMundoN = (C, u, v) => { const c = Math.cos(C.r), s = Math.sin(C.r); return [C.x + u * c + v * s, C.z - u * s + v * c]; };

const novo = () => ({ e: -1, v: 1, h: 100, a: 0, d: 0, g: 0, n: 0, ch: -1, sq: 0, it: 0 });
export function criaSinuca(S0, desvio = 0, mapa = 0, pre = '') {
  const C = MESAS[mapa], S = S0 || { mm: 1, sn: 1, e: 1, h: '', f: 'livre', r: 0, T: 0, p: [0, 0], q: 1, al: 0, at: -1, j: {}, o: {}, l: [null, null], fi: [], vz: 0, b: Array(16).fill(null), t: null, bm: 0, q1: 0, u: null, w: null, k: [] };
  if (S0) { if (S.T) S.T += desvio; if (S.t) S.t = { ...S.t, t0: S.t.t0 + desvio }; }
  let suja = true, agora = 0, evN = S.k.reduce((a, q) => Math.max(a, q[0]), 0), conta = 0, tn = S.t?.n || 0, tb = 0, plano = null, sai0 = 0; const roupa = new Map();
  const toca = () => { suja = true; }, diz = (t, k, x = 0, y = 0) => { S.k.push([++evN, t, k, x, y]); if (S.k.length > 12) S.k.shift(); toca(); }, lado = id => S.l.findIndex(q => q && q.i === id);
  const sobram = g => S.b.reduce((a, q, i) => a + (i && q && grupo(i) === g ? 1 : 0), 0);

  function senta(k, id) { S.l[k] = { i: id, g: -1 }; S.j[id].e = k; toca(); }
  function tira(k) { const l = S.l[k]; if (!l) return; if (ehBot(l.i)) { delete S.j[l.i]; delete S.o[l.i]; } else if (S.j[l.i]) { S.j[l.i].e = -1; S.j[l.i].n++; } S.l[k] = null; toca(); }
  function bot(k) { let i; do i = '~' + pre + conta++; while (S.j[i]); const u = new Set(Object.keys(S.j).map(q => roupa.get(q) ?? S.j[q].ch)), L = [1, 3, 8, 4, 9, 6, 5, 2, 0].filter(c => !u.has(c)); S.j[i] = { ...novo(), ch: L[R() * Math.min(L.length, 6) | 0] ?? 1 }; senta(k, i); }
  const dif = k => Math.min(1, .15 + .2 * (S.j[S.l[1 - k]?.i]?.sq || 0));
  function arma() {
    const r = CN.r, b = Array(16).fill(null), L = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].sort(() => R() - .5), v = []; b[0] = [-.5, 0];
    for (let c = 0; c < 5; c++) for (let q = 0; q <= c; q++) v.push([.5 + c * r * 1.7365, (q - c / 2) * r * 2.006]);
    const por = v.map((_, i) => i === 4 ? 8 : 0); { const li = L.findIndex(n => grupo(n) === 0), a = L.splice(li, 1)[0], ls = L.findIndex(n => grupo(n) === 1), q = L.splice(ls, 1)[0]; por[10] = a; por[14] = q; } v.forEach((q, i) => { const n = por[i] || L.pop(); b[n] = [r4(q[0] + (R() - .5) * 4e-4), r4(q[1] + (R() - .5) * 4e-4)]; }); S.b = b;
  }
  function comeca() { for (const l of S.l) l.g = -1; arma(); S.w = null; S.t = null; S.r++; S.vz = sai0; sai0 = 1 - sai0; S.bm = 1; S.q1 = 1; diz('r', S.vz); mira(); }
  function mira() { S.f = 'mira'; S.T = agora + CN.vez * 1000; plano = null; tb = agora + 1300 + R() * 900; if (!S.b[0]) { let x = -.5, z = 0; for (let i = 0; i < 400 && !livreEm(S.b, x, z); i++) { x = (R() * 2 - 1) * .9; z = (R() * 2 - 1) * .42; } S.b = S.b.map((q, i) => i ? q : [r4(x), r4(z)]); } bots(); toca(); }
  function taca(k, ang, f, e) {
    if (S.f !== 'mira' || S.vz !== k || !S.b[0]) return; const d = [Math.round(Math.cos(ang) * 1e7) / 1e7, Math.round(Math.sin(ang) * 1e7) / 1e7], v = r4(.35 + f * f * (CN.vmax - .35) * .55 + f * (CN.vmax - .35) * .45), s = rolaTudo(S.b, d, v, e);
    S.t = { n: ++tn, b: S.b, d, v, e, t0: Math.round(agora) + 130 }; julga(k, s); S.f = 'tacada'; S.T = agora + 130 + s.n * CN.passo * 1000 + 650; S.bm = 0; diz('c', k, r4(f)); bots();
  }
  let prox = null; function julga(k, s) { // resultado guardado para quando as bolas pararem
    const l = S.l[k], g = l.g, q1 = S.q1, limpo = g >= 0 && sobram(g) === 0, nb = s.p.map(q => q && [r4(q[0]), r4(q[1])]), pot = s.pot.filter(n => n), branca = s.pot.includes(0); let falta = '';
    if (branca) falta = 'a branca caiu'; else if (s.pri < 0) falta = 'não acertou nenhuma bola'; else if (!q1 && g >= 0 && (limpo ? s.pri !== 8 : grupo(s.pri) !== g)) falta = limpo ? 'tinha que acertar a 8 primeiro' : 'acertou primeiro a bola errada'; else if (!q1 && g < 0 && s.pri === 8) falta = 'acertou a 8 primeiro';
    const oito = pot.includes(8); if (oito && q1) { let x = .5; while (!livreEm(nb, x, 0) && x > -.9) x -= .03; nb[8] = [r4(x), 0]; }
    let ng = g; const boas = pot.filter(n => n !== 8); if (g < 0 && !q1 && !falta && boas.length) ng = grupo(boas[0]);
    prox = { k, b: nb, pot, falta, ng, fim: oito && !q1 ? limpo && !falta ? [k, 'matou a 8'] : [1 - k, limpo ? 'a 8 caiu com falta' : 'a 8 caiu antes da hora'] : null, segue: !falta && boas.some(n => ng < 0 || grupo(n) === ng) };
  }
  function resolve() {
    const P = prox; prox = null; if (!P) { S.b = rolaTudo(S.t.b, S.t.d, S.t.v, S.t.e).p.map(q => q && [r4(q[0]), r4(q[1])]); S.bm = 1; S.vz = 1 - S.vz; return mira(); } // quem assumiu o comando no meio da tacada
    S.b = P.b; S.q1 = 0; if (P.ng !== S.l[P.k].g) { S.l[P.k].g = P.ng; if (S.l[1 - P.k]) S.l[1 - P.k].g = 1 - P.ng; diz('g', P.k, P.ng); } for (const n of P.pot) diz('p', P.k, n); if (P.fim) return acaba(...P.fim);
    if (P.falta) { diz('x', P.k, P.falta); S.bm = 1; S.vz = 1 - P.k; } else if (!P.segue) S.vz = 1 - P.k; else diz('s', P.k); mira();
  }
  function acaba(g, motivo) { S.f = 'fim'; S.T = agora + CN.fim * 1000; S.w = [g, motivo, S.l[g]?.i || '']; S.p = S.p.map((x, i) => x + (i === g ? 1 : 0)); for (const k of [0, 1]) { const j = S.j[S.l[k]?.i]; if (!j) continue; if (k === g) { j.a++; j.sq++; } else { j.d++; j.sq = 0; } } diz('f', g); }
  function proxima() { const g = S.w?.[0] ?? -1, fila = S.fi.filter(i => S.j[i]); S.w = null; S.t = null; const fica = g >= 0 && fila.length && S.l[g] && !ehBot(S.l[g].i) ? g : -1; for (const k of [0, 1]) if (k !== fica) tira(k); S.f = 'livre'; S.T = 0; S.p = [0, 0]; S.b = Array(16).fill(null); for (const k of [0, 1]) if (!S.l[k] && fila.length) senta(k, fila.shift()); S.fi = fila; if (S.l[0] && S.l[1]) comeca(); else if (S.l[0] || S.l[1]) espera(); else arma(); toca(); }
  function espera() { arma(); S.f = 'espera'; S.T = agora + CN.espera * 1000; toca(); }
  function sai(id) { S.fi = S.fi.filter(i => i !== id); const k = lado(id); toca(); if (k < 0) return; if (S.f === 'fim') return tira(k); if (S.f === 'espera' || !S.l[1 - k]) { tira(k); S.f = 'livre'; S.T = 0; return; } prox = null; acaba(1 - k, 'o adversário saiu'); tira(k); }

  /* bot: procura bola e cacapa, confere na conta e erra um pouco */
  function escolhe(k) {
    const g = S.l[k].g, r = CN.r, b = S.b, limpo = g >= 0 && sobram(g) === 0, alvo = n => S.q1 || (g < 0 ? n !== 8 : limpo ? n === 8 : grupo(n) === g); let w = b[0]; if (S.q1) return { w: [-.5, r4((R() - .5) * .3)], a: 0, v: .92, e: 0, q: 1 };
    const tenta = w => { const L = []; for (let n = 1; n < 16; n++) { const o = b[n]; if (!o || !alvo(n)) continue; for (const c of CACAPAS) { let x = c[0] * .985 - o[0], z = c[1] * .985 - o[1]; const d = Math.hypot(x, z); x /= d; z /= d; const gx = o[0] - x * 2 * r, gz = o[1] - z * 2 * r; let ax = gx - w[0], az = gz - w[1]; const da = Math.hypot(ax, az); if (da < .001) continue; ax /= da; az /= da; const cs = ax * x + az * z; if (cs < .25 || Math.abs(gx) > CN.L - r || Math.abs(gz) > CN.W - r) continue; const tapa = (x0, z0, dx, dz, D, ig) => b.some((q, i) => { if (!q || i === 0 || i === ig) return false; const px = q[0] - x0, pz = q[1] - z0, t = px * dx + pz * dz; return t > 0 && t < D && Math.abs(px * dz - pz * dx) < 2 * r; }); if (tapa(w[0], w[1], ax, az, da, n) || tapa(o[0], o[1], x, z, d, n)) continue; L.push({ w, n, a: Math.atan2(az, ax), v: lim(.22 + (da + d / cs) * .17, .26, .85), e: 0, q: cs * 2 - d * .5 - da * .2 }); } } return L; };
    let L = tenta(w); if (S.bm) for (let i = 0; i < 24; i++) { const q = [r4((R() * 2 - 1) * .93), r4((R() * 2 - 1) * .44)]; if (livreEm(b, ...q)) L.push(...tenta(q)); } L.sort((a, q) => q.q - a.q); let reserva = null;
    for (const t of L.slice(0, 7)) { const s = rolaTudo(b.map((q, i) => i ? q : t.w), [Math.cos(t.a), Math.sin(t.a)], .35 + t.v * t.v * (CN.vmax - .35) * .55 + t.v * (CN.vmax - .35) * .45, 0); reserva ||= t; if (s.pot.includes(t.n) && !s.pot.includes(0) && (!s.pot.includes(8) || t.n === 8) && s.pri === t.n) return t; }
    if (reserva) return reserva; const M = []; for (let n = 1; n < 16; n++) if (b[n] && alvo(n)) M.push([Math.hypot(b[n][0] - w[0], b[n][1] - w[1]), n]); M.sort((a, q) => a[0] - q[0]); for (const [, n] of M) { const a = Math.atan2(b[n][1] - w[1], b[n][0] - w[0]), s = rolaTudo(b, [Math.cos(a), Math.sin(a)], 2, 0); if (s.pri === n && !s.pot.includes(0)) return { w, a, v: .4, e: 0, q: 0 }; }
    for (let i = 0; i < 40; i++) { const a = R() * 6.283, s = rolaTudo(b, [Math.cos(a), Math.sin(a)], 2.4, 0); if (s.pri > 0 && alvo(s.pri) && !s.pot.includes(0)) return { w, a, v: .47, e: 0, q: 0 }; } return { w, a: M.length ? Math.atan2(b[M[0][1]][1] - w[1], b[M[0][1]][0] - w[0]) : R() * 6, v: .45, e: 0, q: 0 };
  }
  function bots() { const o = {}; for (const k of [0, 1]) { const i = S.l[k]?.i; if (!i || !ehBot(i)) continue; let u, v, a; if (S.vz === k && S.b[0] && S.f === 'mira' && plano) { const p = ondeFica(S.b[0], plano.a); [u, v] = p; a = plano.a; } else { u = k ? .9 : -.9; v = CN.W + 1.05; a = -Math.PI / 2; } const [x, z] = noMundoN(C, u, v), [x2, z2] = noMundoN(C, u + Math.cos(a), v + Math.sin(a)); o[i] = [r4(x), r4(z), r4(Math.atan2(x2 - x, z2 - z)), S.vz === k && plano ? 1 : 0]; } if (JSON.stringify(o) !== JSON.stringify(S.o)) { S.o = o; toca(); } }
  function pensa(k) { if (agora < tb) return; if (!plano) { plano = escolhe(k); const D = dif(k), er = (R() + R() - 1) * (.052 * (1 - D) + .004); plano.a += plano.q ? er : er * 2; if (S.bm && livreEm(S.b, ...plano.w)) S.b = S.b.map((q, i) => i ? q : plano.w); tb = agora + 1500 + R() * 1300; bots(); toca(); return; } taca(k, plano.a, lim(plano.v * (1 + (R() - .5) * .12), .1, 1), plano.e); plano = null; }

  arma0(); function arma0() { if (!S0) arma(); }
  return {
    S, get suja() { const x = suja; suja = false; return x; },
    // E jogar ou fila, X sair, I contra bot, W por a branca [x, z], C tacada [angulo, forca, efeito], A item na mao
    evento(id, t, a, b, c) {
      const j = S.j[id] ||= (toca(), novo()), k = lado(id), nu = (v, x, y) => typeof v === 'number' && isFinite(v) ? lim(v, x, y) : 0;
      if (t === 'A') { const i = a === 1 || a === 2 || a === 3 ? a : 0; if (j.it !== i) { j.it = i; toca(); } return; }
      if (t === 'E') { if (k >= 0) return; if (S.fi.includes(id)) { S.fi = S.fi.filter(i => i !== id); toca(); return; } if (S.f === 'livre') { senta(0, id); espera(); } else if (S.f === 'espera') { senta(S.l[0] ? 1 : 0, id); comeca(); } else { S.fi = [...S.fi, id]; toca(); } return; }
      if (t === 'X') return sai(id); if (k < 0) return;
      if (t === 'I') { if (S.f === 'espera') { bot(1 - k); comeca(); } }
      else if (t === 'W') { if (S.f === 'mira' && S.vz === k && S.bm) { const x = r4(nu(a, -CN.L + CN.r, S.q1 ? -.5 : CN.L - CN.r)), z = r4(nu(b, -CN.W + CN.r, CN.W - CN.r)); if (livreEm(S.b, x, z)) { S.b = S.b.map((q, i) => i ? q : [x, z]); toca(); } } }
      else if (t === 'C') taca(k, nu(a, -10, 10), nu(b, 0, 1), nu(c, -1, 1));
    },
    passo(jog, ag) {
      agora = ag; for (const [i, d] of jog) { if (!S.j[i]) { S.j[i] = novo(); toca(); } if (typeof d?.c === 'number') roupa.set(i, d.c); }
      for (const i of Object.keys(S.j)) if (!ehBot(i) && !jog.has(i)) { sai(i); delete S.j[i]; roupa.delete(i); toca(); }
      if (!jog.size) return; S.fi = S.fi.filter(i => S.j[i]);
      if (S.f !== 'livre' && S.f !== 'fim' && [0, 1].every(k => !S.l[k] || ehBot(S.l[k].i))) { tira(0); tira(1); S.f = 'livre'; S.T = 0; arma(); }
      if (S.f === 'livre') { if (S.fi.length) proxima(); }
      else if (S.f === 'espera') { if (agora >= S.T) { bot(S.l[0] ? 1 : 0); comeca(); } }
      else if (S.f === 'fim') { if (agora >= S.T) proxima(); }
      else if (!S.l[0] || !S.l[1]) { tira(0); tira(1); S.f = 'livre'; S.T = 0; }
      else if (S.f === 'tacada') { if (agora >= S.T) resolve(); }
      else if (S.f === 'mira') { const k = S.vz; if (ehBot(S.l[k].i)) pensa(k); else if (agora >= S.T) { diz('x', k, 'o tempo acabou'); S.bm = 1; S.vz = 1 - k; mira(); } }
    },
    _duelo(d) { S.j.a ||= novo(); for (const k of [0, 1]) { tira(k); bot(k); } const o = dif; comeca(); }
  };
}
// onde o jogador fica em pe: atras da branca, do lado de fora da mesa
export function ondeFica(w, a) { const dx = -Math.cos(a), dz = -Math.sin(a), X = CN.L + .46, Z = CN.W + .46; let t = 9; if (dx) t = Math.min(t, ((dx > 0 ? X : -X) - w[0]) / dx); if (dz) t = Math.min(t, ((dz > 0 ? Z : -Z) - w[1]) / dz); t = Math.max(t, .95); return [w[0] + dx * t, w[1] + dz * t]; }
