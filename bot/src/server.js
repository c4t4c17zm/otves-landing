/*
 * HTTP-эндпоинт для формы на сайте.
 *   POST /lead     — JSON заявки { name, phone, type, area, comment, page, utm }
 *   GET  /health   — проверка, что сервис жив
 * Слушает 127.0.0.1: снаружи к нему ходят через nginx с HTTPS.
 */
import http from 'node:http';
import { config } from './config.js';
import { parseLead } from './lead.js';
import { sendLeadToAdmin } from './bot.js';

const MAX_BODY = 10 * 1024;
const hits = new Map(); // ip -> [время запросов]

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < config.rateLimit.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > config.rateLimit.max;
}

// Чистим счётчики, чтобы память не росла
setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of hits) {
    if (times.every((t) => now - t >= config.rateLimit.windowMs)) hits.delete(ip);
  }
}, 60 * 1000).unref();

function clientIp(req) {
  if (config.trustProxy && req.headers['x-real-ip']) return String(req.headers['x-real-ip']);
  return req.socket.remoteAddress || 'unknown';
}

function corsHeaders(origin) {
  const allowed = !config.allowedOrigins.length || config.allowedOrigins.includes(origin);
  return {
    allowed,
    headers: allowed && origin
      ? {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        }
      : { Vary: 'Origin' },
  };
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const origin = String(req.headers.origin || '').replace(/\/$/, '');
    const cors = corsHeaders(origin);

    if (url.pathname === '/health' && req.method === 'GET') {
      return send(res, 200, { ok: true });
    }

    if (url.pathname !== '/lead') return send(res, 404, { ok: false, error: 'Not found' });

    if (req.method === 'OPTIONS') {
      res.writeHead(cors.allowed ? 204 : 403, cors.headers);
      return res.end();
    }
    if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'Method not allowed' }, cors.headers);
    if (!cors.allowed) return send(res, 403, { ok: false, error: 'Origin not allowed' }, cors.headers);

    const ip = clientIp(req);
    if (rateLimited(ip)) {
      return send(res, 429, { ok: false, error: 'Слишком много заявок, попробуйте позже' }, cors.headers);
    }

    let raw;
    try {
      raw = JSON.parse(await readBody(req));
    } catch (err) {
      return send(res, err.status || 400, { ok: false, error: 'Bad request' }, cors.headers);
    }

    const parsed = parseLead(raw);
    if (parsed.spam) return send(res, 200, { ok: true }, cors.headers); // бот не должен понять, что его поймали
    if (!parsed.ok) return send(res, 422, { ok: false, error: parsed.error }, cors.headers);

    try {
      await sendLeadToAdmin(parsed.lead);
      console.log(`Заявка от ${ip} отправлена администратору`);
      return send(res, 200, { ok: true }, cors.headers);
    } catch (err) {
      console.error('Не удалось отправить заявку в Telegram:', err.description || err.message);
      return send(res, 502, { ok: false, error: 'Telegram недоступен' }, cors.headers);
    }
  });
}
