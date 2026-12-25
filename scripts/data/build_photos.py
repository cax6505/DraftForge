#!/usr/bin/env python3
"""Build the player cut-outs in public/players and their credits.

For every player in lib/data/players.json this finds the lead photo of their Wikipedia
article, keeps it only if the licence is free, cuts the player out and writes
  public/players/<id>.webp      640 px cut-out
  public/players/<id>-s.webp    128 px face
  lib/data/photo-ids.json       players that have a photo
  lib/data/photo-credits.json   author, licence and source, shown on /credits

Usage
  python3 scripts/data/build_photos.py [--cache DIR]

Needs macOS 14 (the cut-out tool uses Vision), Xcode command line tools and cwebp
(brew install webp). Downloads are cached, so repeat runs only fetch what is new.
Look through public/players after a run: add bad frames to EXCLUDE below.
"""
import argparse, html, json, re, shutil, subprocess, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WIDTH = 960
# Two people in the frame, face turned from the camera, or too blurred to use.
EXCLUDE = {"keshav-maharaj", "legend-daniel-christian", "legend-shadab-jakati", "vijay-shankar", "prasidh-krishna", "sameer-rizvi",
           "legend-lakshmipathy-balaji", "legend-ajit-agarkar", "luke-wood", "bevon-jacobs"}


def fetch(url):
    for _ in range(8):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "auction-dataset-builder/1.0"})
            return urllib.request.urlopen(request, timeout=60).read()
        except urllib.error.HTTPError as error:
            if error.code != 429:
                raise
            time.sleep(min(120, int(error.headers.get("Retry-After") or 15)) + 1)
    raise SystemExit("Wikimedia is still rate limiting. Run this again later; finished downloads are kept.")


def query(host, titles, **params):
    """Yield (requested title, page) in batches of 50, following redirects."""
    titles = sorted(titles)
    for start in range(0, len(titles), 50):
        batch = titles[start:start + 50]
        params_ = {"format": "json", "formatversion": 2, "action": "query", "redirects": 1, "titles": "|".join(batch), **params}
        data = json.loads(fetch(f"https://{host}/w/api.php?{urllib.parse.urlencode(params_)}"))["query"]
        alias = {entry["from"]: entry["to"] for entry in data.get("normalized", []) + data.get("redirects", [])}
        pages = {page["title"]: page for page in data["pages"]}
        for title in batch:
            target = title
            for _ in range(3):
                target = alias.get(target, target)
            yield title, pages.get(target, {})
        time.sleep(1.5)


def find_photos(players):
    """Match each player to an article about a cricketer born in the right year."""
    names = {player["id"]: [player["name"], f"{player['name']} (cricketer)"] for player in players}
    pages = dict(query("en.wikipedia.org", {title for titles in names.values() for title in titles},
                       prop="pageimages|description", piprop="name", pilicense="free", pilimit=50))
    found = {}
    for player in players:
        for title in names[player["id"]]:
            page = pages.get(title, {})
            about = page.get("description", "")
            if "cricket" not in about.lower():
                continue
            born = re.search(r"born (?:\w+ )*(\d{4})", about)
            if born and player["dob"] and abs(int(born[1]) - int(player["dob"][:4])) > 1:
                continue
            if page.get("pageimage"):
                found[player["id"]] = {"name": player["name"], "file": page["pageimage"]}
            break
    return found


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--cache", type=Path, default=ROOT / ".cache" / "photos")
    cache = parser.parse_args().cache.resolve()
    raw, cut, out = cache / "raw", cache / "cut", ROOT / "public" / "players"
    raw.mkdir(parents=True, exist_ok=True)
    players = json.loads((ROOT / "lib/data/players.json").read_text())

    listing = cache / "meta.json"
    known = json.loads(listing.read_text()) if listing.exists() else {}
    known.update(find_photos([player for player in players if player["id"] not in known]))
    listing.write_text(json.dumps(known, ensure_ascii=False, indent=0))

    plain = lambda text: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", text))).strip()
    info = {title: page["imageinfo"][0] for title, page in query("commons.wikimedia.org", {f"File:{entry['file'].replace('_', ' ')}" for entry in known.values()},
            prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=WIDTH, iiextmetadatafilter="Artist|LicenseShortName|LicenseUrl") if page.get("imageinfo")}
    credits = {}
    for player_id, entry in known.items():
        image = info.get(f"File:{entry['file'].replace('_', ' ')}")
        if not image:
            continue
        meta = {key: value["value"] for key, value in image["extmetadata"].items()}
        credits[player_id] = {"name": entry["name"], "artist": plain(meta.get("Artist", "Unknown"))[:90], "license": meta.get("LicenseShortName", ""),
                              "licenseUrl": meta.get("LicenseUrl", ""), "source": image["descriptionurl"]}
        target = raw / f"{player_id}.jpg"
        if not target.exists():
            target.write_bytes(fetch(image.get("thumburl") or image["url"]))
            time.sleep(0.5)

    tool = cache / "cutout"
    subprocess.run(["swiftc", "-O", str(ROOT / "scripts/data/cutout.swift"), "-o", str(tool)], check=True)
    shutil.rmtree(cut, ignore_errors=True)
    print(subprocess.run([str(tool), str(raw), str(cut)], check=True, capture_output=True, text=True).stdout.replace("ok ", "   "), end="")

    out.mkdir(parents=True, exist_ok=True)
    pictures = sorted(path for path in cut.glob("*.png") if path.stem in credits and path.stem not in EXCLUDE)

    def encode(path):
        full, small = out / f"{path.stem}.webp", out / f"{path.stem}-s.webp"
        subprocess.run(["cwebp", "-quiet", "-q", "82", "-alpha_q", "90", str(path), "-o", str(full)], check=True)
        subprocess.run(["cwebp", "-quiet", "-q", "80", "-crop", "90", "20", "460", "460", "-resize", "128", "128", str(path), "-o", str(small)], check=True)

    with ThreadPoolExecutor(4) as pool:
        list(pool.map(encode, pictures))
    ids = [path.stem for path in pictures]
    for stale in out.glob("*.webp"):
        if stale.stem.removesuffix("-s") not in ids:
            stale.unlink()
    (ROOT / "lib/data/photo-ids.json").write_text(json.dumps(ids, indent=0) + "\n")
    (ROOT / "lib/data/photo-credits.json").write_text(json.dumps({key: credits[key] for key in ids}, ensure_ascii=False, indent=0) + "\n")
    print(f"{len(ids)} of {len(players)} players have a photo.")


if __name__ == "__main__":
    main()
