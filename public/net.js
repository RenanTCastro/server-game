// Transporte do modo online. Duas formas, mesma interface:
//  - dentro do Claude: canal "room" da pagina
//  - no seu servidor: WebSocket em /ws (veja server.js)
// Interface: {tipo, salas(cb), entrar(codigo,nome,aoMudar,aoCair), enviar(estado), sair()}
// aoMudar recebe [{id, eu, d}] com o ultimo estado de cada jogador.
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
  let ws, meu = null, jog = new Map(), sala = null, lista = () => {}, ultimas = [], mudou = () => {}, caiu = () => {}, fim = false, okEntrar = null;
  const ver = () => mudou([...jog].map(([id, d]) => ({ id, eu: id === meu, d })));
  const manda = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const liga = () => new Promise((ok, n) => {
    ws = new WebSocket(url);
    ws.onopen = () => { if (sala) manda({ t: 'entrar', sala }); else manda({ t: 'salas' }); ok(); };
    ws.onerror = () => n(new Error('sem conexao'));
    ws.onclose = () => { jog.clear(); if (fim) return; caiu(false, false); ver(); setTimeout(() => liga().catch(() => {}), 1500); };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'salas') { ultimas = m.l; lista(m.l); }
      else if (m.t === 'entrou') { meu = m.id; jog = new Map(Object.entries(m.j)); okEntrar?.ok(); okEntrar = null; caiu(false, true); ver(); }
      else if (m.t === 'cheia') { sala = null; okEntrar?.n(new Error('cheia')); okEntrar = null; }
      else if (m.t === 'u') { for (const k in m.j) jog.set(k, m.j[k]); for (const k of m.f || []) jog.delete(k); ver(); }
    };
  });
  await espera(liga(), 10000);
  return {
    tipo: 'servidor',
    salas(cb) { lista = cb; cb(ultimas); manda({ t: 'salas' }); },
    entrar(codigo, nome, aoMudar, aoCair) { sala = codigo; mudou = aoMudar; caiu = aoCair; return espera(new Promise((ok, n) => { okEntrar = { ok, n }; manda({ t: 'entrar', sala }); }), 8000); },
    enviar(d) { manda({ t: 'e', d }); },
    sair() { manda({ t: 'sair' }); sala = null; jog.clear(); mudou = caiu = () => {}; }
  };
}

let aberto = null;
export function abrirRede() {
  return aberto ||= (typeof window.claude?.use === 'function' ? peloClaude() : peloServidor()).catch(e => { aberto = null; throw e; });
}
