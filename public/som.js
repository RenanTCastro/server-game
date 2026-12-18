// Todo o som do jogo, gerado por codigo: nenhum arquivo de audio para baixar.
// Uso: const SO = criaSom(); SO.acorda() no primeiro toque; SO.ouvinte(x, z, yaw) a cada quadro; SO.tiro(arma, x, z)...
const SR = 32000, PI2 = Math.PI * 2, rnd = () => Math.random() * 2 - 1;
const grava = (s, f) => { const n = Math.floor(s * SR), d = new Float32Array(n); f(d, n); let p = 0; for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(d[i])); if (p) for (let i = 0; i < n; i++) d[i] = d[i] / p * Math.min(1, (n - i) / 200); return d; };
const env = (t, a, k) => t < 0 ? 0 : (t < a ? t / a : 1) * Math.exp(-Math.max(0, t - a) * k);
const filtro = () => { let y = 0; return (x, hz) => y += (x - y) * (1 - Math.exp(-PI2 * hz / SR)); };

// disparo: estalo seco + corpo + pancada grave + eco nas casas
function disparo({ dur, corte, corpo, grave, kg, cauda, kc, eco }) {
  return grava(dur, (d, n) => {
    const a = filtro(), b = filtro(), c = filtro(), e = filtro(); let fase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, x = rnd(); fase += PI2 * (grave * (.45 + 1.6 * Math.exp(-t * 38))) / SR;
      const est = (x - a(x, 2200)) * env(t, .0004, 190) * .9, cor = b(x, corte) * env(t, .0012, corpo) * 2.2;
      d[i] = Math.tanh(1.7 * (est + cor + Math.sin(fase) * env(t, .002, kg) * 1.25)) + c(e(x, 1500), 900) * env(t - .03, .03, kc) * cauda * 2.4;
    }
    for (const [q, g] of eco) { const k = Math.floor(q * SR), f = filtro(); for (let i = n - 1; i >= k; i--) d[i] += d[i - k] * g; let y = 0; for (let i = k; i < n; i++) y = f(d[i], 9000), d[i] = y; }
  });
}
// batida metalica curta (carregador, ferrolho, lataria)
const metal = (d, n, t0, fs, k, v, ch = .6) => { const i0 = Math.floor(t0 * SR), f = filtro(); for (let i = i0; i < n; i++) { const t = (i - i0) / SR; if (t * k > 9) break; const x = rnd(); let s = (x - f(x, 1800)) * env(t, .0005, k * 1.8) * ch; fs.forEach((h, j) => s += Math.sin(PI2 * h * t + j) * env(t, .0005, k * (1 + j * .35)) / fs.length); d[i] += s * v; } };
const raspa = (d, n, t0, l, hz, v) => { const i0 = Math.floor(t0 * SR), m = Math.floor(l * SR), f = filtro(), g = filtro(); for (let i = 0; i < m && i0 + i < n; i++) { const x = rnd(), p = i / m; d[i0 + i] += (f(x, hz * (1 + p)) - g(x, hz * .4)) * Math.sin(Math.PI * p) * v; } };

// pancadao do carro de som: tres batidas proprias, 8 compassos cada, que emendam no comeco
export const PANC = [{ bpm: 130, tom: 45 }, { bpm: 150, tom: 43 }, { bpm: 132, tom: 41 }];
function pancadao(k) {
  const { bpm, tom } = PANC[k], st = SR * 15 / bpm, n = Math.round(st * 128), d = new Float32Array(n), hz = m => 440 * 2 ** ((m - 69) / 12);
  const poe = (p, dur, f) => { const i0 = Math.round(p * st), m = Math.floor(dur * SR); for (let i = 0; i < m; i++) d[(i0 + i) % n] += f(i / SR) * Math.min(1, (m - i) / 120); };
  const bum = (p, m, v = 1, l = .42) => { let f = 0; const h = hz(m); poe(p, l, t => { f += PI2 * (h + 150 * Math.exp(-t * 42)) / SR; return Math.tanh(2.6 * Math.sin(f) * env(t, .002, 5.2)) * v; }); };
  const tcha = (p, v = .5) => { const a = filtro(), b = filtro(); poe(p, .16, t => { const x = rnd(), y = x - a(x, 900); return b(y, 6500) * (env(t, .001, 34) + .5 * env(t - .012, .001, 60)) * v * 1.7 + Math.sin(PI2 * 210 * t) * env(t, .001, 40) * v * .6; }); };
  const chi = (p, v = .12) => { const a = filtro(); poe(p, .05, t => { const x = rnd(); return (x - a(x, 6000)) * env(t, .0005, 90) * v; }); };
  const tom_ = (p, h, v = .45) => { let f = 0; poe(p, .18, t => { f += PI2 * h * (1 + .5 * Math.exp(-t * 30)) / SR; return Math.sin(f) * env(t, .001, 18) * v; }); };
  const corneta = (p, m, l, v = .16) => { let f = 0; const a = filtro(), h = hz(m); poe(p, l * st / SR, t => { f += h * (1 + .006 * Math.sin(t * 34)) / SR; const x = f % 1; return a((x < .5 ? 1 : -1) * .6 + (x * 2 - 1) * .6, 3200) * Math.min(1, t * 160) * Math.exp(-t * 3) * v; }); };
  const ei = (p, m, v = .5) => { let f = 0; const h = hz(m); const F = [[560, 1], [1750, .6], [2500, .3]]; poe(p, .20, t => { f += PI2 * h * (1 + .10 * Math.exp(-t * 22)) / SR; let y = 0; for (let q = 1; q < 14; q++) { let g = 0; for (const [c, w] of F) g += w / (1 + ((q * h - c) / 130) ** 2); y += Math.sin(f * q) * g; } return y * env(t, .006, 11) * v * .55; }); };
  for (let c = 0; c < 8; c++) { const o = c * 16, vira = c % 4 === 3, quieto = c === 4;
    if (k === 0) { for (const [p, m] of [[0, 0], [8, 0], [10, 3]]) if (!quieto || p < 8) bum(o + p, tom - 12 + m, .95); for (const p of [3, 6, 12]) tcha(o + p); for (const p of [2, 5, 9, 13, 14]) tom_(o + p, p % 2 ? 190 : 250, .30); for (let p = 0; p < 16; p += 2) chi(o + p + 1);
      if (c > 1) for (const [p, m, l] of [[0, 24, 2], [3, 27, 2], [6, 24, 2], [8, 31, 2], [11, 29, 1.5], [13, 27, 2]]) corneta(o + p, tom + m + (c % 2 ? -2 : 0), l); ei(o + 4, tom + 12); ei(o + 11, tom + 15, .4); if (vira) for (const p of [12, 13, 14, 15]) tcha(o + p, .35); }
    if (k === 1) { for (const p of vira ? [0, 3, 6, 8, 10, 12, 13, 14] : [0, 3, 6, 10, 13]) bum(o + p, tom - 12 + (p === 10 ? 5 : p === 13 ? 3 : 0), .95, .26); for (const p of [4, 12]) tcha(o + p, .62); for (let p = 0; p < 16; p++) chi(o + p, p % 4 === 2 ? .2 : .08); for (const p of [0, 3, 6, 8, 11, 14]) ei(o + p, tom + 12 + [0, 0, 3, 0, 5, 3][[0, 3, 6, 8, 11, 14].indexOf(p)], .42);
      if (c > 3) for (const [p, m, l] of [[2, 36, 1], [4, 39, 1], [6, 36, 1], [10, 34, 1], [12, 36, 3]]) corneta(o + p, tom + m, l, .12); }
    if (k === 2) { for (const p of [0, 4, 8, 12]) if (!quieto || p < 4) bum(o + p, tom - 12, 1, .22); for (const p of [4, 12]) tcha(o + p, .5); for (const p of [2, 6, 10, 14]) { chi(o + p, .26); bum(o + p, tom + [0, 0, 3, -2][c % 4], .55, .20); }
      for (const [p, m] of [[0, 0], [3, 0], [6, 3], [8, 7], [11, 5], [14, 3]]) corneta(o + p, tom + 24 + m + [0, 0, 3, -2][c % 4], 1.8, .17); if (c % 2) for (const p of [8, 10, 12, 14]) ei(o + p, tom + 12, .42); if (vira) for (let p = 8; p < 16; p++) tcha(o + p, .15 + p * .02); }
  }
  let p = 0; for (let i = 0; i < n; i++) { d[i] = Math.tanh(d[i] * 1.15); p = Math.max(p, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= .92 / p; return d;
}

const RECEITA = {
  panc0: () => pancadao(0), panc1: () => pancadao(1), panc2: () => pancadao(2),
  tiro0: () => disparo({ dur: .75, corte: 2600, corpo: 34, grave: 130, kg: 30, cauda: .30, kc: 8, eco: [[.085, .13], [.19, .08]] }),
  tiro1: () => disparo({ dur: .70, corte: 3300, corpo: 40, grave: 105, kg: 34, cauda: .30, kc: 9, eco: [[.07, .12], [.16, .07]] }),
  tiro2: () => disparo({ dur: 1.25, corte: 1700, corpo: 17, grave: 74, kg: 13, cauda: .55, kc: 5, eco: [[.11, .20], [.25, .12]] }),
  tiro3: () => disparo({ dur: 1.9, corte: 2300, corpo: 14, grave: 62, kg: 11, cauda: .70, kc: 3, eco: [[.16, .26], [.37, .17], [.62, .09]] }),
  explosao: () => grava(2.8, (d, n) => { const a = filtro(), b = filtro(), c = filtro(); let f = 0; for (let i = 0; i < n; i++) { const t = i / SR, x = rnd(); f += PI2 * (34 + 70 * Math.exp(-t * 9)) / SR; d[i] = Math.tanh(2 * (a(x, 420 + 3800 * Math.exp(-t * 7)) * env(t, .003, 2.9) * 2.2 + Math.sin(f) * env(t, .004, 3.2) * 1.3)) + b(x, 260) * env(t - .1, .2, 1.6) * 2 + (Math.random() < .004 * Math.exp(-t * 1.4) ? c(x, 5000) * 1.4 : 0); } }),
  pente: () => grava(.16, (d, n) => { raspa(d, n, 0, .07, 2600, .5); metal(d, n, .05, [1450, 2310, 3720], 48, .8); }),
  encaixe: () => grava(.2, (d, n) => { metal(d, n, 0, [620, 1240, 2050], 40, 1); metal(d, n, .012, [2900, 4100], 70, .4); }),
  ferrolho: () => grava(.3, (d, n) => { raspa(d, n, 0, .09, 2300, .5); metal(d, n, .07, [1100, 1900, 3300], 46, .7); raspa(d, n, .12, .07, 2800, .4); metal(d, n, .18, [820, 1650, 2700], 42, 1); }),
  bomba12: () => grava(.42, (d, n) => { raspa(d, n, 0, .11, 1500, .8); metal(d, n, .09, [520, 980, 1700], 34, 1); raspa(d, n, .17, .11, 1800, .8); metal(d, n, .27, [640, 1180, 2100], 34, 1); }),
  cartucho: () => grava(.14, (d, n) => { raspa(d, n, 0, .05, 1700, .6); metal(d, n, .035, [760, 1500], 60, .9); }),
  saca: () => grava(.2, (d, n) => { raspa(d, n, 0, .12, 1400, .7); metal(d, n, .10, [900, 1700, 2600], 60, .5); }),
  pedra: () => grava(.13, (d, n) => { const a = filtro(), b = filtro(); for (let i = 0; i < n; i++) { const t = i / SR, x = rnd(); d[i] = a(x, 900) * env(t, .002, 55) * 2 + (x - b(x, 1800)) * env(t - .006, .004, 70) * .22 + Math.sin(PI2 * 92 * t) * env(t, .002, 50) * .5; } }),
  piso: () => grava(.11, (d, n) => { const a = filtro(); for (let i = 0; i < n; i++) { const t = i / SR, x = rnd(); d[i] = a(x, 1400) * env(t, .001, 70) * 1.7 + Math.sin(PI2 * 120 * t) * env(t, .002, 60) * .6; } }),
  mato: () => grava(.2, (d, n) => { const a = filtro(), b = filtro(); for (let i = 0; i < n; i++) { const t = i / SR, x = rnd() * (Math.random() < .35 ? 1 : .25); d[i] = (a(x, 4200) - b(x, 900)) * Math.sin(Math.PI * Math.min(1, t / .2)) ** 2; } }),
  pouso: () => grava(.22, (d, n) => { const a = filtro(); for (let i = 0; i < n; i++) { const t = i / SR; d[i] = a(rnd(), 600) * env(t, .003, 26) * 2 + Math.sin(PI2 * (70 - 60 * t) * t) * env(t, .003, 24); } }),
  pano: () => grava(.24, (d, n) => raspa(d, n, 0, .23, 900, 1)),
  acerto: () => grava(.07, (d, n) => { const a = filtro(); for (let i = 0; i < n; i++) { const t = i / SR; d[i] = Math.sin(PI2 * 1050 * t) * env(t, .001, 75) + a(rnd(), 3000) * env(t, .0006, 120); } }),
  abate: () => grava(.42, (d, n) => [[0, 784], [.07, 1175], [.14, 1568]].forEach(([q, f]) => { for (let i = Math.floor(q * SR); i < n; i++) { const t = i / SR - q; d[i] += (Math.sin(PI2 * f * t) + .3 * Math.sin(PI2 * f * 2.01 * t)) * env(t, .003, 14); } })),
  estouro: () => grava(.3, (d, n) => { const a = filtro(); for (let i = 0; i < n; i++) { const t = i / SR; d[i] = Math.sin(PI2 * (420 * Math.exp(-t * 16) + 90) * t) * env(t, .002, 22) + a(rnd(), 5200) * env(t - .02, .02, 17) * .4; } }),
  dor: () => grava(.24, (d, n) => { const a = filtro(); let f = 0; for (let i = 0; i < n; i++) { const t = i / SR; f += PI2 * (150 - 260 * t) / SR; d[i] = Math.tanh(2 * Math.sin(f)) * env(t, .004, 17) * .7 + a(rnd(), 700) * env(t, .002, 34) * 2; } }),
  queda: () => grava(.95, (d, n) => { const a = filtro(); let f = 0; for (let i = 0; i < n; i++) { const t = i / SR; f += PI2 * (210 * Math.exp(-t * 2.2) + 45) / SR; d[i] = Math.sin(f) * env(t, .01, 3.6) * .7 + a(rnd(), 420) * env(t - .30, .004, 13) * 2.4; } }),
  lata: () => grava(.4, (d, n) => metal(d, n, 0, [410, 733, 1190, 1870, 2650], 13, 1, .9)),
  impacto: () => grava(.15, (d, n) => { const a = filtro(), b = filtro(); for (let i = 0; i < n; i++) { const t = i / SR, x = rnd(); d[i] = a(x, 2400) * env(t, .0006, 52) + b(x, 500) * env(t, .002, 36) * 1.4; } }),
  zunido: () => grava(.2, (d, n) => { const a = filtro(), b = filtro(); let f = 0; for (let i = 0; i < n; i++) { const t = i / SR, p = t / .2, x = rnd(), g = Math.exp(-(((p - .35) / .17) ** 2)); f += PI2 * (3100 - 1900 * p) / SR; d[i] = (Math.sin(f) * .35 + (a(x, 4600) - b(x, 1500))) * g; } }),
  moeda: () => grava(.5, (d, n) => { metal(d, n, 0, [2093, 4186, 5300], 17, 1, .1); metal(d, n, .08, [2794, 5588, 7040], 12, 1, .1); }),
  clique: () => grava(.05, (d, n) => metal(d, n, 0, [1300, 2100], 120, 1, .3)),
  gole: () => grava(.5, (d, n) => { for (const q of [0, .15, .3]) for (let i = Math.floor(q * SR); i < n; i++) { const t = i / SR - q; if (t > .12) break; d[i] += Math.sin(PI2 * (260 + 1900 * t) * t) * Math.sin(Math.PI * t / .12); } }),
  sino: () => grava(1.9, (d, n) => { for (const q of [0, .42]) for (let i = Math.floor(q * SR); i < n; i++) { const t = i / SR - q; d[i] += [[1, 1], [2.01, .55], [2.97, .4], [4.18, .25]].reduce((s, [h, v], j) => s + Math.sin(PI2 * 523 * h * t) * v * env(t, .002, 2.4 + j * 1.6), 0); } }),
  latido: () => grava(.5, (d, n) => { for (const [q, v] of [[0, 1], [.24, .85]]) { let f = 0; const a = filtro(), b = filtro(); for (let i = Math.floor(q * SR); i < n; i++) { const t = i / SR - q; if (t > .19) break; const g = Math.sin(Math.PI * Math.min(1, t / .17)) ** .7; f += PI2 * (330 + 260 * Math.sin(Math.PI * Math.min(1, t / .15))) / SR; let s = 0; for (let h = 1; h < 9; h++) s += Math.sin(f * h) / h * (h == 3 || h == 4 ? 1.8 : 1); d[i] += (a(Math.tanh(s * 1.4), 2300) + b(rnd(), 1700) * .5) * g * v; } } }),
  piado: () => grava(.55, (d, n) => { let q = 0; while (q < .42) { const l = .05 + Math.random() * .05, f0 = 2600 + Math.random() * 1500, df = rnd() * 1400; let f = 0; for (let i = Math.floor(q * SR); i < Math.min(n, (q + l) * SR); i++) { const p = (i / SR - q) / l; f += PI2 * (f0 + df * p + 260 * Math.sin(p * 18)) / SR; d[i] += Math.sin(f) * Math.sin(Math.PI * p); } q += l + .02 + Math.random() * .07; } }),
  galo: () => grava(1.75, (d, n) => { let f = 0; const K = [[0, 480], [.16, 700], [.22, 560], [.36, 820], [.44, 700], [.60, 960], [1.1, 900], [1.7, 520]], a = filtro(); for (let i = 0; i < n; i++) { const t = i / SR; let k = 0; while (k < K.length - 2 && K[k + 1][0] < t) k++; const p = Math.min(1, (t - K[k][0]) / (K[k + 1][0] - K[k][0])), h = K[k][1] + (K[k + 1][1] - K[k][1]) * p; f += PI2 * h * (1 + .012 * Math.sin(t * 60)) / SR; let s = 0; for (let j = 1; j < 8; j++) s += Math.sin(f * j) / j * (j > 1 && j < 5 ? 1.5 : 1); const buraco = t < .48 ? Math.max(.1, Math.abs(Math.cos(t * 17))) : 1; d[i] = a(Math.tanh(s), 3400) * buraco * Math.min(1, t * 40) * Math.min(1, Math.max(0, (1.7 - t) * 3)); } }),
  buzina: () => grava(.42, (d, n) => { const a = filtro(); for (let i = 0; i < n; i++) { const t = i / SR; d[i] = a(Math.sign(Math.sin(PI2 * 415 * t)) + .8 * Math.sign(Math.sin(PI2 * 523 * t)), 2600) * Math.min(1, t * 60) * Math.min(1, (.42 - t) * 25); } }),
  faca: () => grava(.22, (d, n) => { const a = filtro(), b = filtro(); for (let i = 0; i < n; i++) { const p = i / n, x = rnd(), g = Math.exp(-(((p - .38) / .19) ** 2)), h = 1500 + 3600 * g; d[i] = (a(x, h) - b(x, h * .35)) * g; } }),
  corte: () => grava(.26, (d, n) => { const a = filtro(), b = filtro(); for (let i = 0; i < n; i++) { const t = i / SR, x = rnd(); d[i] = (a(x, 6500) - b(x, 2200)) * env(t, .001, 42) * .9 + b(x, 700) * env(t - .015, .003, 30) * 1.8; } metal(d, n, 0, [3900, 5200, 7400], 30, .16, .2); }),
  vidro: () => grava(.5, (d, n) => { metal(d, n, 0, [3100, 4700, 6900, 8800], 24, 1, .9); for (let k = 0; k < 7; k++) metal(d, n, .03 + Math.random() * .2, [2600 + Math.random() * 4000, 6000 + Math.random() * 3000], 45, .35, .2); }),
  chiado: () => grava(2.6, (d, n) => { const a = filtro(), b = filtro(); for (let i = 0; i < n; i++) { const t = i / SR, x = rnd(); d[i] = (a(x, 5200) - b(x, 1300)) * Math.min(1, t * 30) * Math.exp(-t * 1.1) + (t < .06 ? x * Math.exp(-t * 60) : 0); } }),
  fogo: () => grava(.8, (d, n) => { const a = filtro(), b = filtro(); let e = 0; for (let i = 0; i < n; i++) { const t = i / SR; if (Math.random() < .0011) e = .5 + Math.random() * .5; e *= .994; d[i] = (a(rnd(), 520) * 1.5 + b(rnd(), 3800) * e * 1.6) * Math.sin(Math.PI * Math.min(1, t / .8)) ** .5; } }),
  zumbido: () => grava(4.6, (d, n) => { for (let i = 0; i < n; i++) { const t = i / SR; d[i] = (Math.sin(PI2 * 3150 * t) + .5 * Math.sin(PI2 * 3163 * t)) * Math.min(1, t * 20) * Math.exp(-t * .75); } }),
  // ambientes, emendados para repetir sem corte
  vento: () => volta(6, (d, n) => { const a = filtro(), b = filtro(); for (let i = 0; i < n; i++) d[i] = b(a(rnd(), 420), 420) * (.6 + .4 * Math.sin(PI2 * i / SR / 3)); }),
  grilo: () => volta(4, (d, n) => { for (const [f, r, o, v] of [[4150, 2.5, 0, 1], [3720, 2, .21, .6], [4600, 3, .1, .4]]) for (let i = 0; i < n; i++) { const t = (i / SR + o) * r % 1; if (t < .42) d[i] += Math.sin(PI2 * f * i / SR) * Math.max(0, Math.sin(t / .42 * Math.PI * 4)) * v; } }),
  cigarra: () => volta(5, (d, n) => { const a = filtro(), b = filtro(); for (let i = 0; i < n; i++) { const t = i / SR, x = rnd(); d[i] = (a(x, 6800) - b(x, 4200)) * (.5 + .5 * Math.sin(PI2 * 46 * t)) * (.55 + .45 * Math.sin(PI2 * t / 5)); } })
};
function volta(s, f) { const x = .5, c = grava(s + x, f), n = Math.floor(s * SR), m = Math.floor(x * SR), d = c.slice(0, n); for (let i = 0; i < m; i++) { const p = i / m; d[i] = c[i] * Math.sqrt(p) + c[n + i] * Math.sqrt(1 - p) * Math.min(1, (m - i) / 250); } return d; }

// musica do menu: um baiao original, com sanfona, zabumba e triangulo (16 compassos de 2/4)
export function baiao() {
  const bpm = 104, s16 = 60 / bpm / 4, n = Math.round(128 * s16 * SR), d = new Float32Array(n), hz = m => 440 * 2 ** ((m - 69) / 12);
  const poe = (t, l, f) => { const i0 = Math.round(t * SR), m = Math.floor(l * SR); for (let i = 0; i < m; i++) d[(i0 + i) % n] += f(i / SR, i / m); };
  const sanf = (m, t, l, v) => { const q = filtro(), h = hz(m); let a = 0, b = 0; poe(t, l, (s, p) => { a = (a + h * 1.004 / SR) % 1; b = (b + h * .9965 / SR) % 1; return q(a + b - 1, 2100 + 500 * Math.sin(s * 34)) * v * Math.min(1, s * 45) * Math.min(1, (1 - p) * 9); }); };
  const zab = (t, v) => { let f = 0; poe(t, .28, s => { f += PI2 * (52 + 70 * Math.exp(-s * 30)) / SR; return Math.sin(f) * env(s, .002, 13) * v; }); }, bac = (t, v) => { const a = filtro(); poe(t, .05, s => { const x = rnd(); return (x - a(x, 1900)) * env(s, .0005, 95) * v; }); };
  const tri = (t, v, ab) => poe(t, ab ? .22 : .06, s => (Math.sin(PI2 * 5230 * s) + .7 * Math.sin(PI2 * 7910 * s) + .4 * Math.sin(PI2 * 9870 * s)) * env(s, .0008, ab ? 17 : 75) * v);
  const bx = (m, t, l, v) => { let f = 0; poe(t, l, (s, p) => { f += PI2 * hz(m) / SR; return (Math.sin(f) + .3 * Math.sin(2 * f)) * v * Math.min(1, s * 90) * Math.min(1, (1 - p) * 6); }); };
  const AC = [[43, 59, 62, 65], [43, 59, 62, 65], [48, 60, 64, 67], [43, 59, 62, 65], [41, 57, 60, 65], [48, 60, 64, 67], [43, 59, 62, 65], [43, 59, 62, 65]];
  const A = [[74, 0, 2], [77, 2, 2], [74, 4, 1], [71, 5, 2], [67, 7, 3], [69, 10, 1], [71, 11, 2], [74, 13, 3]], A2 = [[76, 0, 2], [79, 2, 1], [76, 3, 2], [72, 5, 3], [74, 8, 2], [71, 10, 2], [67, 12, 4]], C = [[72, 0, 2], [69, 2, 1], [72, 3, 3], [76, 6, 2], [79, 8, 1], [76, 9, 2], [72, 11, 1], [74, 12, 4]], D = [[74, 0, 1], [77, 1, 2], [79, 3, 3], [77, 6, 2], [74, 8, 1], [71, 9, 2], [69, 11, 1], [67, 12, 4]];
  for (let c = 0; c < 16; c++) {
    const t = c * 8 * s16, [b, ...ac] = AC[c % 8]; zab(t, .85); zab(t + 3 * s16, .6); zab(t + 6 * s16, .35); bac(t + 2 * s16, .10); bac(t + 4 * s16, .22); bac(t + 7 * s16, .12);
    for (let k = 0; k < 8; k++) tri(t + k * s16, k % 4 == 2 ? .075 : .04, k % 4 == 2);
    bx(b, t, 2.6 * s16, .34); bx(b + 7, t + 3 * s16, 2.4 * s16, .26); bx(b, t + 6 * s16, 1.6 * s16, .24);
    for (const k of [2, 5]) for (const m of ac) sanf(m, t + k * s16, 1.3 * s16, .055);
  }
  [A, A2, C, D, A, A2, C, D].forEach((f, i) => f.forEach(([m, k, l]) => { const t = (i * 16 + k) * s16; sanf(m, t, l * s16 * .94, .20); if (i > 3) sanf(m - (m == 72 || m == 77 || m == 79 ? 5 : 3), t, l * s16 * .94, .09); }));
  let p = 0; for (const x of d) p = Math.max(p, Math.abs(x)); for (let i = 0; i < n; i++) d[i] /= p; return d;
}

export function criaSom(teste) {
  let C = teste || null, mestre, efe, amb, mus, nivel = { efeitos: .8, ambiente: .5, musica: .4, mudo: false }, ox = 0, oz = 0, oy = 0, vozes = 0, fundo = null, menu = null, noite = 0, sol = 1, prox = 3, espera = 4, mot = null, par = null;
  const B = {}, buf = k => B[k] ||= (() => { const d = RECEITA[k](), b = C.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return b; })();
  const alvo = (p, v, s = .15) => p.setTargetAtTime(v, C.currentTime, s);
  function monta() { mestre = C.createGain(); const c = C.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 7; c.attack.value = .002; c.release.value = .16; const l = C.createWaveShaper(), k = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, y = Math.abs(x); k[i] = Math.sign(x) * (y < .6 ? y : .6 + .34 * Math.tanh((y - .6) / .34)); } l.curve = k; mestre.connect(c).connect(l).connect(C.destination); /* teto suave: muita gente atirando nao estoura */ [efe, amb, mus] = [0, 0, 0].map(() => { const g = C.createGain(); g.connect(mestre); return g; }); aplica(0.001); }
  function aplica(s) { if (!C) return; alvo(mestre.gain, nivel.mudo ? 0 : .9, s); alvo(efe.gain, nivel.efeitos ** 1.5, s); alvo(amb.gain, nivel.ambiente ** 1.5, s); alvo(mus.gain, nivel.musica ** 1.5, s); }
  if (C) monta();
  const pronto = () => C && (teste || C.state === 'running') && !nivel.mudo;
  // toca um som. com x,z ele vem daquele ponto do mapa; ref = distancia em que comeca a cair
  function toca(k, v = 1, o = {}) {
    if (!pronto() || vozes > 34) return; let pan = 0, f = 20000;
    if (o.x !== undefined) { const dx = o.x - ox, dz = o.z - oz, l = Math.hypot(dx, dz), ref = o.ref || 6; v /= 1 + (l / ref) ** 1.5; if (l > 1) { pan = (dx * Math.cos(oy) - dz * Math.sin(oy)) / l * Math.min(1, l / 5) * .8; const fr = (-dx * Math.sin(oy) - dz * Math.cos(oy)) / l; f = 17000 / (1 + (l / 38) ** 1.4) * (fr < 0 ? 1 + fr * .35 : 1); } }
    if (v < .006) return; const t = C.currentTime + (o.em || 0), s = C.createBufferSource(), g = C.createGain(); s.buffer = buf(k); s.playbackRate.value = (o.tom || 1) * (1 + rnd() * (o.var ?? .04)); g.gain.value = v; let u = s;
    if (f < 12000) { const q = C.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; u = u.connect(q); } u = u.connect(g); if (Math.abs(pan) > .03 && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = pan; u = u.connect(p); } u.connect(o.bus || efe); vozes++; s.onended = () => { vozes--; u.disconnect(); }; s.start(t); if (o.ate) { g.gain.setTargetAtTime(0, t + o.ate, .02); s.stop(t + o.ate + .15); }
  }
  const laco = (k, d) => { const s = C.createBufferSource(), g = C.createGain(); if (d) { s.buffer = C.createBuffer(1, d.length, SR); s.buffer.copyToChannel(d, 0); } else s.buffer = buf(k); s.loop = true; g.gain.value = 0; s.connect(g).connect(d ? mus : amb); s.start(); return g; };
  const em = (x, z, ref) => x === undefined ? {} : { x, z, ref };
  const O = {
    nivel, get ctx() { return pronto() ? C : null; }, get bus() { return efe; }, toca,
    muda(k, v) { nivel[k] = v; aplica(.05); },
    acorda() { try { if (!C) { C = new (window.AudioContext || window.webkitAudioContext)(); monta(); const L = Object.keys(RECEITA); (function um() { const k = L.shift(); if (!k) return; buf(k); setTimeout(um, 12); })(); } if (C.state !== 'running' && !document.hidden) C.resume().catch(() => {}); } catch { } },
    dorme() { if (C?.state === 'running') C.suspend().catch(() => {}); },
    ouvinte(x, z, yaw) { ox = x; oz = z; oy = yaw; },
    tiro(w, x, z) { const p = em(x, z, w == 3 ? 26 : w == 2 ? 18 : 15); toca('tiro' + w, [.62, .50, .85, .95][w], p); if (x === undefined) { if (w == 2) toca('bomba12', .34, { em: .32 }); if (w == 3) toca('ferrolho', .34, { em: .55 }); } },
    recarga(w, s, x, z) { const p = em(x, z, 4), v = x === undefined ? .42 : .34; if (w == 2) { for (let i = 0; i < 4; i++) toca('cartucho', v, { ...p, em: s * (.12 + i * .17) }); toca('bomba12', v, { ...p, em: s * .82 }); } else { toca('pente', v, { ...p, em: s * .12 }); toca('encaixe', v, { ...p, em: s * .56 }); toca('ferrolho', v, { ...p, em: s * .56 + .22 * s }); } },
    passo(chao, v, x, z) { toca(chao == 2 ? 'mato' : chao == 1 ? 'piso' : 'pedra', v, { ...em(x, z, 5), var: .14 }); },
    explosao(x, z, g) { toca('explosao', g, { x, z, ref: 30, tom: g > .8 ? 1 : 1.2 }); },
    // motor da motinha: um so, com giro conforme a velocidade; sem x,z e a minha
    motor(lig, v = 0, x, z) {
      if (!pronto()) return; if (!mot) { if (!lig) return; const a = C.createOscillator(), b = C.createOscillator(), f = C.createBiquadFilter(), g = C.createGain(), q = C.createGain(); a.type = 'sawtooth'; b.type = 'square'; q.gain.value = .45; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; a.connect(f); b.connect(q).connect(f); f.connect(g).connect(efe); a.start(); b.start(); mot = { a, b, f, g }; }
      const m = v < 4.5 ? v / 4.5 : v < 8.5 ? .45 + (v - 4.5) / 4 * .55 : .55 + (v - 8.5) / 4 * .45, h = 34 + 62 * m; let k = lig ? .10 + .07 * m : 0; if (x !== undefined) k /= 1 + (Math.hypot(x - ox, z - oz) / 8) ** 1.6; // tres marchas
      alvo(mot.a.frequency, h, .07); alvo(mot.b.frequency, h * .5 + Math.random() * .8, .05); alvo(mot.f.frequency, 320 + 900 * m, .1); alvo(mot.g.gain, k, lig ? .08 : .12);
    },
    // carro de som: k = musica (0 a 2) ou -1 desligado. Volta em que batida esta; -1 se o som do aparelho nao esta tocando
    paredao(k, x, z) {
      if (par && (k < 0 || par.k !== k)) { const p = par; par = null; alvo(p.g.gain, 0, .05); setTimeout(() => { try { p.s.stop(); p.p.disconnect(); } catch { } }, 400); } if (k < 0 || !pronto()) return -1;
      if (!par) { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(), p = C.createStereoPanner ? C.createStereoPanner() : C.createGain(); s.buffer = buf('panc' + k); s.loop = true; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g).connect(p).connect(mus); s.start(); par = { k, s, f, g, p, t0: C.currentTime }; }
      const dx = x - ox, dz = z - oz, l = Math.hypot(dx, dz), pan = l > 1 ? (dx * Math.cos(oy) - dz * Math.sin(oy)) / l * Math.min(1, l / 5) * .7 : 0; alvo(par.g.gain, 1.5 / (1 + (l / 13) ** 1.7), .12); alvo(par.f.frequency, 350 + 16000 / (1 + (l / 20) ** 2), .12); if (par.p.pan) alvo(par.p.pan, pan, .08);
      return (C.currentTime - par.t0) * PANC[k].bpm / 60;
    },
    // quadro a quadro: pausado baixa o ambiente; no menu toca a musica
    ambiente(dt, { jogo, pausa, n, x, z }) {
      if (!pronto()) return; if (!fundo) fundo = { vento: laco('vento'), grilo: laco('grilo'), cigarra: laco('cigarra') };
      const k = (jogo ? 1 : .5) * (pausa ? .25 : 1), dia = 1 - n; alvo(fundo.vento.gain, .34 * k, .5); alvo(fundo.grilo.gain, .10 * n * k, .8); alvo(fundo.cigarra.gain, .035 * dia * k, .8);
      if (!jogo && !menu && nivel.musica > 0) menu = laco('', baiao()); if (menu) alvo(menu.gain, jogo ? 0 : .5, jogo ? .5 : .3);
      prox -= dt; if (prox < 0 && k > .4) { prox = 1.5 + Math.random() * 5; const a = Math.random() * 6.28, d = 10 + Math.random() * 25, o = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, ref: 14, bus: amb, var: .25 }; if (Math.random() > n) toca('piado', .30, o); }
      espera -= dt; if (espera < 0 && k > .4) { espera = 25 + Math.random() * 45; const a = Math.random() * 6.28, o = { x: x + Math.cos(a) * 55, z: z + Math.sin(a) * 55, ref: 24, bus: amb, var: .1 }; toca(Math.random() < .4 && n < .9 ? 'galo' : 'latido', .5, o); }
    }
  };
  return O;
}
export const RECEITAS = RECEITA;
