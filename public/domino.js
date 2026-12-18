// Regras do domino em dupla, 2 contra 2, 7 pedras para cada. O mesmo arquivo roda no servidor (Node) e no navegador.
// S e publico. As pedras da mao ficam em H e so saem por privado(id).
export const CD = { espera: 20, vez: 30, passa: 1.5, mao: 6, fim: 30, max: 4, alvo: 6 };
export const ehDomino = codigo => codigo[0] === 'D'; // salas de domino comecam com D
export const BATIDA = { simples: 1, carroca: 2, lalo: 3, cruzada: 4, trancou: 1 };
const dupla = s => s % 2, ORDEM = [0, 2, 1, 3], soma = m => m.reduce((a, q) => a + q[0] + q[1], 0);
export const pontas = c => c.length ? [c[0][0], c[c.length - 1][1]] : null;
// onde a pedra cabe: [esquerda, direita]
export function cabe(q, S) {
  const p = pontas(S.c); if (!p) { const x = !S.sb || q[0] === 6 && q[1] === 6; return [x, x]; }
  return [q.includes(p[0]), q.includes(p[1])];
}
// que batida foi, olhando a ultima pedra e as pontas antes dela
export function batida(q, p) {
  if (!p) return 'simples'; const d = q[0] === q[1];
  if (d) return p[0] === q[0] && p[1] === q[0] ? 'cruzada' : 'carroca';
  return p[0] !== p[1] && q.includes(p[0]) && q.includes(p[1]) ? 'lalo' : 'simples';
}

export function criaDomino(S0, desvio = 0, mapa = 0, H0 = null) {
  const S = S0 || { e: 1, h: '', f: 'espera', T: 0, j: {}, L: [1, 7, 4, 8].map(b => ({ i: '', b })), p: [0, 0], v: 0, c: [], ce: 0, sb: 0, nm: [0, 0, 0, 0], fa: [0, 0, 0, 0], ps: 0, g: null, mh: null, k: [], r: 0 };
  if (S0 && S.T) S.T += desvio;
  let H = H0 || { m: [[], [], [], []], s: 0 }, suja = true, agora = 0, n = S.k.reduce((a, q) => Math.max(a, q[0]), 0), chave = '', tb = 0, revanche = new Set();
  if (S0 && !H0 && S.f === 'joga') mao(true);
  const toca = () => { suja = true; }, prazo = s => { S.T = agora + s * 1000; };
  function diz(t, s, x = 0) { S.k.push([++n, t, s, x]); if (S.k.length > 10) S.k.shift(); toca(); }

  function mao(abre) { // abre: primeira mao, sai quem tem a carroca de 6
    const B = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) B.push([a, b]);
    for (let i = 27; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [B[i], B[j]] = [B[j], B[i]]; }
    const m = [0, 1, 2, 3].map(s => B.slice(s * 7, s * 7 + 7).sort((a, b) => a[0] - b[0] || a[1] - b[1]));
    if (abre) H.s = m.findIndex(q => q.some(x => x[0] === 6 && x[1] === 6));
    H = { m, s: H.s }; Object.assign(S, { v: H.s, c: [], ce: 0, sb: abre ? 1 : 0, nm: [7, 7, 7, 7], fa: [0, 0, 0, 0], ps: 0, g: null, mh: null, f: 'joga', r: S.r + 1 }); prazo(CD.vez); suja = true;
  }
  function inicia() { S.p = [0, 0]; revanche.clear(); S.k = []; mao(true); }
  function fimMao(t, pts, motivo, s) { if (t >= 0) S.p[t] = Math.min(CD.alvo, S.p[t] + pts); Object.assign(S, { f: 'mao', g: [t, pts, motivo, s, H.m.map(soma)], mh: H.m }); prazo(CD.mao); diz('m', t, pts); }
  const pode = s => H.m[s].some(q => cabe(q, S).some(Boolean));

  function joga(s, i, lado) { // lado 0 esquerda, 1 direita
    if (S.f !== 'joga' || S.v !== s || !(i >= 0 && i < H.m[s].length)) return false;
    const q = H.m[s][i], c = cabe(q, S); if (!c[lado]) lado = 1 - lado; if (!c[lado]) return false;
    const p = pontas(S.c), [a, b] = q; H.m[s].splice(i, 1); S.nm[s]--; S.ps = 0;
    if (!p) { S.c = [[a, b]]; S.ce = 0; } else if (lado) S.c.push(a === p[1] ? [a, b] : [b, a]); else { S.c.unshift(b === p[0] ? [a, b] : [b, a]); S.ce++; }
    diz('j', s, lado);
    if (!H.m[s].length) { const t = batida(q, p); H.s = s; diz('b', s, t); fimMao(dupla(s), BATIDA[t], t, s); return true; }
    S.v = (s + 1) % 4; prazo(CD.vez);
    if (![0, 1, 2, 3].some(pode)) { // trancou: ganha a dupla com menos pontos na mao
      const x = H.m.map(soma), d = x[0] + x[2] - x[1] - x[3], t = d < 0 ? 0 : d > 0 ? 1 : -1; if (t >= 0) H.s = x[t] <= x[t + 2] ? t : t + 2;
      fimMao(t, t < 0 ? 0 : BATIDA.trancou, 'trancou', s);
    }
    return true;
  }
  function passa(s) { const p = pontas(S.c); S.fa[s] |= 1 << p[0] | 1 << p[1]; S.ps++; S.v = (s + 1) % 4; prazo(CD.vez); diz('p', s); }

  function jogadaBot(s) { // livra pedra pesada, guarda variedade e tenta fazer o proximo passar
    const m = H.m[s], prox = (s + 1) % 4, par = (s + 2) % 4; let melhor = null, mv = -1e9;
    m.forEach((q, i) => cabe(q, S).forEach((ok, l) => {
      if (!ok) return; const p = pontas(S.c), resto = m.filter((_, k) => k !== i); let e;
      if (!p) e = [q[0], q[1]]; else { const x = p[l], y = q[0] === x ? q[1] : q[0]; e = l ? [p[0], y] : [y, p[1]]; }
      let v = (q[0] + q[1]) * .16 + (q[0] === q[1] ? 1.6 + q[0] * .15 : 0) + Math.random() * .5;
      for (const x of new Set(e)) { v += resto.filter(k => k.includes(x)).length * .8; if (S.fa[prox] >> x & 1) v += 1.8; if (S.fa[(s + 3) % 4] >> x & 1) v += .5; if (S.fa[par] >> x & 1) v -= 1.2; }
      if (v > mv) { mv = v; melhor = [i, l]; }
    })); return melhor;
  }
  function age() {
    const s = S.v, bot = !S.L[s].i, pd = pode(s), c = [S.r, s, S.c.length, S.ps].join(); if (c !== chave) { chave = c; tb = agora + (pd ? 1000 + Math.random() * 1500 : CD.passa * 1000); }
    if (agora < tb) return; if (!pd) return passa(s);
    if (bot || agora >= S.T) joga(s, ...jogadaBot(s));
  }
  function personagens(jog) { // bots usam personagens que ninguem escolheu
    const u = new Set([...jog.values()].map(d => d?.c | 0)); S.L.forEach(l => { if (!l.i) { if (u.has(l.b)) { l.b = [1, 7, 4, 8, 9, 2, 5, 3, 6, 0].find(k => !u.has(k)); toca(); } u.add(l.b); } });
  }

  return {
    S, get suja() { const x = suja; suja = false; return x; }, get oculto() { return H; },
    // pedidos: C pedra [indice, lado], L trocar de lugar, I comecar, N jogar de novo
    evento(id, t, a, b) {
      const s = S.j[id]?.g ?? -1; if (s < 0) return;
      if (t === 'C') joga(s, a | 0, b === 1 ? 1 : 0);
      else if (t === 'I') { if (S.f === 'espera') { S.T = Math.min(S.T, agora + 800); toca(); } }
      else if (t === 'L') { const q = a | 0; if (S.f === 'espera' && q >= 0 && q < 4 && !S.L[q].i) { S.L[q].i = id; S.L[s].i = ''; S.j[id].g = q; toca(); } }
      else if (t === 'N') { if (S.f === 'fim') { revanche.add(id); if (S.L.every(l => !l.i || revanche.has(l.i))) inicia(); } }
    },
    privado(id) { const s = S.j[id]?.g ?? -1; return s < 0 ? null : { m: H.m[s] }; },
    passo(jog, ag) {
      agora = ag;
      for (const i in S.j) if (!jog.has(i)) { const s = S.j[i].g; if (s >= 0) S.L[s].i = ''; delete S.j[i]; toca(); }
      for (const i of jog.keys()) { if (!S.j[i]) { S.j[i] = { g: -1 }; toca(); } if (S.j[i].g < 0) { const s = ORDEM.find(q => !S.L[q].i); if (s !== undefined) { S.L[s].i = i; S.j[i].g = s; toca(); } } }
      if (!jog.size) return; personagens(jog);
      if (S.f === 'espera') { if (!S.T) { prazo(CD.espera); toca(); } if (agora >= S.T) inicia(); }
      else if (S.f === 'mao') { if (agora >= S.T) { if (Math.max(...S.p) >= CD.alvo) { S.f = 'fim'; prazo(CD.fim); toca(); } else mao(); } }
      else if (S.f === 'fim') { if (agora >= S.T) { Object.assign(S, { f: 'espera', p: [0, 0], c: [], nm: [0, 0, 0, 0], mh: null, g: null }); prazo(CD.espera); toca(); } }
      else age();
    }
  };
}
