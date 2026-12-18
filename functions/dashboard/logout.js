export const onRequestGet = async ({ request }) => {
  const url = new URL(request.url);
  const headers = new Headers();
  headers.set('Location', new URL('/dashboard/login.html', url.origin).toString());
  headers.append(
    'Set-Cookie',
    'dashboard_session=; Path=/dashboard; HttpOnly; Secure; SameSite=Strict; Max-Age=0'
  );
  return new Response(null, { status: 302, headers });
};
