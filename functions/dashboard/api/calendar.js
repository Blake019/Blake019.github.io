export const onRequestGet = async ({ env }) => {
  // Placeholder for future Google Calendar integration.
  // When ready, set these Cloudflare Pages environment variables:
  // - GOOGLE_CLIENT_ID
  // - GOOGLE_CLIENT_SECRET
  // - GOOGLE_REFRESH_TOKEN
  // - GOOGLE_CALENDAR_ID (optional, defaults to "primary")
  //
  // The implementation should:
  // 1) Exchange refresh token for an access token (server-side).
  // 2) Fetch today's events from Google Calendar API.
  // 3) Return { events: [{ summary, start, end, link }] }.

  const configured =
    !!env.GOOGLE_CLIENT_ID && !!env.GOOGLE_CLIENT_SECRET && !!env.GOOGLE_REFRESH_TOKEN;

  if (!configured) {
    return Response.json({
      configured: false,
      events: [],
      message:
        'Google Calendar not configured. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN to Cloudflare Pages environment variables.'
    });
  }

  // Config exists but live fetch is intentionally not implemented yet.
  // This keeps secrets server-side and gives you a safe place to add it later.
  return Response.json({
    configured: true,
    events: [],
    message: 'Google Calendar credentials detected, but calendar fetch is not implemented yet.'
  });
};
