import crypto from 'node:crypto';
import http from 'node:http';
import { ensureBridgeToken, getBridgePort, verifyRequestToken } from './auth.mjs';

const DEFAULT_COMMAND_TIMEOUT_MS = 35_000;
const SESSION_STALE_MS = 25_000;
const MAX_LOGS = 500;

function isAllowedCorsOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  if (origin === 'https://rosight.vercel.app') return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (isAllowedCorsOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, X-RoSight-Token, Mcp-Session-Id, Accept'
  );
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');
}

function readJsonBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error(`INVALID_JSON: ${err.message}`));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body, 'utf8'),
  });
  res.end(body);
}

export function loopbackRequest({ port = getBridgePort(), path = '/', method = 'GET', headers = {}, body = null, timeoutMs = 35_000 }) {
  return new Promise((resolve, reject) => {
    const payloadStr = body === null || body === undefined ? null : (typeof body === 'string' ? body : JSON.stringify(body));
    const reqHeaders = { ...headers };
    if (payloadStr !== null && !reqHeaders['Content-Type']) {
      reqHeaders['Content-Type'] = 'application/json';
    }
    if (payloadStr !== null) {
      reqHeaders['Content-Length'] = String(Buffer.byteLength(payloadStr, 'utf8'));
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: reqHeaders,
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try {
            json = raw ? JSON.parse(raw) : {};
          } catch {
            json = null;
          }
          resolve({ status: res.statusCode || 0, ok: (res.statusCode || 0) >= 200 && (res.statusCode || 0) < 300, text: raw, json });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error(`Loopback request timed out after ${timeoutMs}ms`));
    });
    req.on('error', reject);
    if (payloadStr !== null) {
      req.write(payloadStr);
    }
    req.end();
  });
}

export async function probeRemoteBridge(port = getBridgePort()) {
  try {
    const res = await loopbackRequest({ port, path: '/health', method: 'GET', timeoutMs: 900 });
    if (!res.ok || !res.json) return null;
    if (res.json.service === 'rosight-bridge') {
      return res.json;
    }
    return null;
  } catch {
    return null;
  }
}

export class StudioBridgeBroker {
  constructor(options = {}) {
    this.port = options.port || getBridgePort();
    this.token = options.token || ensureBridgeToken();
    this.mode = 'uninitialized'; // 'broker' | 'proxy'
    this.server = null;
    this.httpMcpHandler = options.httpMcpHandler || null;

    this.sessions = new Map();
    this.activeSessionId = null;
    this.commandQueues = new Map(); // sessionId -> []
    this.pollWaiters = new Map(); // sessionId -> { res, timer }
    this.pendingCommands = new Map(); // commandId -> { resolve, reject, timer, startedAt, tool }
    this.consoleLogs = [];
    this.totalDispatched = 0;
  }

  setHttpMcpHandler(handler) {
    this.httpMcpHandler = handler;
  }

  async start() {
    if (this.mode !== 'uninitialized') {
      return { mode: this.mode, port: this.port };
    }

    const existing = await probeRemoteBridge(this.port);
    if (existing) {
      this.mode = 'proxy';
      return { mode: 'proxy', port: this.port, remote: existing };
    }

    return new Promise((resolve, reject) => {
      const srv = http.createServer((req, res) => {
        this.handleHttp(req, res).catch((err) => {
          if (!res.headersSent) {
            sendJson(res, 500, { error: err?.message || 'INTERNAL_ERROR' });
          }
        });
      });

      srv.once('error', async (err) => {
        if (err && err.code === 'EADDRINUSE') {
          this.mode = 'proxy';
          resolve({ mode: 'proxy', port: this.port });
          return;
        }
        reject(err);
      });

      srv.listen(this.port, '127.0.0.1', () => {
        this.server = srv;
        this.mode = 'broker';
        resolve({ mode: 'broker', port: this.port });
      });
    });
  }

  async stop() {
    for (const [, waiter] of this.pollWaiters.entries()) {
      clearTimeout(waiter.timer);
      if (!waiter.res.headersSent) {
        sendJson(waiter.res, 200, { commands: [] });
      }
    }
    this.pollWaiters.clear();

    for (const [, pending] of this.pendingCommands.entries()) {
      clearTimeout(pending.timer);
      pending.reject(new Error('Bridge stopped'));
    }
    this.pendingCommands.clear();

    if (this.server) {
      await new Promise((resolve) => this.server.close(() => resolve()));
      this.server = null;
    }
    this.mode = 'uninitialized';
  }

  pruneStaleSessions() {
    const now = Date.now();
    for (const [id, sess] of this.sessions.entries()) {
      if (now - sess.lastSeenAt > SESSION_STALE_MS && !this.pollWaiters.has(id)) {
        this.sessions.delete(id);
        if (this.activeSessionId === id) {
          this.activeSessionId = null;
        }
      }
    }
    if (!this.activeSessionId && this.sessions.size > 0) {
      const editSess = [...this.sessions.values()].find((s) => s.mode === 'Edit');
      this.activeSessionId = (editSess || [...this.sessions.values()][0]).sessionId;
    }
  }

  getStatus() {
    if (this.mode === 'proxy') {
      return { mode: 'proxy', port: this.port };
    }
    this.pruneStaleSessions();
    const sessions = [...this.sessions.values()].map((s) => ({
      sessionId: s.sessionId,
      placeName: s.placeName,
      placeId: s.placeId,
      gameId: s.gameId,
      mode: s.mode,
      studioVersion: s.studioVersion,
      pluginVersion: s.pluginVersion,
      capabilities: s.capabilities,
      lastLatencyMs: s.lastLatencyMs,
      lastSeenAgoMs: Date.now() - s.lastSeenAt,
      selectionCount: s.selectionCount || 0,
      isActive: s.sessionId === this.activeSessionId,
    }));
    return {
      service: 'rosight-bridge',
      mode: this.mode,
      port: this.port,
      connected: sessions.length > 0,
      activeSessionId: this.activeSessionId,
      sessions,
      consoleCount: this.consoleLogs.length,
      totalDispatched: this.totalDispatched,
    };
  }

  async getStatusAsync() {
    if (this.mode === 'proxy') {
      const r = await loopbackRequest({ port: this.port, path: '/health', method: 'GET', timeoutMs: 4000 });
      return r.json || {};
    }
    return this.getStatus();
  }

  async getConsoleLogsAsync(limit = 50, level = 'all') {
    if (this.mode === 'proxy') {
      const r = await loopbackRequest({
        port: this.port,
        path: `/api/console?limit=${limit}&level=${encodeURIComponent(level)}`,
        method: 'GET',
        headers: { 'X-RoSight-Token': this.token },
        timeoutMs: 4000,
      });
      return r.json || { logs: [], total: 0 };
    }
    let items = this.consoleLogs;
    if (level && level !== 'all') {
      items = items.filter((l) => l.level === level);
    }
    return { logs: items.slice(-limit), total: items.length };
  }

  async clearConsoleLogsAsync() {
    if (this.mode === 'proxy') {
      const r = await loopbackRequest({
        port: this.port,
        path: '/api/console/clear',
        method: 'POST',
        headers: { 'X-RoSight-Token': this.token },
        timeoutMs: 4000,
      });
      return r.json || { cleared: true };
    }
    this.consoleLogs = [];
    return { cleared: true };
  }

  selectSession(sessionId) {
    if (!this.sessions.has(sessionId)) {
      throw new Error(`Unknown sessionId: ${sessionId}`);
    }
    this.activeSessionId = sessionId;
    return this.sessions.get(sessionId);
  }

  async dispatch(commandName, args = {}, options = {}) {
    if (this.mode === 'uninitialized') {
      await this.start();
    }

    if (this.mode === 'proxy') {
      const r = await loopbackRequest({
        port: this.port,
        path: '/api/dispatch',
        method: 'POST',
        headers: { 'X-RoSight-Token': this.token },
        body: {
          command: commandName,
          args,
          sessionId: options.sessionId,
          timeoutMs: options.timeoutMs,
        },
        timeoutMs: (options.timeoutMs || DEFAULT_COMMAND_TIMEOUT_MS) + 2000,
      });
      const payload = r.json || {};
      if (!r.ok || payload.ok === false) {
        throw new Error(payload.error || `Proxy dispatch failed with HTTP ${r.status}`);
      }
      return payload.result;
    }

    this.pruneStaleSessions();
    const targetSessionId = options.sessionId || this.activeSessionId;
    if (!targetSessionId || !this.sessions.has(targetSessionId)) {
      throw new Error(
        'No active Roblox Studio session connected. Open Roblox Studio with the RoSight plugin installed (run `rosight install` if needed).'
      );
    }

    const commandId = crypto.randomUUID();
    const timeoutMs = options.timeoutMs || DEFAULT_COMMAND_TIMEOUT_MS;
    const envelope = {
      id: commandId,
      command: commandName,
      args,
      createdAt: Date.now(),
    };

    this.totalDispatched += 1;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingCommands.delete(commandId);
        reject(
          new Error(
            `Roblox Studio command "${commandName}" timed out after ${timeoutMs}ms (session ${targetSessionId}).`
          )
        );
      }, timeoutMs);

      this.pendingCommands.set(commandId, {
        resolve,
        reject,
        timer,
        startedAt: Date.now(),
        command: commandName,
        sessionId: targetSessionId,
      });

      const waiter = this.pollWaiters.get(targetSessionId);
      if (waiter) {
        clearTimeout(waiter.timer);
        this.pollWaiters.delete(targetSessionId);
        if (!waiter.res.headersSent) {
          sendJson(waiter.res, 200, { commands: [envelope] });
          return;
        }
      }

      if (!this.commandQueues.has(targetSessionId)) {
        this.commandQueues.set(targetSessionId, []);
      }
      this.commandQueues.get(targetSessionId).push(envelope);
    });
  }

  async handleHttp(req, res) {
    setCorsHeaders(req, res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const parsedUrl = new URL(req.url || '/', `http://127.0.0.1:${this.port}`);
    const pathname = parsedUrl.pathname;

    if (pathname === '/health' && req.method === 'GET') {
      sendJson(res, 200, this.getStatus());
      return;
    }

    if (pathname === '/mcp') {
      if (!this.httpMcpHandler) {
        sendJson(res, 503, { error: 'MCP HTTP transport not mounted' });
        return;
      }
      await this.httpMcpHandler(req, res);
      return;
    }

    if (!verifyRequestToken(req.headers, this.token)) {
      sendJson(res, 401, { error: 'UNAUTHORIZED_ROSIGHT_TOKEN' });
      return;
    }

    if (pathname === '/plugin/register' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const sessionId = String(body.sessionId || crypto.randomUUID());
      const session = {
        sessionId,
        placeName: body.placeName || 'Untitled Place',
        placeId: Number(body.placeId || 0),
        gameId: Number(body.gameId || 0),
        mode: body.mode || 'Edit',
        studioVersion: body.studioVersion || 'unknown',
        pluginVersion: body.pluginVersion || '1.0.0',
        capabilities: body.capabilities || {},
        selectionCount: Number(body.selectionCount || 0),
        lastLatencyMs: 0,
        lastSeenAt: Date.now(),
      };
      this.sessions.set(sessionId, session);
      if (!this.activeSessionId || session.mode === 'Edit') {
        this.activeSessionId = sessionId;
      }
      sendJson(res, 200, { ok: true, sessionId, activeSessionId: this.activeSessionId });
      return;
    }

    if (pathname === '/plugin/heartbeat' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const sessionId = String(body.sessionId || '');
      const sess = this.sessions.get(sessionId);
      if (sess) {
        sess.lastSeenAt = Date.now();
        if (body.placeName) sess.placeName = body.placeName;
        if (body.mode) sess.mode = body.mode;
        if (typeof body.selectionCount === 'number') sess.selectionCount = body.selectionCount;
        if (typeof body.lastLatencyMs === 'number') sess.lastLatencyMs = body.lastLatencyMs;
      }
      sendJson(res, 200, { ok: true, serverTimeMs: Date.now() });
      return;
    }

    if (pathname === '/plugin/poll' && req.method === 'GET') {
      const sessionId = parsedUrl.searchParams.get('sessionId') || '';
      const timeout = Math.min(
        25_000,
        Math.max(1_000, Number.parseInt(parsedUrl.searchParams.get('timeout') || '18000', 10))
      );

      const sess = this.sessions.get(sessionId);
      if (sess) {
        sess.lastSeenAt = Date.now();
      }

      const queue = this.commandQueues.get(sessionId);
      if (queue && queue.length > 0) {
        const batch = queue.splice(0, queue.length);
        sendJson(res, 200, { commands: batch });
        return;
      }

      const prevWaiter = this.pollWaiters.get(sessionId);
      if (prevWaiter) {
        clearTimeout(prevWaiter.timer);
        this.pollWaiters.delete(sessionId);
        if (!prevWaiter.res.headersSent) {
          sendJson(prevWaiter.res, 200, { commands: [] });
        }
      }

      const timer = setTimeout(() => {
        this.pollWaiters.delete(sessionId);
        if (!res.headersSent) {
          sendJson(res, 200, { commands: [] });
        }
      }, timeout);

      this.pollWaiters.set(sessionId, { res, timer });
      req.on('close', () => {
        const cur = this.pollWaiters.get(sessionId);
        if (cur && cur.res === res) {
          clearTimeout(cur.timer);
          this.pollWaiters.delete(sessionId);
        }
      });
      return;
    }

    if (pathname === '/plugin/result' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const id = String(body.id || '');
      const pending = this.pendingCommands.get(id);
      if (!pending) {
        sendJson(res, 404, { ok: false, error: 'UNKNOWN_OR_EXPIRED_COMMAND' });
        return;
      }
      clearTimeout(pending.timer);
      this.pendingCommands.delete(id);

      const rtt = Date.now() - pending.startedAt;
      const sess = this.sessions.get(pending.sessionId);
      if (sess) {
        sess.lastLatencyMs = rtt;
        sess.lastSeenAt = Date.now();
      }

      if (body.ok === false) {
        pending.reject(new Error(body.error || 'Studio execution failed'));
      } else {
        const result = body.result && typeof body.result === 'object' ? { ...body.result } : { value: body.result };
        result._rttMs = rtt;
        pending.resolve(result);
      }
      sendJson(res, 200, { ok: true, rttMs: rtt });
      return;
    }

    if (pathname === '/plugin/log' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const entries = Array.isArray(body.entries) ? body.entries : [body];
      for (const entry of entries) {
        if (!entry || !entry.message) continue;
        this.consoleLogs.push({
          timestamp: entry.timestamp || Date.now(),
          level: entry.level || 'Output',
          message: String(entry.message),
          sessionId: entry.sessionId || '',
        });
      }
      if (this.consoleLogs.length > MAX_LOGS) {
        this.consoleLogs.splice(0, this.consoleLogs.length - MAX_LOGS);
      }
      sendJson(res, 200, { ok: true, count: this.consoleLogs.length });
      return;
    }

    if (pathname === '/api/dispatch' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body.command) {
        sendJson(res, 400, { ok: false, error: 'Missing command field' });
        return;
      }
      try {
        const result = await this.dispatch(body.command, body.args || {}, {
          sessionId: body.sessionId,
          timeoutMs: body.timeoutMs,
        });
        sendJson(res, 200, { ok: true, result });
      } catch (err) {
        sendJson(res, 502, { ok: false, error: err?.message || 'DISPATCH_FAILED' });
      }
      return;
    }

    if (pathname === '/api/console' && req.method === 'GET') {
      const limit = Number.parseInt(parsedUrl.searchParams.get('limit') || '50', 10);
      const level = parsedUrl.searchParams.get('level') || 'all';
      const data = await this.getConsoleLogsAsync(limit, level);
      sendJson(res, 200, data);
      return;
    }

    if (pathname === '/api/console/clear' && req.method === 'POST') {
      const data = await this.clearConsoleLogsAsync();
      sendJson(res, 200, data);
      return;
    }

    if (pathname === '/api/sessions/select' && req.method === 'POST') {
      const body = await readJsonBody(req);
      try {
        const sess = this.selectSession(String(body.sessionId || ''));
        sendJson(res, 200, { ok: true, activeSessionId: sess.sessionId });
      } catch (err) {
        sendJson(res, 404, { ok: false, error: err.message });
      }
      return;
    }

    sendJson(res, 404, { error: 'NOT_FOUND' });
  }
}
