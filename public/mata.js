// Regras do Mata-mata em equipes, de 1 contra 1 ate 4 contra 4. O mesmo arquivo roda no servidor (Node) e no navegador.
// Equipes: 0 = Rua de Cima, 1 = Rua de Baixo. Lugar vazio vira bot (id comeca com ~).
// Os bots sao movidos pelo aparelho de um dos jogadores (S.pil); so ele pode mandar H (dano causado por bot ou sofrido por bot).
export const CM = { tempo: 480, porGente: 10, volta: 4, protege: 2.5, troca: 12, fim: 30, inicio: 3, max: 8 };
export const ehMata = codigo => codigo[0] === 'M';             // salas de mata-mata comecam com M
export const RUA = [[0, 1, 3, 4, 9], [2, 5, 6, 7, 8]];         // personagens de cada rua, usados pelos bots
export const ehBot = id => id[0] === '~';
const BASES = [[{ x: -2, z: 39.6 }, { x: 1, z: -40 }], [{ x: -13, z: -37.5 }, { x: -13.5, z: 69 }]];
const num = (v, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;
const novo = () => ({ e: -1, v: 0, h: 0, c: 0, k: 0, w: 1, m: 0, a: 0, d: 0, g: 0, g1: 0, g2: 0, g3: 0, g4: 0, s: 0, b: 0, pr: 0, n: 0, ch: -1 });

export function criaMata(S0, desvio = 0, mapa = 0) {
  const S = S0 || { mm: 1, e: 1, h: '', f: 'lobby', r: 0, T: 0, p: [0, 0], q: 2, al: 20, at: -1, pil: '', j: {}, b: null, u: null, w: null, k: [] };
  if (S0 && S.T) S.T += desvio;
  const pos = new Map(), volta = new Map(), prot = new Map(), nasceu = new Map(), roupa = new Map(), dor = new Map(), prontos = new Set();
  let tr = 0, suja = true, agora = 0, abateN = S.k.reduce((a, q) => Math.max(a, q[0]), 0), conta = 0;
  const toca = () => { suja = true; }, ids = e => Object.keys(S.j).filter(i => S.j[i].e === e), gente = e => ids(e).filter(i => !ehBot(i)), todos = () => Object.keys(S.j).filter(i => !ehBot(i));

  function nasce(id) { // na base da equipe; se tiver inimigo em cima, na outra ponta da praca
    const j = S.j[id], B = BASES[mapa], perigo = b => Object.keys(S.j).some(i => S.j[i].e !== j.e && S.j[i].e >= 0 && S.j[i].v && pos.get(i) && Math.hypot(pos.get(i).x - b.x, pos.get(i).z - b.z) < 17);
    const b = perigo(B[j.e]) && !perigo(B[1 - j.e]) ? 1 - j.e : j.e;
    Object.assign(j, { v: 1, h: 100, b, s: (j.s + 1) % 5, g1: 1, g2: 0, g3: 1, g4: 0, pr: 1, n: j.n + 1 }); pos.set(id, B[b]); volta.delete(id); prot.set(id, agora + CM.protege * 1000); nasceu.set(id, agora); toca();
  }
  function bots() { // completa as equipes e tira bot que sobra
    for (const e of [0, 1]) {
      let L = ids(e); const B = L.filter(ehBot);
      while (L.length > S.q && B.length) { const i = B.pop(); delete S.j[i]; pos.delete(i); volta.delete(i); L = ids(e); toca(); }
      while (L.length < S.q) { let i; do i = '~' + conta++; while (S.j[i]); S.j[i] = { ...novo(), e, s: L.length, w: [1, 1, 2, 1, 3][conta % 5] }; volta.set(i, agora + 600 * L.length); L = ids(e); toca(); }
      const u = new Set(gente(e).map(i => roupa.get(i))); for (const i of ids(e)) if (ehBot(i)) { const j = S.j[i]; if (j.ch < 0 || u.has(j.ch)) { j.ch = RUA[e].find(c => !u.has(c) && !ids(e).some(k => k !== i && S.j[k].ch === c)) ?? RUA[e].find(c => !u.has(c)) ?? RUA[e][0]; toca(); } u.add(j.ch); }
    }
  }
  function equipa() { for (const i of todos()) if (S.j[i].e < 0) { const a = gente(0).length, b = gente(1).length; S.j[i].e = a <= b && a < S.q ? 0 : b < S.q ? 1 : 0; toca(); } }
  function cresce() { const g = todos().length, m = Math.max(gente(0).length, gente(1).length, Math.ceil(g / 2)); if (m > S.q) { S.q = Math.min(4, m); S.al = S.q * CM.porGente; toca(); } }
  function inicia() {
    equipa(); Object.assign(S, { f: 'acao', T: agora + CM.tempo * 1000, p: [0, 0], al: S.q * CM.porGente, w: null, k: [], r: S.r + 1 }); prontos.clear(); volta.clear();
    for (const i of Object.keys(S.j)) if (ehBot(i)) delete S.j[i];
    for (const e of [0, 1]) gente(e).forEach((i, n) => { Object.assign(S.j[i], { a: 0, d: 0, g: 0, s: n }); });
    bots(); for (const i in S.j) nasce(i);
  }
  function lobby() { for (const i of Object.keys(S.j)) if (ehBot(i)) delete S.j[i]; else S.j[i] = { ...novo(), e: S.j[i].e, w: S.j[i].w, n: S.j[i].n }; Object.assign(S, { f: 'lobby', T: 0, p: [0, 0], w: null, k: [] }); prontos.clear(); toca(); }
  function acabou() {
    const g = S.p[0] === S.p[1] ? -1 : S.p[0] > S.p[1] ? 0 : 1, nota = j => j.a * 2 - j.d + j.g / 400;
    S.f = 'fim'; S.T = agora + CM.fim * 1000; S.w = [g, '', Object.keys(S.j).sort((a, b) => nota(S.j[b]) - nota(S.j[a]))[0] || '']; toca();
  }
  function fere(id, por, d, cabeca) {
    const j = S.j[id], q = S.j[por]; if (S.f !== 'acao' || !j?.v || !(d > 0) || j.pr) return;
    if (q && q !== j && q.e === j.e) return; // sem dano entre companheiros
    d = Math.round(d); if (q && q !== j) q.g += Math.min(j.h, d); j.h -= d; toca(); dor.set(id, agora); if (j.h > 0) return;
    Object.assign(j, { v: 0, h: 0, g1: 0, g2: 0, g3: 0, g4: 0 }); j.d++; volta.set(id, agora + CM.volta * 1000);
    const inim = q && q !== j; if (inim) { q.a++; S.p[q.e]++; } else S.p[1 - j.e]++;
    S.k.push([++abateN, inim ? por : '', id, cabeca ? 1 : 0]); if (S.k.length > 6) S.k.shift();
    if (Math.max(...S.p) >= S.al) acabou();
  }
  const perdeProt = id => { const j = S.j[id]; if (j?.pr) { j.pr = 0; prot.delete(id); toca(); } };

  return {
    S, get suja() { const x = suja; suja = false; return x; },
    // T equipe, M tamanho, I comecar, N voltar a sala, B trocar de arma, L usou granada, h acerto, Q dano em mim, H dano dos bots ou nos bots
    evento(id, t, a, b, c) {
      const j = S.j[id] ||= (toca(), novo());
      if (t === 'T') {
        const e = a === 0 || a === 1 ? a : -1; if (e < 0 || e === j.e || gente(e).length >= (S.f === 'lobby' ? 4 : S.q)) return; if (S.f === 'fim') return;
        if (S.f === 'acao' && j.e >= 0) return; j.e = e; toca(); if (S.f === 'lobby') cresce(); else { bots(); volta.set(id, agora + 1000); }
      } else if (t === 'M') { const q = a | 0; if (S.f === 'lobby' && q >= 1 && q <= 4 && todos().length <= q * 2 && gente(0).length <= q && gente(1).length <= q) { S.q = q; S.al = q * CM.porGente; toca(); } }
      else if (t === 'I') { if (S.f === 'lobby' && !S.T) { S.T = agora + CM.inicio * 1000; toca(); } }
      else if (t === 'N') { if (S.f === 'fim') { prontos.add(id); if (todos().every(i => prontos.has(i))) lobby(); } }
      else if (t === 'B') { const w = a === 'w1' ? 1 : a === 'w2' ? 2 : a === 'w3' ? 3 : 0; if (w && j.e >= 0 && (!j.v || agora - (nasceu.get(id) || 0) < CM.troca * 1000)) { j.w = w; toca(); } }
      else if (t === 'L') { const g = 'g' + a; perdeProt(id); if (S.f === 'acao' && j.v && (a === 1 || a === 3) && j[g] > 0) { j[g]--; toca(); } }
      else if (t === 'h') { perdeProt(id); const q = S.j[a]; if (j.v && q?.v && a !== id) fere(a, id, num(b, 0, 220), c === 1); }
      else if (t === 'Q') { if (j.v) fere(id, S.j[b] ? b : '', num(a, 0, 200), 0); }
      else if (t === 'H') { if (id === S.pil && S.j[a] && (ehBot(a) || ehBot(String(c)))) { if (ehBot(String(c))) perdeProt(c); fere(a, S.j[c] ? c : '', num(b, 0, 200), 0); } }
    },
    passo(jog, ag) {
      agora = ag;
      for (const [i, d] of jog) { if (!S.j[i]) { S.j[i] = novo(); toca(); } if (d && typeof d.x === 'number' && typeof d.z === 'number') pos.set(i, d); if (typeof d?.c === 'number') roupa.set(i, d.c); }
      for (const i of todos()) if (!jog.has(i)) { delete S.j[i]; for (const m of [pos, volta, prot, nasceu, roupa]) m.delete(i); prontos.delete(i); toca(); }
      if (!jog.size) return;
      const bom = i => jog.has(i) && jog.get(i)?.al !== 2; if (!bom(S.pil)) { const p = [...jog.keys()].find(bom) ?? (jog.has(S.pil) ? S.pil : [...jog.keys()][0]); if (p !== S.pil) { S.pil = p; toca(); } }
      const bo = jog.get(S.pil)?.bo; if (Array.isArray(bo)) for (const q of bo.slice(0, 8)) if (Array.isArray(q) && S.j[q[0]] && ehBot(String(q[0]))) pos.set(q[0], { x: num(q[1], -200, 200), z: num(q[2], -200, 200) });
      if (S.f === 'lobby') { cresce(); if (S.T && agora >= S.T) inicia(); return; }
      if (S.f === 'fim') { if (agora >= S.T) lobby(); return; }
      if (todos().some(i => S.j[i].e < 0)) { cresce(); for (const i of todos()) if (S.j[i].e < 0) { equipa(); volta.set(i, agora + 800); } }
      bots();
      for (const i in S.j) { const j = S.j[i]; if (j.v) { if (j.pr && agora >= (prot.get(i) || 0)) perdeProt(i); } else { if (!volta.has(i)) volta.set(i, agora + CM.volta * 1000); if (agora >= volta.get(i)) nasce(i); } }
      if (agora >= tr) { tr = agora + 500; for (const i in S.j) { const j = S.j[i]; if (j.v && j.h < 100 && agora - (dor.get(i) || 0) > 5000) { j.h = Math.min(100, j.h + 5); toca(); } } } // vida volta aos poucos
      if (agora >= S.T) acabou();
    }
  };
}
