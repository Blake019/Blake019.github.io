// Morning dashboard - simple, local-first where possible.

const TODAY = new Date().toISOString().slice(0, 10);

document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});

// ---- Daily links with checkboxes ----
const links = [
  {
    url: 'https://cis.ieee.org/activities/membership-activities/young-professionals/upcoming-events',
    label: 'IEEE-CIS Young Professionals Events',
    note: 'Upcoming events and opportunities'
  },
  {
    url: 'https://developer.amd.com/ai-developer-program/?RelayState=',
    label: 'AMD AI Developer Program',
    note: 'AI developer resources and program'
  },
  {
    url: 'https://opencode.ai/console/org_01M7BH8WJ9V7WBWYXY8NJ72XPZ',
    label: 'OpenCode Console',
    note: 'OpenCode organization console'
  },
  {
    url: 'https://f4decomp.com/account',
    label: 'F4 Decomp Account',
    note: 'Project account page'
  },
  {
    url: 'https://grad.bu.edu/apply/',
    label: 'BU Grad Apply',
    note: 'Boston University graduate application'
  },
  {
    url: 'https://learn.microsoft.com/en-us/training/browse/?roles=ai-engineer',
    label: 'Microsoft AI Engineer Training',
    note: 'Microsoft Learn training for AI engineers'
  }
];

const storageKey = `visited-links-${TODAY}`;
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
} catch (e) {
  saved = {};
}

const linksList = document.getElementById('linksList');

links.forEach((link) => {
  const li = document.createElement('li');

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = saved[link.url] === true;
  checkbox.id = `link-${btoa(link.url).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`;
  checkbox.addEventListener('change', () => {
    saved[link.url] = checkbox.checked;
    localStorage.setItem(storageKey, JSON.stringify(saved));
  });

  const content = document.createElement('div');

  const a = document.createElement('a');
  a.href = link.url;
  a.textContent = link.label;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';

  const note = document.createElement('span');
  note.className = 'link-meta';
  note.textContent = link.note;

  content.appendChild(a);
  content.appendChild(note);

  li.appendChild(checkbox);
  li.appendChild(content);
  linksList.appendChild(li);
});

// ---- Weather (browser geolocation, fallback to Simi Valley, CA) ----
async function loadWeather() {
  const el = document.getElementById('weatherContent');
  let lat = 34.2694;
  let lon = -118.7815;
  let locationLabel = 'Simi Valley, CA (default)';

  if ('geolocation' in navigator) {
    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 6000,
          maximumAge: 300000
        });
      });
      lat = pos.coords.latitude;
      lon = pos.coords.longitude;
      locationLabel = 'Your location';
    } catch (e) {
      // Permission denied or timeout: fall back to Simi Valley.
    }
  }

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
      `&longitude=${encodeURIComponent(lon)}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset` +
      `&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Weather request failed: ${res.status}`);
    const data = await res.json();

    const current = data.current;
    const daily = data.daily;
    const code = current.weather_code;
    const desc = weatherDescription(code);
    const high = Math.round(daily.temperature_2m_max[0]);
    const low = Math.round(daily.temperature_2m_min[0]);
    const sunrise = formatTime(daily.sunrise[0]);
    const sunset = formatTime(daily.sunset[0]);

    el.innerHTML = `
      <p><strong>${escapeHtml(desc)}</strong> <span class="muted">(${escapeHtml(locationLabel)})</span></p>
      <p>Now: ${Math.round(current.temperature_2m)}°F (feels like ${Math.round(current.apparent_temperature)}°F)</p>
      <p>Today: High ${high}°F / Low ${low}°F</p>
      <p>Humidity: ${current.relative_humidity_2m}% &middot; Wind: ${Math.round(current.wind_speed_10m)} mph</p>
      <p>Sunrise: ${sunrise} &middot; Sunset: ${sunset}</p>
    `;
  } catch (e) {
    el.innerHTML = '<p class="muted">Unable to load weather right now.</p>';
  }
}

function weatherDescription(code) {
  const map = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail'
  };
  return map[code] || `Weather code ${code}`;
}

function formatTime(isoString) {
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  } catch (e) {
    return isoString;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

loadWeather();

// ---- IEEE / IEEE-CIS events (via Pages Function to avoid CORS) ----
async function loadIEEE() {
  const el = document.getElementById('ieeeContent');
  try {
    const res = await fetch('/dashboard/api/ieee');
    if (!res.ok) throw new Error(`IEEE request failed: ${res.status}`);
    const data = await res.json();

    if (!data.events || data.events.length === 0) {
      el.innerHTML = '<p class="muted">No upcoming events found right now. Use the link below to check the source page.</p>';
      return;
    }

    const html = data.events.map((ev) => {
      const title = escapeHtml(ev.title || 'Untitled event');
      const url = escapeHtml(ev.url || 'https://cis.ieee.org/activities/membership-activities/young-professionals/upcoming-events');
      const date = ev.date ? `<span class="muted">${escapeHtml(ev.date)}</span><br>` : '';
      return `
        <div class="event">
          <div class="event-title">${title}</div>
          ${date}
          <a href="${url}" target="_blank" rel="noopener noreferrer">View event</a>
        </div>
      `;
    }).join('');

    el.innerHTML = html;
  } catch (e) {
    el.innerHTML = '<p class="muted">Unable to load IEEE events right now. Use the link below to check the source page.</p>';
  }
}

loadIEEE();

// ---- Calendar (stub; ready for future Google Calendar API integration) ----
async function loadCalendar() {
  const el = document.getElementById('calendarContent');
  try {
    const res = await fetch('/dashboard/api/calendar');
    if (!res.ok) return; // keep placeholder
    const data = await res.json();
    if (!data.events || data.events.length === 0) return; // keep placeholder

    const html = data.events.map((ev) => {
      const title = escapeHtml(ev.summary || 'Untitled event');
      const time = ev.start ? escapeHtml(ev.start) : 'All day';
      return `<div class="event"><div class="event-title">${title}</div><span class="muted">${time}</span></div>`;
    }).join('');
    el.innerHTML = html;
  } catch (e) {
    // keep placeholder
  }
}

loadCalendar();
