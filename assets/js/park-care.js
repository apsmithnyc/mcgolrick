/* =========================================================
   Park care page: live 311 reports in and around McGolrick Park
   Source: NYC Open Data, 311 Service Requests (erm2-nwe9). Public, no key.
   We count NYC Parks (DPR) reports plus litter/dumping/graffiti reports
   in a box around the park and its bordering blocks, for the past 12 months.
   ========================================================= */

const SR_API = "https://data.cityofnewyork.us/resource/erm2-nwe9.json";
const SR_BOX = "within_box(location,40.7262,-73.9462,40.7228,-73.9405)";
const LITTER_TYPES = ["Dirty Condition", "Illegal Dumping", "Litter Basket Request", "Overflowing Litter Baskets", "Graffiti", "Litter Basket Complaint"];

// Category rules, checked in order. Labels are what neighbors see.
const CARE_CATEGORIES = [
  { key: "dogs", label: "Dogs & animals", test: (r) => r.complaint_type === "Animal in a Park" },
  { key: "litter", label: "Litter & dumping", test: (r) => ["Dirty Condition", "Illegal Dumping", "Litter Basket Request", "Overflowing Litter Baskets", "Litter Basket Complaint"].includes(r.complaint_type) || /garbage|litter|broken glass/i.test(r.descriptor || "") },
  { key: "trees", label: "Trees", test: (r) => /tree|root\/sewer|wood pile/i.test(r.complaint_type || "") },
  { key: "rodents", label: "Rodents", test: (r) => /\brodent|\brats?\b|\bmice\b/i.test(r.descriptor || "") },
  { key: "graffiti", label: "Graffiti & vandalism", test: (r) => r.complaint_type === "Graffiti" || /graffiti|vandal/i.test(r.descriptor || "") },
  { key: "facilities", label: "Structures & facilities", test: (r) => r.complaint_type === "Maintenance or Facility" },
  { key: "rules", label: "Park rules", test: (r) => r.complaint_type === "Violation of Park Rules" },
  { key: "other", label: "Other Parks reports", test: () => true },
];
const categorize = (r) => CARE_CATEGORIES.find((c) => c.test(r));

const escC = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (n) => Number(n).toLocaleString("en-US");

async function loadCare() {
  const since = new Date(Date.now() - 365 * 864e5);
  since.setDate(1); // start of that month, so 12 full-ish months chart cleanly
  const sinceISO = since.toISOString().slice(0, 10) + "T00:00:00";
  const typeList = LITTER_TYPES.map((t) => `'${t}'`).join(",");
  const params = new URLSearchParams({
    $select: "created_date,complaint_type,descriptor,status,agency",
    $where: `${SR_BOX} AND created_date > '${sinceISO}' AND (agency='DPR' OR complaint_type in(${typeList}))`,
    $order: "created_date DESC",
    $limit: "5000",
  });

  const catEl = document.querySelector("[data-care-categories]");
  const monthEl = document.querySelector("[data-care-months]");
  const recentEl = document.querySelector("[data-care-recent]");

  try {
    const res = await fetch(`${SR_API}?${params}`);
    if (!res.ok) throw new Error(`311 data ${res.status}`);
    const rows = await res.json();

    // Headline numbers
    const open = rows.filter((r) => !/closed/i.test(r.status || "")).length;
    document.querySelectorAll("[data-care-total]").forEach((el) => (el.textContent = nf(rows.length)));
    document.querySelectorAll("[data-care-open]").forEach((el) => (el.textContent = nf(open)));

    // By category
    const counts = new Map();
    rows.forEach((r) => {
      const c = categorize(r);
      counts.set(c.key, (counts.get(c.key) || 0) + 1);
    });
    const cats = CARE_CATEGORIES.filter((c) => counts.get(c.key)).sort((a, b) => counts.get(b.key) - counts.get(a.key));
    const top = cats[0];
    if (top) document.querySelectorAll("[data-care-top]").forEach((el) => (el.textContent = top.label.toLowerCase()));
    if (catEl) {
      const max = Math.max(...cats.map((c) => counts.get(c.key)));
      catEl.innerHTML = cats
        .map((c) => {
          const n = counts.get(c.key);
          // top descriptors for this category, as a hint
          const desc = new Map();
          rows.filter((r) => categorize(r).key === c.key).forEach((r) => desc.set(r.descriptor || r.complaint_type, (desc.get(r.descriptor || r.complaint_type) || 0) + 1));
          const hint = [...desc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([d]) => d).join(", ");
          return `<li>
            <span class="care-name"><strong>${escC(c.label)}</strong><small>${escC(hint)}</small></span>
            <span class="bar"><span style="width:${Math.max(2, Math.round((n / max) * 100))}%"></span></span>
            <span class="count">${nf(n)}</span>
          </li>`;
        })
        .join("");
    }

    // By month (12 bars)
    if (monthEl) {
      const months = [];
      const d = new Date(since);
      for (let i = 0; i < 13; i++) {
        months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleDateString("en-US", { month: "short" }), year: d.getFullYear(), n: 0 });
        d.setMonth(d.getMonth() + 1);
      }
      const byKey = new Map(months.map((m) => [m.key, m]));
      rows.forEach((r) => { const m = byKey.get((r.created_date || "").slice(0, 7)); if (m) m.n++; });
      const shown = months.filter((m) => m.key <= new Date().toISOString().slice(0, 7)).slice(-12);
      const max = Math.max(1, ...shown.map((m) => m.n));
      monthEl.innerHTML = shown
        .map((m) => `<div class="month" tabindex="0" aria-label="${m.label} ${m.year}: ${m.n} reports">
            <span class="tip">${m.label} ${m.year}<br><strong>${nf(m.n)}</strong> reports</span>
            <span class="col"><span style="height:${Math.max(2, Math.round((m.n / max) * 100))}%"></span></span>
            <span class="mlabel">${m.label}</span>
          </div>`)
        .join("");
      const tbl = document.querySelector("[data-care-month-table]");
      if (tbl) tbl.innerHTML = `<tr><th>Month</th><th>Reports</th></tr>` + shown.map((m) => `<tr><td>${m.label} ${m.year}</td><td>${nf(m.n)}</td></tr>`).join("");
    }

    // Recent reports (no addresses shown)
    if (recentEl) {
      recentEl.innerHTML = rows
        .slice(0, 10)
        .map((r) => {
          const c = categorize(r);
          const date = new Date(r.created_date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
          const closed = /closed/i.test(r.status || "");
          return `<li>
            <span class="r-date">${escC(date)}</span>
            <span class="r-what"><strong>${escC(r.descriptor || r.complaint_type)}</strong><small>${escC(c.label)}</small></span>
            <span class="status ${closed ? "closed" : "open"}">${escC(r.status || "Open")}</span>
          </li>`;
        })
        .join("");
    }
  } catch (err) {
    console.warn("[McGolrick] 311 data unavailable", err);
    const msg = `<div class="empty-note">311 data couldn't load right now. Try again later, or browse it on <a href="https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2010-to-Present/erm2-nwe9" target="_blank" rel="noopener">NYC Open Data</a>.</div>`;
    if (catEl) catEl.outerHTML = msg;
    if (monthEl) monthEl.closest(".care-chart")?.remove();
    if (recentEl) recentEl.closest(".care-recent")?.remove();
  }
}

loadCare();
