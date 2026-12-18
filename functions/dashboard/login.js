export const onRequestGet = async ({ request }) => {
  const url = new URL(request.url);
  return Response.redirect(new URL('/dashboard/login.html', url.origin).toString(), 302);
};

export const onRequestPost = async ({ request, env }) => {
  if (!env.DASHBOARD_PASSWORD || !env.SESSION_SECRET) {
    return new Response(
      'Dashboard is not configured. Set DASHBOARD_PASSWORD and SESSION_SECRET in Cloudflare Pages environment variables.',
      { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }

  let password = '';
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    password = String(formData.get('password') || '');
  } else {
    // Fallback for plain text/JSON clients.
    try {
      const body = await request.json();
      password = String(body.password || '');
    } catch (e) {
      password = '';
    }
  }

  const url = new URL(request.url);
  if (password !== env.DASHBOARD_PASSWORD) {
    const loginUrl = new URL('/dashboard/login.html', url.origin);
    loginUrl.searchParams.set('error', '1');
    return Response.redirect(loginUrl.toString(), 302);
  }

  const token = await computeToken(password, env.SESSION_SECRET);
  const headers = new Headers();
  headers.set('Location', new URL('/dashboard/', url.origin).toString());
  headers.append(
    'Set-Cookie',
    `dashboard_session=${token}; Path=/dashboard; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000`
  );

  return new Response(null, { status: 302, headers });
};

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
