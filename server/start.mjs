import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { isIP } from 'node:net';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import site from '../dist/server/index.mjs';
import { openStorage } from './storage.mjs';
import { configureSupport, handleSupportRequest, registerSupport, supportKeyFromSecret } from './support/support.mjs';

process.umask(0o077);
const origin = new URL(process.env.SSP_PUBLIC_ORIGIN || 'https://ssp-radio.ru').origin;
const authFile = process.env.SSP_AUTH_FILE || '/run/secrets/ssp-auth.env';
const authContents = readFileSync(authFile, 'utf8');
const password = authContents.match(/^SSP_OWNER_PASSWORD=([a-zA-Z0-9_-]{6}|[a-zA-Z0-9_-]{24,})\r?$/m)?.[1];
if (!password) throw new Error('SSP owner password is missing or invalid');
const digest = value => createHash('sha256').update(value).digest();
const expectedPassword = digest(password);
const expectedBasic = digest('Basic ' + Buffer.from('owner:' + password).toString('base64'));
const sessionKey = randomBytes(32);
const loginPage = readFileSync(new URL('./admin-login.html', import.meta.url), 'utf8');
const loginStyle = loginPage.match(/<style>([^]*?)<\/style>/)[1];
const loginCsp = `default-src 'none'; style-src 'sha256-${digest(loginStyle).toString('base64')}'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`;
const { DB, BUCKET, close } = openStorage(process.env.SSP_DATA_DIR || '/data');
const support = await configureSupport({
  origin,
  key: process.env.SUPPORT_API_KEY || supportKeyFromSecret(authContents),
  production: true,
});
const secureHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const sessionSeconds = 8 * 60 * 60;
const nowSeconds = () => Math.floor(Date.now() / 1000);
const attemptsByClient = new Map();
let failedAttempts = 0;
let resetAttemptsAt = 0;

function checkPassword(incoming, supplied, expected = expectedPassword) {
  const now = nowSeconds();
  if (now >= resetAttemptsAt) {
    attemptsByClient.clear();
    failedAttempts = 0;
    resetAttemptsAt = now + 10 * 60;
  }

  // The loopback-published service receives X-Real-IP from our Nginx proxy.
  const forwarded = incoming.headers['x-real-ip'];
  const client = typeof forwarded === 'string' && isIP(forwarded) ? forwarded : incoming.socket.remoteAddress;
  const previous = attemptsByClient.get(client) ?? 0;
  if (previous >= 5 || failedAttempts >= 120) {
    return { accepted: false, retryAfter: resetAttemptsAt - now };
  }

  const accepted = timingSafeEqual(digest(supplied), expected);
  if (!accepted) {
    attemptsByClient.set(client, previous + 1);
    failedAttempts += 1;
  }
  return { accepted };
}

function signSession(expires) {
  return createHmac('sha256', sessionKey).update('ssp-owner-session:' + expires).digest();
}

function hasOwnerSession(cookies = '') {
  const [, expires, signature] = /(?:^|;\s*)__Host-ssp-owner=(\d{1,12})\.([a-f0-9]{64})(?:;|$)/.exec(cookies) ?? [];
  return Number(expires) > nowSeconds() && timingSafeEqual(Buffer.from(signature, 'hex'), signSession(expires));
}

function ownerCookie() {
  const expires = String(nowSeconds() + sessionSeconds);
  return '__Host-ssp-owner=' + expires + '.' + signSession(expires).toString('hex') +
    '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + sessionSeconds;
}

const staffPagePath = path => /^\/(?:admin|editor|stats)(?:[/.]|$)/i.test(path);

function loginDestination(value) {
  if (typeof value !== 'string' || value.length > 1024) return '/admin/';
  try {
    const target = new URL(value, origin);
    const path = decodeURIComponent(target.pathname);
    if (target.origin === origin && staffPagePath(path) && path !== '/admin/login') {
      return target.pathname + target.search;
    }
  } catch {
    // Invalid destinations fall back to the main admin page.
  }
  return '/admin/';
}

function showLogin(outgoing, target, status = 200, message = '', retryAfter) {
  const page = loginPage.replace('__RETURN_TO__', encodeURIComponent(target)).replace('__ERROR__', message);
  outgoing.writeHead(status, {
    ...secureHeaders,
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': loginCsp,
    'Referrer-Policy': 'same-origin',
    ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}),
  }).end(page);
}

async function submitLogin(incoming, outgoing, target) {
  if (incoming.headers.origin !== origin) {
    outgoing.writeHead(403, secureHeaders).end();
    return;
  }
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(incoming.headers['content-type'] || '')) {
    outgoing.writeHead(415, secureHeaders).end();
    return;
  }
  let body = '';
  incoming.setEncoding('utf8');
  for await (const chunk of incoming) {
    body += chunk;
    if (Buffer.byteLength(body) > 1024) {
      outgoing.writeHead(413, secureHeaders).end();
      return;
    }
  }
  const supplied = new URLSearchParams(body).get('password') ?? '';
  const checked = checkPassword(incoming, supplied);
  if (checked.retryAfter) {
    showLogin(outgoing, target, 429, 'Слишком много попыток. Попробуйте позже.', checked.retryAfter);
  } else if (checked.accepted) {
    outgoing.writeHead(303, { ...secureHeaders, Location: target, 'Set-Cookie': ownerCookie() }).end();
  } else {
    showLogin(outgoing, target, 401, 'Неверный пароль.');
  }
}

const server = createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, origin);
    if (url.origin !== origin) {
      outgoing.writeHead(400, secureHeaders).end();
      return;
    }
    let path;
    try { path = decodeURIComponent(url.pathname); }
    catch { outgoing.writeHead(400, secureHeaders).end('Malformed URL'); return; }
    if (handleSupportRequest({ support, pathname: url.pathname, request: incoming, response: outgoing })) return;
    if (path === '/api/health' && ['GET', 'HEAD'].includes(incoming.method)) {
      await DB.prepare('SELECT COUNT(*) FROM settings').first();
      outgoing.writeHead(200, { ...secureHeaders, 'Content-Type': 'application/json' })
        .end(JSON.stringify({ ok: true, revision: process.env.SSP_RELEASE || 'local' }));
      return;
    }

    if (path === '/admin/login') {
      const target = loginDestination(url.searchParams.get('return_to'));
      if (incoming.method === 'POST') await submitLogin(incoming, outgoing, target);
      else if (incoming.method === 'GET' || incoming.method === 'HEAD') showLogin(outgoing, target);
      else outgoing.writeHead(405, { ...secureHeaders, Allow: 'GET, HEAD, POST' }).end();
      return;
    }

    const staffPage = staffPagePath(path);
    const staffApi = /^\/api\/(?:admin|stats)(?:[/.]|$)/i.test(path) ||
      (path === '/api/config' && incoming.method === 'PUT') ||
      (path.startsWith('/api/messages/') && incoming.method === 'DELETE');
    const supplied = (incoming.headers.authorization ?? '').replace(/^basic /i, 'Basic ');
    const byCookie = hasOwnerSession(incoming.headers.cookie);
    const requiresOwner = staffPage || staffApi;
    const checked = requiresOwner && !byCookie && supplied.startsWith('Basic ') ? checkPassword(incoming, supplied, expectedBasic) : null;
    const byPassword = checked?.accepted ?? false;
    const owner = byPassword || byCookie;
    if (requiresOwner && !owner) {
      if (checked?.retryAfter) {
        outgoing.writeHead(429, { ...secureHeaders, 'Retry-After': String(checked.retryAfter) })
          .end('Too many authentication attempts');
        return;
      }
      if (staffPage && (incoming.method === 'GET' || incoming.method === 'HEAD')) {
        showLogin(outgoing, loginDestination(url.pathname + url.search));
      } else {
        outgoing.writeHead(401, { ...secureHeaders, 'Content-Type': 'application/json' })
          .end(JSON.stringify({ error: 'Войдите в админку.' }));
      }
      return;
    }

    const headers = new Headers(incoming.headers);
    headers.delete('authorization');
    headers.delete('oai-authenticated-user-email');
    headers.delete('oai-authenticated-user-id');
    if (owner) {
      headers.set('oai-authenticated-user-email', 'megapolismedia@gmail.com');
      headers.set('oai-authenticated-user-id', 'ssp-vps-owner');
    }
    const init = { method: incoming.method, headers };
    if (!['GET', 'HEAD'].includes(incoming.method)) {
      init.body = Readable.toWeb(incoming);
      init.duplex = 'half';
    }
    const response = await site.fetch(new Request(url, init), { DB, BUCKET });
    const output = Object.fromEntries(response.headers);
    const cache = output['cache-control'];
    output['cache-control'] = cache?.startsWith('public,') ? cache.replace(/^public,/, 'private,') : secureHeaders['Cache-Control'];
    if (staffPage && byPassword && !byCookie && response.ok && incoming.method === 'GET') {
      output['set-cookie'] = [...response.headers.getSetCookie(), ownerCookie()];
    }
    outgoing.writeHead(response.status, output);
    if (response.body && incoming.method !== 'HEAD') await pipeline(Readable.fromWeb(response.body), outgoing);
    else outgoing.end();
  } catch (error) {
    console.error('SSP request failed:', error.message);
    if (outgoing.headersSent) outgoing.destroy();
    else outgoing.writeHead(503, secureHeaders).end('Service unavailable');
  }
});

server.listen(Number(process.env.PORT || 8080), process.env.HOST || '0.0.0.0', () => {
  console.log('SSP HTTP server listening');
  if (support) void registerSupport(support);
});
server.on('close', () => { if (support) void support.close(); });
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => close()));
}
