export const onRequest = async (context) => {
  const { request, next, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  // Allow the login page and the login handler to pass through.
  if (
    path === '/dashboard/login' ||
    path === '/dashboard/login/' ||
    path === '/dashboard/login.html' ||
    path === '/dashboard/logout' ||
    path === '/dashboard/style.css'
  ) {
    return await next();
  }

  // If secrets are not configured, block access with a clear message.
  if (!env.DASHBOARD_PASSWORD || !env.SESSION_SECRET) {
    return new Response(
      'Dashboard is not configured. Set DASHBOARD_PASSWORD and SESSION_SECRET in Cloudflare Pages environment variables.',
      { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }

  const cookie = request.headers.get('Cookie') || '';
  const match = cookie.match(/(?:^|;\s*)dashboard_session=([^;]+)/);
  if (!match) {
    return redirectToLogin(url);
  }

  const token = match[1];
  const expected = await computeToken(env.DASHBOARD_PASSWORD, env.SESSION_SECRET);
  if (!timingSafeEqual(token, expected)) {
    return redirectToLogin(url);
  }

  return await next();
};

function redirectToLogin(url) {
  const loginUrl = new URL('/dashboard/login.html', url.origin);
  return Response.redirect(loginUrl.toString(), 302);
}

async function computeToken(password, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(password));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const aBytes = new TextEncoder().encode(a);
  const bBytes = new TextEncoder().encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}
