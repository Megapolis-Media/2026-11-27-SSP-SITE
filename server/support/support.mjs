const bridgePath = '/.well-known/support-bridge.json';

export function supportKeyFromSecret(contents) {
  return contents.match(/^SUPPORT_API_KEY=([A-Za-z0-9._~-]+)\r?$/m)?.[1];
}

export async function configureSupport({ origin, key, production = false }) {
  if (!key?.trim()) return null;

  const supportUrl = process.env.SUPPORT_API_URL || 'https://help.megapolis.media/websites';
  try {
    if (production && [origin, supportUrl].some(url => new URL(url).protocol !== 'https:')) {
      throw new Error('Production support requires HTTPS');
    }
    const { buildSiteAdapter } = await import('./support-adapter.mjs');
    const support = await buildSiteAdapter({
      apiKey: key.trim(),
      siteOrigin: origin,
      supportUrl,
      siteName: 'SSP Радио',
    });
    await support.ready();
    return support;
  } catch {
    console.warn('Поддержка SSP отключена. Проверьте конфигурацию серверного моста.');
    return null;
  }
}

export function handleSupportRequest({ support, pathname, request, response }) {
  if (pathname !== bridgePath && !pathname.startsWith('/support-api/')) return false;

  if (pathname === '/support-api/status' && ['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    }).end(request.method === 'HEAD' ? undefined : JSON.stringify({ enabled: Boolean(support) }));
    return true;
  }
  if (support) {
    support.routing(request, response);
    return true;
  }

  response.writeHead(503, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  }).end(JSON.stringify({ error: 'Служба поддержки ещё не подключена' }));
  return true;
}

export async function registerSupport(support) {
  try {
    const { domain } = await support.registerDomain();
    if (domain?.status === 'healthy') console.info('Домен SSP Радио подтверждён в Megapolis Support.');
    else console.warn('Megapolis Support ожидает подтверждения домена SSP Радио.');
  } catch {
    console.warn('Не удалось зарегистрировать SSP Радио в Megapolis Support.');
  }
}
