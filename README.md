# Friends of McGolrick Park: website

A plain HTML/CSS/JS site with no build step, ready for GitHub Pages.

```
index.html                  Homepage: hero, Meet us in the park! (next 3 events), program tiles, calendar, donate, volunteer, subscribe
events.html                 Full calendar with filters
mcgolrick-bird-club.html    Program pages (file names match the old Squarespace URLs,
mcgolrick-nature-walks.html  so links like mcgolrick.org/mcgolrick-bird-club keep working)
mcgolrick-art-club.html
meditation.html
faqs.html
signin.html                 QR target: forwards to the volunteer Google Form
signin-poster.html          Printable QR sign-in poster
park-care.html              Live 311 reports in and around the park (assets/js/park-care.js)
nature.html                 Wildlife & trees: live iNaturalist sightings + NYC Parks tree map (assets/js/nature.js)
history.html                Park history
make-a-donation.html        Redirects to the homepage #donate section (old URL)
newsletter.html             Redirects to #subscribe (old URL)
events-1.html               Redirects to events.html (old URL)
assets/css/site.css         All styles
assets/js/site.js           Header, footer, settings, calendar logic
data/events.json            Upcoming events, synced from Google Calendar by .github/workflows/sync-calendar.yml
scripts/fetch_events.py     The sync script (runs in GitHub Actions)
images/park-illustration.webp
```

## Everyday updates

**Add an event or news item:** add it to the Google Calendar. That's it.

- Upcoming events show up automatically on the homepage list, the Events page, and the matching program page.
- **Meet us in the park!** (homepage) shows the 3 closest upcoming events. A repeating series like the weekly Bird Club counts once, at its next date.
- To keep an event out of that section, put `#hide` in its description (it still shows on the Events page).
- The event *title* decides its color, link, and program page: anything with "Bird" goes to Bird Club, "Clean" goes to Clean Ups, "Walk" goes to Nature Walks, "Art"/"Plein" goes to Art Club, and "Meditation" goes to Meditation. You can edit these rules in the `KINDS` list in `assets/js/site.js`.
- Text in an event's description shows on the site, so write it for the public.
- **RSVPs:** make the event in Luma, Eventbrite or a Google Form, then paste its link in the Google Calendar event's description, e.g. `RSVP: https://lu.ma/...`. The site shows an **RSVP** button on that event (homepage, Events page, program pages). Luma/Eventbrite handle sign-ups, QR check-in, reminders and messaging attendees if an event is rained out.

**Change the nav, footer, email, or donate link:** edit the top of `assets/js/site.js`. The header and footer are defined once there and appear on every page.

## Phone home-screen icon

People can add the site to their phone like an app (iPhone: Safari → Share → Add to Home Screen; Android: Chrome → ⋮ → Install app). The icon is `images/app-icon.svg` (PNG sizes in `images/icon-*.png` and `images/apple-touch-icon.png`), and `manifest.webmanifest` sets the name and colors. On phones, the homepage shows a one-time, dismissible tip explaining how.

## Calendar sync (automatic, no key needed)

A GitHub Action (`.github/workflows/sync-calendar.yml`) reads the **public** Google Calendar feed every 3 hours and saves upcoming events to `data/events.json`, which the site reads. New or changed events show up on the site within a few hours.

- To sync right away: GitHub repo → **Actions** → *Sync calendar* → **Run workflow**.
- The calendar must stay **public** (Calendar settings → Access permissions → "Make available to public").
- GitHub pauses scheduled jobs in repos with no activity for 60 days; if that happens, the Actions tab shows a button to re-enable it.
- Optional: a Google Calendar API key in `apiKey` (top of `assets/js/site.js`) makes the site read the calendar live instead.

## Instagram feed (optional, about 5 minutes)

Instagram doesn't let a plain website pull posts directly, so the homepage uses [Behold](https://behold.so), a free service that turns your Instagram into a simple feed:

1. Sign up at behold.so and connect the @mcgolrickpark Instagram account (whoever owns that login needs to do this).
2. Create a **JSON** feed and copy its feed URL.
3. Paste it into `instagramFeedUrl: ""` near the top of `assets/js/site.js`.

The 6 latest posts then show on the homepage and update automatically. Until a feed is set up, that section shows six park photos linking to the Instagram profile.

## Volunteer sign-in & impact counters (one time, about 15 minutes)

**Already set up (Dec 2026):** form *FoMP Volunteer sign-in* and sheet *FoMP Volunteer sign-in (Responses)* in Andy's Google Drive. The steps below are for reference or for rebuilding it.

Volunteers scan a QR poster, fill a short Google Form, and the site shows running totals (hours, bags of litter, etc.). Only a **Totals** tab is published, so names and emails stay private.

1. **Make the form.** Signed in as the Friends of McGolrick Google account, go to forms.google.com → Blank form. Title: *Friends of McGolrick Park: Volunteer sign-in*. Add these questions **in this order**:
   1. Name (short answer, required)
   2. Email (short answer, optional; "for volunteer updates")
   3. What are you here for? (multiple choice: Monthly clean up · Garden workday · Bird Club · Nature walk · Admin work · plus **add "Other"** for a fill-in answer; required)
   4. Hours volunteered today (short answer, required; Response validation → Number → Greater than or equal to 0)
   5. Bags of litter you filled (short answer, optional; Number validation)
   6. Anything to share? (paragraph, optional)
   7. Keep me posted about volunteer days (checkbox, optional)
2. **Connect a Sheet.** In the form's **Responses** tab → **Link to Sheets** → *Create a new spreadsheet*. Columns will be: A Timestamp · B Name · C Email · D Event · E Hours · F Bags · G Notes · H Keep posted.
3. **Add a Totals tab** to that spreadsheet (the + at the bottom; name it `Totals`) and paste:

   | | A | B |
   |---|---|---|
   | 1 | Volunteer sign-ins | `=COUNTA('Form Responses 1'!A2:A)` |
   | 2 | Volunteer hours | `=SUM('Form Responses 1'!E2:E)` |
   | 3 | Bags of litter | `=SUM('Form Responses 1'!F2:F)` |
   | 4 | Neighbors who pitched in | `=IFERROR(ROWS(UNIQUE(FILTER(LOWER(TRIM('Form Responses 1'!B2:B)),'Form Responses 1'!B2:B<>""))),0)` |

   The site shows up to four rows, using column A as the label. To include work from before the form existed, add it in: e.g. `=SUM('Form Responses 1'!E2:E)+350`.
4. **Publish only the Totals tab.** (If you ever publish by accident with "Entire document", open Publish to web → *Published content & settings* → untick Entire document, tick only Totals.) File → Share → **Publish to web** → in the first dropdown pick **Totals** (not "Entire document"), in the second pick **Comma-separated values (.csv)** → Publish → copy the link.
5. **Connect the site.** Paste the form's link (Send → link icon) into `volunteerFormUrl` and the CSV link into `impactCsvUrl` near the top of `assets/js/site.js`.
6. **Print the poster.** Open `/signin-poster.html` on the site and click **Print poster**. Its QR code points to `/signin.html`, which forwards to the form, so if you ever replace the form you only update `volunteerFormUrl`, not the posters.

Until `impactCsvUrl` is set the counters stay hidden (no placeholder numbers), and `/signin.html` asks people to use the paper sheet.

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
