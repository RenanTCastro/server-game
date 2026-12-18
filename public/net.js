// Transporte do modo online. Duas formas, mesma interface:
//  - dentro do Claude: canal "room" da pagina
//  - no seu servidor: WebSocket em /ws (veja server.js)
// Interface: {tipo, salas(cb), entrar(codigo,nome,aoMudar,aoCair), enviar(estado), sair()}
// No servidor, aoPartida(S, relogio) recebe o estado do modo Bomba; no Claude quem cuida disso e o proprio jogo.
// aoMudar recebe [{id, eu, d}] com o ultimo estado de cada jogador.
import { junta } from './partida.js?v=23e9bb0c03';
export const MAX = 10;
const espera = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('tempo esgotado')), ms))]);

async function peloClaude() {
  const R = await espera(window.claude.use('room'), 15000);
  if (!R) throw new Error('indisponivel');
  let sala = null, para = [], lista = () => {};
  const juntar = ps => {
    const m = new Map();
    for (const p of ps) { const s = p.presence?.sala; if (typeof s === 'string' && /^[A-Z]{4}$/.test(s)) m.set(s, (m.get(s) || 0) + 1); }
    lista([...m].map(([codigo, n]) => ({ codigo, n })));
  };
  R.onPeers(c => juntar(c.peers), () => lista([]));
  return {
    tipo: 'claude',
    salas(cb) { lista = cb; juntar(R.peers()); },
    async entrar(codigo, nome, aoMudar, aoCair) {
      sala = await R.join('sala-' + codigo.toLowerCase());
      const ver = ps => aoMudar(ps.filter(p => p.kind === 'viewer').map(p => ({ id: p.peer, eu: p.sameTab, d: p.presence })));
      para = [sala.onPeers(c => ver(c.peers), () => aoCair(true)), sala.onConnection(ok => aoCair(false, ok))];
      R.presence({ sala: codigo }).catch(() => {});
    },
    enviar(d) { sala?.presence(d).catch(() => {}); },
    sair() { para.forEach(f => f()); para = []; sala?.leave().catch(() => {}); sala = null; R.presence({ sala: null }).catch(() => {}); }
  };
}

async function peloServidor() {
  const url = new URL('ws', location.href); url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'; url.search = url.hash = '';
  let S = null, rede = null;
  let ws, meu = null, jog = new Map(), sala = null, lista = () => {}, ultimas = [], mudou = () => {}, caiu = () => {}, okEntrar = null, antes = {}, ultEv = 0;
  const ver = () => mudou([...jog].map(([id, d]) => ({ id, eu: id === meu, d })));
  const manda = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const liga = () => new Promise((ok, n) => {
    ws = new WebSocket(url);
    ws.onopen = () => { if (sala) manda({ t: 'entrar', sala }); else manda({ t: 'salas' }); ok(); };
    ws.onerror = () => n(new Error('sem conexao'));
    ws.onclose = () => { jog.clear(); caiu(false, false); ver(); setTimeout(() => liga().catch(() => {}), 1500); };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'salas') { ultimas = m.l; lista(m.l); }
      else if (m.t === 'entrou') { meu = m.id; antes = {}; jog = new Map(Object.entries(m.j)); okEntrar?.ok(); okEntrar = null; caiu(false, true); ver(); }
      else if (m.t === 'P') { S = m.S; rede?.aoPartida?.(S, m.a); }
      else if (m.t === 'p') { if (S) { S = junta(S, m); rede?.aoPartida?.(S, m.a); } }
      else if (m.t === 'v') rede?.aoPrivado?.(m.v); // so para mim: minhas cartas no truco
      else if (m.t === 'm') rede?.aoMesas?.(m.m); // Explorar: quem esta nas mesas de truco e domino
      else if (m.t === 'c') rede?.aoSom?.(m.c); // na mesa: como esta o som do carro la na praca
      else if (m.t === 'tudo') { jog = new Map(Object.entries(m.j)); ver(); }
      else if (m.t === 'cheia') { sala = null; okEntrar?.n(new Error('cheia')); okEntrar = null; }
      else if (m.t === 'u') { // so chegam os campos que mudaram
        for (const k in m.j) jog.set(k, { ...jog.get(k), ev: [], ...m.j[k] });
        for (const k of m.f || []) jog.delete(k);
        ver();
      }
    };
  });
  await espera(liga(), 60000); // servidor gratuito pode levar um minuto para acordar
  return rede = {
    tipo: 'servidor', aoPartida: null, aoPrivado: null,
    salas(cb) { lista = cb; cb(ultimas); manda({ t: 'salas' }); },
    entrar(codigo, nome, aoMudar, aoCair) { sala = codigo; S = null; antes = {}; ultEv = 0; mudou = aoMudar; caiu = aoCair; return espera(new Promise((ok, n) => { okEntrar = { ok, n }; manda({ t: 'entrar', sala }); }), 8000); },
    enviar(d) {
      const o = {}; let tem = false;
      for (const k in d) { if (k === 'ev') continue; const v = JSON.stringify(d[k]); if (antes[k] !== v) { antes[k] = v; o[k] = d[k]; tem = true; } }
      const ev = d.ev.filter(e => e[0] > ultEv); if (ev.length) { ultEv = ev[ev.length - 1][0]; o.ev = ev; tem = true; }
      if (tem) manda({ t: 'e', d: o });
    },
    sair() { manda({ t: 'sair' }); sala = null; S = null; jog.clear(); mudou = caiu = () => {}; }
  };
}

let aberto = null;
export function abrirRede() {
  return aberto ||= (typeof window.claude?.use === 'function' ? peloClaude() : peloServidor()).catch(e => { aberto = null; throw e; });
}
