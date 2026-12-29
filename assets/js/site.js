/* =========================================================
   Friends of McGolrick Park — shared site script
   - Injects the header + footer (edit them once, here)
   - Loads events from the public Google Calendar
   - Fills "What's new", event lists, and "Next:" chips
   ========================================================= */

const CONFIG = {
  // Public community calendar
  calendarId:
    "97427dd7fff255853015c28166c78b0f5d73ff40553d252fe36d4da5028fbdb7@group.calendar.google.com",

  // Google Calendar API key (browser key). See README.md → "Calendar setup".
  // Optional. Without a key the site reads data/events.json, which a GitHub Action
  // syncs from the public calendar feed every few hours.
  apiKey: "",

  timeZone: "America/New_York",
  daysAhead: 180,

  donateUrl: "https://cityparksfoundation.org/give-now/",
  donateMemo: "for the benefit of McGolrick Park",
  mailchimpAction:
    "https://gmail.us17.list-manage.com/subscribe/post?u=68b8bdeb21a24d484a59abf43&id=81a3137be9",
  mailchimpHoneypot: "b_68b8bdeb21a24d484a59abf43_81a3137be9",
  mailchimpPage:
    "https://gmail.us17.list-manage.com/subscribe?id=81a3137be9&u=68b8bdeb21a24d484a59abf43",
  email: "friendsofmcgolrick@gmail.com",
  // Instagram: paste a Behold.so JSON feed URL here to show the latest posts (README → "Instagram feed")
  instagramHandle: "mcgolrickpark",
  instagramFeedUrl: "",
  historyUrl: "history.html",

  // Volunteer sign-in (README → "Volunteer sign-in & impact counters")
  // volunteerFormUrl: the Google Form volunteers fill in (the QR poster points to signin.html, which forwards here)
  // impactCsvUrl: the published-to-web CSV link of ONLY the "Totals" tab (never the responses tab)
  volunteerFormUrl: "https://docs.google.com/forms/d/e/1FAIpQLScF-_ySI7SO7HkaP9SvpjY2V30Y4wmVa0D29mxGCVJHR1mpNA/viewform",
  impactCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRc5kalZU8WtvaMT9q58JSzgRdykthc5v59AWZDbqJTN8tLnalfSUq7RXauhiUdpmw-jFFaldr1I1hD/pub?gid=1926716028&single=true&output=csv",
  mapUrl:
    "https://www.google.com/maps/place/Msgr.+McGolrick+Park/@40.7244763,-73.9455384,17z/data=!3m1!4b1!4m5!3m4!1s0x89c2594ec9f8eca9:0x502c61b7a733459e!8m2!3d40.7244763!4d-73.9433497",
};

/* How "Meet us in the park!" (homepage, formerly "What's new") works:
   - Shows the three closest upcoming events.
   - A repeating series (like the weekly Bird Club) counts once, at its next date,
     so the three cards aren't all the same event.
   - Add  #hide  to an event's description to keep it out of this section
     (it still shows on the calendar and event lists).
*/

/* Snapshot of the calendar (Dec 23, 2026), used only when no API key is set
   or the API can't be reached. [title, start, end, location, isRecurring] */
const FALLBACK_EVENTS = [
  ["McGolrick Bird Club", "2026-12-26T09:00:00-05:00", "2026-12-26T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-01-02T09:00:00-05:00", "2027-01-02T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-01-09T09:00:00-05:00", "2027-01-09T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["January Clean Up", "2027-01-10T10:00:00-05:00", "2027-01-10T12:00:00-05:00", "", false],
  ["McGolrick Bird Club", "2027-01-16T09:00:00-05:00", "2027-01-16T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-01-23T09:00:00-05:00", "2027-01-23T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-01-30T09:00:00-05:00", "2027-01-30T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-02-06T09:00:00-05:00", "2027-02-06T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["February Clean Up", "2027-02-07T10:00:00-05:00", "2027-02-07T12:00:00-05:00", "", false],
  ["McGolrick Bird Club", "2027-02-13T09:00:00-05:00", "2027-02-13T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-02-20T09:00:00-05:00", "2027-02-20T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-02-27T09:00:00-05:00", "2027-02-27T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-03-06T09:00:00-05:00", "2027-03-06T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["March Clean Up + TreeLC", "2027-03-06T10:00:00-05:00", "2027-03-06T12:00:00-05:00", "", false],
  ["McGolrick Bird Club", "2027-03-13T09:00:00-05:00", "2027-03-13T10:00:00-05:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-03-20T09:00:00-04:00", "2027-03-20T10:00:00-04:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-03-27T09:00:00-04:00", "2027-03-27T10:00:00-04:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-04-03T09:00:00-04:00", "2027-04-03T10:00:00-04:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-04-10T09:00:00-04:00", "2027-04-10T10:00:00-04:00", "Russell Street & Driggs Avenue", true],
  ["McGolrick Bird Club", "2027-04-17T09:00:00-04:00", "2027-04-17T10:00:00-04:00", "Russell Street & Driggs Avenue", true],
  ["April Clean Up", "2027-04-17T10:00:00-04:00", "2027-04-17T12:00:00-04:00", "", false],
  ["Earth Day", "2027-04-17T11:00:00-04:00", "2027-04-17T14:00:00-04:00", "", false],
  ["McGolrick Bird Club", "2027-04-24T09:00:00-04:00", "2027-04-24T10:00:00-04:00", "Russell Street & Driggs Avenue", true],
];

/* Event "kinds": matched against the event title, used for colors, links and blurbs. */
const KINDS = [
  { key: "bird", match: /bird/i, label: "Bird Club", color: "var(--sky)", url: "mcgolrick-bird-club.html",
    blurb: "Our weekly birding walk around the park. All levels welcome." },
  { key: "clean", match: /clean/i, label: "Clean Up", color: "var(--marigold)", url: "index.html#volunteer",
    blurb: "Our monthly clean up. Bring or grab a picker; tools are provided. All ages welcome." },
  { key: "walk", match: /nature walk|walk|tree/i, label: "Nature Walk", color: "var(--leaf)", url: "mcgolrick-nature-walks.html",
    blurb: "A guided walk to get to know the park's trees, birds, and bugs." },
  { key: "art", match: /art club|plein|paint|sketch/i, label: "Art Club", color: "var(--blossom)", url: "mcgolrick-art-club.html",
    blurb: "Plein-air painting in the park. Free, all ages and skill levels." },
  { key: "med", match: /meditat/i, label: "Meditation", color: "#b7e0d2", url: "meditation.html",
    blurb: "A free community meditation under the trees (18+, registration required)." },
  { key: "fest", match: /earth day|festival|fair|party|celebrat/i, label: "Special event", color: "var(--blossom)", url: "events.html",
    blurb: "A day of community, activities, and fun in the park." },
];
const DEFAULT_KIND = { key: "other", label: "In the park", color: "var(--path-dark)", url: "events.html", blurb: "" };

const DEFAULT_LOCATION = "McGolrick Park";

/* ---------------------------------------------------------
   Header & footer
   --------------------------------------------------------- */
// Logo: the Friends of McGolrick Park mark (images/fomp-logo.png)
const BRAND_MARK = `<img class="brand-logo" src="images/fomp-logo.png" width="516" height="206" alt="">`;

function renderHeader() {
  const el = document.getElementById("site-header");
  if (!el) return;
  const page = document.body.dataset.page || "";
  const cur = (p) => (page === p ? ' aria-current="page"' : "");
  el.outerHTML = `
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="index.html" aria-label="Friends of McGolrick Park, home">
      ${BRAND_MARK}
    </a>
    <nav class="main-nav" id="main-nav" aria-label="Main">
      <a href="events.html"${cur("events")}>Events</a>
      <details class="nav-drop">
        <summary>Programs</summary>
        <div class="nav-drop-menu">
          <a href="mcgolrick-bird-club.html"${cur("bird")}><span class="dot" style="background:var(--sky)"></span>Bird Club</a>
          <a href="mcgolrick-nature-walks.html"${cur("walk")}><span class="dot" style="background:var(--leaf)"></span>Nature Walks</a>
          <a href="mcgolrick-art-club.html"${cur("art")}><span class="dot" style="background:var(--blossom)"></span>Art Club</a>
          <a href="meditation.html"${cur("med")}><span class="dot" style="background:#b7e0d2"></span>Meditation</a>
          <a href="index.html#volunteer"><span class="dot" style="background:var(--marigold)"></span>Monthly Clean Ups</a>
        </div>
      </details>
      <details class="nav-drop">
        <summary>The Park</summary>
        <div class="nav-drop-menu">
          <a href="nature.html"${cur("nature")}><span class="dot" style="background:var(--leaf)"></span>Nature &amp; wildlife</a>
          <a href="nature.html#trees"><span class="dot" style="background:var(--grass-500)"></span>Trees</a>
          <a href="park-care.html"${cur("care")}><span class="dot" style="background:var(--marigold)"></span>Park care &amp; 311</a>
          <a href="history.html"${cur("history")}><span class="dot" style="background:var(--path-dark)"></span>History</a>
          <a href="index.html#visit"><span class="dot" style="background:var(--sky)"></span>Visit</a>
        </div>
      </details>
      <a href="faqs.html"${cur("faqs")}>FAQs</a>
      <a href="index.html#subscribe">Subscribe</a>
      <a href="index.html#volunteer" class="nav-volunteer">Volunteer!</a>
    </nav>
    <div class="header-cta">
      <a class="btn btn-donate btn-sm" href="index.html#donate">Donate</a>
      <button class="nav-toggle" aria-controls="main-nav" aria-expanded="false" aria-label="Menu"><span></span></button>
    </div>
  </div>
</header>`;

  const toggle = document.querySelector(".nav-toggle");
  toggle.addEventListener("click", () => {
    const open = document.body.classList.toggle("nav-open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  // On phones the dropdown lists are always expanded; on desktop they're dropdowns.
  const mobile = window.matchMedia("(max-width: 1020px)");
  const drops = [...document.querySelectorAll(".nav-drop")];
  const syncDrop = () => drops.forEach((d) => (mobile.matches ? d.setAttribute("open", "") : d.removeAttribute("open")));
  syncDrop();
  mobile.addEventListener("change", syncDrop);
  drops.forEach((d) => {
    const summary = d.querySelector("summary");
    summary.addEventListener("click", (e) => {
      if (mobile.matches) return e.preventDefault();
      drops.forEach((o) => o !== d && o.removeAttribute("open")); // one open at a time
    });
  });

  document.querySelectorAll(".main-nav a").forEach((a) =>
    a.addEventListener("click", () => {
      document.body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
      if (!mobile.matches) drops.forEach((d) => d.removeAttribute("open"));
    })
  );
  // Close dropdowns when clicking elsewhere (desktop)
  document.addEventListener("click", (e) => {
    if (!mobile.matches) drops.forEach((d) => d.open && !d.contains(e.target) && d.removeAttribute("open"));
  });
}

function renderFooter() {
  const el = document.getElementById("site-footer");
  if (!el) return;
  el.outerHTML = `
<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <img class="footer-logo" src="images/fomp-logo.png" alt="Friends of McGolrick Park" loading="lazy">
        <p>A volunteer organization run by the dedicated residents of Greenpoint, fiscally sponsored by City Parks Foundation.</p>
        <a class="btn btn-donate btn-sm" href="index.html#donate">Make a donation</a>
      </div>
      <div>
        <h4>Visit</h4>
        <p>Msgr. McGolrick Park<br>Russell St. &amp; Monitor St.<br>between Nassau Ave. &amp; Driggs Ave.<br>Greenpoint, Brooklyn</p>
        <a href="${CONFIG.mapUrl}" target="_blank" rel="noopener">Open in Maps ↗</a>
      </div>
      <div>
        <h4>Get involved</h4>
        <ul>
          <li><a href="events.html">Events calendar</a></li>
          <li><a href="index.html#volunteer">Volunteer</a></li>
          <li><a href="signin.html">Volunteer sign-in</a></li>
          <li class="footer-note"><a href="signin-poster.html">Organizers: print the sign-in poster</a></li>
          <li><a href="index.html#subscribe">Newsletter</a></li>
          <li><a href="nature.html">Nature &amp; trees</a></li>
          <li><a href="park-care.html">Park care &amp; 311 reports</a></li>
          <li><a href="${CONFIG.historyUrl}">Park history</a></li>
          <li><a href="mailto:${CONFIG.email}">${CONFIG.email}</a></li>
        </ul>
      </div>
      <div>
        <h4>Park resources</h4>
        <ul>
          <li><a href="https://portal.311.nyc.gov/article/?kanumber=KA-01060" target="_blank" rel="noopener">Report a park issue (311)</a></li>
          <li><a href="https://www.nycgovparks.org/parks/msgr-mcgolrick-park" target="_blank" rel="noopener">NYC Parks page</a></li>
          <li><a href="https://council.nyc.gov/district-33/" target="_blank" rel="noopener">Council Member Lincoln Restler</a></li>
          <li><a href="faqs.html">FAQs</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© ${new Date().getFullYear()} Friends of McGolrick Park</span>
      <span>Made with love by Greenpoint neighbors 🌳</span>
    </div>
  </div>
</footer>`;
}

/* ---------------------------------------------------------
   Calendar data
   --------------------------------------------------------- */
let eventsPromise = null;

function getEvents() {
  if (!eventsPromise) eventsPromise = loadEvents();
  return eventsPromise;
}

async function loadEvents() {
  const now = new Date();
  if (CONFIG.apiKey) {
    try {
      const max = new Date(now.getTime() + CONFIG.daysAhead * 864e5);
      const params = new URLSearchParams({
        key: CONFIG.apiKey,
        singleEvents: "true",
        orderBy: "startTime",
        timeMin: now.toISOString(),
        timeMax: max.toISOString(),
        maxResults: "250",
      });
      const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(CONFIG.calendarId)}/events?${params}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Calendar API ${res.status}`);
      const data = await res.json();
      return (data.items || [])
        .filter((it) => it.status !== "cancelled")
        .map((it) => {
          const allDay = !!it.start.date;
          return normalize({
            id: it.id,
            title: it.summary || "Untitled event",
            start: allDay ? new Date(it.start.date + "T00:00:00") : new Date(it.start.dateTime),
            end: allDay ? new Date(it.end.date + "T00:00:00") : new Date(it.end.dateTime),
            allDay,
            location: it.location || "",
            description: it.description || "",
            recurring: !!it.recurringEventId,
          });
        });
    } catch (err) {
      console.warn("[McGolrick] Couldn't load Google Calendar, using snapshot.", err);
    }
  }
  // Default: data/events.json, synced from the public calendar every few hours by a
  // GitHub Action (.github/workflows/sync-calendar.yml). No API key needed.
  try {
    const res = await fetch("data/events.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`events.json ${res.status}`);
    const data = await res.json();
    const toDate = (v, allDay) => new Date(allDay ? v + "T00:00:00" : v);
    const list = (data.events || [])
      .map((it) => normalize({
        id: it.id,
        title: it.title || "Untitled event",
        start: toDate(it.start, it.allDay),
        end: toDate(it.end, it.allDay),
        allDay: !!it.allDay,
        location: it.location || "",
        description: it.description || "",
        recurring: !!it.recurring,
      }))
      .filter((ev) => ev.end > now);
    if (list.length) return list;
  } catch (err) {
    console.warn("[McGolrick] Couldn't load synced events.json, using snapshot.", err);
  }

  // Last resort: the built-in snapshot below
  return FALLBACK_EVENTS.map(([title, s, e, location, recurring], i) =>
    normalize({ id: "fb" + i, title, start: new Date(s), end: new Date(e), allDay: false, location, description: "", recurring })
  ).filter((ev) => ev.end > now);
}

/* RSVP links: put a Luma / Eventbrite / Google Form (etc.) link in the Google Calendar
   event's description, or any link right after the word "RSVP", and the site shows an RSVP button. */
const RSVP_HOSTS = /(^|\.)(lu\.ma|luma\.com|eventbrite\.[a-z.]+|forms\.gle|signupgenius\.com|partiful\.com|mobilize\.us|evite\.com)$/i;
function findRsvpUrl(description) {
  if (!description) return "";
  const doc = new DOMParser().parseFromString(description, "text/html");
  const text = doc.body.textContent || "";
  const urls = [
    ...[...doc.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
    ...(text.match(/https?:\/\/[^\s<>"']+/g) || []),
  ].filter((u) => /^https?:\/\//i.test(u || ""));
  const afterRsvp = text.match(/rsvp[^a-z0-9]{0,12}(https?:\/\/[^\s<>"']+)/i);
  if (afterRsvp) return afterRsvp[1];
  return urls.find((u) => {
    try {
      const url = new URL(u);
      return RSVP_HOSTS.test(url.hostname) || (/docs\.google\.com$/i.test(url.hostname) && url.pathname.startsWith("/forms"));
    } catch { return false; }
  }) || "";
}

function normalize(ev) {
  ev.kind = KINDS.find((k) => k.match.test(ev.title)) || DEFAULT_KIND;
  ev.rsvpUrl = findRsvpUrl(ev.description);
  ev.descText = cleanDescription(ev.description);
  ev.featured = !/#hide\b/i.test(ev.description) && (!ev.recurring || /#featured\b/i.test(ev.description));
  // Calendar feeds often append the full street address; keep the short place name
  ev.location = (ev.location || "").split(",")[0].trim() || DEFAULT_LOCATION;
  ev.addUrl = googleTemplateUrl(ev);
  return ev;
}

function cleanDescription(html) {
  if (!html) return "";
  const text = new DOMParser().parseFromString(html, "text/html").body.textContent || "";
  return text
    .replace(/#(featured|hide)\b/gi, "")
    .replace(/rsvp[^a-z0-9]{0,12}https?:\/\/\S+/gi, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function googleTemplateUrl(ev) {
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const fmtDay = (d) => d.toISOString().slice(0, 10).replace(/-/g, "");
  const dates = ev.allDay ? `${fmtDay(ev.start)}/${fmtDay(ev.end)}` : `${fmt(ev.start)}/${fmt(ev.end)}`;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: ev.title,
    dates,
    location: ev.location === DEFAULT_LOCATION ? "Msgr. McGolrick Park, Brooklyn, NY" : ev.location,
    details: (ev.descText || ev.kind.blurb || "") + "\n\nmcgolrick.org",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

/* ---------------------------------------------------------
   Formatting helpers
   --------------------------------------------------------- */
const tz = CONFIG.timeZone;
const fmtPart = (d, opts) => new Intl.DateTimeFormat("en-US", { timeZone: tz, ...opts }).format(d);
const fmtMonth = (d) => fmtPart(d, { month: "short" });
const fmtDayNum = (d) => fmtPart(d, { day: "numeric" });
const fmtWeekday = (d) => fmtPart(d, { weekday: "short" });
const fmtLongDate = (d) => fmtPart(d, { weekday: "long", month: "long", day: "numeric" });
const fmtShortDate = (d) => fmtPart(d, { weekday: "short", month: "short", day: "numeric" });
const fmtMonthYear = (d) => fmtPart(d, { month: "long", year: "numeric" });

function fmtTime(d) {
  const s = fmtPart(d, { hour: "numeric", minute: "2-digit" });
  return s.replace(":00", "").replace(" AM", " am").replace(" PM", " pm");
}
function fmtTimeRange(ev) {
  if (ev.allDay) return "All day";
  const a = fmtTime(ev.start), b = fmtTime(ev.end);
  // "10 am–12 pm" → keep both meridiems for clarity
  return `${a}–${b}`;
}
function dayKey(d) { return fmtPart(d, { year: "numeric", month: "2-digit", day: "2-digit" }); }
function countdown(d) {
  const today = new Date(dayKey(new Date()));
  const then = new Date(dayKey(d));
  const days = Math.round((then - today) / 864e5);
  if (days <= 0) return "Today!";
  if (days === 1) return "Tomorrow!";
  if (days < 14) return `In ${days} days`;
  if (days < 60) return `In ${Math.round(days / 7)} weeks`;
  return "";
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function dateBadge(d) {
  return `<span class="date-badge" aria-hidden="true"><span class="m">${fmtMonth(d)}</span><span class="d">${fmtDayNum(d)}</span><span class="w">${fmtWeekday(d)}</span></span>`;
}

/* ---------------------------------------------------------
   Renderers
   --------------------------------------------------------- */
async function renderWhatsNew() {
  const el = document.querySelector("[data-whats-new]");
  if (!el) return;
  const events = await getEvents();
  const seenSeries = new Set();
  const items = [];
  for (const ev of events) {
    if (/#hide\b/i.test(ev.description)) continue;
    if (ev.recurring) {
      const key = ev.title.toLowerCase();
      if (seenSeries.has(key)) continue;
      seenSeries.add(key);
    }
    items.push(ev);
    if (items.length === 3) break;
  }
  if (!items.length) {
    el.innerHTML = `<div class="empty-note">Nothing new on the calendar just yet. <a href="#subscribe">Subscribe</a> and we'll let you know what's next.</div>`;
    return;
  }
  el.style.gridTemplateColumns =
    items.length === 1 ? "1fr" : items.length === 2 ? "1.4fr 1fr" : "";
  el.innerHTML = items
    .map((ev, i) => {
      const cd = i === 0 ? countdown(ev.start) : "";
      const desc = ev.descText || ev.kind.blurb;
      return `
      <div class="news-card${i === 0 ? " is-next" : ""}">
        ${i === 0 ? `<span class="pill">Next up${cd ? ` · ${cd}` : ""}</span>` : `<span class="pill soft">${esc(ev.kind.label)}</span>`}
        <div class="news-when">
          ${dateBadge(ev.start)}
          <div>
            <h3><a class="card-link" href="${ev.kind.url}">${esc(ev.title)}</a></h3>
            <div class="news-meta">${fmtTimeRange(ev)} · ${esc(ev.location)}</div>
          </div>
        </div>
        ${desc ? `<p class="news-desc">${esc(desc.length > 170 ? desc.slice(0, 167) + "…" : desc)}</p>` : ""}
        ${ev.rsvpUrl ? `<a class="btn btn-donate btn-sm rsvp-btn" href="${esc(ev.rsvpUrl)}" target="_blank" rel="noopener">RSVP</a>` : ""}
      </div>`;
    })
    .join("");
}

function eventRow(ev) {
  return `
  <li class="event-row" data-kind="${ev.kind.key}">
    ${dateBadge(ev.start)}
    <div>
      <h3><a href="${ev.kind.url}">${esc(ev.title)}</a></h3>
      <p class="news-meta"><span class="event-kind" style="background:${ev.kind.color}"></span>${fmtLongDate(ev.start)} · ${fmtTimeRange(ev)} · ${esc(ev.location)}</p>
      ${ev.descText ? `<p class="news-desc" style="margin-top:4px">${esc(ev.descText.length > 200 ? ev.descText.slice(0, 197) + "…" : ev.descText)}</p>` : ""}
    </div>
    <div class="event-actions">
      ${ev.rsvpUrl ? `<a class="btn btn-donate btn-sm rsvp-btn" href="${esc(ev.rsvpUrl)}" target="_blank" rel="noopener" aria-label="RSVP for ${esc(ev.title)}">RSVP</a>` : ""}
      <a class="event-add" href="${ev.addUrl}" target="_blank" rel="noopener" aria-label="Add ${esc(ev.title)} to Google Calendar">+ Calendar</a>
    </div>
  </li>`;
}

async function renderEventLists() {
  const lists = document.querySelectorAll("[data-event-list]");
  if (!lists.length) return;
  const events = await getEvents();
  lists.forEach((el) => {
    const kind = el.dataset.kind;
    const limit = parseInt(el.dataset.limit || "6", 10);
    const pool = kind ? events.filter((e) => e.kind.key === kind) : events;
    const items = pool.slice(0, limit);
    if (!items.length) {
      el.outerHTML = `<div class="empty-note">${esc(el.dataset.empty || "No upcoming dates on the calendar yet.")} <a href="index.html#subscribe">Subscribe</a> to hear when new dates are announced.</div>`;
      return;
    }
    el.innerHTML = items.map(eventRow).join("");
  });
}

async function renderNextChips() {
  const chips = document.querySelectorAll("[data-next-for]");
  if (!chips.length) return;
  const events = await getEvents();
  chips.forEach((chip) => {
    const ev = events.find((e) => e.kind.key === chip.dataset.nextFor);
    if (ev) chip.textContent = `Next: ${fmtShortDate(ev.start)}`;
  });
}

async function renderEventsPage() {
  const root = document.querySelector("[data-events-page]");
  if (!root) return;
  const events = await getEvents();
  const chipsEl = root.querySelector(".filter-chips");
  const listEl = root.querySelector("[data-month-list]");

  const kinds = [...new Map(events.map((e) => [e.kind.key, e.kind])).values()];
  chipsEl.innerHTML =
    `<button class="chip" aria-pressed="true" data-filter="all">All events</button>` +
    kinds.map((k) => `<button class="chip" aria-pressed="false" data-filter="${k.key}"><span class="event-kind" style="background:${k.color}"></span>${esc(k.label)}</button>`).join("");

  const draw = (filter) => {
    const items = filter === "all" ? events : events.filter((e) => e.kind.key === filter);
    if (!items.length) {
      listEl.innerHTML = `<div class="empty-note">No upcoming events. <a href="index.html#subscribe">Subscribe</a> to hear what's next.</div>`;
      return;
    }
    let html = "", month = "";
    items.forEach((ev) => {
      const m = fmtMonthYear(ev.start);
      if (m !== month) {
        if (month) html += `</ul>`;
        html += `<h2 class="month-head">${m}</h2><ul class="event-list">`;
        month = m;
      }
      html += eventRow(ev);
    });
    listEl.innerHTML = html + `</ul>`;
  };
  chipsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    chipsEl.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === btn)));
    draw(btn.dataset.filter);
  });
  draw("all");
}

/* Fill "next clean up" mentions, e.g. in the volunteer section */
async function renderNextCleanup() {
  const els = document.querySelectorAll("[data-next-cleanup]");
  if (!els.length) return;
  const events = await getEvents();
  const ev = events.find((e) => e.kind.key === "clean");
  els.forEach((el) => {
    el.textContent = ev ? `Next one: ${fmtLongDate(ev.start)}, ${fmtTimeRange(ev)}.` : "";
  });
}

/* ---------------------------------------------------------
   Instagram
   --------------------------------------------------------- */
const INSTAGRAM_FALLBACK = [
  ["images/photos/earth-day-2023.webp", "Earth Day on the lawn"],
  ["images/photos/bird-club.webp", "Bird Club looking up"],
  ["images/photos/spring-daffodils.webp", "Spring daffodils"],
  ["images/photos/fall-fest-cleanup.webp", "Fall Fest clean up"],
  ["images/photos/art-club-plein-air.webp", "Art Club at the memorial"],
  ["images/photos/planting.webp", "Planting the beds"],
];

async function renderInstagram() {
  const el = document.querySelector("[data-instagram]");
  if (!el) return;
  const profile = `https://www.instagram.com/${CONFIG.instagramHandle}/`;
  let posts = [];
  if (CONFIG.instagramFeedUrl) {
    try {
      const res = await fetch(CONFIG.instagramFeedUrl);
      if (!res.ok) throw new Error(`Instagram feed ${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.posts || [];
      posts = list.slice(0, 6).map((p) => ({
        img: (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) ||
             (p.mediaType === "VIDEO" ? p.thumbnailUrl : p.mediaUrl),
        alt: (p.prunedCaption || p.caption || "Instagram post").slice(0, 120),
        url: p.permalink || profile,
      })).filter((p) => p.img);
    } catch (err) {
      console.warn("[McGolrick] Couldn't load Instagram feed, showing park photos.", err);
    }
  }
  if (!posts.length) posts = INSTAGRAM_FALLBACK.map(([img, alt]) => ({ img, alt, url: profile }));
  el.innerHTML = posts
    .map((p) => `<a class="insta-tile" href="${esc(p.url)}" target="_blank" rel="noopener"><img src="${esc(p.img)}" alt="${esc(p.alt)}" loading="lazy"></a>`)
    .join("");
}

/* ---------------------------------------------------------
   Homepage nature teaser (live from iNaturalist + NYC Open Data)
   --------------------------------------------------------- */
async function renderNatureTeaser() {
  const grid = document.querySelector("[data-teaser-sightings]");
  if (!grid) return;
  const fmt = (n) => Number(n).toLocaleString("en-US");
  try {
    const [obs, species] = await Promise.all([
      fetch("https://api.inaturalist.org/v1/observations?project_id=mcgolrick-park&photos=true&per_page=6&order_by=observed_on&order=desc").then((r) => r.json()),
      fetch("https://api.inaturalist.org/v1/observations/species_counts?project_id=mcgolrick-park&per_page=1").then((r) => r.json()),
    ]);
    document.querySelectorAll("[data-teaser-species]").forEach((el) => (el.textContent = fmt(species.total_results)));
    grid.innerHTML = obs.results
      .filter((o) => o.photos && o.photos.length)
      .map((o) => {
        const t = o.taxon || {};
        const raw = t.preferred_common_name || t.name || "Unknown";
        const name = raw.charAt(0).toUpperCase() + raw.slice(1);
        return `<a class="sighting" href="https://www.inaturalist.org/observations/${o.id}" target="_blank" rel="noopener" title="${esc(o.photos[0].attribution)}">
          <img src="${esc(o.photos[0].url.replace("/square.", "/medium."))}" alt="${esc(name)}" loading="lazy">
          <span class="sighting-label"><strong>${esc(name)}</strong></span>
        </a>`;
      })
      .join("");
  } catch (err) {
    console.warn("[McGolrick] iNaturalist teaser unavailable", err);
    grid.innerHTML = "";
    grid.style.display = "none";
  }
  try {
    const where = "within_box(location,40.7262,-73.9462,40.7228,-73.9405) AND tpstructure='Full'";
    const r = await fetch(`https://data.cityofnewyork.us/resource/hn5i-inap.json?${new URLSearchParams({ $select: "count(*) as n", $where: where })}`).then((x) => x.json());
    if (r[0] && r[0].n) document.querySelectorAll("[data-teaser-trees]").forEach((el) => (el.textContent = fmt(r[0].n)));
  } catch { /* keep the static fallback */ }
}

/* ---------------------------------------------------------
   Volunteer impact counters (from the Sheet's published "Totals" tab)
   CSV rows: label,value  e.g. "Volunteer hours,1240"
   Hidden entirely until impactCsvUrl is set, so no placeholder numbers ever show.
   --------------------------------------------------------- */
function parseTotalsCsv(text) {
  return text
    .split(/\r?\n/)
    .map((line) => {
      const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"').trim()) || [];
      return { label: cells[0], value: (cells[1] || "").replace(/[^0-9.]/g, "") };
    })
    .filter((r) => r.label && r.value !== "" && !isNaN(Number(r.value)));
}

async function renderImpact() {
  const blocks = document.querySelectorAll("[data-impact]");
  if (!blocks.length) return;
  if (!CONFIG.impactCsvUrl) return blocks.forEach((b) => (b.hidden = true));
  try {
    const res = await fetch(CONFIG.impactCsvUrl, { cache: "no-store" });
    if (!res.ok) throw new Error(`Totals CSV ${res.status}`);
    const rows = parseTotalsCsv(await res.text()).slice(0, 4);
    if (!rows.length) throw new Error("Totals CSV had no label,value rows");
    // Don't show a row of zeros before the first sign-in comes in
    if (rows.every((r) => Number(r.value) === 0)) return blocks.forEach((b) => (b.hidden = true));
    blocks.forEach((b) => {
      b.querySelector("[data-impact-stats]").innerHTML = rows
        .map((r) => `<div><strong>${Number(r.value).toLocaleString("en-US", { maximumFractionDigits: 0 })}</strong><span>${esc(r.label)}</span></div>`)
        .join("");
      b.hidden = false;
    });
  } catch (err) {
    console.warn("[McGolrick] Impact totals unavailable", err);
    blocks.forEach((b) => (b.hidden = true));
  }
}

/* ---------------------------------------------------------
   "Add to Home Screen" tip (phones only, homepage only, dismissible)
   --------------------------------------------------------- */
const SHARE_ICON = `<svg class="share-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v7A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
function setupInstallTip() {
  if (document.body.dataset.page !== "home") return;
  const KEY = "fomp-install-tip-dismissed";
  const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  let dismissed = false;
  try { dismissed = localStorage.getItem(KEY) === "1"; } catch { /* storage blocked */ }
  if (standalone || dismissed) return;

  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isPhone = isIOS || /Android/.test(ua);
  if (!isPhone) return;

  const show = (inner) => {
    const tip = document.createElement("div");
    tip.className = "install-tip";
    tip.setAttribute("role", "dialog");
    tip.setAttribute("aria-label", "Add McGolrick Park to your Home Screen");
    tip.innerHTML = `<img src="images/icon-192.png" alt="" width="44" height="44">
      <div class="install-text"><strong>Keep McGolrick Park on your phone</strong>${inner}</div>
      <button class="install-close" type="button" aria-label="Dismiss">×</button>`;
    document.body.appendChild(tip);
    requestAnimationFrame(() => tip.classList.add("show"));
    const close = () => {
      tip.classList.remove("show");
      setTimeout(() => tip.remove(), 300);
      try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    };
    tip.querySelector(".install-close").addEventListener("click", close);
    return { tip, close };
  };

  if (isIOS) {
    setTimeout(() => show(`<span>Tap ${SHARE_ICON} <b>Share</b>, then <b>Add to Home Screen</b>.</span>`), 2500);
  } else {
    // Android/Chrome: offer the browser's own install prompt when it's available
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      const { tip, close } = show(`<span>Add it to your Home Screen for quick access.</span><button class="btn btn-donate btn-sm install-go" type="button">Install</button>`);
      tip.querySelector(".install-go").addEventListener("click", async () => {
        e.prompt();
        try { await e.userChoice; } catch { /* ignore */ }
        close();
      });
    });
  }
}

/* ---------------------------------------------------------
   Small bits
   --------------------------------------------------------- */
function wireCopyButtons() {
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        const old = btn.textContent;
        btn.textContent = "Copied!";
        btn.classList.add("copied");
        setTimeout(() => { btn.textContent = old; btn.classList.remove("copied"); }, 1800);
      } catch { /* clipboard blocked; the text is visible anyway */ }
    });
  });
}

function wireCalendarLinks() {
  const id = encodeURIComponent(CONFIG.calendarId);
  document.querySelectorAll("[data-cal-subscribe]").forEach((a) => {
    a.href = `https://calendar.google.com/calendar/u/0/r?cid=${id}`;
  });
  document.querySelectorAll("[data-cal-ical]").forEach((a) => {
    a.href = `https://calendar.google.com/calendar/ical/${id}/public/basic.ics`;
  });
  document.querySelectorAll("[data-cal-google]").forEach((a) => {
    a.href = `https://calendar.google.com/calendar/embed?src=${id}&ctz=${encodeURIComponent(CONFIG.timeZone)}`;
  });
}

renderHeader();
renderFooter();
wireCopyButtons();
wireCalendarLinks();
renderWhatsNew();
renderEventLists();
renderNextChips();
renderEventsPage();
renderNextCleanup();
renderInstagram();
renderNatureTeaser();
renderImpact();
setupInstallTip();
