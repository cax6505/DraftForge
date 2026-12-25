#!/usr/bin/env python3
"""Build the canonical player dataset (lib/data/players.json).

Sources
  * Wikipedia (CC BY-SA 4.0): current squads on the ten franchise pages, the 2025
    and 2026 season squads, and the 2025-2027 personnel-change lists.
  * Cricsheet (ODC-By 1.0): ball-by-ball records of every IPL match since 2008.
    All career numbers are computed from these.
  * "Ipl players dataset/auction_with_performance.csv": auction prices before 2025 and
    the full names behind scorecard names. Its statistics are not used: whole seasons are
    missing for many players (MS Dhoni 2016, Lasith Malinga 2009 and 2017).

Usage
  python3 scripts/data/build_players.py [--cache DIR]

Pages are cached so repeat runs do not hit the network. Only the standard
library is needed. The script exits non-zero if the squads and the official
retained/sold lists disagree.
"""
import argparse, collections, csv, json, re, sys, time, unicodedata, urllib.parse, urllib.request, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "lib/data/players.json"
PERF = ROOT / "Ipl players dataset/auction_with_performance.csv"
SEASON = 2027
CRICSHEET = "https://cricsheet.org/downloads/ipl_json.zip"
TEAMS = {
    "CSK": "Chennai Super Kings", "MI": "Mumbai Indians", "RCB": "Royal Challengers Bengaluru",
    "KKR": "Kolkata Knight Riders", "DC": "Delhi Capitals", "PBKS": "Punjab Kings",
    "RR": "Rajasthan Royals", "SRH": "Sunrisers Hyderabad", "GT": "Gujarat Titans", "LSG": "Lucknow Super Giants",
}
TEAM_ID = {v: k for k, v in TEAMS.items()}
WEST_INDIES = "West Indies"
COUNTRY = {
    "IND": "India", "AUS": "Australia", "ENG": "England", "SA": "South Africa", "RSA": "South Africa", "ZAF": "South Africa",
    "NZ": "New Zealand", "NZL": "New Zealand", "AFG": "Afghanistan", "SL": "Sri Lanka", "SRI": "Sri Lanka", "LKA": "Sri Lanka",
    "BAN": "Bangladesh", "BGD": "Bangladesh", "ZIM": "Zimbabwe", "ZWE": "Zimbabwe", "IRE": "Ireland", "IRL": "Ireland", "NED": "Netherlands",
    "NAM": "Namibia", "USA": "United States", "SCO": "Scotland", "NEP": "Nepal", "UAE": "United Arab Emirates",
    **{c: WEST_INDIES for c in ("WIN", "WI", "GUY", "JAM", "TTO", "TRI", "BAR", "BRB", "ATG", "ANT", "LCA", "VIN", "GRN", "GRD", "SKN", "DMA", "KNA", "VCT")},
}
# Different spellings used for the same person across sources -> canonical name.
ALIASES = {
    "nicolas pooran": "nicholas pooran", "yuzvendra singh chahal": "yuzvendra chahal", "lungisani ngidi": "lungi ngidi",
    "sarfaraz naushad khan": "sarfaraz khan", "varun chakaravarthy": "varun chakravarthy", "auqib nabi dar": "auqib nabi",
    "mohammad shami": "mohammed shami", "mohd shami": "mohammed shami", "allah ghazanfar": "am ghazanfar", "a m ghazanfar": "am ghazanfar",
    "phil salt": "philip salt", "nithish kumar reddy": "nitish kumar reddy", "surya kumar yadav": "suryakumar yadav",
    "t natrajan": "t natarajan", "n tilak varma": "tilak varma", "m siddharth": "manimaran siddharth", "ravisrinivasan sai kishore": "sai kishore",
    "r sai kishore": "sai kishore", "mohd siraj": "mohammed siraj", "mohammad siraj": "mohammed siraj", "vyshak vijaykumar": "vijaykumar vyshak",
    "vijay kumar vyshak": "vijaykumar vyshak", "vyshak vijay kumar": "vijaykumar vyshak", "josh hazelwood": "josh hazlewood", "digvesh singh rathi": "digvesh rathi", "digvesh singh": "digvesh rathi",
    "abishek porel": "abhishek porel", "aman rao parela": "aman rao perla", "aman rao": "aman rao perla", "harnoor pannu": "harnoor singh", "mohmmad kounain quraishi": "md kounain quraishi",
    "ravichandran smaran": "smaran ravichandran", "r smaran": "smaran ravichandran", "emanjot singh chahal": "emanjot chahal", "will orourke": "william orourke", "sediqullah atal": "sediqullah atal",
    "aman khan": "aman hakim khan", "krishnan shrijith": "kl shrijith", "kunal singh rathore": "kunal rathore", "sahil parekh": "sahil parakh", "rasikh salam": "rasikh salam dar", "rasikh dar": "rasikh salam dar",
    "andre siddharth": "andre siddarth", "c andre siddarth": "andre siddarth", "c andre siddharth": "andre siddarth", "manvanth kumar": "manvanth kumar l", "mohammed izhar": "mohammad izhar", "yudhvir singh": "yudhvir singh charak", "shahbaz ahamad": "shahbaz ahmed", "raj angad bawa": "raj bawa", "prabhsimran": "prabhsimran singh", "priyansh arya ": "priyansh arya",
}
# Replacement signings whose season page has no role column; checked on each player's own article.
ROLES = {"dian forrester": "AR", "aman hakim khan": "AR", "rehan ahmed": "AR", "mitchell owen": "AR", "david payne": "BOWL",
         "connor esterhuizen": "BAT", "sediqullah atal": "BAT", "shivam shukla": "BOWL",
         "rajat patidar": "BAT", "ms dhoni": "WK", "kuldip yadav": "BOWL", "keshav maharaj": "BOWL", "navdeep saini": "BOWL", "blessing muzarabani": "BOWL", "travis head": "BAT",
         "dilshan madushanka": "BOWL", "george linde": "AR", "satyanarayana raju": "BOWL", "jonny bairstow": "WK", "mujeeb ur rahman": "BOWL", "charith asalanka": "BAT", "mayank agarwal": "BAT",
         "moeen ali": "AR", "andre russell": "AR", "chetan sakariya": "BOWL", "wiaan mulder": "AR", "kusal mendis": "WK", "william orourke": "BOWL"}
# Scorecard names that share no surname + initial with the player's common name.
SCORECARD = {"CV Varun": "varun chakravarthy", "Arshad Khan (2)": "arshad khan", "PD Salt": "philip salt", "R Sai Kishore": "sai kishore", "RD Rickelton": "ryan rickelton",
             "Rasikh Salam": "rasikh salam dar", "N Thushara": "nuwan thushara", "PVD Chameera": "dushmantha chameera", "PWH de Silva": "wanindu hasaranga", "PHKD Mendis": "kamindu mendis",
             "Mohsin Khan (2)": "mohsin khan", "M Shahrukh Khan": "shahrukh khan", "Shahbaz Ahmed": "shahbaz ahmed", "Naman Dhir": "naman dhir", "MD Shanaka": "dasun shanaka", "KIC Asalanka": "charith asalanka",
             "SN Khan": "sarfaraz khan", "AS Roy": "anukul roy", "Yudhvir Singh": "yudhvir singh charak", "M Siddharth": "manimaran siddharth", "HV Patel": "harshal patel", "AR Patel": "axar patel",
             "M Prasidh Krishna": "prasidh krishna", "B Sai Sudharsan": "sai sudharsan", "V Suryavanshi": "vaibhav sooryavanshi",
             "SB Dubey": "shubham dubey", "SR Dubey": "saurabh dubey", "MD Choudhary": "mukul choudhary", "PVSN Raju": "satyanarayana raju", "PWA Mulder": "wiaan mulder", "BKG Mendis": "kusal mendis"}
# Different people who share a surname and initial with someone in the pool.
NOT_IN_POOL = {"FA Allen", "Monu Kumar"}
# The CSV's nationality column is unreliable for retired players, so overseas legends are listed here.
LEGEND_NAMES = {"CH Gayle": "Chris Gayle", "KD Karthik": "Dinesh Karthik", "SL Malinga": "Lasith Malinga", "CH Morris": "Chris Morris", "JA Morkel": "Albie Morkel", "R Vinay Kumar": "Vinay Kumar", "RP Singh": "RP Singh",
                "JP Duminy": "JP Duminy", "M Morkel": "Morne Morkel", "DPMD Jayawardene": "Mahela Jayawardene", "STR Binny": "Stuart Binny", "SK Trivedi": "Siddharth Trivedi", "SPD Smith": "Steve Smith",
                "L Balaji": "Lakshmipathy Balaji", "NLTC Perera": "Thisara Perera"}
LEGEND_COUNTRY = {c: names for c, names in {
    WEST_INDIES: ["Dwayne Bravo", "Kieron Pollard", "Chris Gayle", "Dwayne Smith", "Kevon Cooper"],
    "Australia": ["Shane Watson", "David Warner", "James Faulkner", "Moises Henriques", "Shaun Marsh", "Adam Gilchrist", "Shane Warne", "Brad Hodge", "Michael Hussey", "Daniel Christian", "Aaron Finch",
                  "Andrew Symonds", "Steve Smith", "David Hussey", "Mitchell Johnson", "Ryan Harris", "Chris Lynn", "Nathan Coulter-Nile", "Doug Bollinger", "Andrew Tye"],
    "South Africa": ["AB de Villiers", "Jacques Kallis", "Chris Morris", "Albie Morkel", "JP Duminy", "Morne Morkel", "Dale Steyn", "Imran Tahir", "Johan Botha", "Wayne Parnell"],
    "Sri Lanka": ["Lasith Malinga", "Muttiah Muralitharan", "Mahela Jayawardene", "Kumar Sangakkara", "Thisara Perera", "Tillakaratne Dilshan", "Angelo Mathews", "Sanath Jayasuriya"],
    "New Zealand": ["Brendon McCullum", "Kane Williamson", "Mitchell McClenaghan", "Tim Southee"], "Bangladesh": ["Shakib Al Hasan"], "England": ["Eoin Morgan", "Kevin Pietersen", "Chris Jordan"]}.items()}
LEGEND_AR = {"Dwayne Bravo", "Chris Morris", "James Faulkner", "Yusuf Pathan", "Yuvraj Singh", "JP Duminy", "Dwayne Smith", "Stuart Binny", "Daniel Christian", "Rajat Bhatia", "Kevon Cooper", "Albie Morkel", "Rishi Dhawan", "Pawan Negi"}
LEGEND_BAT = {"Kedar Jadhav"}  # kept wicket only occasionally
UA = "auction-dataset-builder/1.0"


def key(name):
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    name = re.sub(r"\(.*?\)", "", name)
    name = re.sub(r"[^a-z ]", "", name.replace("-", " ").lower())
    name = re.sub(r"\s+", " ", name).strip()
    return ALIASES.get(name, name)


def slug(k):
    return k.replace(" ", "-")


def page(title, cache):
    f = cache / f"{title}.txt"
    if not f.exists():
        url = "https://en.wikipedia.org/w/index.php?" + urllib.parse.urlencode({"title": title, "action": "raw"})
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
            f.write_text(r.read().decode())
        time.sleep(0.5)
    text = f.read_text()
    text = re.sub(r"<ref[^>/]*/>", "", text)
    text = re.sub(r"<ref[^>]*>.*?</ref>", "", text, flags=re.S)
    return re.sub(r"<!--.*?-->", "", text, flags=re.S)


def price(text):
    m = re.search(r"\{\{INR ?Convert\|\s*([\d.]+)\s*\|\s*([a-zA-Z]+)", text)
    if not m:
        return None
    v = float(m[1])
    return round(v if m[2].lower().startswith("c") else v / 100, 2)


def person(text):
    m = re.search(r"\{\{sort ?name\|([^|}]*)\|([^|}]*)", text, re.I)
    if m:
        return f"{m[1].strip()} {m[2].strip()}".strip()
    m = re.search(r"\[\[([^]|]*\|)?([^]]+)\]\]", text)
    if m:
        return re.sub(r"'{2,}", "", m[2]).strip()
    return re.sub(r"'{2,}|\{\{.*?\}\}|^[|!].*?\|", "", text).strip()


def country(text):
    m = re.search(r"\{\{(?:cr|cricon|flagicon|flag icon|flagcountry|flagdeco|crw?|flag)\|([^|}]+)", text, re.I)
    if not m:
        return None
    code = m[1].strip()
    if code not in COUNTRY and code not in COUNTRY.values():
        print("  ? unknown country", code, file=sys.stderr)
    return COUNTRY.get(code, code)


def role_of(header):
    h = re.sub(r"style=.*?\"[^\"]*\"|colspan=.*?\d+\"?", "", header).lower()
    if "keeper" in h: return "WK"
    if "rounder" in h: return "AR"
    if "bowler" in h or "pace" in h or "spin" in h: return "BOWL"
    if "batter" in h or "batsm" in h or "batsw" in h: return "BAT"
    return None


BOWL = [("Left-arm wrist spin", r"wrist|unorthodox|chinaman"), ("orthodox", r"orthodox"), ("off break", r"off.?(break|spin)"), ("leg break", r"leg.?(break|spin)|googly"),
        ("fast-medium", r"fast.?medium"), ("medium-fast", r"medium.?fast"), ("fast", r"fast(?!\s*bowling\|)"), ("medium", r"medium")]


def bowling(cell):
    text = re.sub(r"\[\[([^]|]*\|)?([^]]+)\]\]", r"\2", cell)
    arm = re.search(r"(Left|Right)[- ]?arm", text, re.I)
    if not arm: return None
    for label, pattern in BOWL:
        if re.search(pattern, text, re.I):
            return label if label.startswith("Left") else ("Slow left-arm orthodox" if label == "orthodox" else f"{arm[1].title()}-arm {label}")
    return f"{arm[1].title()}-arm"


def split_cells(row):
    """Split one wikitext row into (rowspan, content) cells, ignoring pipes inside links/templates."""
    cells, depth, cur, i = [], 0, "", 0
    row = "\n" + row
    while i < len(row):
        two = row[i:i + 2]
        if two in ("[[", "{{"): depth += 1; cur += two; i += 2; continue
        if two in ("]]", "}}"): depth -= 1; cur += two; i += 2; continue
        if depth == 0 and (two in ("||", "!!") or re.match(r"\n\s*[|!](?![}+])", row[i:])):
            cells.append(cur); cur = ""; i += 2 if two in ("||", "!!") else re.match(r"\n\s*[|!]", row[i:]).end(); continue
        cur += row[i]; i += 1
    cells = cells[1:] + [cur]
    out = []
    for c in cells:
        span = 1
        m = re.match(r"\s*((?:[a-z]+\s*=\s*(?:\"[^\"]*\"|\S+)\s*)+)\|(?!\|)", c, re.I)
        if m:
            r = re.search(r"rowspan\s*=\s*\"?(\d+)", m[1]); span = int(r[1]) if r else 1
            c = c[m.end():]
        out.append((span, c.strip()))
    return out


def squad(text, team):
    """Rows of a squad table, honouring rowspans: role headers followed by one row per player."""
    start = re.search(r"^=+ *(current |full |team )?squads? *=+", text, re.I | re.M)
    body = text[start.end():] if start else text
    end = re.search(r"^==[^=]", body, re.M)
    if end: body = body[:end.start()]
    columns, carry, role, out = None, {}, None, []
    for row in re.split(r"^\|-.*$", body, flags=re.M):
        if "colspan" in row or (columns and re.match(r"\s*!", row)):
            role, carry = role_of(row) or role, {}
            continue
        if columns is None:
            heads = [c.lower() for _, c in split_cells(row)]
            if any("batting" in h for h in heads):
                columns = {}
                for i, h in enumerate(heads):
                    for f, words in {"name": ("name", "player"), "nat": ("nat",), "born": ("birth", "born"), "bat": ("batting",), "bowl": ("bowling",), "price": ("salary", "price")}.items():
                        if any(w in h for w in words): columns.setdefault(f, i)
            continue
        fresh, grid, i = split_cells(row), {}, 0
        if len(fresh) < 3: continue
        while fresh or carry.get(i, (0,))[0] > 0:
            if carry.get(i, (0,))[0] > 0:
                left, value = carry[i]; carry[i] = (left - 1, value)
            else:
                span, value = fresh.pop(0)
                if span > 1: carry[i] = (span - 1, value)
            grid[i] = value; i += 1
        cell = lambda f: grid.get(columns.get(f, -1), "")
        name_cell, hand = cell("name"), re.search(r"(Right|Left)", cell("bat"))
        name = person(name_cell)
        if not name or not (country(row) or country(cell("nat"))): continue
        dob, born = None, re.search(r"\{\{birth[^|]*\|([^}]*)", cell("born"), re.I)
        if born:
            n = [int(x) for x in re.findall(r"\b\d{1,4}\b", re.sub(r"[a-z]+=\w+", "", born[1]))]
            n = n[3:6] if len(n) >= 6 else n
            if len(n) >= 3: dob = f"{n[0]:04d}-{n[1]:02d}-{n[2]:02d}"
        out.append({"name": name, "team": team, "role": role, "country": country(cell("nat")) or country(row), "dob": dob,
                    "bat": ("LHB" if hand[1] == "Left" else "RHB") if hand else None, "bowl": bowling(cell("bowl")),
                    "capped": "'''" in name_cell, "price": price(row)})
    return out


def retained(text):
    out = []
    section = text[text.index("=== Retained players"):text.index("== Auction ==")]
    for table in re.split(r"^\{\|", section, flags=re.M)[1:]:
        cap = re.search(r"^\|\+.*$", table, re.M)
        team = next((t for n, t in TEAM_ID.items() if cap and n in cap[0]), None)
        if not team: continue
        for row in re.split(r"^\|-.*$", table, flags=re.M):
            if 'scope="row"' in row:
                out.append({"name": person(row), "team": team, "country": country(row), "price": price(row)})
    return out


def sold(text):
    out = []
    section = text[text.index("=== Sold players"):text.index("== Support staff")]
    for table in re.split(r"^\{\|", section, flags=re.M)[1:]:
        cap = re.search(r"^\|\+\s*(.*)$", table, re.M)[1].strip()
        code = re.search(r"\(([A-Z]+\d)\)", cap)
        for row in re.split(r"^\|-.*$", table, flags=re.M):
            if 'scope="row"' not in row: continue
            cells = [c.strip() for c in row[row.index("{{cr"):].split("||")] if "{{cr" in row else []
            nums = [int(c.replace(",", "")) for c in cells if re.fullmatch(r"[\d,]+", c)]
            teams = [TEAM_ID.get(m) for m in re.findall(r"\[\[([^]|]+)", " ".join(cells)) if m in TEAM_ID]
            if len(nums) == 1 and teams: nums = nums * 2  # price omitted: sold at base
            if len(nums) < 2 or not teams:
                print("  ? unparsed sold row", person(row), cells, file=sys.stderr); continue
            out.append({"name": person(row), "team": teams[0], "country": country(row), "set": code[1] if code else "ACC",
                        "role": next((role_of(c) for c in cells if role_of(c) and "[[" not in c), None),
                        "capped": "Capped" in cells or bool(code and not code[1].startswith("U")), "base": nums[-2] / 100, "price": nums[-1] / 100})
    return out


def num(x):
    try: return float(x)
    except (TypeError, ValueError): return 0.0


BOWLER_WICKETS = {"bowled", "caught", "caught and bowled", "lbw", "stumped", "hit wicket"}


def load_matches(cache):
    """Season totals per scorecard name, counted ball by ball. Super overs do not count towards career records."""
    f = cache / "cricsheet_ipl.zip"
    if not f.exists():
        with urllib.request.urlopen(urllib.request.Request(CRICSHEET, headers={"User-Agent": UA}), timeout=120) as r: f.write_bytes(r.read())
    seasons = collections.defaultdict(lambda: collections.defaultdict(collections.Counter)); league = collections.defaultdict(collections.Counter)
    with zipfile.ZipFile(f) as z:
        games = [json.loads(z.read(n)) for n in z.namelist() if n.endswith(".json")]
    for g in games:
        year = int(g["info"]["dates"][0][:4]); scores = collections.Counter()
        for names in g["info"]["players"].values():
            for n in names: seasons[n][year]["matches"] += 1
        for innings in g["innings"]:
            if innings.get("super_over"): continue
            for ball in (b for over in innings.get("overs", []) for b in over["deliveries"]):
                extra, bat, bowl = ball.get("extras", {}), seasons[ball["batter"]][year], seasons[ball["bowler"]][year]
                scores[ball["batter"]] += ball["runs"]["batter"]; bat["runs"] += ball["runs"]["batter"]
                conceded = ball["runs"]["total"] - extra.get("byes", 0) - extra.get("legbyes", 0) - extra.get("penalty", 0)
                bowl["conceded"] += conceded; league[year]["conceded"] += conceded; league[year]["runs"] += ball["runs"]["batter"]
                if "wides" not in extra: bat["balls"] += 1; league[year]["balls"] += 1
                if "wides" not in extra and "noballs" not in extra: bowl["bowled"] += 1; league[year]["bowled"] += 1
                for w in ball.get("wickets", []):
                    kind = w["kind"]
                    if kind not in ("retired hurt", "retired not out"): seasons[w["player_out"]][year]["outs"] += 1
                    if kind in BOWLER_WICKETS: bowl["wickets"] += 1
                    if kind == "caught and bowled": bowl["catches"] += 1
                    for x in w.get("fielders", []):
                        if "name" in x and not x.get("substitute"):
                            if kind == "caught": seasons[x["name"]][year]["catches"] += 1
                            if kind == "stumped": seasons[x["name"]][year]["stumpings"] += 1
        for n, runs in scores.items():
            c = seasons[n][year]; c["hs"] = max(c["hs"], runs); c["hundreds"] += runs >= 100; c["fifties"] += 50 <= runs < 100
    print("matches", len(games), "seasons", min(league), "to", max(league))
    for by_year in seasons.values():
        for year, c in by_year.items():
            # Season impact in runs: volume, plus scoring faster or conceding less than that season's average.
            pace, cost = league[year]["runs"] / league[year]["balls"], league[year]["conceded"] / league[year]["bowled"]
            c["impact"] = max(0, 0.5 * c["runs"] + c["runs"] - pace * c["balls"]) + max(0, 14 * c["wickets"] + cost * c["bowled"] - c["conceded"])
    return seasons


def load_auctions():
    """Printed names and wicket-keepers per scorecard name, plus auction rows per printed name.

    The CSV's player_id is not reliable: one person is split across ids ("Hardik Pandya" /
    "HH Pandya") and some rows were matched to the wrong scorecard ("Sonu Yadav" carrying
    Suryakumar Yadav's numbers), so only the scorecard name in `player` is used.
    """
    names, keepers, sales = collections.defaultdict(collections.Counter), set(), collections.defaultdict(dict)
    for r in csv.DictReader(PERF.open(encoding="utf-8")):
        year = int(r["year"])
        if r["final_price_lakh"]:
            sales[key(r["player_name"])][year] = {"year": year, "team": r["team_x"], "price": round(num(r["final_price_lakh"]) / 100, 2)}
        if r["player"]:
            names[r["player"]][r["player_name"]] += 1
            if r["role"] == "Wicket-Keeper": keepers.add(r["player"])
    return names, keepers, sales


def initials_match(card, name):
    a, b = key(card).split(), key(name).split()
    return len(a) > 1 and len(b) > 1 and a[-1] == b[-1] and a[0][0] == b[0][0]


def full_name(card, names):
    """Most common full spelling that fits the scorecard's surname and initial."""
    ok = [n for n in names if initials_match(card, n) and len(re.sub(r"[^A-Za-z]", "", n.split()[0])) > 2]
    return max(ok, key=lambda n: (names[n], len(n))) if ok else None


def match_cards(cards, people):
    """scorecard name -> key in `people` (or absent when the player is not in the current pool)."""
    out = {}
    for card, c in cards.items():
        k = key(card)
        if card in NOT_IN_POOL: continue
        if card in SCORECARD: out[card] = SCORECARD[card]; continue
        if k in people and len(k.split()[0]) > 2: out[card] = k; continue
        first = min(c["seasons"])
        fits = [x for x, p in people.items() if initials_match(card, p["name"]) and (not p.get("dob") or first - int(p["dob"][:4]) >= 15)]
        named = [x for x in fits if x in {key(n) for n in c["names"]}]
        full = full_name(card, c["names"])
        if len(named) == 1: out[card] = named[0]
        elif len(fits) == 1 and not full and max(c["seasons"]) >= 2020: out[card] = fits[0]
        elif len(fits) > 1 and not full and max(c["seasons"]) >= 2020: print("  ? ambiguous scorecard", card, fits)
    return out


def career(seasons):
    if not seasons: return None
    t = collections.Counter()
    for c in seasons.values(): t.update(c)
    return {"seasons": len(seasons), "from": min(seasons), "to": max(seasons), "matches": t["matches"], "runs": t["runs"],
            "avg": round(t["runs"] / t["outs"], 1) if t["outs"] else None, "sr": round(t["runs"] / t["balls"] * 100, 1) if t["balls"] >= 30 else None,
            "hs": max(c["hs"] for c in seasons.values()), "fifties": t["fifties"], "hundreds": t["hundreds"], "wickets": t["wickets"],
            "econ": round(t["conceded"] / t["bowled"] * 6, 2) if t["bowled"] >= 30 else None, "bowlAvg": round(t["conceded"] / t["wickets"], 1) if t["wickets"] else None, "catches": t["catches"]}


def rating(p, seasons):
    """0-100 auction value: impact over the last four IPL seasons blended with the last real price."""
    recent = [c["impact"] for y, c in seasons.items() if y >= SEASON - 4]
    form = min(1, sum(recent) / len(recent) / 380) if recent else 0
    money = min(1, (max(0, (p.get("price") or p["base"]) - 0.2) / 20) ** 0.5)
    value = (0.45 * form + 0.55 * money) if recent else money * 0.85
    return round(35 + 62 * min(1, value))


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--cache", type=Path, default=ROOT / ".cache/wiki")
    cache = ap.parse_args().cache; cache.mkdir(parents=True, exist_ok=True)
    lists = {y: page(f"List_of_{y}_Indian_Premier_League_personnel_changes", cache) for y in (2025, 2026, 2027)}
    kept, bought = {y: retained(t) for y, t in lists.items()}, {y: sold(t) for y, t in lists.items()}
    squads = {SEASON: [], 2026: [], 2025: []}
    for team, title in TEAMS.items():
        t = title.replace(" ", "_")
        squads[SEASON] += squad(page(t, cache), team)
        for y in (2026, 2025): squads[y] += squad(page(f"{y}_{t}_season", cache), team)
    for y in squads: print(y, "squad rows", len(squads[y]), "retained", len(kept[y]), "sold", len(bought[y]))

    # The squad tables are authoritative: they match the official per-team totals, whereas the
    # sold list has carried rows with the wrong buyer. Differences are reported, not hidden.
    official = {key(p["name"]): p["team"] for p in squads[SEASON]}
    for e in kept[SEASON] + bought[SEASON]:
        if official.get(key(e["name"])) != e["team"]: print("  ~ list says", e["name"], e["team"], "| squad says", official.get(key(e["name"]))); e["team"] = official.get(key(e["name"]), e["team"])
    summary = lists[SEASON][lists[SEASON].index("=== Summary"):lists[SEASON].index("=== Sold players")]
    totals = {TEAM_ID[n]: int(re.findall(r"\d+", re.sub(r"\{\{.*?\}\}", "", row))[-1]) for n, row in re.findall(r"\[\[([A-Z][^]|]+)\]\]\n(\|[^\n]*)", summary) if n in TEAM_ID}
    people = collections.OrderedDict()

    def merge(entry, year):
        k = key(entry["name"]); p = people.setdefault(k, {"key": k, "name": entry["name"], "teams": {}, "history": {}})
        for f in ("role", "country", "dob", "bat", "bowl"):
            if p.get(f) is None and entry.get(f): p[f] = entry[f]
        p["capped"] = p.get("capped", False) or entry.get("capped", False)
        if entry.get("team"): p["teams"].setdefault(year, entry["team"])
        if entry.get("price") is not None and p.get("price") is None: p["price"] = entry["price"]
        return p

    # Newest season wins; the official lists decide which franchise a player is with.
    for e in kept[SEASON] + bought[SEASON]:
        merge(e, SEASON)
    for y in (SEASON, 2026, 2025):
        for e in squads[y]:
            p = merge(e, y)
    for y in (2026, 2025):
        for e in kept[y] + bought[y]: merge(e, y)
    for y in (2027, 2026, 2025):
        for e in bought[y]:
            p = people[key(e["name"])]
            p["history"][y] = {"year": y, "team": e["team"], "price": e["price"], "base": e["base"]}
            if "base" not in p: p["base"], p["baseYear"], p["set"] = e["base"], y, e["set"]

    names, keepers, sales = load_auctions()
    cards = {card: {"names": names[card], "seasons": dict(seasons), "keeper": card in keepers} for card, seasons in load_matches(cache).items()}
    owner = match_cards(cards, people); stats_for = {}
    for card, k in owner.items():
        for year, c in cards[card]["seasons"].items():  # some players have two scorecard names, even within a season
            have = stats_for.setdefault(k, {}).setdefault(year, collections.Counter()); best = max(have["hs"], c["hs"])
            have.update(c); have["hs"] = best
    missing = [e["name"] for e in kept[SEASON] + bought[SEASON] if key(e["name"]) not in official]
    counts = dict(collections.Counter(official.values()))
    print("official per-team totals match:", counts == totals, "| listed but in no squad:", missing)

    players = []
    set_role = {"BA": "BAT", "UBA": "BAT", "AL": "AR", "UAL": "AR", "WK": "WK", "UWK": "WK", "FA": "BOWL", "UFA": "BOWL", "SP": "BOWL", "USP": "BOWL"}
    for k, p in people.items():
        seasons = stats_for.get(k, {})
        code = re.sub(r"\d", "", p.get("set", ""))
        role = p.get("role") or ROLES.get(k) or set_role.get(code)
        if not role:
            print("  ! no role:", p["name"], p["teams"]); continue
        capped = p["capped"] or (bool(p.get("set")) and p["set"] != "ACC" and not p["set"].startswith("U"))
        if p.get("country", "India") != "India" and (p.get("price") or 0) >= 0.75: capped = True  # overseas signings at this price are internationals
        estimated = "base" not in p
        if estimated:
            pr = p.get("price") or 0.3
            p["base"] = (2.0 if pr >= 5 else 1.5 if pr >= 2.5 else 1.0 if pr >= 1 else 0.75) if capped else 0.3
        hist = {**sales.get(k, {}), **p["history"]}
        now = official.get(k)
        status = "sold" if SEASON in p["history"] else "retained" if now else "released"
        players.append({"id": slug(k), "name": p["name"], "country": p.get("country") or "India", "overseas": (p.get("country") or "India") != "India",
                        "role": role, "bat": p.get("bat"), "bowl": p.get("bowl"), "dob": p.get("dob"), "capped": capped, "base": p["base"], "baseEstimated": estimated,
                        "team": now, "prevTeam": p["teams"].get(2026) or p["teams"].get(2025), "status": status, "price": p.get("price"),
                        "rating": rating(p, seasons), "stats": career(seasons), "history": sorted(hist.values(), key=lambda a: -a["year"]), "legend": False})

    # Legends: long IPL careers that ended before the current pool begins.
    for card, row in cards.items():
        if card in owner or max(row["seasons"]) > 2024: continue
        c = career(row["seasons"])
        score = c["runs"] / 27 + c["wickets"] * 1.35 + c["matches"] / 6
        if c["matches"] < 25 or score < 48: continue
        name = LEGEND_NAMES.get(card) or full_name(card, row["names"]) or card
        k = key(name)
        if k in people: continue
        # The CSV labels many specialist bowlers "Batsman", so derive the role from what they did.
        wpm, rpm, st = c["wickets"] / c["matches"], c["runs"] / c["matches"], sum(x["stumpings"] for x in row["seasons"].values())
        role = "WK" if st >= 4 or row["keeper"] else "AR" if wpm >= 0.35 and rpm >= 11 else "BOWL" if wpm >= 0.45 else "BAT"
        if name in LEGEND_AR: role = "AR"
        if name in LEGEND_BAT: role = "BAT"
        land = next((c for c, names in LEGEND_COUNTRY.items() if name in names), "India")
        # Impact per match (runs weighted by strike rate, wickets by economy), eased for short careers.
        games = c["matches"] + 10
        impact = c["runs"] / games * (c["sr"] or 100) / 130 + c["wickets"] / games * 25 * 8 / (c["econ"] or 9)
        rate = round(50 + 46 * min(1, impact / 40 * (0.8 + 0.2 * min(1, c["matches"] / 100))))
        base = 2.0 if rate >= 84 else 1.5 if rate >= 78 else 1.0 if rate >= 70 else 0.5
        players.append({"id": "legend-" + slug(k), "name": name, "country": land, "overseas": land != "India", "role": role, "bat": None, "bowl": None,
                        "dob": None, "capped": True, "base": base, "baseEstimated": True, "team": None, "prevTeam": None, "status": "retired", "price": None,
                        "rating": rate, "stats": c, "history": sorted(sales.get(k, {}).values(), key=lambda a: -a["year"]), "legend": True})

    players.sort(key=lambda p: (p["legend"], -p["rating"], p["name"]))
    ids = collections.Counter(p["id"] for p in players)
    dup = [i for i, n in ids.items() if n > 1]
    active = [p for p in players if not p["legend"]]
    print("total", len(players), "| 2027 squads", sum(bool(p["team"]) for p in active), "| released", sum(p["status"] == "released" for p in active), "| legends", len(players) - len(active))
    print("teams", dict(collections.Counter(p["team"] for p in active))); print("roles", dict(collections.Counter(p["role"] for p in active)), "legends", dict(collections.Counter(p["role"] for p in players if p["legend"])))
    print("countries", dict(collections.Counter(p["country"] for p in active)))
    for f in ("bat", "dob", "stats", "price"): print("missing", f, sum(p[f] is None for p in active))
    if dup or missing or counts != totals:
        print("FAILED validation: duplicates", dup, "missing", missing, "expected", totals, file=sys.stderr); sys.exit(1)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in players) + "\n]\n")
    print("wrote", OUT.relative_to(ROOT), OUT.stat().st_size // 1024, "KB")


main()
