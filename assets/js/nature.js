/* =========================================================
   Nature page: live data from iNaturalist and NYC Open Data
   - Recently spotted + most-observed species (iNaturalist project "mcgolrick-park")
   - Trees in and around the park (NYC Parks Forestry Tree Points)
   Both APIs are public and need no key.
   ========================================================= */

const INAT_PROJECT = "mcgolrick-park";
const INAT_API = "https://api.inaturalist.org/v1";
const TREES_API = "https://data.cityofnewyork.us/resource/hn5i-inap.json";
// Box around the park and the street trees on its edges (NW lat, NW lon, SE lat, SE lon)
const TREE_BOX = "within_box(location,40.7262,-73.9462,40.7228,-73.9405)";
const TREE_WHERE = `${TREE_BOX} AND tpstructure='Full'`;

const escN = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtNum = (n) => Number(n).toLocaleString("en-US");
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const setText = (sel, text) => document.querySelectorAll(sel).forEach((el) => (el.textContent = text));

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

/* ---------- iNaturalist ---------- */
async function loadINat() {
  const recentEl = document.querySelector("[data-inat-recent]");
  const topEl = document.querySelector("[data-inat-top]");
  try {
    const [recent, species, observers] = await Promise.all([
      getJSON(`${INAT_API}/observations?project_id=${INAT_PROJECT}&photos=true&per_page=12&order_by=observed_on&order=desc`),
      getJSON(`${INAT_API}/observations/species_counts?project_id=${INAT_PROJECT}&per_page=10`),
      getJSON(`${INAT_API}/observations/observers?project_id=${INAT_PROJECT}&per_page=1`),
    ]);

    setText("[data-stat-obs]", fmtNum(recent.total_results));
    setText("[data-stat-species]", fmtNum(species.total_results));
    setText("[data-stat-observers]", fmtNum(observers.total_results));

    if (recentEl) {
      recentEl.innerHTML = recent.results
        .filter((o) => o.photos && o.photos.length)
        .map((o) => {
          const t = o.taxon || {};
          const name = cap(t.preferred_common_name) || t.name || "Unknown";
          const img = o.photos[0].url.replace("/square.", "/medium.");
          const date = o.observed_on
            ? new Date(o.observed_on + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
            : "";
          return `<a class="sighting" href="https://www.inaturalist.org/observations/${o.id}" target="_blank" rel="noopener" title="${escN(o.photos[0].attribution)}">
            <img src="${escN(img)}" alt="${escN(name)}" loading="lazy">
            <span class="sighting-label"><strong>${escN(name)}</strong><small>${escN(date)}${o.user ? " · " + escN(o.user.login) : ""}</small></span>
          </a>`;
        })
        .join("");
    }

    if (topEl) {
      topEl.innerHTML = species.results
        .map((r) => {
          const t = r.taxon || {};
          const name = cap(t.preferred_common_name) || t.name;
          const img = t.default_photo ? t.default_photo.square_url : "";
          return `<li><a href="https://www.inaturalist.org/taxa/${t.id}" target="_blank" rel="noopener">
            ${img ? `<img src="${escN(img)}" alt="" loading="lazy">` : `<span class="no-img"></span>`}
            <span><strong>${escN(name)}</strong><small><em>${escN(t.name)}</em></small></span>
            <span class="count">${fmtNum(r.count)}</span>
          </a></li>`;
        })
        .join("");
    }
  } catch (err) {
    console.warn("[McGolrick] iNaturalist unavailable", err);
    const msg = `<div class="empty-note">Live sightings couldn't load right now. <a href="https://www.inaturalist.org/projects/mcgolrick-park" target="_blank" rel="noopener">See them on iNaturalist</a>.</div>`;
    if (recentEl) recentEl.outerHTML = msg;
    if (topEl) topEl.outerHTML = "";
  }
}

/* ---------- Trees ---------- */
const TREE_COLORS = ["#2c5420", "#8cc63f", "#c98d12", "#4a90a4", "#b5487a", "#7a5cc4"];

function splitSpecies(s) {
  const [latin, common] = String(s || "Unknown").split(" - ");
  return { latin: latin || "", common: cap((common || latin || "Unknown").trim()) };
}

async function loadTrees() {
  const listEl = document.querySelector("[data-tree-top]");
  const mapEl = document.getElementById("tree-map");
  try {
    const q = (params) => `${TREES_API}?${new URLSearchParams(params)}`;
    const [counts, points] = await Promise.all([
      getJSON(q({ $select: "genusspecies,count(*) as n", $where: TREE_WHERE, $group: "genusspecies", $order: "n DESC", $limit: "200" })),
      getJSON(q({ $select: "genusspecies,dbh,tpcondition,location", $where: TREE_WHERE, $limit: "3000" })),
    ]);

    const total = counts.reduce((a, r) => a + Number(r.n), 0);
    setText("[data-stat-trees]", fmtNum(total));
    setText("[data-stat-tree-species]", fmtNum(counts.length));

    const top = counts.slice(0, 6);
    const colorFor = new Map(top.map((r, i) => [r.genusspecies, TREE_COLORS[i]]));

    if (listEl) {
      const max = Number(top[0]?.n || 1);
      listEl.innerHTML =
        top
          .map((r) => {
            const s = splitSpecies(r.genusspecies);
            const pct = Math.round((Number(r.n) / max) * 100);
            return `<li>
              <span class="swatch" style="background:${colorFor.get(r.genusspecies)}"></span>
              <span class="tree-name"><strong>${escN(s.common)}</strong><small><em>${escN(s.latin)}</em></small></span>
              <span class="bar"><span style="width:${pct}%;background:${colorFor.get(r.genusspecies)}"></span></span>
              <span class="count">${fmtNum(r.n)}</span>
            </li>`;
          })
          .join("") +
        `<li class="others"><span class="swatch" style="background:#9aa392"></span><span class="tree-name"><strong>${fmtNum(counts.length - top.length)} other species</strong></span><span class="bar"></span><span class="count">${fmtNum(total - top.reduce((a, r) => a + Number(r.n), 0))}</span></li>`;
    }

    if (mapEl && window.L) {
      const map = L.map(mapEl, { scrollWheelZoom: false }).setView([40.7245, -73.9433], 17);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Trees: NYC Parks / NYC Open Data',
      }).addTo(map);
      points.forEach((p) => {
        if (!p.location || !p.location.coordinates) return;
        const [lon, lat] = p.location.coordinates;
        const s = splitSpecies(p.genusspecies);
        const dbh = Number(p.dbh);
        L.circleMarker([lat, lon], {
          radius: Math.max(3, Math.min(9, 2.5 + (dbh || 6) / 6)),
          color: "#fff", weight: 1,
          fillColor: colorFor.get(p.genusspecies) || "#9aa392", fillOpacity: 0.9,
        })
          .bindPopup(`<strong>${escN(s.common)}</strong><br><em>${escN(s.latin)}</em>${dbh ? `<br>Trunk: ${dbh}" across` : ""}${p.tpcondition ? `<br>Condition: ${escN(p.tpcondition)}` : ""}`)
          .addTo(map);
      });
    }
  } catch (err) {
    console.warn("[McGolrick] Tree data unavailable", err);
    if (listEl) listEl.outerHTML = `<div class="empty-note">Tree data couldn't load right now. <a href="https://www.nycgovparks.org/tree-map" target="_blank" rel="noopener">Open the NYC Tree Map</a>.</div>`;
    if (mapEl) mapEl.style.display = "none";
  }
}

loadINat();
loadTrees();
