// Golzinho em equipes, de 1 contra 1 ate 4 contra 4. O mesmo arquivo roda no servidor (Node) e no navegador.
// Tudo em coordenadas do campo: u = comprimento, v = largura, h = altura. Equipe 0 ataca o gol de u positivo, equipe 1 o de u negativo.
// Quem comanda move a bola e os bots; cada jogador move o proprio boneco e manda pedidos (chute, toque, carrinho).
export const CG = { gols: 3, saida: 2.2, festa: 3.6, fim: 30, inicio: 3, max: 8, raio: .13, pega: .85, carrinho: .62, levanta: .75, espera: 3.4, caido: .75 };
export const ehGol = codigo => codigo[0] === 'G';            // salas de golzinho comecam com G
export const CAMPOS = [{ x: -5, z: -60, r: 65 * Math.PI / 180, hx: 12, hz: 4.8, gw: 1.15, gh: 1.35 }, { x: 27, z: 40.6, r: -.3217, hx: 14.7, hz: 8.2, gw: 1.55, gh: 2.2 }];
const RUA = [[0, 1, 3, 4, 9], [2, 5, 6, 7, 8]], ehBot = id => id[0] === '~';
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d, lim = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, r2 = v => Math.round(v * 100) / 100;
export const paraCampo = (C, x, z) => { const a = x - C.x, b = z - C.z, c = Math.cos(C.r), s = Math.sin(C.r); return [a * c - b * s, a * s + b * c]; };
export const paraMundo = (C, u, v) => { const c = Math.cos(C.r), s = Math.sin(C.r); return [C.x + u * c + v * s, C.z - u * s + v * c]; };
const novo = () => ({ e: -1, v: 1, h: 100, a: 0, d: 0, g: 0, s: 0, n: 0, ch: -1, pu: 0, pv: 0 });

// um passo da bola solta. devolve 0 ou 1 = gol da equipe, -2 = bateu na tabela, -1 = nada
export function rolaBola(b, dt, C) { // b = [u, v, h, vu, vv, vh]
  let q = -1; b[0] += b[3] * dt; b[1] += b[4] * dt; b[2] += b[5] * dt; b[5] -= 9.8 * dt;
  if (b[2] <= 0) { b[2] = 0; b[5] = b[5] < -1.1 ? -b[5] * .52 : 0; }
  const s = hyp(b[3], b[4]), no = b[2] < .02, f = s > 0 ? Math.max(0, s - (no ? .9 + s * .55 : s * .08) * dt) / s : 0; b[3] *= f; b[4] *= f;
  const R = CG.raio;
  if (Math.abs(b[1]) > C.hz - R) { b[1] = Math.sign(b[1]) * (C.hz - R); if (b[4] * b[1] > 0) { if (Math.abs(b[4]) > 1.5) q = -2; b[4] *= -.62; } }
  if (Math.abs(b[0]) > C.hx - R) {
    const g = Math.sign(b[0]); if (Math.abs(b[1]) < C.gw - .04 && b[2] < C.gh - .06) return Math.abs(b[0]) > C.hx + R ? (g > 0 ? 0 : 1) : q;
    if (Math.abs(b[0]) < C.hx + .5) { b[0] = g * (C.hx - R); if (b[3] * g > 0) { if (Math.abs(b[3]) > 1.5) q = -2; b[3] *= -.6; } }
  }
  if (b[2] > 5) { b[2] = 5; b[5] = -Math.abs(b[5]) * .3; } return q;
}

export function criaGolzinho(S0, desvio = 0, mapa = 0) {
  const C = CAMPOS[mapa], S = S0 || { mm: 1, gz: 1, e: 1, h: '', f: 'lobby', r: 0, T: 0, p: [0, 0], q: 2, al: CG.gols, at: -1, j: {}, o: {}, b: null, d: '', ba: [0, 0, 0, 0, 0, 0], u: null, w: null, k: [], s0: 0 };
  if (S0 && S.T) S.T += desvio;
  const P = new Map(), roupa = new Map(), prontos = new Set(); // P: id -> {u, v, a (direcao), x, y (velocidade), sl, sx, sy, rec, cai, cd, nao}
  let suja = true, agora = 0, ant = 0, evN = S.k.reduce((a, q) => Math.max(a, q[0]), 0), conta = 0, tique = 0, ult = '', penult = '', desde = 0, disputa = 0;
  const B = [...S.ba], toca = () => { suja = true; }, ids = e => Object.keys(S.j).filter(i => S.j[i].e === e), gente = e => ids(e).filter(i => !ehBot(i)), todos = () => Object.keys(S.j).filter(i => !ehBot(i));
  const lado = e => e === 0 ? 1 : -1, diz = (t, i, x = 0) => { S.k.push([++evN, t, i, x]); if (S.k.length > 12) S.k.shift(); toca(); };
  const pe = id => { let p = P.get(id); if (!p) P.set(id, p = { u: 0, v: 0, a: 0, x: 0, y: 0, sl: 0, sx: 0, sy: 0, rec: 0, cai: 0, cd: 0, nao: 0 }); return p; };

  function bots() {
    for (const e of [0, 1]) {
      let L = ids(e); const X = L.filter(ehBot);
      while (L.length > S.q && X.length) { const i = X.pop(); if (S.d === i) S.d = ''; delete S.j[i]; delete S.o[i]; P.delete(i); L = ids(e); toca(); }
      while (L.length < S.q) { let i; do i = '~' + conta++; while (S.j[i]); const us = L.map(k => S.j[k].s); S.j[i] = { ...novo(), e, s: [0, 1, 2, 3].find(k => !us.includes(k)) ?? 0 }; poe(i); L = ids(e); toca(); }
      const u = new Set(gente(e).map(i => roupa.get(i))); for (const i of ids(e)) if (ehBot(i)) { const j = S.j[i]; if (j.ch < 0 || u.has(j.ch)) { j.ch = RUA[e].find(c => !u.has(c) && !ids(e).some(k => k !== i && S.j[k].ch === c)) ?? RUA[e].find(c => !u.has(c)) ?? RUA[e][0]; toca(); } u.add(j.ch); }
    }
  }
  function equipa() { for (const i of todos()) if (S.j[i].e < 0) { const a = gente(0).length, b = gente(1).length; S.j[i].e = a <= b && a < S.q ? 0 : b < S.q ? 1 : 0; toca(); } }
  function cresce() { const m = Math.max(gente(0).length, gente(1).length, Math.ceil(todos().length / 2)); if (m > S.q) { S.q = Math.min(4, m); toca(); } }
  const lugar = (e, s) => { const n = S.q, sai = S.s0 === e; return s === 0 ? [-lado(e) * (sai ? .9 : 3.2), 0] : n > 1 && s === n - 1 ? [-lado(e) * (C.hx - 1.6), 0] : [-lado(e) * C.hx * .42, (s % 2 ? 1 : -1) * C.hz * .5]; };
  function poe(id) { const j = S.j[id], p = pe(id), [u, v] = lugar(j.e, j.s); Object.assign(p, { u, v, x: 0, y: 0, a: j.e === 0 ? 0 : Math.PI, sl: 0, rec: 0, cai: 0, cd: 0, nao: 0 }); j.n++; j.pu = r2(u); j.pv = r2(v); if (ehBot(id)) S.o[id] = [r2(u), r2(v), r2(p.a), 0, 0]; }
  function saida() { // todo mundo no lugar e bola no meio
    for (const e of [0, 1]) [...gente(e), ...ids(e).filter(ehBot)].forEach((i, n) => { S.j[i].s = n; }); for (const i in S.j) poe(i);
    B.fill(0); S.ba = [0, 0, 0, 0, 0, 0]; S.d = ''; ult = penult = ''; S.f = 'saida'; S.T = agora + CG.saida * 1000; S.r++; toca();
  }
  function inicia() { equipa(); Object.assign(S, { p: [0, 0], w: null, k: [], s0: Math.random() < .5 ? 0 : 1 }); prontos.clear(); for (const i of Object.keys(S.j)) if (ehBot(i)) { delete S.j[i]; delete S.o[i]; } for (const i in S.j) Object.assign(S.j[i], { a: 0, d: 0, g: 0 }); bots(); saida(); }
  function lobby() { for (const i of Object.keys(S.j)) if (ehBot(i)) delete S.j[i]; else S.j[i] = { ...novo(), e: S.j[i].e, n: S.j[i].n }; S.o = {}; Object.assign(S, { f: 'lobby', T: 0, p: [0, 0], w: null, k: [], d: '' }); B.fill(0); prontos.clear(); toca(); }
  function gol(e) {
    S.p[e]++; const f = S.j[ult], contra = f && f.e !== e; if (f && !contra) { f.a++; const q = S.j[penult]; if (q && penult !== ult && q.e === e) q.d++; }
    S.s0 = 1 - e; S.d = ''; B[3] *= .15; B[4] *= .15; B[0] = lim(B[0], -C.hx - .7, C.hx + .7); diz('g', ult, contra ? 1 : 0); S.gl = e; S.f = 'gol'; S.T = agora + CG.festa * 1000; toca();
  }
  function acabou() { const g = S.p[0] > S.p[1] ? 0 : 1, nota = j => j.a * 3 + j.d * 2 + j.g * .5 + (j.e === g ? .2 : 0); S.f = 'fim'; S.T = agora + CG.fim * 1000; S.w = [g, '', Object.keys(S.j).sort((a, b) => nota(S.j[b]) - nota(S.j[a]))[0] || '']; toca(); }

  const podeJogar = p => agora >= p.cai && agora >= p.rec && agora >= p.sl;
  const alcanca = (id, d = 1.2) => S.d === id || !S.d && B[2] < 1.1 && hyp(B[0] - pe(id).u, B[1] - pe(id).v) < d;
  function domina(id) { if (id === S.d) return; S.d = id; desde = agora; if (id !== ult) { penult = ult; ult = id; } toca(); }
  function solta(id, ang, vel, vh) { const p = pe(id); if (S.d === id) { B[0] = p.u + Math.cos(p.a) * .55; B[1] = p.v + Math.sin(p.a) * .55; } B[0] = lim(B[0], -C.hx + .15, C.hx - .15); B[1] = lim(B[1], -C.hz + .15, C.hz - .15); B[2] = Math.max(B[2], .02); B[3] = Math.cos(ang) * vel; B[4] = Math.sin(ang) * vel; B[5] = vh; S.d = ''; p.nao = agora + 380; if (id !== ult) { penult = ult; ult = id; } }
  function chuta(id, forca, ang, sobe) { const p = pe(id); if (S.f !== 'acao' || !podeJogar(p) || !alcanca(id)) return; const v = 9 + 13 * forca; solta(id, ang, v * Math.cos(sobe), v * Math.sin(sobe)); diz('c', id, r2(forca)); }
  function passe(id, ang, alvo) { // para o companheiro mais na direcao em que olha; sem ninguem, um toque curto para a frente
    const p = pe(id); if (S.f !== 'acao' || !podeJogar(p) || !alcanca(id)) return; let m = alvo, mv = -9;
    if (!m) for (const i of ids(S.j[id].e)) if (i !== id) { const q = pe(i), d = hyp(q.u - p.u, q.v - p.v), c = Math.cos(Math.atan2(q.v - p.v, q.u - p.u) - ang); if (c > .1 && c - d * .02 > mv) { mv = c - d * .02; m = i; } }
    if (!m) { solta(id, ang, 6.2, 0); diz('t', id); return; }
    const q = pe(m), d0 = hyp(q.u - p.u, q.v - p.v), t = d0 / 10, u = lim(q.u + q.x * t * .8, -C.hx + .6, C.hx - .6), v = lim(q.v + q.y * t * .8, -C.hz + .6, C.hz - .6), d = hyp(u - p.u, v - p.v);
    solta(id, Math.atan2(v - p.v, u - p.u), lim(4.2 + d * 1.05, 6, 17), 0); q.espera = agora + 1500; diz('t', id);
  }
  function carrinho(id, ang) { const p = pe(id); if (S.f !== 'acao' || !podeJogar(p) || agora < p.cd || S.d === id) return; p.sl = agora + CG.carrinho * 1000; p.rec = p.sl + CG.levanta * 1000; p.cd = agora + CG.espera * 1000; p.sx = Math.cos(ang); p.sy = Math.sin(ang); p.feito = 0; diz('r', id); }
  function deslizando(id) { // pe na bola durante o carrinho
    const p = pe(id), j = S.j[id], dono = S.d, fu = p.u + p.sx * .55, fv = p.v + p.sy * .55; if (p.feito || p.sl - agora < CG.carrinho * 280) return; // so pega no comeco do carrinho
    if (B[2] < .7 && hyp(B[0] - fu, B[1] - fv) < (dono ? .62 : .85) && (!dono || S.j[dono]?.e !== j.e)) {
      p.feito = 1; if (dono && Math.random() > .6) return; // quem esta com a bola escapa 4 em cada 10
      const a = Math.atan2(p.sy, p.sx) + (Math.random() - .5) * .9; if (dono) { const q = pe(dono); q.cai = agora + CG.caido * 1000; q.nao = q.cai; j.g++; diz('q', dono, id); }
      S.d = ''; B[3] = Math.cos(a) * 5; B[4] = Math.sin(a) * 5; B[5] = 1.2; if (id !== ult) { penult = ult; ult = id; } p.nao = agora + 250; diz('b', id);
    }
  }

  /* ---- bots ---- */
  function pensa(id, dt, chega) {
    const j = S.j[id], p = pe(id), e = j.e, L = lado(e), meuG = -L * C.hx, golA = L * C.hx; let tu = p.u, tv = p.v, vel = 4.9;
    if (agora < p.sl) { const k = (p.sl - agora) / (CG.carrinho * 1000), s = 2.5 + 5 * k; p.x = p.sx * s; p.y = p.sy * s; }
    else if (!podeJogar(p) || S.f !== 'acao') { p.x *= .8; p.y *= .8; }
    else {
      const ini = ids(1 - e).map(pe).filter(q => agora >= q.cai), par = ids(e).filter(i => i !== id), perto = (u, v) => ini.reduce((m, q) => Math.min(m, hyp(q.u - u, q.v - v)), 99);
      if (S.d === id) {
        vel = 4.5; const dg = hyp(golA - p.u, p.v), ap = perto(p.u, p.v), ag = Math.atan2(-p.v * .85, golA - p.u), livre = !ini.some(q => { const a = Math.atan2(q.v - p.v, q.u - p.u), d = hyp(q.u - p.u, q.v - p.v); return d < dg && Math.abs(Math.atan2(Math.sin(a - ag), Math.cos(a - ag))) * d < .55; });
        p.pq = (p.pq ?? 0) - dt; if (p.pq <= 0) {
          p.pq = .16 + Math.random() * .14;
          if (dg < C.hx * .95 && (livre && Math.random() < (dg < 6.5 ? .75 : .22) || dg < 3)) { const er = (Math.random() - .5) * (.10 + dg * .016), alvo = Math.atan2((Math.random() - .5) * C.gw * 1.5 - p.v, golA - p.u) + er; return chuta(id, lim(.2 + dg * .045 + Math.random() * .2, .2, .95), alvo, Math.random() < .35 ? .08 + Math.random() * .12 : .01); }
          if (agora - desde > 450 && (ap < 1.9 && Math.random() < .55 || Math.random() < .07)) { let m = null, mv = -1; for (const i of par) { const q = pe(i), d = hyp(q.u - p.u, q.v - p.v), x = (q.u - p.u) * L * .35 + Math.min(4, perto(q.u, q.v)) - Math.abs(d - 6) * .15; if (d > 2 && x > mv) { mv = x; m = i; } } if (m) return passe(id, p.a, m); }
        }
        tu = golA - L * .6; tv = p.v * .35; for (const q of ini) { const du = q.u - p.u, dv = q.v - p.v, d = hyp(du, dv); if (d < 2.6 && du * L > -.4) { const s = Math.sign(p.v - q.v || (Math.random() - .5)); tv += s * (2.8 - d) * 2.2; tu -= L * (2.6 - d) * 1.2; } } tv = lim(tv, -C.hz + .7, C.hz - .7);
      } else {
        const dono = S.d && S.j[S.d], bu = dono ? pe(S.d).u : B[0] + B[3] * .45, bv = dono ? pe(S.d).v : B[1] + B[4] * .45, db = hyp(bu - p.u, bv - p.v), gol_ = chega[e].goleiro === id;
        if (dono?.e === e) { const k = (j.s % 2 ? 1 : -1), f = gol_ ? 0 : 1; tu = f ? lim(pe(S.d).u + L * (2.5 + (j.s % 3) * 1.8), -C.hx + 1.2, C.hx - 2) : meuG + L * C.hx * .45; tv = f ? lim(k * C.hz * .55 + Math.sin(agora / 900 + j.s * 2) * 1.2, -C.hz + .7, C.hz - .7) : B[1] * .3; vel = f ? 4.7 : 3.8; }
        else if (chega[e].perto === id || agora < (p.espera || 0) && !dono) {
          tu = bu - (dono ? L * .35 : 0); tv = bv; vel = 5.35; if (dono && db < 1.9 && agora >= p.cd && agora - desde > 500 && Math.random() < dt * .4) return carrinho(id, Math.atan2(pe(S.d).v + pe(S.d).y * .25 - p.v, pe(S.d).u + pe(S.d).x * .25 - p.u));
          if (!S.d && hyp(B[0] - p.u, B[1] - p.v) < 1 && Math.abs(golA - p.u) < 5 && Math.random() < dt * 5) return chuta(id, .45, Math.atan2(-p.v, golA - p.u), .03);
        } else if (gol_) { const du = Math.max(.9, Math.min(2.8, Math.abs(bu - meuG) * .22)); tu = meuG + L * du; tv = lim(bv * .34 * (C.gw / 1.2), -C.gw * 1.1, C.gw * 1.1); vel = db < 7 ? 5 : 3.6; }
        else { tu = (bu + meuG) / 2 + L * (j.s % 2) * 1.2; tv = lim(bv * .5 + (j.s % 2 ? 1 : -1) * 2, -C.hz + .7, C.hz - .7); vel = 4.5; }
      }
      let du = tu - p.u, dv = tv - p.v; const d = hyp(du, dv); if (d > .12) { du /= d; dv /= d; } else du = dv = 0; const s = Math.min(vel, d * 4), k = 1 - Math.exp(-dt * 7);
      for (const i of par) { const q = pe(i), a = p.u - q.u, b = p.v - q.v, m = hyp(a, b); if (m < 1.3 && m > .01) { du += a / m * (1.3 - m); dv += b / m * (1.3 - m); } }
      p.x += (du * s - p.x) * k; p.y += (dv * s - p.y) * k;
      const al = hyp(p.x, p.y) > .6 ? Math.atan2(p.y, p.x) : Math.atan2(B[1] - p.v, B[0] - p.u), da = Math.atan2(Math.sin(al - p.a), Math.cos(al - p.a)); p.a += da * (1 - Math.exp(-dt * 10));
    }
    p.u = lim(p.u + p.x * dt, -C.hx + .3, C.hx - .3); p.v = lim(p.v + p.y * dt, -C.hz + .3, C.hz - .3);
  }
  function quemVai() { // por equipe: quem corre na bola e quem fica no gol
    const R = [{}, {}], bu = S.d ? pe(S.d).u : B[0] + B[3] * .4, bv = S.d ? pe(S.d).v : B[1] + B[4] * .4;
    for (const e of [0, 1]) { const L = ids(e).filter(i => agora >= pe(i).cai), X = L.filter(ehBot); if (S.q > 1) R[e].goleiro = [...X].sort((a, b) => S.j[b].s - S.j[a].s)[0]; const campo = X.filter(i => i !== R[e].goleiro || hyp(pe(i).u - bu, pe(i).v - bv) < 2.6 || S.d && S.j[S.d]?.e !== e && agora - desde > 4500); R[e].perto = (campo.length ? campo : X).sort((a, b) => hyp(pe(a).u - bu, pe(a).v - bv) - hyp(pe(b).u - bu, pe(b).v - bv))[0]; } return R;
  }
  function bola(dt) {
    if (S.d) { // conduzindo: a bola fica no pe, um pouco a frente
      const p = pe(S.d); if (!S.j[S.d] || agora < p.cai) { S.d = ''; toca(); }
      else {
        const k = 1 - Math.exp(-dt * 16), fu = p.u + Math.cos(p.a) * .55, fv = p.v + Math.sin(p.a) * .55; B[0] += (fu - B[0]) * k; B[1] += (fv - B[1]) * k; B[2] = 0; B[3] = p.x; B[4] = p.y; B[5] = 0;
        if (B[0] * lado(S.j[S.d].e) > C.hx - .12 && Math.abs(B[1]) < C.gw - .1) { gol(B[0] > 0 ? 0 : 1); return; } B[1] = lim(B[1], -C.hz + .13, C.hz - .13); B[0] = lim(B[0], -C.hx + .1, C.hx - .1);
        let tira = ''; if (agora - desde > 550) for (const i of ids(1 - S.j[S.d].e)) { const q = pe(i); if (podeJogar(q) && agora >= q.nao && hyp(q.u - B[0], q.v - B[1]) < .62) tira = i; }
        disputa = tira ? disputa + dt : Math.max(0, disputa - dt * 2); if (disputa > .42) { disputa = 0; const de = S.d; pe(de).nao = agora + 700; S.j[tira].g++; domina(tira); diz('b', tira); } return;
      }
    }
    const n = Math.max(1, Math.ceil(dt / .012)); let g = -1; for (let i = 0; i < n && g < 0; i++) { const q = rolaBola(B, dt / n, C); if (q >= 0) g = q; else if (q === -2) diz('p', ''); } if (g >= 0) return gol(g);
    let m = '', md = CG.pega; const v = hyp(B[3], B[4]); if (B[2] < 1) for (const i in S.j) { const p = pe(i), d = hyp(p.u - B[0], p.v - B[1]); if (S.j[i].e >= 0 && podeJogar(p) && agora >= p.nao && d < (B[2] > .45 || v > 12 ? .5 : md)) { m = i; md = d; } }
    if (m) { if (v > 12.5 || B[2] > .5) { const a = Math.atan2(B[4], B[3]) + Math.PI + (Math.random() - .5) * 2; B[3] = Math.cos(a) * v * .28; B[4] = Math.sin(a) * v * .28; B[5] = Math.min(2, v * .1); pe(m).nao = agora + 220; if (ult !== m && S.j[ult]?.e === S.j[m].e) { penult = ult; ult = m; } diz('b', m); } else domina(m); }
  }

  return {
    S, get suja() { const x = suja; suja = false; return x; },
    // T equipe, M tamanho, I comecar, N voltar a sala, C chute [forca, angulo no campo, subida], P toque [angulo], R carrinho [angulo]
    evento(id, t, a, b, c) {
      const j = S.j[id] ||= (toca(), novo());
      if (t === 'T') { const e = a === 0 || a === 1 ? a : -1; if (e < 0 || e === j.e || S.f === 'fim' || gente(e).length >= (S.f === 'lobby' ? 4 : S.q) || S.f !== 'lobby' && j.e >= 0) return; j.e = e; toca(); if (S.f === 'lobby') cresce(); else entra(id); }
      else if (t === 'M') { const q = a | 0; if (S.f === 'lobby' && q >= 1 && q <= 4 && todos().length <= q * 2 && gente(0).length <= q && gente(1).length <= q) { S.q = q; toca(); } }
      else if (t === 'I') { if (S.f === 'lobby' && !S.T) { S.T = agora + CG.inicio * 1000; toca(); } }
      else if (t === 'N') { if (S.f === 'fim') { prontos.add(id); if (todos().every(i => prontos.has(i))) lobby(); } }
      else if (t === 'C') chuta(id, num(a, 0, 1), num(b, -9, 9), num(c, 0, .7)); else if (t === 'P') passe(id, num(a, -9, 9)); else if (t === 'R') carrinho(id, num(a, -9, 9));
    },
    passo(jog, ag) {
      const dt = Math.min(.12, ant ? (ag - ant) / 1000 : 0); ant = ag; agora = ag;
      for (const [i, d] of jog) { if (!S.j[i]) { S.j[i] = novo(); toca(); } if (typeof d?.c === 'number') roupa.set(i, d.c); if (d && typeof d.x === 'number' && typeof d.z === 'number' && S.f !== 'saida') { const p = pe(i), [u, v] = paraCampo(C, d.x, d.z), a = num(d.a, -9, 9), w = paraMundo(C, 0, 0), fx = -Math.sin(a), fz = -Math.cos(a), [fu, fv] = paraCampo(C, w[0] + fx, w[1] + fz), k = dt > 0 ? 1 - Math.exp(-dt * 12) : 0; if (hyp(u - p.u, v - p.v) < 3 && dt > 0) { p.x += ((u - p.u) / dt - p.x) * k; p.y += ((v - p.v) / dt - p.y) * k; const s = hyp(p.x, p.y); if (s > 9) { p.x *= 9 / s; p.y *= 9 / s; } } p.u = lim(u, -C.hx, C.hx); p.v = lim(v, -C.hz, C.hz); p.a = hyp(p.x, p.y) > 1.2 ? Math.atan2(p.y, p.x) : Math.atan2(fv, fu); } }
      for (const i of todos()) if (!jog.has(i)) { if (S.d === i) S.d = ''; delete S.j[i]; P.delete(i); roupa.delete(i); prontos.delete(i); toca(); }
      if (!jog.size) return;
      if (S.f === 'lobby') { cresce(); if (S.T && agora >= S.T) inicia(); return; }
      if (S.f === 'fim') { if (agora >= S.T) lobby(); return; }
      for (const i of todos()) if (S.j[i].e < 0) { cresce(); equipa(); entra(i); } bots();
      if (S.f === 'saida') { if (agora >= S.T) { S.f = 'acao'; S.T = 0; diz('a', ''); } }
      else if (S.f === 'gol') { const n = 6; for (let i = 0; i < n; i++) { const b = B; b[0] = lim(b[0] + b[3] * dt / n, -C.hx - .8, C.hx + .8); b[1] = lim(b[1] + b[4] * dt / n, -C.gw, C.gw); b[2] = Math.max(0, b[2] - 2 * dt / n); b[3] *= .97; b[4] *= .97; } for (const i in S.j) if (ehBot(i)) pensa(i, dt, [{}, {}]); if (agora >= S.T) { if (Math.max(...S.p) >= CG.gols) acabou(); else saida(); } }
      else { const R = quemVai(); for (const i in S.j) { if (ehBot(i)) pensa(i, dt, R); if (agora < pe(i).sl) deslizando(i); if (S.f !== 'acao') break; } if (S.f === 'acao') bola(dt); }
      if ((++tique % 2 === 0 || dt > .05) && S.f !== 'saida') { const o = {}; for (const i in S.j) if (ehBot(i)) { const p = pe(i); o[i] = [r2(p.u), r2(p.v), r2(Math.atan2(Math.sin(p.a), Math.cos(p.a))), r2(p.x), r2(p.y)]; } S.o = o; S.ba = B.map(r2); toca(); }
    }
  };
  function entra(id) { const e = S.j[id].e, b = ids(e).find(ehBot); if (b) { S.j[id].s = S.j[b].s; if (S.d === b) S.d = ''; delete S.j[b]; delete S.o[b]; P.delete(b); } poe(id); bots(); toca(); }
}
