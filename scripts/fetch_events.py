"""Sync the public Friends of McGolrick Google Calendar into data/events.json.

Runs on a schedule in GitHub Actions (.github/workflows/sync-calendar.yml), so the
site's "What's new", event lists and program pages always match the calendar,
with no API key. The calendar must stay public.

Usage:  pip install icalendar recurring-ical-events
        python scripts/fetch_events.py [output_path]
"""
import json
import sys
import urllib.request
from datetime import date, datetime, timedelta, timezone

import icalendar
import recurring_ical_events

CALENDAR_ID = "97427dd7fff255853015c28166c78b0f5d73ff40553d252fe36d4da5028fbdb7@group.calendar.google.com"
FEED = f"https://calendar.google.com/calendar/ical/{CALENDAR_ID.replace('@', '%40')}/public/basic.ics"
DAYS_AHEAD = 180
TZ_NAME = "America/New_York"


def iso(value):
    """datetime → ISO with offset; date → YYYY-MM-DD."""
    if isinstance(value, datetime):
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.isoformat()
    return value.isoformat()


def main(out_path="data/events.json"):
    with urllib.request.urlopen(FEED, timeout=30) as resp:
        cal = icalendar.Calendar.from_ical(resp.read())

    now = datetime.now(timezone.utc)
    start = now - timedelta(hours=12)  # keep today's events while they're happening
    end = now + timedelta(days=DAYS_AHEAD)

    # Which UIDs belong to repeating series (so "What's new" can skip them)
    recurring_uids = {str(c.get("UID")) for c in cal.walk("VEVENT") if c.get("RRULE") or c.get("RECURRENCE-ID")}

    events = []
    for ev in recurring_ical_events.of(cal).between(start, end):
        if str(ev.get("STATUS", "CONFIRMED")).upper() == "CANCELLED":
            continue
        dtstart = ev.decoded("DTSTART")
        dtend = ev.decoded("DTEND") if ev.get("DTEND") else None
        all_day = not isinstance(dtstart, datetime)
        if dtend is None:
            dtend = dtstart + (timedelta(days=1) if all_day else timedelta(hours=1))
        uid = str(ev.get("UID", ""))
        events.append({
            "id": f"{uid}_{iso(dtstart)}",
            "title": str(ev.get("SUMMARY", "Untitled event")).strip(),
            "start": iso(dtstart),
            "end": iso(dtend),
            "allDay": all_day,
            "location": str(ev.get("LOCATION", "") or "").strip(),
            "description": str(ev.get("DESCRIPTION", "") or "").strip(),
            "recurring": uid in recurring_uids,
        })

    def sort_key(e):
        s = e["start"]
        return s if "T" in s else s + "T00:00:00-05:00"

    events.sort(key=sort_key)

    # Only rewrite when the events changed, so the site isn't redeployed for nothing
    try:
        with open(out_path, encoding="utf-8") as fh:
            if json.load(fh).get("events") == events:
                print(f"No changes ({len(events)} events)")
                return
    except (FileNotFoundError, ValueError):
        pass

    payload = {
        "source": "Friends of McGolrick Community Calendar (public iCal feed)",
        "timeZone": TZ_NAME,
        "updated": now.isoformat(timespec="seconds"),
        "events": events,
    }
    with open(out_path, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    print(f"Wrote {len(events)} events to {out_path}")


if __name__ == "__main__":
    main(*sys.argv[1:])
