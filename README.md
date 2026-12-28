# Friends of McGolrick Park: website

A plain HTML/CSS/JS site with no build step, ready for GitHub Pages.

```
index.html                  Homepage: hero map, What's new, program tiles, calendar, donate, volunteer, subscribe
events.html                 Full calendar with filters
mcgolrick-bird-club.html    Program pages (file names match the old Squarespace URLs,
mcgolrick-nature-walks.html  so links like mcgolrick.org/mcgolrick-bird-club keep working)
mcgolrick-art-club.html
meditation.html
faqs.html
park-care.html              Live 311 reports in and around the park (assets/js/park-care.js)
nature.html                 Wildlife & trees: live iNaturalist sightings + NYC Parks tree map (assets/js/nature.js)
history.html                Park history
make-a-donation.html        Redirects to the homepage #donate section (old URL)
newsletter.html             Redirects to #subscribe (old URL)
events-1.html               Redirects to events.html (old URL)
assets/css/site.css         All styles
assets/js/site.js           Header, footer, settings, calendar logic
images/park-illustration.webp
```

## Everyday updates

**Add an event or news item:** add it to the Google Calendar. That's it.

- Upcoming events show up automatically on the homepage list, the Events page, and the matching program page.
- **What's new** shows the next 3 *one-off* events (anything that isn't a repeating series), so clean ups, Earth Day, and special walks appear on their own.
- To feature a repeating event, put `#featured` in its description. To keep an event out of What's new, put `#hide` in its description.
- The event *title* decides its color, link, and program page: anything with "Bird" goes to Bird Club, "Clean" goes to Clean Ups, "Walk" goes to Nature Walks, "Art"/"Plein" goes to Art Club, and "Meditation" goes to Meditation. You can edit these rules in the `KINDS` list in `assets/js/site.js`.
- Text in an event's description shows on the site, so write it for the public.
- **RSVPs:** make the event in Luma, Eventbrite or a Google Form, then paste its link in the Google Calendar event's description, e.g. `RSVP: https://lu.ma/...`. The site shows an **RSVP** button on that event (homepage, Events page, program pages). Luma/Eventbrite handle sign-ups, QR check-in, reminders and messaging attendees if an event is rained out.

**Change the nav, footer, email, or donate link:** edit the top of `assets/js/site.js`. The header and footer are defined once there and appear on every page.

## Calendar setup (one time, about 5 minutes)

Until an API key is added, the site uses a snapshot of the calendar taken Dec 23, 2026. To make it live:

1. Go to <https://console.cloud.google.com/>, create a project (e.g. "mcgolrick-site").
2. **APIs & Services → Library**: enable the **Google Calendar API**.
3. **APIs & Services → Credentials → Create credentials → API key**.
4. Restrict the key:
   - *Application restrictions* → **Websites**: add `mcgolrick.org/*`, `www.mcgolrick.org/*`, and `<your-github-username>.github.io/*`
   - *API restrictions* → **Google Calendar API** only
5. Paste the key into `apiKey: ""` near the top of `assets/js/site.js`.

The key will be visible in the page source. That's normal for this kind of key, and the restrictions above stop anyone else from using it. The calendar must stay **public** (it is today).

## Instagram feed (optional, about 5 minutes)

Instagram doesn't let a plain website pull posts directly, so the homepage uses [Behold](https://behold.so), a free service that turns your Instagram into a simple feed:

1. Sign up at behold.so and connect the @mcgolrickpark Instagram account (whoever owns that login needs to do this).
2. Create a **JSON** feed and copy its feed URL.
3. Paste it into `instagramFeedUrl: ""` near the top of `assets/js/site.js`.

The 6 latest posts then show on the homepage and update automatically. Until a feed is set up, that section shows six park photos linking to the Instagram profile.

## Deploying to GitHub Pages

1. Create a GitHub repo (e.g. `mcgolrick-site`) and push these files to the `main` branch.
2. Repo **Settings → Pages**: Source = *Deploy from a branch*, Branch = `main` / root.
3. The site goes live at `https://<username>.github.io/mcgolrick-site/`. Check it there first.
4. **Custom domain:** in Settings → Pages, enter `mcgolrick.org`. Then, at your domain registrar (Squarespace Domains if the domain was bought through Squarespace), replace the Squarespace DNS records with GitHub's:
   - `A` records for `@`: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
   - `CNAME` for `www` → `<username>.github.io`
   - Then tick **Enforce HTTPS**.

## Before switching the domain off Squarespace

These still point at Squarespace and **will break when the Squarespace site is cancelled**:

- [x] Photos and downloads copied into `images/` and `files/` (done Dec 2026).
- [ ] **Photo permissions:** three homepage photos (the row under the hero) belong to other organizations: Brooklyn Magazine (bird club crowd), The Wriggle (McGolrick Nights), and an Eventbrite event listing (outdoor yoga on the plaza; find out who organized it and who took the photo). Get their OK, keep the credit line, and host copies in `images/` rather than loading them from their sites. Otherwise, swap in your own photos.
- [x] History page built (`history.html`); the old `/home-1` URL redirects to it.
- [ ] The 2025 and 2026 Impact Reports are still Squarespace pages (`mcgolrick.org/2025`, `/2026`), linked from the history page. Rebuild or export them before cancelling Squarespace.
- [ ] The Bird Club and Nature Walks post archives (not carried over yet). Decide whether to keep them.
