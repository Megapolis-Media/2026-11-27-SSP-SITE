import { createHash, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import site from '../dist/server/index.mjs';
import { openStorage } from './storage.mjs';

process.umask(0o077);
const origin = new URL(process.env.SSP_PUBLIC_ORIGIN || 'https://ssp-radio.ru').origin;
const authFile = process.env.SSP_AUTH_FILE || '/run/secrets/ssp-auth.env';
const password = readFileSync(authFile, 'utf8').match(/^SSP_OWNER_PASSWORD=([a-zA-Z0-9_-]{24,})\r?$/m)?.[1];
if (!password) throw new Error('SSP owner password is missing or invalid');
const expected = createHash('sha256').update('Basic ' + Buffer.from('owner:' + password).toString('base64')).digest();
const { DB, BUCKET, close } = openStorage(process.env.SSP_DATA_DIR || '/data');
const secureHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

const server = createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, origin);
    if (url.origin !== origin) {
      outgoing.writeHead(400, secureHeaders).end();
      return;
    }
    if (url.pathname === '/api/health' && ['GET', 'HEAD'].includes(incoming.method)) {
      await DB.prepare('SELECT COUNT(*) FROM settings').first();
      outgoing.writeHead(200, { ...secureHeaders, 'Content-Type': 'application/json' })
        .end(JSON.stringify({ ok: true, revision: process.env.SSP_RELEASE || 'local' }));
      return;
    }
    const supplied = (incoming.headers.authorization ?? '').replace(/^basic /i, 'Basic ');
    if (!timingSafeEqual(createHash('sha256').update(supplied).digest(), expected)) {
      outgoing.writeHead(401, {
        ...secureHeaders, 'WWW-Authenticate': 'Basic realm="SSP SOFT", charset="UTF-8"',
      }).end('Authentication required');
      return;
    }

    const headers = new Headers(incoming.headers);
    headers.delete('authorization');
    headers.set('oai-authenticated-user-email', 'megapolismedia@gmail.com');
    headers.set('oai-authenticated-user-id', 'ssp-vps-owner');
    const init = { method: incoming.method, headers };
    if (!['GET', 'HEAD'].includes(incoming.method)) {
      init.body = Readable.toWeb(incoming);
      init.duplex = 'half';
    }
    const response = await site.fetch(new Request(url, init), { DB, BUCKET });
    const output = Object.fromEntries(response.headers);
    const cache = output['cache-control'];
    output['cache-control'] = cache?.startsWith('public,') ? cache.replace(/^public,/, 'private,') : secureHeaders['Cache-Control'];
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
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => close()));
}
