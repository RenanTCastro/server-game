// Modo Corrida: pista, bots e regras. O mesmo arquivo roda no servidor (Node) e no navegador.
// Tempos em milissegundos, no relogio de quem comanda (agora). Nao importa nada de fora.
export const CR_ = { espera: 15, limite: 120, resto: 30, fim: 4, max: 8, min: 4, vmax: 13.5 };
export const ehCorrida = codigo => codigo[0] === 'Z'; // salas de corrida comecam com Z

/* ---------- pista: [x, z, metade da largura], um ponto a cada 4 m, comecando na largada ---------- */
const PONTOS0 = [[16.33,15.15,2.78],[18.27,11.66,2.65],[20.49,8.33,2.9],[22.71,5.01,3.1],[24.81,1.61,3.1],[26.54,-1.43,3.1],[28.35,-4.99,3.1],[29.78,-8.72,2.84],[30.44,-12.66,2.23],[29.62,-16.53,2.05],[27.16,-19.65,2.38],[23.98,-22.06,2.8],[20.51,-24.04,2.8],[17.04,-26.03,2.82],[13.62,-28.1,2.43],[10.52,-29.73,2.05],[7.07,-31.73,2.06],[4.34,-34.62,2.06],[3.04,-38.36,2.05],[3.4,-42.32,2.71],[4.5,-46.17,3.1],[5.94,-49.89,3.1],[7.59,-53.53,3.1],[9.35,-57.12,3.1],[11.16,-60.69,3.1],[12.77,-63.79,3.1],[14.61,-67.34,3.1],[16.38,-70.93,3.1],[17.85,-74.64,3.04],[18.34,-78.58,2.49],[16.89,-82.24,2.28],[13.53,-84.26,1.93],[9.72,-83.45,1.91],[7.13,-80.45,2.44],[5.28,-76.91,2.97],[3.75,-73.76,3.09],[2.02,-70.16,3.1],[0.28,-66.55,3.1],[-1.5,-62.97,3.1],[-3.43,-59.48,3.1],[-5.6,-56.12,3.1],[-8.02,-52.94,3.1],[-10.62,-49.9,3.1],[-13.25,-46.88,3.1],[-15.45,-44.17,3.1],[-17.77,-40.91,3.1],[-19.85,-37.5,3.1],[-21.71,-33.96,2.9],[-23.59,-30.43,2.8],[-25.75,-27.07,2.85],[-27.96,-23.74,2.94],[-30.12,-20.37,2.82],[-32.33,-17.05,2.81],[-34.59,-13.75,3.04],[-36.46,-10.79,3.09],[-38.38,-7.29,2.34],[-39.9,-3.59,2.05],[-40.8,0.29,2.25],[-40.59,4.26,2.5],[-38.87,7.85,2.87],[-36.12,10.73,3.1],[-32.86,13.04,3.07],[-29.44,15.11,2.6],[-26.19,17.44,2.5],[-23.65,19.84,2.8],[-20.82,22.66,3.1],[-17.87,25.36,3.1],[-14.84,27.97,3.1],[-11.75,30.5,3.1],[-8.5,32.83,3.08],[-4.94,34.63,2.61],[-1.01,35.2,2.5],[2.77,34.0,2.84],[5.9,31.54,3.1],[8.18,28.89,3.1],[10.47,25.61,3.1],[12.56,22.2,3.1],[14.5,18.71,3.1]];
const PONTOS1 = [[-13.2,-3.93,3.1],[-13.2,0.07,3.1],[-13.22,4.07,3.1],[-13.28,8.07,3.1],[-13.41,12.07,3.1],[-13.64,16.06,3.1],[-13.99,20.04,3.1],[-14.47,24.01,3.1],[-15.08,27.96,3.1],[-15.79,31.9,3.1],[-16.55,35.82,3.1],[-17.35,39.74,3.1],[-18.21,43.65,3.1],[-19.13,47.54,3.1],[-20.13,51.41,3.1],[-21.18,55.27,3.1],[-22.21,59.13,3.1],[-23.16,63.01,3.1],[-23.98,66.93,3.1],[-24.61,70.88,3.01],[-24.86,74.86,2.4],[-23.99,78.74,2.26],[-21.53,81.84,1.91],[-17.76,82.86,1.92],[-13.94,81.74,2.76],[-10.39,79.9,3.1],[-7.29,77.41,3.1],[-5.49,73.89,3.1],[-5.63,69.92,3.09],[-6.86,66.12,2.63],[-7.83,62.25,2.5],[-7.82,58.26,2.84],[-7.34,54.79,3.1],[-6.61,50.86,3.1],[-5.8,46.94,3.1],[-4.96,43.04,3.1],[-3.95,39.17,3.1],[-2.59,35.41,3.1],[-0.71,31.88,3.1],[1.61,28.63,3.1],[3.99,25.42,3.1],[5.88,21.9,3.05],[7.05,18.08,2.69],[8.06,14.21,2.65],[9.57,10.52,2.72],[11.33,6.93,3.06],[12.93,3.26,3.1],[14.33,-0.48,3.1],[15.56,-4.29,3.01],[16.23,-8.22,2.4],[15.51,-12.11,2.35],[13.06,-15.23,2.52],[9.72,-17.41,3.09],[6.13,-19.18,3.1],[2.47,-20.79,3.1],[-1.24,-22.27,3.1],[-5.12,-23.21,3.1],[-9.01,-22.55,3.1],[-11.75,-19.73,3.1],[-12.86,-15.91,3.1],[-13.15,-11.92,3.1],[-13.19,-7.92,3.1]]; // Praca Sant'Ana
const fazPista = PONTOS => {
  const n0 = PONTOS.length, fino = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < n0; i++) { const p = [-1, 0, 1, 2].map(k => PONTOS[(i + k + n0) % n0]); for (let j = 0; j < 16; j++) fino.push([0, 1, 2].map(e => cr(p[0][e], p[1][e], p[2][e], p[3][e], j / 16))); }
  const ac = [0]; for (let i = 0; i < fino.length; i++) { const a = fino[i], b = fino[(i + 1) % fino.length]; ac.push(ac[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = ac[fino.length], n = Math.round(L * 2), ds = L / n, x = [], z = [], w = [], tx = [], tz = [], k = [];
  for (let i = 0, j = 0; i < n; i++) { const s = i * ds; while (ac[j + 1] < s) j++; const t = (s - ac[j]) / (ac[j + 1] - ac[j]), a = fino[j], b = fino[(j + 1) % fino.length]; x.push(a[0] + (b[0] - a[0]) * t); z.push(a[1] + (b[1] - a[1]) * t); w.push(a[2] + (b[2] - a[2]) * t); }
  for (let i = 0; i < n; i++) { const a = (i + n - 2) % n, b = (i + 2) % n, l = Math.hypot(x[b] - x[a], z[b] - z[a]); tx.push((x[b] - x[a]) / l); tz.push((z[b] - z[a]) / l); }
  for (let i = 0; i < n; i++) { const a = (i + n - 4) % n, b = (i + 4) % n; k.push(Math.asin(Math.max(-1, Math.min(1, tz[a] * tx[b] - tx[a] * tz[b]))) / (8 * ds)); } // positiva = curva para a esquerda
  return { L, n, ds, x, z, w, tx, tz, k };
};
export const PISTAS = [fazPista(PONTOS0), fazPista(PONTOS1)]; // uma por mapa
export let PISTA = PISTAS[0]; export const usaPista = i => { PISTA = PISTAS[i]; }; // a do mapa em uso na tela
// ponto da pista em s metros (pode passar de uma volta ou ser negativo)
export function em(s, P = PISTA) {
  const u = ((s / P.ds) % P.n + P.n) % P.n, i = Math.floor(u) % P.n, j = (i + 1) % P.n, t = u - Math.floor(u), m = a => a[i] + (a[j] - a[i]) * t, tx = m(P.tx), tz = m(P.tz), l = Math.hypot(tx, tz);
  return { x: m(P.x), z: m(P.z), w: m(P.w), tx: tx / l, tz: tz / l, k: m(P.k) };
}
// onde (x,z) esta na pista, procurando so perto de s: nao da para pular um trecho
export function acha(x, z, s, r = 6) {
  const P = PISTA, i0 = Math.round(s / P.ds), q = Math.ceil(r / P.ds); let b = 0, bd = 1e9;
  for (let d = -q; d <= q; d++) { const i = ((i0 + d) % P.n + P.n) % P.n, e = (x - P.x[i]) ** 2 + (z - P.z[i]) ** 2; if (e < bd) { bd = e; b = d; } }
  let t = (i0 + b) * P.ds; for (let c = 0; c < 2; c++) { const p = em(t); t += Math.max(-P.ds, Math.min(P.ds, (x - p.x) * p.tx + (z - p.z) * p.tz)); }
  const p = em(t); return { ...p, s: t, lat: (x - p.x) * p.tz - (z - p.z) * p.tx }; // lat positivo = esquerda
}
export const vaga = g => ({ s: -(1.6 + Math.floor(g / 2) * 2.7 + g % 2 * .9), lat: g % 2 ? -1.2 : 1.2 });

/* ---------- bots: a corrida inteira sai de um numero sorteado, entao todos veem a mesma coisa sem gastar internet ---------- */
export function correBots(semente, vagas, P = PISTA) {
  let r = semente >>> 0 || 1; const R = () => (r = (r * 1664525 + 1013904223) >>> 0) / 4294967296, dt = 1 / 30, N = 30 * 90;
  const B = vagas.map(g => { const v = vaga(g); return { s: v.s, lat: v.lat, v: 0, at: .12 + R() * .4, ha: .74 + R() * .22, f: R() * 7, lado: R() * 1.2 - .6, dl: 0, S: [], Y: [], t: 0 }; });
  for (let i = 0; i < N; i++) {
    const t = i * dt;
    for (const b of B) {
      b.S.push(b.s); b.Y.push(b.lat); if (t < b.at) continue;
      let lim = CR_.vmax * (.72 + .19 * b.ha);
      for (let d = 0; d < 12; d += 1.5) { const k = Math.abs(em(b.s + d, P).k), c = k < .02 ? 99 : (2.05 * b.ha) / (k + .085 * b.ha); lim = Math.min(lim, Math.sqrt(c * c + 2 * 6 * d)); }
      if (b.s > P.L) lim = Math.max(0, 9 - (b.s - P.L) * .45);
      const p = em(b.s + 3, P); let alvo = b.lado * .7 + Math.sin(b.s / 21 + b.f) * .55 + Math.max(-.8, Math.min(.8, p.k * 9));
      for (const q of B) if (q !== b) { const d = q.s - b.s, e = b.lat - q.lat; if (d > -1.6 && d < 4 && Math.abs(e) < 1.15) { alvo = q.lat + (e > 0 || e === 0 && b.lado > 0 ? 1.3 : -1.3); if (d > 0 && d < 2 && Math.abs(e) < .75) lim = Math.min(lim, q.v * .97); } }
      const m = p.w - .5; alvo = Math.max(-m, Math.min(m, alvo));
      b.v += b.v < lim ? Math.min(lim - b.v, 6.3 * (1 - b.v / 15) * dt) : Math.max(lim - b.v, -9 * dt);
      b.dl += (Math.max(-1.6, Math.min(1.6, (alvo - b.lat) * 1.6)) * Math.min(1, b.v / 4) - b.dl) * Math.min(1, dt * 5); b.lat += b.dl * dt;
      const s0 = b.s; b.s += b.v * dt / Math.max(.5, 1 - em(b.s, P).k * b.lat); // por dentro da curva anda mais
      if (!b.t && b.s >= P.L) b.t = Math.round((t + dt * (P.L - s0) / (b.s - s0)) * 1000);
    }
  }
  return B.map(b => ({ t: b.t, em(ms) { const u = Math.max(0, Math.min(N - 1.001, ms / 1000 / dt)), i = Math.floor(u), k = u - i, j = Math.min(N - 1, i + 1), s = b.S[i] + (b.S[j] - b.S[i]) * k, lat = b.Y[i] + (b.Y[j] - b.Y[i]) * k, v = (b.S[j] - b.S[i]) / dt; return { s, lat, v, dl: (b.Y[j] - b.Y[i]) / dt }; } }));
}

/* ---------- regras ---------- */
const num = (v, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;
// f: espera (todos na largada) -> corrida -> fim (chegada) -> espera
// j[id] = {g: vaga, c: esta correndo, t: tempo de chegada}; b = [{g, c: personagem, t}]; w = resultado [[id, nome, tempo]]
export function criaCorrida(S0, desvio = 0, mapa = 0) {
  const P = PISTAS[mapa];
  const S = S0 || { e: 1, h: '', f: 'espera', r: 0, T: 0, t0: 0, n: 1, j: {}, b: [], w: null };
  if (S0) { if (S.T) S.T += desvio; if (S.t0) S.t0 += desvio; }
  const pos = new Map(), nome = new Map(); let suja = true, agora = 0; const toca = () => { suja = true; };
  const corre = () => Object.keys(S.j).filter(i => S.j[i].c);
  function bots() { // completa ate 4 com personagens que ninguem escolheu
    const usados = new Set(Object.values(S.j).map(j => j.g)), gente = [...usados].filter(g => g >= 0).length, quem = new Set([...pos.values()].map(d => num(d.c, 0, 20) | 0)), l = [];
    for (let i = gente; i < CR_.min; i++) { let g = 0; while (usados.has(g)) g++; usados.add(g); const c = [1, 3, 5, 8, 2, 4, 7, 6, 0].find(k => !quem.has(k)); quem.add(c); l.push({ g, c, t: 0 }); }
    if (JSON.stringify(l) !== JSON.stringify(S.b)) { S.b = l; toca(); }
  }
  function espera() { S.f = 'espera'; S.T = agora + CR_.espera * 1000; S.t0 = 0; for (const i in S.j) Object.assign(S.j[i], { c: 0, t: 0 }); S.b = []; vagas(); bots(); toca(); }
  function vagas() { const u = new Set(Object.values(S.j).map(j => j.g)); for (const i in S.j) if (S.j[i].g < 0) for (let g = 0; g < CR_.max; g++) if (!u.has(g)) { S.j[i].g = g; u.add(g); toca(); break; } }
  function larga() {
    S.f = 'corrida'; S.r++; S.t0 = S.T; S.T = S.t0 + CR_.limite * 1000; S.n = 1 + Math.floor(Math.random() * 1e9); S.w = null;
    for (const i in S.j) Object.assign(S.j[i], { c: S.j[i].g >= 0 ? 1 : 0, t: 0 });
    S.b = S.b.map(b => ({ ...b, t: 0 })); const q = correBots(S.n, S.b.map(b => b.g), P); q.forEach((k, i) => S.b[i].t = k.t); toca();
  }
  function acaba() {
    S.w = [...corre().map(i => [i, nome.get(i) || 'Jogador', S.j[i].t]), ...S.b.map((b, i) => ['bot' + i, b.c, b.t])].sort((a, b) => (a[2] || 1e9) - (b[2] || 1e9));
    S.f = 'fim'; S.T = agora + CR_.fim * 1000; toca();
  }
  return {
    S,
    get suja() { const x = suja; suja = false; return x; },
    // F tempo: cruzou a chegada
    evento(id, t, a) {
      const j = S.j[id]; if (t !== 'F' || S.f !== 'corrida' || !j?.c || j.t) return;
      const ms = Math.round(num(a, 0, 1e6)), d = pos.get(id), p = P, x = d?.bz?.[1] ?? d?.x, z = d?.bz?.[2] ?? d?.z;
      if (ms < p.L / 16 * 1000 || ms > agora - S.t0 + 1500 || !(Math.hypot(x - p.x[0], z - p.z[0]) < 30)) return;
      j.t = ms; if (corre().filter(i => S.j[i].t).length === 1) S.T = Math.min(S.T, agora + CR_.resto * 1000); toca();
    },
    passo(jog, ag) {
      agora = ag;
      for (const [i, d] of jog) { if (!S.j[i]) { S.j[i] = { g: -1, c: 0, t: 0 }; toca(); } if (d && typeof d === 'object') { pos.set(i, d); if (d.n) nome.set(i, String(d.n).slice(0, 14)); } }
      for (const i in S.j) if (!jog.has(i)) { delete S.j[i]; pos.delete(i); toca(); }
      if (!jog.size) return; vagas();
      if (S.f === 'espera') { if (!S.T) espera(); bots(); if (agora >= S.T) larga(); }
      else if (S.f === 'corrida') { const c = corre(); if (!c.length) espera(); else if (agora >= S.T || c.every(i => S.j[i].t)) acaba(); }
      else if (agora >= S.T) espera();
    }
  };
}
