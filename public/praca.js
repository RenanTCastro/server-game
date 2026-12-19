// Explorar: sinuca (n), boxe (b) e pipa (p) rodando juntos na mesma sala. O estado vai achatado ('n_f', 'b_T'...) para so viajar o que mudou.
// Os pedidos chegam com a letra do jogo na frente: 'nE', 'bP', 'pM'.
export const PARTES = ['n', 'b', 'p'];
export function separa(S) { const o = { n: { j: {} }, b: { j: {} }, p: { j: {} } }; for (const k in S) if (k[1] === '_' && o[k[0]]) o[k[0]][k.slice(2)] = S[k]; for (const k in S.j) { const q = o[k[0]]; if (q) q.j[k.slice(1)] = S.j[k]; } return o; }
export function criaPraca(F, S0, desvio = 0, mapa = 0) { // F: { n: criaSinuca, b: criaBoxe, p: criaPipa }
  const V = S0 ? separa(S0) : {}, ok = k => V[k] && V[k].f ? V[k] : null;
  const M = { n: F.n(ok('n'), desvio, mapa, 'n'), b: F.b(ok('b'), desvio, mapa ? 2 : 0, 'b'), p: F.p(ok('p'), desvio, mapa, 'p', true) }, S = { pr: 1, e: S0?.e || 1, h: S0?.h || '', j: {} };
  const monta = () => { const j = {}; for (const l of PARTES) { const s = M[l].S; for (const k in s) if (k !== 'j') S[l + '_' + k] = s[k]; for (const i in s.j) j[l + i] = s.j[i]; } S.j = j; };
  monta(); let nova = true;
  return {
    S, get suja() { let x = nova; nova = false; for (const l of PARTES) if (M[l].suja) x = true; if (x) monta(); return x; },
    evento(id, t, a, b, c) { if (typeof t !== 'string') return; const l = t.length === 2 ? t[0] : 'n', m = Object.hasOwn(M, l) ? M[l] : null; if (m) m.evento(id, t.slice(-1), a, b, c); },
    passo(jog, ag) { for (const l of PARTES) M[l].passo(jog, ag); }
  };
}
