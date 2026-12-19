// Boxe: dois lutam no ringue e o resto da sala assiste. O mesmo arquivo roda no servidor (Node) e no navegador.
// Cada lutador move o proprio boneco e manda pedidos (soco, defesa, esquiva); quem comanda decide o que acertou.
export const CX = { round: 60, rounds: 3, pausa: 8, conta: 3.4, espera: 15, volta: 1.5, festa: 9, max: 10, meio: 2.55, alto: .95, perto: .82, quedas: 3 };
export const ehBoxe = codigo => codigo[0] === 'L';             // salas de boxe comecam com L
export const RINGUES = [{ x: -19, z: 31, r: 140 * Math.PI / 180 }, { x: 27, z: 40.6, r: -.3217 }, { x: 8, z: -32, r: 0 }]; // o terceiro e o do Explorar na Praca Sant'Ana: la a quadra tem a sinuca
// t: quando o soco chega; fim: quando o braco volta; d: dano; st: folego; a: alcance entre os dois corpos
export const SOCOS = { j: { t: .15, fim: .34, d: 2.9, st: 5, a: 1.34 }, d: { t: .23, fim: .56, d: 5.8, st: 11, a: 1.38 }, g: { t: .30, fim: .70, d: 8.2, st: 15, a: 1.14 }, u: { t: .34, fim: .80, d: 10, st: 18, a: 1.04 } };
const ehBot = id => id[0] === '~', hyp = Math.hypot, lim = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100, R = Math.random;
const novo = () => ({ e: -1, v: 1, h: 100, a: 0, d: 0, g: 0, n: 0, ch: -1, sq: 0 });
export const doRingue = (C, x, z) => { const a = x - C.x, b = z - C.z, c = Math.cos(C.r), s = Math.sin(C.r); return [a * c - b * s, a * s + b * c]; };
export const noMundo = (C, u, v) => { const c = Math.cos(C.r), s = Math.sin(C.r); return [C.x + u * c + v * s, C.z - u * s + v * c]; };

export function criaBoxe(S0, desvio = 0, mapa = 0, pre = '') {
  const C = RINGUES[mapa], S = S0 || { mm: 1, bx: 1, e: 1, h: '', f: 'livre', r: 0, T: 0, p: [0, 0], q: 1, al: 0, at: -1, j: {}, o: {}, l: [null, null], fi: [], qd: null, b: null, u: null, w: null, k: [] };
  if (S0 && S.T) S.T += desvio;
  const nq = () => ({ u: 0, v: 0, x: 0, y: 0, act: null, ate: 0, e0: 0, e1: 0, cdE: 0, gAte: 0, imune: 0, ult: 0, reg: 0, b: { dif: .3, prox: 0, fila: [], lado: 1, tl: 0, viu: 0, sobe: 6 } }), Q = [nq(), nq()], roupa = new Map();
  let suja = true, agora = 0, ant = 0, evN = S.k.reduce((a, q) => Math.max(a, q[0]), 0), conta = 0, tique = 0, resto = CX.round * 1000, tAnt = 0;
  if (S0) { for (const k of [0, 1]) { const o = S.o[S.l[k]?.i]; if (o) [Q[k].u, Q[k].v] = doRingue(C, o[0], o[1]); } tAnt = desvio; }
  const toca = () => { suja = true; }, diz = (t, k, x = 0, y = 0, z = 0) => { S.k.push([++evN, t, k, x, y, z]); if (S.k.length > 14) S.k.shift(); toca(); };
  const lado = id => S.l.findIndex(q => q && q.i === id), dist = () => hyp(Q[0].u - Q[1].u, Q[0].v - Q[1].v), de = k => S.l[k];

  function senta(k, id) { S.l[k] = { i: id, hp: 100, st: 100, kd: 0, pt: 0, c: 0, bl: 0, rp: 0, rk: 0 }; S.j[id].e = k; toca(); }
  function tira(k) { const l = S.l[k]; if (!l) return; if (ehBot(l.i)) { delete S.j[l.i]; delete S.o[l.i]; } else if (S.j[l.i]) { S.j[l.i].e = -1; S.j[l.i].n++; } S.l[k] = null; toca(); }
  function bot(k) { // adversario de mentira: fica mais forte a cada vitoria seguida de quem esta no ringue
    let i; do i = '~' + pre + conta++; while (S.j[i]); const u = new Set(Object.keys(S.j).map(q => roupa.get(q) ?? S.j[q].ch)), L = [7, 1, 3, 9, 4, 6, 5, 8, 2, 0].filter(c => !u.has(c)), o = S.l[1 - k];
    S.j[i] = { ...novo(), ch: L[R() * Math.min(L.length, 6) | 0] ?? 7 }; senta(k, i); Q[k].b = { dif: Math.min(1, .04 + .18 * (S.j[o?.i]?.sq || 0)), prox: 0, fila: [], lado: 1, tl: 0, viu: 0, sobe: 6 };
  }
  function poe() { // cada um no seu canto, de frente para o outro
    for (const k of [0, 1]) if (S.l[k]) { const q = Q[k]; Object.assign(q, { u: k ? 1.25 : -1.25, v: 0, x: 0, y: 0, act: null, ate: 0, e0: 0, e1: 0, gAte: 0 }); S.l[k].bl = 0; S.j[S.l[k].i].n++; if (q.b) { q.b.fila = []; q.b.prox = 0; } } publica();
  }
  function publica() { const o = {}; for (const k of [0, 1]) if (S.l[k] && ehBot(S.l[k].i)) { const q = Q[k], p = Q[1 - k], [x, z] = noMundo(C, q.u, q.v), [a, b] = noMundo(C, p.u, p.v); o[S.l[k].i] = [r2(x), r2(z), r2(Math.atan2(a - x, b - z)), r2(q.x), r2(q.y)]; } S.o = o; toca(); }
  function comeca() { S.r = 1; S.w = null; S.qd = null; for (const l of S.l) Object.assign(l, { hp: 100, st: 100, kd: 0, pt: 0, c: 0, bl: 0, rp: 0, rk: 0 }); resto = CX.round * 1000; poe(); S.f = 'conta'; S.T = agora + CX.conta * 1000; diz('r', -1, 1); }
  function fimRound() {
    const [a, b] = S.l, d = a.rp - b.rp; let x = 10, y = 10; if (a.rk !== b.rk || Math.abs(d) > 3) { if ((a.rk - b.rk) * -30 + d > 0) y = 9 - b.rk; else x = 9 - a.rk; } a.c += Math.max(6, x); b.c += Math.max(6, y); zeraRound(); diz('g', -1, S.r);
    if (S.r >= CX.rounds) return acaba(a.c === b.c ? a.pt === b.pt ? -1 : a.pt > b.pt ? 0 : 1 : a.c > b.c ? 0 : 1, 'pontos');
    S.f = 'pausa'; S.T = agora + CX.pausa * 1000; for (const l of S.l) { l.hp = Math.min(100, l.hp + 22); l.st = 100; l.bl = 0; } resto = CX.round * 1000; S.r++; toca();
  }
  const zeraRound = () => { for (const l of S.l) if (l) l.rp = l.rk = 0; };
  function acaba(g, motivo) {
    S.f = 'fim'; S.qd = null; S.T = agora + CX.festa * 1000; S.w = [g, motivo, g < 0 ? '' : S.l[g].i]; for (const k of [0, 1]) { const j = S.j[S.l[k]?.i]; if (S.l[k]) S.l[k].bl = 0; Q[k].act = null; if (!j) continue; if (g === k) { j.a++; j.sq++; } else if (g >= 0) { j.d++; j.sq = 0; } } diz('f', g);
  }
  function proxima() { // quem ganha fica, se tiver fila
    const g = S.w?.[0] ?? -1, fila = S.fi.filter(i => S.j[i]); S.w = null; S.k = S.k.slice(-2);
    const fica = g >= 0 && fila.length && S.l[g] && !ehBot(S.l[g].i) ? g : -1; for (const k of [0, 1]) if (k !== fica) tira(k); S.f = 'livre'; S.T = 0; S.p = [0, 0];
    for (const k of [0, 1]) if (!S.l[k] && fila.length) senta(k, fila.shift()); S.fi = fila; if (S.l[0] && S.l[1]) comeca(); else if (S.l[0] || S.l[1]) espera(); toca();
  }
  function espera() { S.f = 'espera'; S.T = agora + CX.espera * 1000; const k = S.l[0] ? 0 : 1; Object.assign(Q[k], { u: k ? 1.25 : -1.25, v: 0 }); S.j[S.l[k].i].n++; toca(); }
  function sai(id) { // desistiu ou caiu a conexao
    S.fi = S.fi.filter(i => i !== id); const k = lado(id); toca(); if (k < 0) return;
    if (S.f === 'fim') { tira(k); return; } if (S.f === 'espera' || !S.l[1 - k]) { tira(k); S.f = 'livre'; S.T = 0; return; }
    acaba(1 - k, 'desistiu'); tira(k);
  }

  function soco(k, t) {
    const l = de(k), q = Q[k], s = SOCOS[t]; if (!s || S.f !== 'luta' || !l || agora < q.ate) return false; const cansado = l.st < s.st;
    q.act = { t, em: agora + s.t * 1000 * (cansado ? 1.35 : 1), f: cansado ? .5 : .62 + .38 * l.st / 100, id: ++evN }; q.ate = agora + s.fim * 1000 * (cansado ? 1.35 : 1); l.st = Math.max(0, l.st - s.st); l.bl = 0; q.reg = agora + 450; diz('p', k, t); return true;
  }
  function chega(k) {
    const q = Q[k], a = q.act, s = SOCOS[a.t], o = 1 - k, p = Q[o], v = de(o), l = de(k); q.act = null;
    if (dist() > s.a) return diz('m', k, a.t); if (agora >= p.e0 && agora <= p.e1) { q.ate += 220; return diz('e', o, a.t); }
    let d = s.d * a.f * (.9 + R() * .2); if (v.bl && a.t !== 'u' || v.bl && R() < .5) { const x = d * .16; v.hp = Math.max(1, v.hp - x); v.st = Math.max(0, v.st - d * 1.25); let q_ = 0; if (v.st <= 0) { v.bl = 0; p.ate = agora + 850; p.gAte = agora + 900; q_ = 1; } l.pt += x; l.rp = (l.rp || 0) + x; return diz('b', o, a.t, r2(x), q_); }
    const contra = p.act ? 1 : 0; if (contra) d *= 1.3; if (ehBot(l.i)) d *= .58 + .42 * (q.b.dif ?? .3); v.hp -= d; l.pt += d; l.rp = (l.rp || 0) + d; p.ult = agora; if (contra && a.t !== 'j') p.act = null; if (agora > p.imune) { p.ate = Math.max(p.ate, agora + (a.t === 'j' ? 110 : a.t === 'd' ? 230 : 330)); p.imune = agora + 750; }
    diz('h', o, a.t, r2(d), contra); if (v.hp <= 0) cai(o);
  }
  function cai(k) {
    const l = de(k); l.hp = 0; l.kd++; l.rk = (l.rk || 0) + 1; l.bl = 0; resto = Math.max(1500, S.T - agora); for (const q of Q) q.act = null; diz('q', k, l.kd);
    if (l.kd >= CX.quedas) return acaba(1 - k, 'nocaute técnico'); S.f = 'queda'; S.T = 0; S.qd = [k, 0, 0]; tAnt = agora + 1100; const b = Q[k].b; if (ehBot(l.i)) b.sobe = R() < [0, .92, .6][l.kd] + b.dif * .08 ? 4 + (R() * 5 | 0) : 99; toca();
  }
  function levanta() { const l = de(S.qd[0]); l.hp = l.kd === 1 ? 48 : 34; l.st = 70; const o = de(1 - S.qd[0]); o.st = Math.min(100, o.st + 30); diz('s', S.qd[0]); S.qd = null; poe(); S.f = 'conta'; S.T = agora + CX.volta * 1000; }

  function pensa(k, dt) {
    const q = Q[k], p = Q[1 - k], l = de(k), v = de(1 - k), b = q.b, D = b.dif ?? .3, du = p.u - q.u, dv = p.v - q.v, d = hyp(du, dv) || 1; let alvo = 1.02, vel = 1.75;
    if (S.f !== 'luta') { q.x *= .7; q.y *= .7; return; }
    if (p.act && p.act.id !== b.viu) { b.viu = p.act.id; const r = R(); if (d < 1.45 && agora >= q.ate) { if (r < .26 + .30 * D) { b.bl = agora + 380 + R() * 420; b.fila = []; } else if (r < .34 + .46 * D && agora > q.cdE) esquiva(k, R() < .5 ? -1 : 1); } }
    const bl = agora < (b.bl || 0) && agora >= q.gAte ? 1 : 0; if (bl !== l.bl) { l.bl = bl; toca(); }
    b.tl -= dt; if (b.tl <= 0) { b.tl = .7 + R() * 1.6; b.lado = R() < .5 ? -1 : 1; b.rec = l.st < 26 || l.hp < 25 && R() < .35; } if (b.rec) { alvo = 1.75; }
    if (!bl && agora >= q.ate && agora >= b.prox) {
      if (!b.fila.length && !b.rec && d < 1.36) { const r = R(); b.fila = r < .28 ? ['j'] : r < .5 ? ['j', 'j', 'd'] : r < .68 ? ['j', 'd'] : r < .8 ? ['d', 'g'] : r < .9 ? ['j', 'd', 'g'] : ['g', 'u']; if (R() > .45 + D * .5) b.fila.length = Math.min(2, b.fila.length); }
      if (b.fila.length) { const t = b.fila[0]; if (d > SOCOS[t].a - .05) alvo = .86; else { b.fila.shift(); soco(k, t); b.prox = agora + (b.fila.length ? SOCOS[t].fim * 1000 + 30 : (620 + R() * 1200) * (1.25 - .75 * D)); } if (d > 1.7) b.fila = []; }
    }
    const f = lim((d - alvo) * 4, -1, 1) * vel, s = b.lado * (d < 1.9 ? .75 : .2); if (agora < q.ate && !q.act) { q.x *= .6; q.y *= .6; } const ux = du / d, uy = dv / d, K = 1 - Math.exp(-dt * 8);
    q.x += (f - q.x) * K; q.y += (s - q.y) * K; let fx = ux * q.x - uy * q.y, fy = uy * q.x + ux * q.y; if (agora < q.e1) { fx += -uy * b.es * 2.2; fy += ux * b.es * 2.2; } q.u += fx * dt; q.v += fy * dt;
    const n = hyp(p.u - q.u, p.v - q.v); if (n < CX.perto && n > .01) { q.u = p.u - (p.u - q.u) / n * CX.perto; q.v = p.v - (p.v - q.v) / n * CX.perto; } q.u = lim(q.u, -CX.meio, CX.meio); q.v = lim(q.v, -CX.meio, CX.meio);
  }
  function esquiva(k, d) { const q = Q[k], l = de(k); if (S.f !== 'luta' || !l || agora < q.ate || agora < q.cdE || l.st < 6) return; q.e0 = agora + 30; q.e1 = agora + 430; q.ate = agora + 380; q.cdE = agora + 850; l.st -= 6; l.bl = 0; q.reg = agora + 400; if (q.b) q.b.es = d; diz('d', k, d); }

  return {
    S, get suja() { const x = suja; suja = false; return x; },
    // E entrar no ringue ou na fila, X sair, I lutar ja contra bot, P soco, G defesa, D esquiva, U levantar
    evento(id, t, a) {
      const j = S.j[id] ||= (toca(), novo()), k = lado(id);
      if (t === 'E') { if (k >= 0) return; if (S.fi.includes(id)) { S.fi = S.fi.filter(i => i !== id); toca(); return; } if (S.f === 'livre') { senta(0, id); espera(); } else if (S.f === 'espera') { senta(S.l[0] ? 1 : 0, id); comeca(); } else { S.fi = [...S.fi, id]; toca(); } }
      else if (t === 'X') sai(id); else if (k < 0) return;
      else if (t === 'I') { if (S.f === 'espera') { bot(1 - k); comeca(); } }
      else if (t === 'P') soco(k, a);
      else if (t === 'G') { const l = de(k), b = a === 1 && S.f === 'luta' && agora >= Q[k].gAte && !Q[k].act ? 1 : 0; if (l.bl !== b) { l.bl = b; toca(); } }
      else if (t === 'D') esquiva(k, a === -1 ? -1 : a === 1 ? 1 : 0);
      else if (t === 'U') { if (S.f === 'queda' && S.qd[0] === k && S.qd[1] >= 1) { const q = Q[k]; if (agora < (q.cdU || 0)) return; q.cdU = agora + 70; S.qd[2] = Math.min(1, r2(S.qd[2] + 1 / (de(k).kd === 1 ? 14 : 24))); S.qd = [...S.qd]; toca(); if (S.qd[2] >= 1) levanta(); } }
    },
    passo(jog, ag) {
      const dt = Math.min(.12, ant ? (ag - ant) / 1000 : 0); ant = ag; agora = ag;
      for (const [i, d] of jog) { if (!S.j[i]) { S.j[i] = novo(); toca(); } if (typeof d?.c === 'number') roupa.set(i, d.c); const k = lado(i); if (k >= 0 && d && Number.isFinite(d.x) && Number.isFinite(d.z) && (S.f === 'luta' || S.f === 'queda')) { const [u, v] = doRingue(C, d.x, d.z), q = Q[k]; if (hyp(u, v) < 6) { q.u = lim(u, -CX.meio, CX.meio); q.v = lim(v, -CX.meio, CX.meio); } } }
      for (const i of Object.keys(S.j)) if (!ehBot(i) && !jog.has(i)) { sai(i); delete S.j[i]; roupa.delete(i); toca(); }
      if (!jog.size) return; S.fi = S.fi.filter(i => S.j[i]);
      if (S.f !== 'livre' && S.f !== 'fim' && [0, 1].every(k => !S.l[k] || ehBot(S.l[k].i))) { tira(0); tira(1); S.f = 'livre'; S.T = 0; toca(); }
      if (S.f === 'livre') { if (S.fi.length) proxima(); return; }
      if (S.f === 'espera') { if (agora >= S.T) { bot(S.l[0] ? 1 : 0); comeca(); } return; }
      if (S.f === 'fim') { if (agora >= S.T) proxima(); return; }
      if (!S.l[0] || !S.l[1]) { for (const k of [0, 1]) tira(k); S.f = 'livre'; S.T = 0; return; }
      if (S.f === 'conta') { if (agora >= S.T) { S.f = 'luta'; S.T = agora + resto; diz('a', -1); } }
      else if (S.f === 'pausa') { if (agora >= S.T) { poe(); S.f = 'conta'; S.T = agora + CX.conta * 1000; diz('r', -1, S.r); } }
      else if (S.f === 'queda') {
        if (!(agora - tAnt < 5000)) tAnt = agora;
        if (agora - tAnt >= 1000) { tAnt += 1000; S.qd = [S.qd[0], S.qd[1] + 1, Math.max(0, r2(S.qd[2] - .04))]; diz('n', S.qd[0], S.qd[1]); const l = de(S.qd[0]); if (ehBot(l.i) && S.qd[1] >= Q[S.qd[0]].b.sobe) levanta(); else if (S.qd[1] >= 10) acaba(1 - S.qd[0], 'nocaute'); }
      } else if (S.f === 'luta') {
        for (const k of tique % 2 ? [0, 1] : [1, 0]) { const q = Q[k], l = de(k); if (q.act && agora >= q.act.em) { chega(k); if (S.f !== 'luta') break; } if (agora > q.reg) { const a = l.st; l.st = Math.min(100, l.st + (l.bl ? 9 : 19) * dt); if ((a / 4 | 0) !== (l.st / 4 | 0)) toca(); } if (agora - q.ult > 3500 && l.hp < 70) { const a = l.hp; l.hp = Math.min(70, l.hp + 1.6 * dt); if ((a | 0) !== (l.hp | 0)) toca(); } }
        if (S.f === 'luta' && agora >= S.T) fimRound();
      }
      for (const k of tique % 2 ? [1, 0] : [0, 1]) if (S.l[k] && ehBot(S.l[k].i)) pensa(k, dt);
      tique++;
      if ((tique % 2 === 0 || dt > .05) && S.l.some(l => l && ehBot(l.i))) publica();
    },
    _bots(d0, d1) { // so para teste: dois bots
      S.j.a ||= novo(); for (const k of [0, 1]) { tira(k); bot(k); Q[k].b.dif = [d0, d1][k]; } comeca();
    }
  };
}
