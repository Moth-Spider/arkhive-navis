// 27 · Island evenings (Ady, 13 Dec 2026). Each island keeps the evening of its own session: sail into its passage and the sky turns to
// evening light, with the moon as it was that night and the rain as it fell on that Monday in London. Sail out and your own sky comes back.
// Islands are time, not a date line: nothing here orders islands by date, it only remembers the weather of each one.
//
// Weather source (Ady chose this, 13 Dec 2026): Open-Meteo's free historical archive, asked once per island, the first time the boat
// enters it. The question holds only the session's date and a fixed point in east London (the club meets in Whitechapel); nothing about
// the visitor is sent, and no key or account is needed. The answer is kept in this browser (navis-evenings) so it is asked only once.
// If the service cannot be reached, the island still has its evening and its moon, just dry.
//
// Works in the colour modes display (20); in the plain Night/Day display the sky has no moods to turn, so nothing changes there.
const EVEN = (() => {
  const E = {
    on: true,
    hour: 19.75,          // the hour of the evening laid over the sky inside a passage (the club meets on Monday evenings)
    ease: 3,              // seconds to turn fully to evening, and back
    inR: 1.08,            // inside the island: within this many island radii of its centre
    lat: 51.52, lon: -0.07, // east London, rounded (Whitechapel): the same for every island, never the visitor's own place
    status: 'idle',
    k: 0, key: null,
  };
  const KEY = 'navis-evenings';
  let cache = {}; try { cache = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) { cache = {}; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (_) {} };
  const asked = new Set();

  // "15/01/2026" -> [2026, 1, 15]
  const ymd = (s) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? [+m[3], +m[2], +m[1]] : null; };
  const iso = (d) => d[0] + '-' + String(d[1]).padStart(2, '0') + '-' + String(d[2]).padStart(2, '0');

  function fetchWeather(date) {
    const d = ymd(date); if (!d || asked.has(date) || cache[date]) return;
    asked.add(date); E.status = 'asking for ' + iso(d);
    const u = 'https://archive-api.open-meteo.com/v1/archive?latitude=' + E.lat + '&longitude=' + E.lon + '&start_date=' + iso(d) + '&end_date=' + iso(d) +
      '&hourly=precipitation,wind_speed_10m,wind_direction_10m&timezone=Europe%2FLondon';
    fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => r.json()).then(j => {
      const h = j && j.hourly; if (!h || !h.time) throw 0;
      // the evening hours of the session, 18:00 to 21:00: the wettest hour, and the wind at 19:00
      let mmh = 0; for (let i = 18; i <= 21 && i < h.time.length; i++) mmh = Math.max(mmh, +h.precipitation[i] || 0);
      const at = Math.min(19, h.time.length - 1);
      cache[date] = { mmh, windKmh: +h.wind_speed_10m[at] || 0, windFrom: +h.wind_direction_10m[at] || 0 };
      keep(); E.status = 'kept ' + iso(d);
    }).catch(() => { E.status = 'weather archive not reachable'; asked.delete(date); });
  }

  // the moon of that night, at the evening hour, London time (UTC in winter, UTC+1 in summer; close enough for a phase)
  const phaseOf = (date) => { const d = ymd(date); if (!d || !MODES.moonPhase) return undefined; return MODES.moonPhase(Date.UTC(d[0], d[1] - 1, d[2], Math.floor(E.hour) - 1, 0)); };

  let rainSaved = null, last = performance.now(), applied = 0;
  function setRain(w) {
    if (!MODES.RAIN || !MODES.setWeather) return;
    if (!rainSaved) rainSaved = Object.assign({}, MODES.RAIN);
    MODES.setWeather(w);
  }
  function restoreRain() {
    if (!rainSaved) return;
    Object.assign(MODES.RAIN, rainSaved); rainSaved = null;
    if (MODES.applyRain) MODES.applyRain();
  }

  (function loop() {
    requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (typeof MODES === 'undefined' || !MODES.apply || typeof SESS === 'undefined') return;
    const I = SESS.at, live = E.on && MODES.cur !== 'off' && !LIGHT;
    let inside = false;
    if (I && I.s && live && typeof state !== 'undefined') inside = Math.hypot(state.x - I.cx, state.z - I.cz) < I.R * E.inR;
    if (inside && E.key !== I.s.date) {
      // a new island: its moon now, its weather when the archive answers
      if (E.key && E.k > 0.01) { E.k = Math.min(E.k, 0.5); }
      E.key = I.s.date; fetchWeather(E.key); restoreRain();
    }
    const want = inside ? 1 : 0;
    const k = E.k + Math.sign(want - E.k) * Math.min(Math.abs(want - E.k), dt / E.ease);
    if (inside && cache[E.key] && !rainSaved) setRain(cache[E.key]);   // rain only once inside, and only once known
    if (!inside && rainSaved && k < 0.5) restoreRain();
    if (k !== E.k || (k > 0 && applied !== k)) {
      E.k = k; applied = k;
      MODES.over = k > 0 ? { hour: E.hour, k: k * k * (3 - 2 * k), phase: E.key ? phaseOf(E.key) : undefined } : null;
      MODES.apply();
    }
    if (!k && E.key && !inside) E.key = null;
  })();

  E.forget = () => { cache = {}; keep(); asked.clear(); };
  E.weatherOf = (date) => cache[date] || null;
  return E;
})();
