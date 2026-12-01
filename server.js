const http = require('http');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const { Client, GatewayIntentBits, Events } = require('discord.js');

const root = __dirname;
const port = Number(process.env.PORT || 3000);
const sessions = new Map();
const SESSION_TIMEOUT = 14000;
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16384) throw new Error('Requête trop volumineuse.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

async function stopSession(id) {
  const session = sessions.get(id);
  if (!session) return;
  sessions.delete(id);
  try { session.client.destroy(); } catch {}
  session.token = null;
}

setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (now - session.lastSeen > SESSION_TIMEOUT) stopSession(id);
  }
}, 3000).unref();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (url.pathname.startsWith('/session/')) {
    if (req.method !== 'POST') return send(res, 405, { message: 'Méthode non autorisée.' });
    let data;
    try { data = await readJson(req); } catch (error) { return send(res, 400, { message: error.message || 'Requête invalide.' }); }
    const id = String(data.sessionId || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return send(res, 400, { message: 'Identifiant de session invalide.' });

    if (url.pathname === '/session/start') {
      const token = String(data.token || '').trim();
      if (!token || token.length > 200) return send(res, 400, { message: 'Token invalide.' });
      await stopSession(id);
      const client = new Client({ intents: [GatewayIntentBits.Guilds] });
      try {
        const ready = new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Délai dépassé pendant la connexion à Discord.')), 20000);
          client.once(Events.ClientReady, user => { clearTimeout(timer); resolve(user); });
          client.once(Events.Error, error => { clearTimeout(timer); reject(error); });
        });
        ready.catch(() => {});
        await client.login(token);
        const user = await ready;
        sessions.set(id, { token, client, lastSeen: Date.now() });
        return send(res, 200, { ok: true, username: user.username, id: user.id });
      } catch (error) {
        try { client.destroy(); } catch {}
        return send(res, 401, { message: 'Discord a refusé la connexion ou le bot ne répond pas. Vérifie le token et réessaie.' });
      }
    }

    if (url.pathname === '/session/heartbeat') {
      const session = sessions.get(id);
      if (!session) return send(res, 410, { message: 'Session du bot terminée.' });
      session.lastSeen = Date.now();
      return send(res, 200, { ok: true });
    }

    if (url.pathname === '/session/stop') {
      await stopSession(id);
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { message: 'Route inconnue.' });
  }

  if (url.pathname.startsWith('/discord/')) {
    if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return send(res, 405, { message: 'Méthode non autorisée.' });
    const id = req.headers['x-botdeck-session'];
    const session = sessions.get(id);
    if (!session) return send(res, 401, { message: 'Session expirée. Reconnecte le bot.' });
    session.lastSeen = Date.now();
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      const upstream = await fetch('https://discord.com/api/v10' + url.pathname.slice('/discord'.length) + url.search, {
        method: req.method,
        headers: {
          Authorization: 'Bot ' + session.token,
          ...(req.headers['content-type'] ? { 'Content-Type': req.headers['content-type'] } : {}),
          ...(req.headers['x-audit-log-reason'] ? { 'X-Audit-Log-Reason': req.headers['x-audit-log-reason'] } : {})
        },
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks)
      });
      res.writeHead(upstream.status, { 'Content-Type': upstream.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' });
      if (upstream.status === 204) return res.end();
      return res.end(Buffer.from(await upstream.arrayBuffer()));
    } catch {
      return send(res, 502, { message: 'Discord est temporairement inaccessible.' });
    }
  }

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { return send(res, 400, { message: 'Chemin invalide.' }); }
  if (pathname === '/') pathname = '/index.html';
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, content) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    res.end(content);
  });
});

server.listen(port, '127.0.0.1', () => console.log(`BotDeck est disponible sur http://localhost:${port}`));

process.on('SIGINT', async () => {
  for (const id of sessions.keys()) await stopSession(id);
  server.close(() => process.exit(0));
});
process.on('SIGTERM', async () => {
  for (const id of sessions.keys()) await stopSession(id);
  server.close(() => process.exit(0));
});
