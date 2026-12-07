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
import { norm, title, namesOf, historyFor, peak, width } from "./model.mjs";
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
  options($("year"), years.slice().reverse(), params.get("year"));
  $("names").replaceChildren(...names.map((n) => new Option("", title(n))));
  function pick(n) {
    $("name").value = title(n);
    draw();
  }
  $("suggestions").replaceChildren(
    el("span", "Try"),
    ...cfg.suggestions.map((n) => button(n, () => pick(n))),
  );
  $("surprise").onclick = () =>
    pick(names[Math.floor(Math.random() * names.length)]);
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
            if (matchMedia("(max-width:740px)").matches)
              $("year").scrollIntoView();
            else $("chart").children[i].focus({ preventScroll: true });
          },
          "year printable",
        );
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
          text.prepend(el("span", title(s.name) + " " + s.animal + "s ", "sr"));
          tracks.append(
            box(
              "span",
              "bar " + s.animal,
              el(
                "span",
                selected.length > 1
                  ? title(s.name)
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
            () => {
              pick(name);
              $("name").focus();
            },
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
  $("name").oninput =
    $("other").oninput =
    $("mode").onchange =
    $("year").onchange =
    $("limit").onchange =
      draw;
  draw();
  ready(() =>
    Object.fromEntries(
      ["name", "other", "mode", "year", "limit"].map((k) => [k, $(k).value]),
    ),
  );
}
main().catch(fail);
