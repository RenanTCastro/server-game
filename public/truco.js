// Regras do truco paulista: 2 contra 2, 3 contra 3 ou 4 contra 4 (S.L tem 4, 6 ou 8 lugares; times alternados). O mesmo arquivo roda no servidor (Node) e no navegador.
// S e publico: todo mundo recebe. As cartas da mao e os sinais ficam em H e so saem por privado(id).
export const CT = { espera: 20, vez: 30, resp: 20, vaza: 2, mao: 4, fim: 30, max: 8 };
export const ehTruco = codigo => codigo[0] === 'T'; // salas de truco comecam com T
export const VALORES = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3']; // da mais fraca para a mais forte
export const NAIPES = ['ouros', 'espadas', 'copas', 'paus'];               // ordem das manilhas, paus (zap) em cima
export const GRITO = { 3: 'TRUCO!', 6: 'SEIS!', 9: 'NOVE!', 12: 'DOZE!' };
// carta = valor * 4 + naipe; -1 = virada para baixo
export const manilha = vira => { const v = Math.floor(vira / 4); return v >= 8 ? 0 : v + 1; }; // virou 2 ou 3: manilha e o 4
export const forca = (c, vira) => c < 0 ? -1 : Math.floor(c / 4) === manilha(vira) ? 100 + c % 4 : c; // mesmo valor: ganha o naipe maior, nao empata
// sinais para o parceiro
export const SINAIS = ['Tenho o zap (paus)', 'Tenho a de copas', 'Tenho a espadilha', 'Tenho a pica-fumo (ouros)', 'Tenho um 3', 'Não tenho nada', 'Pode pedir truco!'];
const SOBE = { 1: 3, 3: 6, 6: 9, 9: 12 }, dupla = s => s % 2, ORDEM = [0, 2, 1, 3, 4, 5, 6, 7], BOTS = [1, 7, 4, 8, 9, 2, 5, 3];

// quem ganhou a mao, dadas as vazas (dupla ou -1 = empate). null = ainda nao acabou, -1 = ninguem
export function vencedor(v) {
  const [a, b, c] = v; if (v.length < 2) return null;
  if (a === -1) return b !== -1 ? b : c === undefined ? null : c;      // empatou a 1a: vale a seguinte; 3 empates, ninguem marca
  if (b === a || b === -1) return a;                                     // ganhou duas, ou empatou a 2a: fica com quem fez a 1a
  return c === undefined ? null : c === -1 ? a : c;                      // 1 a 1: decide na 3a; se empatar, quem fez a 1a
}

export function criaTruco(S0, desvio = 0, mapa = 0, H0 = null) {
  const S = S0 || { e: 1, h: '', f: 'espera', T: 0, j: {}, L: BOTS.slice(0, 4).map(b => ({ i: '', b })), p: [0, 0], d: 0, v: 0, vi: -1, ms: [], hz: [], val: 1, ul: -1, pe: null, on: -1, fe: 0, nm: [0, 0, 0, 0], g: null, k: [], r: 0 };
  if (S0 && S.T) S.T += desvio;
  let H = H0 || { m: S.L.map(() => []), s: S.L.map(() => []) }, suja = true, agora = 0, n = S.k.reduce((a, q) => Math.max(a, q[0]), 0), chave = '', tb = 0, revanche = new Set(), ultS = new Map();
  if (S0 && !H0 && S.f !== 'espera') mao(true);
  const toca = () => { suja = true; };
  function diz(t, s, x = 0) { S.k.push([++n, t, s, x]); if (S.k.length > 10) S.k.shift(); toca(); }
  const N = () => S.L.length, time = s => S.L.map((_, q) => q).filter(q => dupla(q) === dupla(s)), amigos = s => time(s).filter(q => q !== s);
  function tamanho(k) { // muda o numero de lugares; quem ficou sem cadeira senta de novo no passo()
    if (![4, 6, 8].includes(k) || k === N() || Object.keys(S.j).length > k) return;
    while (N() < k) S.L.push({ i: '', b: BOTS[N()] });
    while (N() > k) { const l = S.L.pop(); if (l.i) S.j[l.i].g = -1; }
    S.nm = S.L.map(() => 0); H = { m: S.L.map(() => []), s: S.L.map(() => []) }; toca();
  }
  const acomoda = () => { const g = Object.keys(S.j).length; if (g > N()) tamanho(g > 6 ? 8 : 6); }; // chegou mais gente do que cadeira: a mesa cresce
  const gente = t => S.L.some((l, s) => l.i && dupla(s) === t), prazo = s => { S.T = agora + s * 1000; };

  function mao(mesmo) { const n_ = N(); // embaralha, da 3 cartas para cada um e vira uma
    const B = [...Array(40).keys()]; for (let i = 39; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [B[i], B[j]] = [B[j], B[i]]; }
    H = { m: S.L.map((_, s) => B.slice(s * 3, s * 3 + 3)), s: S.L.map(() => []) };
    if (!mesmo) S.d = (S.d + 1) % n_;
    Object.assign(S, { vi: B[n_ * 3], v: (S.d + 1) % n_, ms: [], hz: [], val: 1, ul: -1, pe: null, on: -1, fe: 0, nm: S.L.map(() => 3), g: null, f: 'joga', r: S.r + 1 });
    const a = S.p[0] === 11, b = S.p[1] === 11;
    if (a && b) S.fe = 1; else if (a || b) { S.on = a ? 0 : 1; S.f = 'onze'; }
    prazo(S.f === 'onze' ? CT.resp : CT.vez); suja = true;
  }
  function inicia() { S.p = [0, 0]; S.d = Math.floor(Math.random() * N()); revanche.clear(); S.k = []; mao(); }
  function fimMao(t, pts, motivo) { if (t >= 0) S.p[t] = Math.min(12, S.p[t] + pts); Object.assign(S, { f: 'mao', g: [t, pts, motivo], pe: null }); prazo(CT.mao); diz('m', t, pts); }

  function joga(s, i, virada) {
    if (S.f !== 'joga' || S.v !== s || !(i >= 0 && i < H.m[s].length)) return false;
    const c = H.m[s].splice(i, 1)[0], cob = virada && S.hz.length > 0 && !S.fe; S.nm[s]--; S.ms.push([s, cob ? -1 : c]); diz('j', s);
    if (S.ms.length < N()) { S.v = (s + 1) % N(); prazo(CT.vez); return true; }
    const fo = S.ms.map(q => forca(q[1], S.vi)), mx = Math.max(...fo), top = S.ms.filter((q, k) => fo[k] === mx), tm = new Set(top.map(q => dupla(q[0]))), g = tm.size > 1 ? -1 : [...tm][0];
    S.hz.push(g); S.v = top[0][0]; S.f = 'vaza'; prazo(CT.vaza); diz('v', g < 0 ? -1 : top[0][0]); return true;
  }
  const podePedir = t => S.val < 12 && S.ul !== t && S.p[0] < 11 && S.p[1] < 11;
  function pede(s) {
    const t = dupla(s);
    if (S.f === 'joga' && S.v === s && podePedir(t)) S.pe = { q: s, t, v: SOBE[S.val] };
    else if (S.f === 'resp' && S.pe.t !== t && S.pe.v < 12) { S.val = S.pe.v; S.ul = S.pe.t; S.pe = { q: s, t, v: SOBE[S.val] }; }
    else return;
    S.f = 'resp'; prazo(CT.resp); diz('t', s, S.pe.v);
  }
  function responde(s, ok) {
    if (S.f !== 'resp' || dupla(s) === S.pe.t) return;
    if (ok) { S.val = S.pe.v; S.ul = S.pe.t; S.pe = null; S.f = 'joga'; prazo(CT.vez); diz('a', s, S.val); }
    else { const { t } = S.pe; diz('c', s); fimMao(t, S.val, 'correu'); }
  }
  function onze(s, ok) { if (S.f !== 'onze' || dupla(s) !== S.on) return; if (ok) { S.val = 3; S.f = 'joga'; prazo(CT.vez); diz('a', s, 3); } else { diz('c', s); fimMao(1 - S.on, 1, 'onze'); } }
  function sinal(s, c) { if (!['joga', 'vaza', 'resp'].includes(S.f) || S.fe || !(c >= 0 && c < SINAIS.length) || agora - (ultS.get(s) || -9e9) < 1500) return; ultS.set(s, agora); n++; for (const p of amigos(s)) H.s[p] = [...H.s[p].filter(q => q[1] !== s), [n, s, c]]; diz('s', s); }

  /* ---- bots ---- */
  const nota = c => { const f = forca(c, S.vi), v = f >= 100 ? .82 + .055 * (f - 100) : [.03, .04, .06, .08, .11, .15, .22, .34, .48, .66][f >> 2] + (f & 3) * .006; return v ** (N() / 4); }; // mais gente na mesa, cada carta vale menos
  function chance(s) { // chance aproximada de a dupla ganhar a mao
    const t = dupla(s), q = H.m[s].map(nota).sort((a, b) => b - a), aj = 1 - amigos(s).reduce((a, p) => { const x = H.s[s].find(q => q[1] === p)?.[2]; return a * (1 - (x === undefined || x > 5 ? .13 : x < 4 ? .30 - .03 * x : x === 4 ? .14 : .02) * (N() > 4 ? .8 : 1)); }, 1), u = a => a === undefined ? 0 : 1 - (1 - a) * (1 - aj), [a, b, c] = [u(q[0]), u(q[1]), u(q[2])], v = S.hz, meu = S.ms.find(k => k[0] === s);
    if (!v.length) return S.ms.length && meu ? 1 - (1 - a) * (1 - b) * .9 : a * b + b * c + a * c - 2 * a * b * c;
    if (v[0] === -1) return a; if (v.length === 1) return v[0] === t ? 1 - (1 - a) * (1 - b) : a * b; return a;
  }
  function cartaBot(s) {
    const m = H.m[s], o = m.map((c, i) => [forca(c, S.vi), i]).sort((a, b) => a[0] - b[0]), t = dupla(s);
    if (!S.ms.length) { if (S.hz.length === 1 && S.hz[0] === t && o.length === 2 && Math.random() < .7) return o[0][1]; return S.hz.length || o[2]?.[0] < 100 ? o[o.length - 1][1] : o[1][1]; }
    const fo = S.ms.map(q => forca(q[1], S.vi)), mx = Math.max(...fo), donos = new Set(S.ms.filter((q, i) => fo[i] === mx).map(q => dupla(q[0])));
    if (donos.size === 1 && donos.has(t) && (S.ms.length === N() - 1 || mx >= 32)) return o[0][1];              // parceiro ja esta ganhando
    const g = o.find(q => q[0] > mx); if (g) return g[1];
    const e = o.find(q => q[0] === mx); if (e && (S.hz[0] === t || !S.hz.length && mx >= 32)) return e[1]; // empatar tambem serve
    return o[0][1];
  }
  const R = () => Math.random();
  function botVez(s, sozinho) {
    if (sozinho && podePedir(dupla(s)) && !(S.ms.length === 0 && S.hz.length === 0 && R() < .5)) { const p = chance(s), lim = S.val === 1 ? .70 : .82; if (p > lim && R() < .6 || R() < .035) return pede(s); }
    const i = cartaBot(s), cob = sozinho && S.hz.length > 0 && S.ms.length === N() - 1 && R() < .1 && i !== undefined && forca(H.m[s][i], S.vi) < Math.max(...S.ms.map(q => forca(q[1], S.vi))); joga(s, i, cob);
  }
  function botResp(s) { const p = Math.max(chance(s), ...amigos(s).map(q => chance(q) * .9)), v = S.pe.v; if (v < 12 && p > .84 && R() < .5) pede(s); else responde(s, p > (v === 3 ? .42 : v === 6 ? .54 : .62) || R() < .07); }
  function botOnze(s) { responde11(s, 1 - time(s).reduce((a, q) => a * (1 - chance(q)), 1) > .62 + .03 * (N() - 4)); }
  const responde11 = (s, ok) => onze(s, ok);

  function age() { // um bot por vez, com um tempo para pensar; gente que demora demais joga no automatico
    const c = [S.r, S.f, S.v, S.ms.length, S.hz.length, S.val, S.pe?.v].join(); if (c !== chave) {
      chave = c; tb = agora + 1100 + R() * 1500;
      if (S.f === 'joga' && !S.hz.length && !S.ms.length && !S.fe && S.val === 1) for (let s = 0; s < N(); s++) if (!S.L[s].i && amigos(s).some(q => S.L[q].i) && R() < .8) { const f = H.m[s].map(k => forca(k, S.vi)).sort((a, b) => b - a)[0]; n++; for (const p of amigos(s)) H.s[p] = [...H.s[p].filter(q => q[1] !== s), [n, s, f >= 100 ? 103 - f : f >> 2 === 9 ? 4 : 5]]; diz('s', s); }
      if (S.f === 'resp' && gente(1 - S.pe.t)) for (let s = 0; s < N(); s++) if (!S.L[s].i && dupla(s) !== S.pe.t) diz('f', s, chance(s) > .45 ? 1 : 0); // o bot parceiro da a opiniao
    }
    if (agora < tb) return; const venceu = agora >= S.T;
    if (S.f === 'joga') { const bot = !S.L[S.v].i; if (bot || venceu) botVez(S.v, bot); }
    else if (S.f === 'resp') { const t = 1 - S.pe.t; if (!gente(t)) botResp((S.pe.q + (R() < .5 ? 1 : N() - 1)) % N()); else if (venceu) responde((S.pe.q + 1) % N(), false); }
    else if (S.f === 'onze') { if (!gente(S.on)) botOnze(S.on); else if (venceu) onze(S.on, true); }
  }
  function personagens(jog) { // bots usam personagens que ninguem escolheu
    const u = new Set([...jog.values()].map(d => d?.c | 0)); S.L.forEach(l => { if (!l.i) { if (u.has(l.b)) { l.b = [1, 7, 4, 8, 9, 2, 5, 3, 6, 0].find(k => !u.has(k)); toca(); } u.add(l.b); } });
  }

  function senta() { for (const i in S.j) if (S.j[i].g < 0) { const s = ORDEM.find(q => q < N() && !S.L[q].i); if (s !== undefined) { S.L[s].i = i; S.j[i].g = s; toca(); } } }
  return {
    S, get suja() { const x = suja; suja = false; return x; }, get oculto() { return H; },
    // pedidos: C carta [indice, virada], U truco ou aumento, R resposta, O mao de 11, S sinal, L trocar de lugar, M tamanho da mesa, I comecar, N jogar de novo
    evento(id, t, a, b) {
      const s = S.j[id]?.g ?? -1; if (s < 0) return;
      if (t === 'C') joga(s, a | 0, b === 1); else if (t === 'U') pede(s); else if (t === 'R') responde(s, a === 1); else if (t === 'O') onze(s, a === 1); else if (t === 'S') sinal(s, a | 0);
      else if (t === 'I') { if (S.f === 'espera') { S.T = Math.min(S.T, agora + 800); toca(); } }
      else if (t === 'L') { const q = a | 0; if (S.f === 'espera' && q >= 0 && q < N() && !S.L[q].i) { S.L[q].i = id; S.L[s].i = ''; S.j[id].g = q; toca(); } }
      else if (t === 'M') { if (S.f === 'espera') { tamanho(a | 0); senta(); } }
      else if (t === 'N') { if (S.f === 'fim') { revanche.add(id); if (S.L.every(l => !l.i || revanche.has(l.i))) { acomoda(); senta(); inicia(); } } }
    },
    privado(id) { const s = S.j[id]?.g ?? -1; return s < 0 ? null : { m: S.fe ? H.m[s].map(() => -1) : H.m[s], pm: S.f === 'onze' && dupla(s) === S.on ? amigos(s).map(q => [q, H.m[q]]) : null, s: H.s[s] }; },
    passo(jog, ag) {
      agora = ag;
      for (const i in S.j) if (!jog.has(i)) { const s = S.j[i].g; if (s >= 0) S.L[s].i = ''; delete S.j[i]; toca(); }
      for (const i of jog.keys()) { if (!S.j[i]) { S.j[i] = { g: -1 }; toca(); } }
      if (S.f === 'espera') acomoda(); senta();
      if (!jog.size) return; personagens(jog);
      if (S.f === 'espera') { if (!S.T) { prazo(CT.espera); toca(); } if (agora >= S.T) inicia(); }
      else if (S.f === 'vaza') { if (agora >= S.T) { const g = vencedor(S.hz); if (g !== null) fimMao(g, g < 0 ? 0 : S.val, 'vazas'); else { S.ms = []; S.f = 'joga'; prazo(CT.vez); toca(); } } }
      else if (S.f === 'mao') { if (agora >= S.T) { if (S.p[0] >= 12 || S.p[1] >= 12) { S.f = 'fim'; prazo(CT.fim); toca(); } else mao(); } }
      else if (S.f === 'fim') { if (agora >= S.T) { S.f = 'espera'; S.p = [0, 0]; S.ms = []; S.nm = S.L.map(() => 0); S.vi = -1; prazo(CT.espera); toca(); } }
      else age();
    }
  };
}
