// Ride Talk signalling server. No dependencies. Run: node server.js
// Serves the page and relays WebRTC setup messages between the two riders in a room.
// Audio itself flows directly between the phones, not through this server.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOM_RE = /^[A-Z0-9]{4,8}$/;
const ID_RE = /^[a-z0-9]{6,32}$/;
const MAX_PER_ROOM = 2;
const rooms = new Map(); // code -> Map(id -> res)

function iceServers() {
  try {
    if (process.env.ICE_SERVERS) return JSON.parse(process.env.ICE_SERVERS);
  } catch (e) {
    console.error('ICE_SERVERS is not valid JSON, using default STUN');
  }
  return [{ urls: 'stun:stun.l.google.com:19302' }];
}

function sse(res, obj) {
  res.write('data: ' + JSON.stringify(obj) + '\n\n');
}

function others(room, id) {
  const peers = rooms.get(room);
  return peers ? [...peers].filter(([pid]) => pid !== id).map(([, r]) => r) : [];
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const room = (url.searchParams.get('room') || '').toUpperCase();
  const id = url.searchParams.get('id') || '';

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    fs.readFile(path.join(__dirname, 'index.html'), (err, data) => {
      if (err) { res.writeHead(500); return res.end('index.html missing'); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/config') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ iceServers: iceServers() }));
  }

  if (req.method === 'GET' && url.pathname === '/events') {
    if (!ROOM_RE.test(room) || !ID_RE.test(id)) { res.writeHead(400); return res.end('bad room or id'); }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    let peers = rooms.get(room);
    if (!peers) { peers = new Map(); rooms.set(room, peers); }
    if (peers.size >= MAX_PER_ROOM && !peers.has(id)) {
      sse(res, { type: 'full' });
      return res.end();
    }
    peers.set(id, res);
    sse(res, { type: 'joined', others: peers.size - 1 });
    others(room, id).forEach((r) => sse(r, { type: 'peer-joined' }));
    const keepAlive = setInterval(() => res.write(': ping\n\n'), 25000);
    req.on('close', () => {
      clearInterval(keepAlive);
      const p = rooms.get(room);
      if (!p) return;
      if (p.get(id) === res) p.delete(id);
      others(room, id).forEach((r) => sse(r, { type: 'peer-left' }));
      if (p.size === 0) rooms.delete(room);
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/signal') {
    if (!ROOM_RE.test(room) || !ID_RE.test(id)) { res.writeHead(400); return res.end('bad room or id'); }
    let body = '';
    req.on('data', (c) => {
      body += c;
      if (body.length > 16384) req.destroy();
    });
    req.on('end', () => {
      let data;
      try { data = JSON.parse(body); } catch (e) { res.writeHead(400); return res.end('bad json'); }
      const peers = rooms.get(room);
      if (!peers || !peers.has(id)) { res.writeHead(404); return res.end('not in room'); }
      others(room, id).forEach((r) => sse(r, { type: 'signal', data }));
      res.writeHead(204);
      res.end();
    });
    return;
  }

  res.writeHead(404);
  res.end('not found');
});

server.listen(PORT, () => console.log('Ride Talk running on port ' + PORT));
