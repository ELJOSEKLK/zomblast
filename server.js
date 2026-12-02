// ZOMBLAST — servidor online (rankings y reto diario)
// Uso: npm install && npm start   → http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const DATA = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const INDEX = fs.readFileSync(path.join(__dirname, 'index.html'));
const THREEJS = fs.existsSync(path.join(__dirname, 'three.min.js')) ? fs.readFileSync(path.join(__dirname, 'three.min.js')) : null;
const THUMB = fs.existsSync(path.join(__dirname, 'thumb.jpg')) ? fs.readFileSync(path.join(__dirname, 'thumb.jpg')) : null;

let db = { players: {}, ghosts: {} };
try { db = JSON.parse(fs.readFileSync(DATA, 'utf8')); } catch (e) {}
let dirty = false;
setInterval(() => { if (!dirty) return; dirty = false; fs.writeFile(DATA, JSON.stringify(db), () => {}); }, 10000);

const clean = s => String(s || '').replace(/[^\p{L}\p{N}_ .-]/gu, '').trim().slice(0, 16) || 'Cometa';
const num = (v, max) => { v = Number(v); return Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0; };

// ---------- TIENDA: pagos con Stripe (tarjeta, Apple Pay, Google Pay) ----------
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY || '';
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const CURRENCY = (process.env.CURRENCY || 'eur').toLowerCase();
const PACKS = {
  g25:  { gems: 25,  cents: 99,   name: '25 gemas' },
  g80:  { gems: 80,  cents: 299,  name: '80 gemas (+7 extra)' },
  g180: { gems: 180, cents: 599,  name: '180 gemas (+20% extra)' },
  g500: { gems: 500, cents: 1499, name: '500 gemas (+35% extra)' },
};
if (!db.claims) db.claims = {};
const sendJSON = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const readBody = req => new Promise(r => { let b = ''; req.on('data', c => { b += c; if (b.length > 1e4) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(b || '{}')); } catch (e) { r({}); } }); });
async function stripe(method, pathName, params) {
  const body = params ? new URLSearchParams(params).toString() : undefined;
  const r = await fetch('https://api.stripe.com/v1' + pathName, { method, headers: { Authorization: 'Bearer ' + STRIPE_KEY, 'Content-Type': 'application/x-www-form-urlencoded' }, body });
  const j = await r.json(); if (!r.ok) throw new Error(j.error ? j.error.message : 'stripe'); return j;
}
async function api(req, res) {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/shop') return sendJSON(res, 200, { pay: !!STRIPE_KEY, currency: CURRENCY, adsense: process.env.ADSENSE_CLIENT || '', packs: Object.entries(PACKS).map(([id, p]) => ({ id, gems: p.gems, cents: p.cents, name: p.name })) });
  if (u.pathname === '/api/checkout' && req.method === 'POST') {
    if (!STRIPE_KEY) return sendJSON(res, 503, { error: 'Pagos no configurados' });
    const b = await readBody(req), p = PACKS[b.pack], uid = String(b.uid || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
    if (!p || !uid) return sendJSON(res, 400, { error: 'Pack o jugador no válido' });
    const base = PUBLIC_URL || ('https://' + req.headers.host);
    try {
      const s = await stripe('POST', '/checkout/sessions', {
        mode: 'payment', 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': CURRENCY,
        'line_items[0][price_data][unit_amount]': String(p.cents), 'line_items[0][price_data][product_data][name]': 'ZOMBLAST · ' + p.name,
        success_url: base + '/?paid={CHECKOUT_SESSION_ID}', cancel_url: base + '/?paid=cancel',
        client_reference_id: uid, 'metadata[uid]': uid, 'metadata[pack]': b.pack,
      });
      return sendJSON(res, 200, { url: s.url });
    } catch (e) { return sendJSON(res, 502, { error: e.message }); }
  }
  if (u.pathname === '/api/claim' && req.method === 'POST') {
    if (!STRIPE_KEY) return sendJSON(res, 503, { error: 'Pagos no configurados' });
    const b = await readBody(req), sid = String(b.session || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 200), uid = String(b.uid || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
    if (!sid || !uid) return sendJSON(res, 400, { error: 'Datos no válidos' });
    if (db.claims[sid]) return sendJSON(res, 200, { gems: 0, already: true });
    try {
      const s = await stripe('GET', '/checkout/sessions/' + encodeURIComponent(sid));
      if (s.payment_status !== 'paid') return sendJSON(res, 402, { error: 'Pago no completado' });
      if (s.metadata.uid !== uid) return sendJSON(res, 403, { error: 'Este pago es de otro jugador' });
      const p = PACKS[s.metadata.pack]; if (!p) return sendJSON(res, 400, { error: 'Pack desconocido' });
      db.claims[sid] = { uid, pack: s.metadata.pack, t: Date.now() }; dirty = true;
      return sendJSON(res, 200, { gems: p.gems });
    } catch (e) { return sendJSON(res, 502, { error: e.message }); }
  }
  sendJSON(res, 404, { error: 'no' });
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) return void api(req, res).catch(e => sendJSON(res, 500, { error: 'error' }));
  if (req.url === '/' || req.url.startsWith('/?') || req.url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    return res.end(INDEX);
  }
  if (req.url === '/thumb.jpg' && THUMB) { res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=86400' }); return res.end(THUMB); }
  if (req.url === '/three.min.js' && THREEJS) { res.writeHead(200, { 'Content-Type': 'application/javascript', 'Cache-Control': 'max-age=604800' }); return res.end(THREEJS); }
  if (req.url === '/health') { res.writeHead(200); return res.end('ok'); }
  res.writeHead(404); res.end('404');
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });
const rooms = new Map(); // name -> Set(ws)
let cidN = 0;

function board(kind, date) {
  const rows = [];
  for (const [id, p] of Object.entries(db.players)) {
    const score = kind === 'daily' ? (p.dDate === date ? p.dBest : 0) : p.best;
    if (score > 0) rows.push({ id, nick: p.nick, lvl: p.lvl, skin: p.skin, best: p.best, dBest: p.dDate === date ? p.dBest : 0, dDate: p.dDate });
  }
  rows.sort((a, b) => (kind === 'daily' ? b.dBest - a.dBest : b.best - a.best));
  return rows.slice(0, 100);
}

function sendPeers(name) {
  const set = rooms.get(name); if (!set) return;
  const list = [...set].map(c => ({ k: c.cid, p: c.pres[name] || {} }));
  const msg = JSON.stringify({ t: 'peers', room: name, list });
  for (const c of set) if (c.readyState === 1) c.send(msg);
}
const dirtyRooms = new Set();
setInterval(() => { for (const r of dirtyRooms) sendPeers(r); dirtyRooms.clear(); }, 100);
setInterval(() => { const msg = JSON.stringify({ t: 'online', n: wss.clients.size }); for (const c of wss.clients) if (c.readyState === 1) c.send(msg); }, 3000);

wss.on('connection', ws => {
  ws.cid = 'c' + (++cidN); ws.uid = null; ws.pres = {}; ws.rooms = new Set(); ws.rate = 0;
  ws.send(JSON.stringify({ t: 'cid', cid: ws.cid }));
  ws.send(JSON.stringify({ t: 'online', n: wss.clients.size }));
  ws.on('message', raw => {
    if (++ws.rate > 60) return; // ~60 msgs/s máx
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const reply = o => ws.send(JSON.stringify({ ...o, re: m.id }));
    switch (m.t) {
      case 'hi': ws.uid = String(m.uid || '').replace(/[^a-z0-9]/gi, '').slice(0, 40) || null; break;
      case 'run': {
        if (!ws.uid) return reply({ ok: false });
        const d = m.doc || {}, prev = db.players[ws.uid] || {};
        db.players[ws.uid] = {
          nick: clean(d.nick), skin: String(d.skin || 'azul').slice(0, 20), lvl: num(d.lvl, 999),
          best: Math.max(num(prev.best, 2e6), num(d.best, 2e6)),
          dDate: String(d.dDate || '').slice(0, 8),
          dBest: String(d.dDate) === prev.dDate ? Math.max(num(prev.dBest, 2e6), num(d.dBest, 2e6)) : num(d.dBest, 2e6),
          upd: Date.now()
        };
        if (m.ghost && typeof m.ghost.path === 'string' && m.ghost.path.length < 60000) {
          db.ghosts[ws.uid] = { dDate: String(m.ghost.dDate).slice(0, 8), score: num(m.ghost.score, 2e6), nick: clean(m.ghost.nick), skin: String(m.ghost.skin || '').slice(0, 20), path: m.ghost.path };
        }
        dirty = true; reply({ ok: true }); break;
      }
      case 'board': reply({ rows: board(m.kind === 'daily' ? 'daily' : 'global', String(m.date || '')) }); break;
      case 'ghost': { const g = db.ghosts[String(m.uid)]; reply({ g: g && g.dDate === String(m.date) ? g : null }); break; }
      case 'join': {
        const name = String(m.room || '').slice(0, 48); if (!/^[a-z0-9][a-z0-9_.-]*$/.test(name)) return;
        if (!rooms.has(name)) rooms.set(name, new Set());
        rooms.get(name).add(ws); ws.rooms.add(name); dirtyRooms.add(name); break;
      }
      case 'leave': { const name = String(m.room || ''); const s = rooms.get(name); if (s) { s.delete(ws); if (!s.size) rooms.delete(name); else dirtyRooms.add(name); } ws.rooms.delete(name); delete ws.pres[name]; break; }
      case 'p': {
        const name = String(m.room || ''); if (!ws.rooms.has(name) || !m.p || typeof m.p !== 'object' || Array.isArray(m.p)) return;
        const cur = ws.pres[name] || {};
        for (const [k, v] of Object.entries(m.p).slice(0, 40)) { if (k.length > 8) continue; if (v === null) delete cur[k]; else if (typeof v === 'number' && Number.isFinite(v)) cur[k] = v; else if (typeof v === 'string') cur[k] = v.slice(0, 20000); else if (typeof v === 'object') cur[k] = v; }
        if (JSON.stringify(cur).length > 40000) return;
        ws.pres[name] = cur; dirtyRooms.add(name); break;
      }
    }
  });
  ws.on('close', () => { for (const name of ws.rooms) { const s = rooms.get(name); if (s) { s.delete(ws); if (!s.size) rooms.delete(name); else dirtyRooms.add(name); } } });
});
setInterval(() => { for (const c of wss.clients) c.rate = 0; }, 1000);
// limpia rooms de carreras viejas y fantasmas de días pasados
setInterval(() => { const today = new Date().toISOString().slice(0, 10).replace(/-/g, ''); for (const [k, g] of Object.entries(db.ghosts)) if (g.dDate < today - 1) { delete db.ghosts[k]; dirty = true; } }, 3600e3);

server.listen(PORT, () => console.log('ZOMBLAST en http://localhost:' + PORT));
