export const onRequestGet = async () => {
  try {
    const sourceUrl = 'https://cis.ieee.org/activities/membership-activities/young-professionals/upcoming-events';
    const res = await fetch(sourceUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; BlakeDashboard/1.0; +https://blake-edwards.com/dashboard)',
        'Accept': 'text/html,application/xhtml+xml'
      }
    });

    if (!res.ok) {
      return Response.json({ events: [], error: `Upstream status ${res.status}` }, { status: 200 });
    }

    const html = await res.text();
    const events = extractEvents(html, sourceUrl).slice(0, 12);

    return Response.json({ events, source: sourceUrl });
  } catch (e) {
    return Response.json({ events: [], error: String(e) }, { status: 200 });
  }
};

function extractEvents(html, baseUrl) {
  const events = [];
  const seen = new Set();

  // Look for anchor tags and keep ones that look like event content.
  const linkRegex = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    const hrefRaw = (match[1] || '').trim();
    const text = stripTags(match[2] || '').replace(/\s+/g, ' ').trim();

    if (!text || text.length < 8 || text.length > 160) continue;
    if (seen.has(text.toLowerCase())) continue;
    if (isNoise(text)) continue;

    const href = absolutizeUrl(hrefRaw, baseUrl);
    if (!href) continue;

    // Prefer links that look relevant to events/opportunities/volunteer/call-for.
    const hay = `${text} ${href}`.toLowerCase();
    const looksRelevant =
      hay.includes('event') ||
      hay.includes('webinar') ||
      hay.includes('workshop') ||
      hay.includes('volunteer') ||
      hay.includes('call') ||
      hay.includes('competition') ||
      hay.includes('hackathon') ||
      hay.includes('summer school') ||
      hay.includes('school') ||
      hay.includes('yp');

    // Also accept links under the same CIS domain if text is reasonably descriptive.
    const isCisLink = href.includes('cis.ieee.org');
    if (!looksRelevant && !isCisLink) continue;

    // Try to grab a nearby date-ish string from surrounding HTML.
    const contextStart = Math.max(0, match.index - 200);
    const contextEnd = Math.min(html.length, linkRegex.lastIndex + 200);
    const context = stripTags(html.slice(contextStart, contextEnd)).replace(/\s+/g, ' ');
    const date = extractDate(context);

    events.push({ title: text, url: href, date });
    seen.add(text.toLowerCase());
  }

  // If heuristic extraction was too loose/empty, fall back to a single source link.
  if (events.length === 0) {
    return [
      {
        title: 'IEEE CIS Young Professionals — Upcoming Events',
        url: baseUrl,
        date: null
      }
    ];
  }

  return dedupeByUrl(events);
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function absolutizeUrl(href, baseUrl) {
  if (!href) return null;
  if (href.startsWith('mailto:') || href.startsWith('javascript:') || href.startsWith('#')) return null;
  try {
    return new URL(href, baseUrl).toString();
  } catch (e) {
    return null;
  }
}

function isNoise(text) {
  const lowered = text.toLowerCase().trim();
  const noise = [
    'home',
    'about',
    'contact',
    'login',
    'log in',
    'menu',
    'search',
    'skip to content',
    'read more',
    'learn more',
    'click here',
    'privacy policy',
    'sitemap',
    'facebook',
    'twitter',
    'linkedin',
    'youtube',
    'instagram'
  ];
  if (noise.includes(lowered)) return true;
  if (lowered.length < 4) return true;
  return false;
}

function extractDate(text) {
  // Simple month-name date patterns, e.g. "May 12, 2026" or "12 May 2026"
  const patterns = [
    /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,\s*\d{4})?\b/i,
    /\b\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?\b/i
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) return m[0];
  }
  return null;
}

function dedupeByUrl(events) {
  const seen = new Set();
  const out = [];
  for (const ev of events) {
    const key = ev.url;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(ev);
  }
  return out;
}
