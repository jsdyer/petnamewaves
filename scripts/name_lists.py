"""Four questions about completed years in the Toronto pet licence files."""
from html import escape
import json
from urllib.parse import urlencode

TITLES = {
    "toronto-dog-names-2025": "Toronto’s top 25 dog names in 2025",
    "toronto-cat-names-2025": "Toronto’s top 25 cat names in 2025",
    "shared-cat-dog-names": "Names shared by Toronto cats and dogs in 2025",
    "luna-vs-charlie": "When did Luna overtake Charlie in Toronto?",
}


def view(name, other="", year=2025, shared=False, mode="rank"):
    args = dict(name=name.title(), other=other.title(), mode=mode, year=year, limit=25)
    if shared:
        args.update(lists="both", order="cat", limit=99999)
    return "../../#" + escape(urlencode(args))


def table(caption, headings, rows):
    cells = "".join(f'<th scope="col">{h}</th>' for h in headings)
    body = "".join(f'<tr><th scope="row">{row[0]}</th>' +
                   "".join(f"<td>{v}</td>" for v in row[1:]) + "</tr>" for row in rows)
    return (f'<table><caption>{caption}</caption><thead><tr>{cells}</tr></thead>'
            f'<tbody>{body}</tbody></table>')


def ranking(lists, species):
    now, then = (lists[f"{y}-{species}"] for y in (2025, 2020))
    first = [n for n in now if now[n][1] <= 25]
    if len(first) != 25 or any(n not in then for n in first):
        raise ValueError("Check the new and returning names in the 2025 list")
    if species == "cat":
        count, position = now["SIMBA"]
        lead = (f"Luna led Toronto’s 2025 cat list with {now['LUNA'][0]} licences, followed by Leo "
                f"with {now['LEO'][0]}. Simba climbed from {then['SIMBA'][1]}th in 2020 to sixth in 2025.")
        note = (f"Shadow and Simba each had {count} licences. Toronto listed Shadow fifth and Simba sixth. "
                "The one-place gap tells you nothing about how many more pets had one name than the other.")
        if now["SHADOW"] != (count, 5) or position != 6 or then["SIMBA"][1] != 24:
            raise ValueError("Review the cat tie")
        example = view("Simba", "Shadow", mode="count")
        label = "Trace Simba and Shadow by count"
    else:
        entrants = [n for n in first[:10] if then[n][1] > 10]
        if entrants != ["MILO"] or then["BUDDY"][1] != 10 or now["MILO"][1] != 5:
            raise ValueError("Review the dog top ten")
        lead = (f"Luna led with {now['LUNA'][0]} dog licences in Toronto in 2025. Nine of the top ten names "
                f"also made the top ten in 2020. Milo was the newcomer, up from No. {then['MILO'][1]} to No. 5.")
        note = (f"Buddy went the other way, from tenth to No. {now['BUDDY'][1]}. "
                f"Charlie dropped from first to second even though {now['CHARLIE'][0]} licences still bore the name. "
                "Select either name to see where the change began.")
        example = view("Milo", "Buddy")
        label = "Compare Milo and Buddy over time"
    if first[:2] != ["LUNA", "LEO" if species == "cat" else "CHARLIE"]:
        raise ValueError("Review the leading names")
    rows = []
    for name in first:
        n, rank = now[name]
        old, place = then[name]
        anchor = f'<a href="{view(name)}">{escape(name.title())}</a>'
        rows.append((anchor, f"#{rank}", n, f"#{place}", old))
    content = table(f"Toronto {species} licences by name, ordered by 2025 rank",
                    ["Name", "2025<br>rank", "2025<br>count", "2020<br>rank", "2020<br>count"], rows)
    return lead, note, example, label, "Select a name for its full history.", content


def overlap(lists):
    cats, dogs = lists["2025-cat"], lists["2025-dog"]
    names = sorted(cats.keys() & dogs.keys())
    if len(cats) != 200 or len(dogs) != 200 or not names:
        raise ValueError("Check Toronto's published list sizes")
    both = [n.title() for n in names if max(cats[n][1], dogs[n][1]) <= 10]
    lead = (f"{len(names)} names appear on both of Toronto’s 2025 top 200 lists. "
            f"{len(both)} made both top tens — {', '.join(both[:-1])} and {both[-1]}.")
    note = (f"Simba ranked No. {cats['SIMBA'][1]} for cats and No. {dogs['SIMBA'][1]} for dogs. "
            f"Yet there were more dog licences ({dogs['SIMBA'][0]}) than cat licences ({cats['SIMBA'][0]}) "
            "for Simba. Each rank compares a name only with others in the same species.")
    def row(n):
        anchor = f'<a href="{view(n, shared=True)}">{escape(n.title())}</a>'
        return (anchor, f"#{cats[n][1]}", cats[n][0], f"#{dogs[n][1]}", dogs[n][0])
    content = table("Shared spellings from A to Z", ["Name", "Cat<br>rank", "Cat<br>count",
                    "Dog<br>rank", "Dog<br>count"], [row(n) for n in names])
    return (lead, note, view("Simba", shared=True), "Sort shared names by rank",
            "Use Find on this page to check a spelling. Variants such as Lily and Lilly count separately.", content)


def timeline(lists):
    first = {}
    rows = []
    for year in range(2012, 2026):
        cells = [f'<a href="{view("Luna", "Charlie", year, mode="count")}">{year}</a>']
        for species in ["cat", "dog"]:
            data = lists[f"{year}-{species}"]
            counts = [data[n][0] for n in ("LUNA", "CHARLIE")]
            if counts[0] > counts[1]:
                first.setdefault(species, year)
            cells += [f'<strong class="{species}">{n}</strong>' if n == max(counts) else n for n in counts]
        rows.append(cells)
    if first != {"cat": 2021, "dog": 2023}:
        raise ValueError("Check both crossings in the Toronto licence files")
    lead = ("Luna first passed Charlie among Toronto cat licences in 2021 and dog licences in 2023 "
            "in the city’s 2012–2025 records. Only one cat licence separated them in 2020.")
    def gap(y, species):
        data = lists[f"{y}-{species}"]
        return data["LUNA"][0] - data["CHARLIE"][0]
    note = (f"In 2021 Luna led Charlie by {gap(2021,'cat')} cat licences. In 2023 the lead for dogs was "
            f"{gap(2023,'dog')}. By 2025 the gaps had widened to {gap(2025,'cat')} cats and {gap(2025,'dog')} dogs.")
    content = table("Annual licence counts for Luna and Charlie",
                    ["Year", "Cats<br>Luna", "Cats<br>Charlie", "Dogs<br>Luna", "Dogs<br>Charlie"], rows)
    return (lead, note, view("Luna", "Charlie", 2023, mode="count"), "Explore both names in 2023",
            "Bold marks the higher count within each pair. Select a year to open both city lists.", content)


def publish(stage, tool):
    raw = json.loads((stage / "data/names.json").read_text(encoding="utf-8"))
    lists = {k: {name: (count, rank) for name, count, rank in sheet["rows"]} for k, sheet in raw.items()}
    root = stage / "index.html"
    def menu(current=None):
        base = "../" if current else "./lists/"
        links = "".join(f'<a href="{base}{k}/">{title}</a>' for k, title in TITLES.items() if k != current)
        return f'<nav class="name-guides" aria-label="More Toronto pet lists">{links}</nav>'
    html = root.read_text(encoding="utf-8")
    if html.count("<!-- name-guides -->") != 1:
        raise ValueError("Missing pet list links")
    root.write_text(html.replace("<!-- name-guides -->", menu()), encoding="utf-8")
    for slug, title in TITLES.items():
        if slug == "shared-cat-dog-names":
            guide = overlap(lists)
        elif slug == "luna-vs-charlie":
            guide = timeline(lists)
        else:
            guide = ranking(lists, slug.split("-")[1])
        lead, note, href, label, hint, content = guide
        folder = stage / "lists" / slug
        folder.mkdir(parents=True)
        page = f"""<!doctype html>
<html lang="en-CA" data-theme="custom"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · CoolCode</title><meta name="description" content="{escape(lead)}">
<meta name="referrer" content="no-referrer"><meta property="og:type" content="website"><meta property="og:site_name" content="CoolCode">
<meta property="og:title" content="{title}"><meta property="og:description" content="{escape(lead)}">
<meta property="og:url" content="https://coolcode.ca{tool['url']}lists/{slug}/">
<link rel="canonical" href="https://coolcode.ca{tool['url']}lists/{slug}/">
<link rel="icon" href="../../mark.svg"><link rel="stylesheet" href="../../common.css"><link rel="stylesheet" href="../../style.css">
<script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head>
<body data-tool-id="petnamewaves"><a class="skip" href="#main">Skip to content</a>
<header><a href="../../"><img src="../../mark.svg" alt="" width="33" height="33">Pet Name Waves</a><a href="#sources">Sources</a></header>
<main id="main" class="name-guide" data-no-coolcode-discovery>
<div class="intro"><div class="copy"><div class="kicker">Toronto pet licences</div>
<h1>{title}</h1></div><img class="portraits" alt="" width="480" height="254" src="../../companions.svg"></div>
<p class="finding">{escape(lead)}</p><p>{escape(note)}</p>
<p><a class="trace" href="{href}">{label} →</a></p>
<p>{escape(hint)}</p>{content}
{menu(slug)}
<section id="sources"><h2>Reading the licence files</h2>
<p>The <a href="https://open.toronto.ca/dataset/licensed-dog-and-cat-names/">City of Toronto</a> counts licences by spelling and year.
A pet can appear in several years. These counts cannot tell us how many new pets received a name.
This comparison ends in 2025 to keep the partial 2026 figures separate.</p>
<p>For 2012–2019 we combine differences in case and spacing, remove placeholders and keep ties through rank 200.
From 2020 the city supplies the <a href="{escape(raw['2025-cat']['url'])}">ranked lists (CSV)</a> and gives equal counts separate places.
A missing name may fall below the cutoff. <a href="../../">Open the explorer</a> for individual source files and CSV comparisons.</p>
<p>Contains information licensed under the <a href="https://open.toronto.ca/open-data-licence/">Open Government Licence – Toronto</a>.</p>
</section></main><footer>By Jeffrey Dyer · <a href="https://coolcode.ca/">CoolCode.ca</a></footer></body></html>"""
        (folder / "index.html").write_text(page, encoding="utf-8")
