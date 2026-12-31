# Checks the Nut of the Week YouTube channel and adds any new videos to episodes.json.
# Runs on GitHub by itself (see .github/workflows/update-episodes.yml).
# Episodes already in the list are kept as they are, so you can rename them by hand.
import json, urllib.request, xml.etree.ElementTree as ET

CHANNEL_ID = "UCp9k0dAETmlXVQJFVQKYAlA"
FEED = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"
# Episodes up to and including this date are already in the list from Facebook,
# so only YouTube videos published after it are added.
ADD_AFTER = "2026-12-24"
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}

with urllib.request.urlopen(FEED, timeout=30) as r:
    root = ET.fromstring(r.read())

with open("episodes.json", encoding="utf-8") as f:
    episodes = json.load(f)
known = {e.get("url", "").split("v=")[-1].split("/")[-1] for e in episodes}

new = []
for entry in root.findall("a:entry", NS):
    vid = entry.findtext("yt:videoId", namespaces=NS)
    published = (entry.findtext("a:published", namespaces=NS) or "")[:10]
    if not vid or vid in known or published <= ADD_AFTER:
        continue
    new.append({
        "title": (entry.findtext("a:title", namespaces=NS) or "Nut of the Week").strip(),
        "date": (entry.findtext("a:published", namespaces=NS) or "")[:10],
        "url": f"https://www.youtube.com/watch?v={vid}",
    })

if new:
    new.sort(key=lambda e: e["date"])
    top = max([e.get("num", 0) for e in episodes] or [0])
    for i, e in enumerate(new, 1):
        e["num"] = top + i
    episodes += [{"num": e["num"], "title": e["title"], "date": e["date"], "url": e["url"]} for e in new]
    episodes.sort(key=lambda e: e["num"], reverse=True)
    with open("episodes.json", "w", encoding="utf-8") as f:
        f.write("[\n" + ",\n".join(json.dumps(e, ensure_ascii=False) for e in episodes) + "\n]\n")
    print(f"Added {len(new)} new episode(s).")
else:
    print("No new episodes.")
