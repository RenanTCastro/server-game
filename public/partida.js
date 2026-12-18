// Regras do modo Bomba. O mesmo arquivo roda no servidor (Node) e, dentro do Claude, no navegador de um dos jogadores.
// S e o estado publico da partida. Tempos em milissegundos, no relogio de quem comanda (agora).
// Equipes: 0 = Rua de Cima (Time A, vermelho), 1 = Rua de Baixo (Time B, azul).
export const CFG = {
  compra: 15, rodada: 120, plantar: 3, explodir: 40, desarmar: 10, kit: 5, entre: 6, fim: 40, inicio: 4,
  vitorias: 5, porEquipe: 5, dinheiro: 800, limite: 16000,
  abate: 300, vitoria: 3250, derrota: 1400, derrotaExtra: 500, derrotaMax: 3400, plantou: 300, plantouPerdeu: 800, desarmou: 300
};
// um item por mapa: onde pode plantar e onde cada equipe nasce. 0 = Praca Santa Isabel, 1 = Praca Sant'Ana
export const LUGARES = [
  { locais: [{ n: '', x: 0, z: 0, r: 6 }], nasc: [{ x: -2, z: 39.6 }, { x: 1, z: -40 }] },
  { locais: [{ n: '', x: -1, z: 12, r: 6 }], nasc: [{ x: -13, z: -37.5 }, { x: -13.5, z: 69 }] }
];
export const mapaDe = codigo => codigo[1] === 'S' ? 1 : 0;     // a segunda letra da sala diz o mapa
export const LOCAIS = LUGARES[0].locais.map(o => ({ ...o })), NASC = LUGARES[0].nasc.map(o => ({ ...o })), RAIO = 5; // os do mapa em uso na tela
export const ITENS = { w2: 1300, w1: 2700, w3: 4750, c: 650, k: 400, g1: 300, g2: 400, g3: 200, g4: 300 }; // armas, colete, kit, granada, molotov, bang, fumaca
export const LIMG = { g1: 1, g2: 1, g3: 2, g4: 1, total: 4 };  // quantas de cada tipo da para carregar
export const ehBomba = codigo => codigo[0] === 'X';            // salas do modo Bomba comecam com X

const SEMG = { g1: 0, g2: 0, g3: 0, g4: 0 };
const novo = () => ({ ...SEMG, e: -1, v: 0, h: 0, c: 0, k: 0, w: 0, m: CFG.dinheiro, a: 0, d: 0, pl: 0, df: 0, g: 0, s: 0 });
const num = (v, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;

export function criaPartida(S0, desvio = 0, mapa = 0) {
  const { locais: LOCAIS, nasc: NASC } = LUGARES[mapa];
  const S = S0 || { e: 1, h: '', f: 'lobby', r: 0, T: 0, p: [0, 0], at: Math.random() < .5 ? 0 : 1, pe: [0, 0], j: {}, b: null, u: null, w: null, k: [] };
  if (S0) { if (S.T) S.T += desvio; if (S.u) S.u.t += desvio; }
  const pos = new Map(), chave = new Map(), fora = new Map(), espera = new Map(), prontos = new Set();
  let suja = true, agora = 0, abateN = S.k.reduce((a, q) => Math.max(a, q[0]), 0), inicioU = null, vazio = [0, 0];
  const toca = () => { suja = true; }, ids = e => Object.keys(S.j).filter(i => S.j[i].e === e), vivos = e => ids(e).filter(i => S.j[i].v);
  const paga = (j, v) => { j.m = Math.min(CFG.limite, j.m + v); };
  const emJogo = () => S.f === 'acao' || S.f === 'plantada';
  const perto = (id, x, z, r) => { const p = pos.get(id); return !!p && Math.hypot(p.x - x, p.z - z) <= r; };

  function equipa() { // quem nao escolheu vai para a equipe menor
    for (const i of ids(-1)) { const a = ids(0).length, b = ids(1).length; S.j[i].e = a <= b ? 0 : 1; }
  }
  function podeIniciar() {
    let a = ids(0).length, b = ids(1).length, l = ids(-1).length; while (l--) a <= b ? a++ : b++;
    return a > 0 && b > 0 && Math.abs(a - b) <= 1;
  }
  function lobby() {
    for (const i in S.j) S.j[i] = { ...novo(), e: S.j[i].e };
    Object.assign(S, { f: 'lobby', r: 0, T: 0, p: [0, 0], pe: [0, 0], b: null, u: null, w: null, k: [] });
    S.at = Math.random() < .5 ? 0 : 1; fora.clear(); prontos.clear(); toca();
  }
  function rodada() {
    S.r++; if (S.r > 1) S.at = 1 - S.at;
    S.f = 'compra'; S.T = agora + CFG.compra * 1000; S.u = S.w = null; espera.clear();
    for (const e of [0, 1]) ids(e).forEach((i, n) => { Object.assign(S.j[i], { v: 1, h: 100, s: n }); });
    const a = ids(S.at); S.b = { s: 1, q: '', x: NASC[S.at].x, z: NASC[S.at].z };
    if (a.length) Object.assign(S.b, { s: 0, q: a[Math.floor(Math.random() * a.length)] });
    toca();
  }
  // s da bomba: 0 carregada, 1 no chao, 2 plantada, 3 explodiu, 4 desarmada
  function solta(id) { const p = pos.get(id) || NASC[S.at]; S.b = { s: 1, q: '', x: p.x, z: p.z }; toca(); }
  function encerra(g, motivo) {
    const l = 1 - g; S.p[g]++;
    for (const i of ids(g)) paga(S.j[i], CFG.vitoria);
    for (const i of ids(l)) paga(S.j[i], Math.min(CFG.derrotaMax, CFG.derrota + CFG.derrotaExtra * S.pe[l]) + (l === S.at && S.b?.s >= 2 ? CFG.plantouPerdeu : 0));
    S.pe[l]++; S.pe[g] = 0; S.w = [g, motivo]; S.u = null; S.f = 'fimr'; S.T = agora + CFG.entre * 1000; toca();
  }
  function confere() { // alguem ficou sem jogadores vivos?
    if (S.f === 'acao') { if (!vivos(S.at).length) encerra(1 - S.at, 'eliminacao'); else if (!vivos(1 - S.at).length) encerra(S.at, 'eliminacao'); }
    else if (S.f === 'plantada' && !vivos(1 - S.at).length) encerra(S.at, 'eliminacao');
  }
  function morre(id, por, cabeca) {
    const j = S.j[id], q = S.j[por]; Object.assign(j, SEMG, { v: 0, h: 0, w: 0, c: 0, k: 0 }); j.d++;
    const inim = q && q !== j && q.e !== j.e; if (inim) { q.a++; paga(q, CFG.abate); }
    S.k.push([++abateN, inim ? por : '', id, cabeca ? 1 : 0]); if (S.k.length > 4) S.k.shift();
    if (S.b?.s === 0 && S.b.q === id) solta(id);
    if (S.u?.q === id) S.u = null;
    toca(); confere();
  }
  function fere(id, por, d, cabeca) {
    const j = S.j[id], q = S.j[por]; if (!j?.v || !(d > 0)) return;
    if (q && q !== j && q.e === j.e) return; // sem dano entre companheiros
    if (j.c > 0 && !cabeca) { const a = Math.min(j.c, Math.ceil(d * .35)); j.c -= a; d -= a; }
    d = Math.round(d); if (q && q !== j) q.g += Math.min(j.h, d); j.h -= d; toca(); if (j.h <= 0) morre(id, por, cabeca);
  }
  function explode() {
    const b = S.b; b.s = 3; encerra(S.at, 'explosao');
    for (const i of [...vivos(0), ...vivos(1)]) { const p = pos.get(i); if (!p) continue; const l = Math.hypot(p.x - b.x, p.z - b.z), d = l < 9 ? 250 : 250 * (1 - (l - 9) / 13); if (d > 4) { S.j[i].c = 0; fere(i, '', d, 0); } }
  }
  function acabou(g, motivo) {
    const L = Object.keys(S.j).filter(i => S.j[i].e >= 0), nota = j => j.a * 2 + j.pl * 2 + j.df * 3 - j.d * .5 + j.g / 500;
    const d = L.sort((a, b) => nota(S.j[b]) - nota(S.j[a]))[0] || '';
    S.f = 'fim'; S.T = agora + CFG.fim * 1000; S.u = null; S.w = [g, motivo, d]; prontos.clear(); toca();
  }

  return {
    S,
    get suja() { const x = suja; suja = false; return x; },
    // pedidos dos jogadores: K chave de retorno, T equipe, I iniciar, N voltar a sala, B comprar, G largar bomba, L lancar granada, h acerto, Q dano de explosao
    evento(id, t, a, b, c) {
      const j = S.j[id] ||= (toca(), novo());
      if (t === 'K' && typeof a === 'string' && a.length > 7 && a.length < 40) {
        chave.set(id, a); const f = fora.get(a);
        if (f && j.e < 0 && S.f !== 'lobby') { fora.delete(a); if (ids(f.e).length < CFG.porEquipe) { Object.assign(j, f, SEMG, { v: 0, h: 0, w: 0, c: 0, k: 0 }); toca(); } }
      } else if (t === 'T') {
        const e = a === 0 || a === 1 ? a : -1;
        if (S.f === 'lobby' ? e >= 0 && e !== j.e && ids(e).length >= CFG.porEquipe : j.e >= 0 || e < 0 || ids(e).length > ids(1 - e).length || ids(e).length >= CFG.porEquipe) return;
        j.e = e; toca();
      } else if (t === 'I') { if (S.f === 'lobby' && !S.T && podeIniciar()) { S.T = agora + CFG.inicio * 1000; toca(); } }
      else if (t === 'N') { if (S.f === 'fim') { prontos.add(id); if (Object.keys(S.j).every(i => prontos.has(i))) lobby(); } }
      else if (t === 'B') {
        const p = Object.hasOwn(ITENS, a) ? ITENS[a] : 0; if (!p || S.f !== 'compra' || !j.v || j.m < p) return;
        if (a === 'c') { if (j.c >= 100) return; j.c = 100; } else if (a === 'k') { if (j.k) return; j.k = 1; } else if (a[0] === 'g') { if (j[a] >= LIMG[a] || j.g1 + j.g2 + j.g3 + j.g4 >= LIMG.total) return; j[a]++; } else { const w = +a[1]; if (j.w === w) return; j.w = w; }
        j.m -= p; toca();
      } else if (t === 'G') { if (S.b?.s === 0 && S.b.q === id && j.v && (S.f === 'acao' || S.f === 'compra') && ids(S.at).length > 1) { solta(id); espera.set(id, agora + 2500); } }
      else if (t === 'L') { const g = 'g' + a; if (emJogo() && j.v && Object.hasOwn(SEMG, g) && j[g] > 0) { j[g]--; toca(); } }
      else if (t === 'h') { const q = S.j[a]; if (emJogo() && j.v && q?.v && q.e !== j.e && a !== id) fere(a, id, num(b, 0, 220), c === 1); }
      else if (t === 'Q') { if (emJogo() && j.v) fere(id, S.j[b] ? b : '', num(a, 0, 200), 0); }
    },
    // jog: Map de id -> ultimo estado enviado pelo jogador
    passo(jog, ag) {
      agora = ag;
      for (const [i, d] of jog) { if (!S.j[i]) { S.j[i] = novo(); toca(); } if (d && typeof d.x === 'number' && typeof d.z === 'number') pos.set(i, d); }
      for (const i in S.j) if (!jog.has(i)) {
        const j = S.j[i]; if (j.e >= 0 && S.f !== 'lobby' && chave.has(i)) { fora.set(chave.get(i), { ...j }); if (fora.size > 30) fora.delete(fora.keys().next().value); }
        if (S.b?.s === 0 && S.b.q === i) solta(i); if (S.u?.q === i) S.u = null;
        delete S.j[i]; pos.delete(i); chave.delete(i); toca(); prontos.delete(i);
      }
      if (!jog.size) return;
      if (S.f === 'lobby') { if (S.T) { if (!podeIniciar()) { S.T = 0; toca(); } else if (agora >= S.T) { equipa(); rodada(); } } return; }
      if (S.f === 'fim') { if (agora >= S.T) lobby(); return; }
      for (const e of [0, 1]) vazio[e] = ids(e).length ? 0 : vazio[e] || agora; // equipe inteira saiu da sala
      for (const e of [0, 1]) if (vazio[e] && agora - vazio[e] > 8000) { vazio = [0, 0]; if (ids(1 - e).length) acabou(1 - e, 'abandono'); else lobby(); return; }
      if (S.f === 'compra' && agora >= S.T) { S.f = 'acao'; S.T = agora + CFG.rodada * 1000; toca(); }
      if (S.f === 'fimr') { if (agora >= S.T) { const g = S.p.findIndex(v => v >= CFG.vitorias); g >= 0 ? acabou(g, S.w[1]) : rodada(); } return; }
      if (S.b.s === 1) for (const i of vivos(S.at)) if (!(espera.get(i) > agora) && perto(i, S.b.x, S.b.z, 1.4)) { S.b = { s: 0, q: i, x: 0, z: 0 }; toca(); break; }
      if (!emJogo()) return;
      confere(); if (!emJogo()) return;
      const planta = S.f === 'acao', u = S.u, usando = i => pos.get(i)?.u === 1;
      if (u) {
        const p = pos.get(u.q);
        if (!S.j[u.q]?.v || !usando(u.q) || !p || inicioU && Math.hypot(p.x - inicioU.x, p.z - inicioU.z) > .8) { S.u = null; toca(); }
        else if (agora - u.t >= u.d) {
          const j = S.j[u.q]; S.u = null;
          if (planta) { const a = num(p.a, -7, 7); S.b = { s: 2, q: u.q, x: Math.round((p.x - Math.sin(a) * .4) * 100) / 100, z: Math.round((p.z - Math.cos(a) * .4) * 100) / 100 }; S.f = 'plantada'; S.T = agora + CFG.explodir * 1000; j.pl++; paga(j, CFG.plantou); toca(); return; }
          S.b.s = 4; j.df++; paga(j, CFG.desarmou); encerra(1 - S.at, 'desarme'); return;
        }
      } else if (planta) { const i = S.b.q; if (S.b.s === 0 && S.j[i]?.v && usando(i) && LOCAIS.some(l => perto(i, l.x, l.z, l.r))) comeca(i, CFG.plantar, 0); }
      else { const i = vivos(1 - S.at).find(i => usando(i) && perto(i, S.b.x, S.b.z, 1.9)); if (i) comeca(i, S.j[i].k ? CFG.kit : CFG.desarmar, 1); }
      if (agora >= S.T) planta ? encerra(1 - S.at, 'tempo') : explode();
    }
  };
  function comeca(i, s, k) { const p = pos.get(i); inicioU = { x: p.x, z: p.z }; S.u = { q: i, t: agora, d: s * 1000, k }; toca(); }
}

// so manda o que mudou desde o ultimo envio
export function diferenca(S, ant) {
  const d = {}, j = {}, f = []; let tem = false;
  for (const k in S) if (k !== 'j') { const v = JSON.stringify(S[k]); if (ant[k] !== v) { ant[k] = v; d[k] = S[k]; tem = true; } }
  const A = ant.j ||= {};
  for (const i in S.j) { const a = A[i] ||= {}; for (const k in S.j[i]) if (a[k] !== S.j[i][k]) { a[k] = S.j[i][k]; (j[i] ||= {})[k] = S.j[i][k]; tem = true; } }
  for (const i in A) if (!S.j[i]) { delete A[i]; f.push(i); tem = true; }
  return tem ? { d, j, f } : null;
}
export function junta(S, m) {
  const n = { ...S, ...m.d, j: { ...S.j } };
  for (const i in m.j) n.j[i] = { ...n.j[i], ...m.j[i] };
  for (const i of m.f || []) delete n.j[i];
  return n;
}
