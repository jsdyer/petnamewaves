import { mountGame } from "./pet-game.mjs";
import { mountTags } from "./tags.mjs";
import {
  $,
  el,
  box,
  link,
  button,
  options,
  read,
  ready,
  fail,
  params,
  num,
  meter,
  download,
} from "./common.mjs";
import { babyListings, sharedNames, title, namesOf, historyFor, peak, width } from "./model.mjs";
async function main() {
  const [data, cfg, status] = await Promise.all(
    ["names", "settings", "status"].map(read),
  );
  const years = [
      ...new Set(Object.keys(data).map((k) => k.split("-")[0])),
    ].sort(),
    animals = ["cat", "dog"];
  const names = [
    ...new Set(Object.values(data).flatMap((g) => g.rows.map((r) => r[0]))),
  ].sort();
  const lastRank = Math.max(
    ...Object.values(data).map((g) => g.rows.at(-1)[2]),
  );
  $("name").value = params.get("name") ?? cfg.example;
  $("other").value = params.get("other") || "";
  if ([...$("limit").options].some((o) => o.value === params.get("limit")))
    $("limit").value = params.get("limit");
  if (params.get("mode") === "rank") $("mode").value = "rank";
  let together = params.get("lists") === "both";
  if (params.get("order") === "dog") $("order").value = "dog";
  options($("year"), years.slice().reverse(), params.get("year"));
  $("names").replaceChildren(...names.map((n) => new Option("", title(n))));
  function pick(n) {
    $("name").value = title(n);
    draw();
  }
  function showYear() {
    $("year").focus({preventScroll: true});
    $("year").scrollIntoView({block: "center"});
  }
  $("suggestions").replaceChildren(
    button("Max vs Luna", () => {
      $("other").value = "Luna";
      pick("Max");
    }, "pair"),
    ...cfg.suggestions.map((n) => button(n, () => pick(n))),
    button("Year lists", showYear, "go"),
  );
  $("surprise").onclick = () =>
    pick(names[Math.floor(Math.random() * names.length)]);
  const buckets = new Map();
  let revision = 0, timer;
  async function birthSeries(name) {
    // Use the same two-digit file partition as Name Waves. Only fetch for
    // published pet names, and never send the contents of the search fields.
    const bytes = new TextEncoder().encode(name);
    const hash = await crypto.subtle.digest("SHA-1", bytes);
    const part = new Uint8Array(hash)[0].toString(16).padStart(2, "0");
    if (!buckets.has(part)) {
      const request = fetch("/namewaves/data/names/" + part + ".json",
        {credentials:"omit", referrerPolicy:"no-referrer"})
        .then(r => r.ok ? r.json() : null)
        .catch(() => null);
      buckets.set(part, request);
    }
    return buckets.get(part);
  }
  function compareBirths(selected, year) {
    const panel = $("baby-names"), current = ++revision;
    clearTimeout(timer);
    panel.hidden = true;
    panel.replaceChildren();
    const listed = selected.filter(name => names.includes(name));
    if (!listed.length || !globalThis.crypto?.subtle) return;
    timer = setTimeout(async () => {
      const choices = await Promise.all(listed.map(async name => {
        try { return babyListings(name, await birthSeries(name), year); }
        catch { return []; }
      }));
      if (current !== revision || !choices.some(rows => rows.length)) return;
      panel.append(el("strong", "Canadian baby names"));
      choices.forEach((rows, i) => {
        if (!rows.length) return;
        const line = el("p", title(listed[i]) + " · ");
        for (const {label, date, count, url} of rows) {
          const a = link(label + " · " + date + " · " + num(count) + " births →", url);
          a.referrerPolicy = "no-referrer";
          line.append(a);
        }
        panel.append(line);
      });
      panel.hidden = false;
    }, 200);
  }
  function choose(name) {
    pick(name);
    $("name").focus();
  }
  function renderShared(year, selected) {
    const cats = data[year + "-cat"], dogs = data[year + "-dog"];
    const pairs = sharedNames(cats.rows, dogs.rows, $("order").value);
    const match = pairs.find(p => p.name===selected[0]);
    $("pet-from-list").hidden = !match;
    if(match) $("pet-from-list").textContent="Quiz "+title(match.name)+" in "+year;
    $("overlap-note").textContent = num(pairs.length) + " names on both " + year + " lists";
    $("together").textContent = together ? "See separate lists" : "See shared names";
    $("together").setAttribute("aria-pressed", String(together));
    $("separate").hidden = together;
    $("matching").hidden = !together;
    if (!together) return;
    $("files").replaceChildren(link("Cat source", cats.url), link("Dog source", dogs.url));
    const cell = ({count, rank}) => el("td", num(count) + " · #" + rank);
    $("shared-rows").replaceChildren(
      ...pairs.slice(0, +$("limit").value).map(({name, cat, dog}) => {
        const b = button(title(name), () => choose(name), "printable");
        b.setAttribute("aria-pressed", String(selected.includes(name)));
        const heading = box("th", "", b);
        heading.scope = "row";
        return box("tr", "", heading, cell(cat), cell(dog));
      }),
    );
  }
  let series = [];
  function draw() {
    const selected = namesOf([$("name").value, $("other").value]),
      mode = $("mode").value;
    series = selected.flatMap((name) =>
      animals.map((animal) => ({
        name,
        animal,
        rows: historyFor(data, years, name, animal),
      })),
    );
    const top = Math.max(
      1,
      ...series.flatMap((s) => s.rows.map((r) => width(r, mode, lastRank))),
    );
    $("heading").textContent =
      selected.map(title).join(" and ") || "Enter a name";
    $("peaks").replaceChildren(
      ...series.map(({ name, animal, rows }) => {
        const best = peak(rows);
        return el(
          "p",
          title(name) +
            " · " +
            animal +
            "s  —  " +
            (best
              ? "peak of " + num(best.count) + " in " + best.year
              : "outside the displayed lists"),
          animal,
        );
      }),
    );
    $("scale").textContent =
      mode === "count"
        ? "Bars share one scale in licences. Values include the rank in each species."
        : "Longer bars mean a better place. First place is longest. Counts follow the rank.";
    $("chart").replaceChildren(
      ...years.map((year, i) => {
        const b = button(
          "",
          () => {
            $("year").value = year;
            draw();
            if (matchMedia("(max-width:740px)").matches) showYear();
            else $("chart").children[i].focus({ preventScroll: true });
          },
          "year printable",
        );
        b.classList.toggle("duo", selected.length > 1);
        b.setAttribute("aria-pressed", String(year === $("year").value));
        b.append(el("b", year));
        const tracks = el("span", null, "tracks");
        for (const s of series) {
          const r = s.rows[i],
            label =
              r.count === null
                ? "—"
                : mode === "rank"
                  ? "#" + r.rank + " · " + num(r.count)
                  : num(r.count) + " · #" + r.rank;
          const text = el("span", label);
          if (selected.length === 1)
            text.prepend(el("span", title(s.name) + " ", "sr"));
          tracks.append(
            box(
              "span",
              "bar " + s.animal,
              el(
                "span",
                selected.length > 1
                  ? title(s.name) + " · " + s.animal + "s"
                  : s.animal === "cat"
                    ? "Cats"
                    : "Dogs",
                "who",
              ),
              meter(width(r, mode, lastRank), mode === "rank" ? lastRank : top),
              text,
            ),
          );
        }
        b.append(tracks);
        return b;
      }),
    );
    const year = $("year").value;
    compareBirths(selected, year);
    renderShared(year, selected);
    $("edition").textContent =
      year +
      " · " +
      (data[year + "-cat"].kind === "historical"
        ? "Ranks calculated from city spreadsheets, with ties."
        : "City rankings. The CSV includes all years since 2020.") +
      (+year >= +status.source_refresh.slice(0, 4)
        ? " This year is partial."
        : "");
    for (const a of animals) {
      const g = data[year + "-" + a],
        panel = $(a + "s");
      const found = g.rows.filter((r) => selected.includes(r[0]));
      panel.replaceChildren(
        el("h3", title(a) + "s", a),
        link(
          g.kind === "historical" ? "City sheet (XLS)" : "City file (CSV)",
          g.url,
        ),
        el(
          "p",
          found
            .map(([n, c, r]) => title(n) + " #" + r + " (" + num(c) + ")")
            .join(" · ") || "No selected name listed",
          "picked",
        ),
        ...g.rows.slice(0, +$("limit").value).map(([name, c, r]) => {
          const b = button(
            "",
            () => choose(name),
            "entry printable",
          );
          b.setAttribute("aria-pressed", String(selected.includes(name)));
          b.append(
            el("small", "#" + r),
            el("span", title(name)),
            el("b", num(c)),
          );
          return b;
        }),
      );
    }
    $("updated").textContent =
      "City refresh " +
      status.source_refresh +
      " · Checked " +
      status.checked_at.slice(0, 10) +
      " UTC · " +
      num(status.count) +
      " name, species and year entries.";
  }
  $("csv").onclick = () =>
    download("toronto-names.csv", [
      ["name", "species", "year", "licences", "rank", "source"],
      ...series.flatMap((s) =>
        s.rows.map((r) => [
          s.name,
          s.animal,
          r.year,
          r.count ?? "",
          r.rank ?? "",
          r.url,
        ]),
      ),
    ]);
  $("together").onclick = () => {
    together = !together;
    draw();
  };
  $("order").onchange =
    $("name").oninput =
    $("other").oninput =
    $("mode").onchange =
    $("year").onchange =
    $("limit").onchange =
      draw;
  draw();
  let tagState = () => ({});
  function follow(name, year) {
    $("other").value = "";
    $("year").value = year;
    $("mode").value = "rank";
    pick(name);
    $("heading").tabIndex = -1;
    $("heading").focus({preventScroll:true});
    $("heading").scrollIntoView({block:"start"});
  }
  mountGame(data,cfg,status,follow);
  function jumpToExplorer() {
    if (params.has("name") && !params.has("pet")) $("find-pet").scrollIntoView({block:"start"});
  }
  mountTags(follow).then(state => {
    if (state) {
      tagState = state;
      $("go-tags").hidden=false;
      jumpToExplorer();
    }
  }).catch(() => {
    // The monthly explorer still works without the fixed comparison.
    $("tags").hidden = true;
    jumpToExplorer();
  });
  ready(() => ({
    ...tagState(),
    ...Object.fromEntries(
      ["name", "other", "mode", "year", "limit"].map((k) => [k, $(k).value]),
    ),
    ...(together ? {lists: "both", order: $("order").value} : {}),
  }));
}
main().catch(fail);
