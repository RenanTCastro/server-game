// Servidor do jogo: entrega os arquivos da pasta public e conecta os jogadores de cada sala.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORTA = process.env.PORT || 3000, PASTA = path.join(__dirname, 'public');
const MAX_POR_SALA = 10, MAX_SALAS = 200, ENVIO_MS = 40, MAX_BYTES = 4096, MAX_MSG_SEG = 60;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };

const servidor = http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p.endsWith('/')) p += 'index.html';
  const arq = path.join(PASTA, p);
  if (!arq.startsWith(PASTA + path.sep) || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404).end(); return; }
  fs.stat(arq, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404).end('Nao encontrado'); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    if (req.method === 'HEAD') res.end(); else fs.createReadStream(arq).pipe(res);
  });
});

const salas = new Map(); // codigo -> Map(id -> {ws, d, novo})
const wss = new WebSocketServer({ server: servidor, maxPayload: MAX_BYTES });
const manda = (ws, o) => { if (ws.readyState === 1 && ws.bufferedAmount < 1e6) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const listar = () => ({ t: 'salas', l: [...salas].slice(0, 50).map(([codigo, s]) => ({ codigo, n: s.size })) });
const avisarLobby = () => { const m = JSON.stringify(listar()); for (const ws of wss.clients) if (!ws.sala) manda(ws, m); };

function sair(ws) {
  const s = salas.get(ws.sala); if (!s) return;
  s.delete(ws.id); ws.sala = null;
  const m = JSON.stringify({ t: 'u', j: {}, f: [ws.id] }); for (const j of s.values()) manda(j.ws, m);
  for (const [k, v] of salas) if (!v.size) salas.delete(k);
  avisarLobby();
}

wss.on('connection', ws => {
  ws.id = crypto.randomBytes(6).toString('hex'); ws.sala = null; ws.vivo = true; ws.cota = 0;
  ws.on('pong', () => ws.vivo = true);
  ws.on('error', () => {});
  ws.on('close', () => sair(ws));
  ws.on('message', b => {
    if (++ws.cota > MAX_MSG_SEG) return;
    let m; try { m = JSON.parse(b); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'salas') manda(ws, listar());
    else if (m.t === 'sair') sair(ws);
    else if (m.t === 'entrar' && typeof m.sala === 'string' && /^[A-Z]{4}$/.test(m.sala)) {
      if (ws.sala) sair(ws);
      let s = salas.get(m.sala);
      if (s ? s.size >= MAX_POR_SALA : salas.size >= MAX_SALAS) return manda(ws, { t: 'cheia' });
      if (!s) salas.set(m.sala, s = new Map());
      s.set(ws.id, { ws, d: {}, novo: true }); ws.sala = m.sala;
      manda(ws, { t: 'entrou', id: ws.id, j: Object.fromEntries([...s].map(([k, v]) => [k, v.d])) });
      avisarLobby();
    } else if (m.t === 'e' && ws.sala && m.d && typeof m.d === 'object' && !Array.isArray(m.d)) {
      const j = salas.get(ws.sala)?.get(ws.id); if (j) { j.d = m.d; j.novo = true; }
    }
  });
});

setInterval(() => { // junta as novidades e envia 25 vezes por segundo
  for (const s of salas.values()) {
    const j = {}; let tem = false;
    for (const [k, v] of s) if (v.novo) { j[k] = v.d; v.novo = false; tem = true; }
    if (tem) { const m = JSON.stringify({ t: 'u', j }); for (const v of s.values()) manda(v.ws, m); }
  }
}, ENVIO_MS);
setInterval(() => { for (const ws of wss.clients) ws.cota = 0; }, 1000);
setInterval(() => { for (const ws of wss.clients) { if (!ws.vivo) { ws.terminate(); continue; } ws.vivo = false; ws.ping(); } }, 20000);

servidor.listen(PORTA, () => console.log('Jogo em http://localhost:' + PORTA));
