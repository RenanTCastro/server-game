// Servidor do jogo: entrega os arquivos da pasta public e conecta os jogadores de cada sala.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const { WebSocketServer } = require('ws');

const PORTA = process.env.PORT || 3000, PASTA = path.join(__dirname, 'public');
const MAX_POR_SALA = 10, MAX_SALAS = 200, ENVIO_MS = 33, MAX_BYTES = 4096, MAX_MSG_SEG = 60, FILA_MAX = 32768;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };

/* ---------- arquivos: lista fixa montada ao iniciar, com versao comprimida (.br) quando existe ---------- */
const arquivos = new Map();
(function ler(dir, base) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const c = path.join(dir, f.name);
    if (f.isDirectory()) ler(c, base + f.name + '/');
    else if (!f.name.endsWith('.br')) {
      const dados = fs.readFileSync(c), soma = b => crypto.createHash('sha1').update(b).digest('hex');
      let br = 0; // so usa o .br se ele corresponder ao arquivo atual (vale se voce editar o jogo)
      try { const z = fs.readFileSync(c + '.br'); if (soma(zlib.brotliDecompressSync(z)) === soma(dados)) br = z.length; } catch {}
      arquivos.set(base + f.name, { c, tam: dados.length, br, tag: '"' + soma(dados).slice(0, 16) + '"', tipo: TIPOS[path.extname(c)] || 'application/octet-stream' });
    }
  }
})(PASTA, '/');

const servidor = http.createServer((req, res) => {
  let u; try { u = new URL(req.url, 'http://x'); u.p = decodeURIComponent(u.pathname); } catch { res.writeHead(400).end(); return; }
  const a = arquivos.get(u.p.endsWith('/') ? u.p + 'index.html' : u.p);
  if (!a || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404).end('Nao encontrado'); return; }
  // com ?v=... o navegador guarda o arquivo e nao baixa de novo
  const h = { 'Content-Type': a.tipo, ETag: a.tag, Vary: 'Accept-Encoding', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': u.searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'no-cache' };
  if (req.headers['if-none-match'] === a.tag) { res.writeHead(304, h).end(); return; }
  const br = a.br && /\bbr\b/.test(req.headers['accept-encoding'] || '');
  if (br) h['Content-Encoding'] = 'br';
  h['Content-Length'] = br ? a.br : a.tam;
  res.writeHead(200, h);
  if (req.method === 'HEAD') res.end(); else fs.createReadStream(br ? a.c + '.br' : a.c).on('error', () => res.destroy()).pipe(res);
});

/* ---------- salas ---------- */
// as regras dos modos Bomba, Corrida, Truco e Domino ficam em public/partida.js, corrida.js, truco.js, domino.js e mata.js (mata-mata), os mesmos arquivos que o jogo usa
let regras = null, corrida = null, truco = null, domino = null, mata = null, gol = null, boxe = null, sinuca = null, pipa = null, praca = null;
const carrega = f => import('data:text/javascript;base64,' + fs.readFileSync(path.join(PASTA, f)).toString('base64'));
Promise.all([carrega('partida.js'), carrega('corrida.js'), carrega('truco.js'), carrega('domino.js'), carrega('mata.js'), carrega('golzinho.js'), carrega('boxe.js'), carrega('sinuca.js'), carrega('pipa.js'), carrega('praca.js')]).then(([m, c, t, d, mm, g, l, sn, pp, pr]) => { pipa = pp; praca = pr; sinuca = sn; boxe = l; gol = g; mata = mm; domino = d; regras = m; corrida = c; truco = t; servidor.listen(PORTA, () => console.log('Jogo em http://localhost:' + PORTA)); });
const relogio = () => Math.round(performance.now());
const CAMPOS = new Set(['n', 'c', 'w', 'x', 'z', 'y', 'a', 'p', 'f', 's', 'o', 'h', 'm', 'k', 'd', 'al', 'pr', 'u', 'b', 'bz', 'rx', 'rl', 't', 'bo', 'pa', 'yt', 'ca', 'mi', 'mo', 'pi', 'bb', 'em']);
const limpoSom = y => Array.isArray(y) && typeof y[0] === 'string' && /^[\w-]{11}$/.test(y[0]) && Number.isFinite(y[1]) ? [y[0], y[1]] : 0;
const ehExp = c => c[0] === 'E'; // Explorar: a sinuca roda na sala; truco e dominó ficam nas salas T e D com as mesmas letras
const salas = new Map(); // codigo -> Map(id -> {ws, d: estado completo, muda: campos novos, ev: eventos novos})
const wss = new WebSocketServer({ server: servidor, maxPayload: MAX_BYTES, perMessageDeflate: false });
let conta = 0;
const manda = (ws, o) => { if (ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const listar = () => ({ t: 'salas', l: [...salas].slice(0, 50).map(([codigo, s]) => ({ codigo, n: s.size })) });
const avisarLobby = () => { const m = JSON.stringify(listar()); for (const ws of wss.clients) if (!ws.sala) manda(ws, m); };
const tudo = s => Object.fromEntries([...s].map(([k, v]) => [k, v.d]));

// um erro nas regras de uma sala nunca pode derrubar o servidor: fica so no registro, resumido
const erros = new Map();
function seguro(onde, f) { try { return f(); } catch (e) { const k = onde + ': ' + (e && e.message), n = (erros.get(k) || 0) + 1; if (erros.size < 200) erros.set(k, n); if (n === 1 || n % 1000 === 0) console.error('ERRO (' + n + 'x) ' + k); } }
process.on('uncaughtException', e => seguro('geral', () => { throw e; }));
process.on('unhandledRejection', e => seguro('promessa', () => { throw e; }));
const limpo = v => typeof v === 'string' ? (v.length > 40 || v in Object.prototype ? '' : v) : typeof v === 'number' && isFinite(v) ? v : undefined; // argumentos que vem de fora

function sair(ws) {
  const s = salas.get(ws.sala); if (!s) return;
  s.delete(ws.id); if (!s.size) salas.delete(ws.sala); ws.sala = null;
  const m = JSON.stringify({ t: 'u', j: {}, f: [ws.id] }); for (const j of s.values()) manda(j.ws, m);
  avisarLobby();
}

wss.on('connection', ws => {
  ws.id = (++conta).toString(36); ws.sala = null; ws.vivo = true; ws.cota = 0;
  ws.on('pong', () => ws.vivo = true);
  ws.on('error', () => {});
  ws.on('close', () => sair(ws));
  ws.on('message', b => seguro('mensagem', () => {
    if (++ws.cota > MAX_MSG_SEG) return;
    let m; try { m = JSON.parse(b); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'e' && ws.sala && m.d && typeof m.d === 'object') {
      const j = salas.get(ws.sala)?.get(ws.id); if (!j) return;
      for (const k in m.d) if (CAMPOS.has(k)) { j.d[k] = m.d[k]; (j.muda ||= {})[k] = m.d[k]; }
      if (Array.isArray(m.d.ev)) {
        const s = salas.get(ws.sala); let l = m.d.ev.slice(0, 16);
        if (s.partida) { // pedidos (letra maiuscula) e acertos vao para as regras; pedidos nao sao repassados
          const pedido = e => Array.isArray(e) && typeof e[1] === 'string' && /^[nbp]?[A-Z]$/.test(e[1]);
          for (const e of l) if (Array.isArray(e) && (e[1] === 'h' || pedido(e))) seguro('pedido ' + ws.sala[0] + ' ' + e[1], () => s.partida.evento(ws.id, e[1], limpo(e[2]), limpo(e[3]), limpo(e[4])));
          l = l.filter(e => !pedido(e));
        }
        j.ev.push(...l); if (j.ev.length > 48) j.ev.splice(0, j.ev.length - 48); }
    }
    else if (m.t === 'salas') manda(ws, listar());
    else if (m.t === 'sair') sair(ws);
    else if (m.t === 'entrar' && typeof m.sala === 'string' && /^[A-Z]{4}$/.test(m.sala)) {
      if (ws.sala) sair(ws);
      let s = salas.get(m.sala);
      if (s ? s.size >= (corrida.ehCorrida(m.sala) ? corrida.CR_.max : truco.ehTruco(m.sala) ? truco.CT.max : domino.ehDomino(m.sala) ? domino.CD.max : mata.ehMata(m.sala) || gol.ehGol(m.sala) ? mata.CM.max : boxe.ehBoxe(m.sala) ? boxe.CX.max : sinuca.ehSinuca(m.sala) ? sinuca.CN.max : MAX_POR_SALA) : salas.size >= MAX_SALAS) return manda(ws, { t: 'cheia' });
      if (!s) { salas.set(m.sala, s = new Map()); if (ehExp(m.sala)) { s.partida = praca.criaPraca({ n: sinuca.criaSinuca, b: boxe.criaBoxe, p: pipa.criaPipa }, null, 0, regras.mapaDe(m.sala)); s.ant = {}; } else if (pipa.ehPipa(m.sala)) { s.partida = pipa.criaPipa(null, 0, regras.mapaDe(m.sala)); s.ant = {}; } else if (regras.ehBomba(m.sala)) { s.partida = regras.criaPartida(null, 0, regras.mapaDe(m.sala)); s.ant = {}; } else if (corrida.ehCorrida(m.sala)) { s.partida = corrida.criaCorrida(null, 0, regras.mapaDe(m.sala)); s.ant = {}; } else if (truco.ehTruco(m.sala)) { s.partida = truco.criaTruco(); s.ant = {}; } else if (domino.ehDomino(m.sala)) { s.partida = domino.criaDomino(); s.ant = {}; } else if (mata.ehMata(m.sala)) { s.partida = mata.criaMata(null, 0, regras.mapaDe(m.sala)); s.ant = {}; } else if (gol.ehGol(m.sala)) { s.partida = gol.criaGolzinho(null, 0, regras.mapaDe(m.sala)); s.ant = {}; } else if (boxe.ehBoxe(m.sala)) { s.partida = boxe.criaBoxe(null, 0, regras.mapaDe(m.sala)); s.ant = {}; } else if (sinuca.ehSinuca(m.sala)) { s.partida = sinuca.criaSinuca(null, 0, regras.mapaDe(m.sala)); s.ant = {}; } }
      s.set(ws.id, { ws, d: {}, muda: null, ev: [] }); ws.sala = m.sala; ws.atrasado = false;
      manda(ws, { t: 'entrou', id: ws.id, j: tudo(s) });
      if (s.partida) manda(ws, { t: 'P', S: s.partida.S, a: relogio() });
      avisarLobby();
    }
  }));
});

setInterval(() => { // envia 30 vezes por segundo, so o que mudou e so para quem precisa
  for (const [cod, s] of salas) seguro('sala ' + cod[0], () => {
    let regra = null;
    if (s.partida) {
      const a = relogio(); s.partida.passo(new Map([...s].map(([k, v]) => [k, v.d])), a);
      if (s.partida.suja) { const d = regras.diferenca(s.partida.S, s.ant); if (d) regra = JSON.stringify({ t: 'p', a, ...d }); }
    }
    const novos = [];
    for (const [k, v] of s) if (v.muda || v.ev.length) {
      const o = v.muda || {}; if (v.ev.length) o.ev = v.ev;
      novos.push([k, JSON.stringify(k) + ':' + JSON.stringify(o)]); v.muda = null; v.ev = [];
    }
    for (const [id, v] of s) {
      const ws = v.ws;
      if (ws.bufferedAmount > FILA_MAX) { ws.atrasado = true; continue; } // internet lenta: nao acumula atraso
      if (ws.atrasado) { ws.atrasado = false; v.pv = null; manda(ws, { t: 'tudo', j: tudo(s) }); if (s.partida) manda(ws, { t: 'P', S: s.partida.S, a: relogio() }); continue; }
      if (regra) manda(ws, regra);
      if (s.partida?.privado) { const p = JSON.stringify(s.partida.privado(id)); if (p !== v.pv) { v.pv = p; manda(ws, '{"t":"v","v":' + p + '}'); } } // cartas: cada um so recebe as suas
      let m = ''; for (const [k, t] of novos) if (k !== id) m += (m ? ',' : '') + t;
      if (m) manda(ws, '{"t":"u","j":{' + m + '}}');
    }
  });
}, ENVIO_MS);
setInterval(() => { for (const ws of wss.clients) ws.cota = 0; }, 1000);
setInterval(() => seguro('mesas', () => { // mostra na praca quem esta sentado em cada mesa
  for (const [cod, s] of salas) if (ehExp(cod)) {
    const de = l => [...(salas.get(l + cod.slice(1))?.values() || [])].slice(0, 8).map(v => [typeof v.d.n === 'string' ? v.d.n.slice(0, 14) : '', Number.isInteger(v.d.c) ? v.d.c : 0]);
    const t = JSON.stringify({ t: 'm', m: { T: de('T'), D: de('D') } }); for (const v of s.values()) if (v.ms !== t) { v.ms = t; manda(v.ws, t); }
    const som = { p: null }; let n = -1; // carro de som: vai tambem para quem esta sentado
    for (const { d } of s.values()) { if (Number.isInteger(d.pa) && d.pa > (som.pa || 0)) { som.pa = d.pa; som.yt = limpoSom(d.yt); } if (Array.isArray(d.ca) && d.ca.length === 7 && d.ca.every(Number.isFinite) && d.ca[1] > n) { n = d.ca[1]; som.p = [Math.round(d.ca[2]), Math.round(d.ca[3])]; } }
    const c = JSON.stringify({ t: 'c', c: som }); for (const l of ['T', 'D']) for (const v of salas.get(l + cod.slice(1))?.values() || []) if (v.sm !== c) { v.sm = c; manda(v.ws, c); }
  }
}), 1000);
setInterval(() => { for (const ws of wss.clients) { if (!ws.vivo) { ws.terminate(); continue; } ws.vivo = false; ws.ping(); } }, 20000);

