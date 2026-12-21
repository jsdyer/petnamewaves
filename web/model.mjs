export const norm = (s) => s.trim().replace(/\s+/g, " ").toUpperCase();
export const title = (s) =>
  s.toLowerCase().replace(/(^|[ -])\p{L}/gu, (m) => m.toUpperCase());
export const namesOf = (values) => [
  ...new Set(values.map(norm).filter(Boolean)),
];
export function historyFor(data, years, name, animal) {
  return years.map((year) => {
    const group = data[year + "-" + animal],
      row = group?.rows.find((r) => r[0] === norm(name));
    return {
      year,
      count: row?.[1] ?? null,
      rank: row?.[2] ?? null,
      url: group?.url,
    };
  });
}
export function peak(rows) {
  return rows.reduce(
    (a, b) => (b.count !== null && (!a || b.count > a.count) ? b : a),
    null,
  );
}
export function width(row, mode, lastRank) {
  return row.count === null
    ? 0
    : mode === "rank"
      ? lastRank + 1 - row.rank
      : row.count;
}

// Offer both national series when available. Never infer sex from a spelling.
export function babyListings(name, data, year) {
  if (!data || !Object.hasOwn(data, name)) return [];
  return ["F", "M"].flatMap((sex) => {
    const rows = data[name]?.["canada/" + sex];
    if (!Array.isArray(rows)) return [];
    const usable = rows.filter((r) => Array.isArray(r) &&
      Number.isInteger(r[0]) && r[0] >= 1991 && r[0] <= 9999 &&
      Number.isSafeInteger(r[1]) && r[1] > 0);
    if (!usable.length || new Set(usable.map(([y]) => y)).size !== usable.length) return [];
    const [date, count] = usable.find(([y]) => y === Number(year)) ||
      usable.reduce((a, b) => a[0] > b[0] ? a : b);
    const query = new URLSearchParams({name, area:"canada", sex, year:date});
    return [{label: sex === "F" ? "Female" : "Male", date, count, url: "/namewaves/?" + query}];
  });
}

// Match the full annual lists before limiting the display. Preserve the rank
// from each source, including historical ties and the city's later ordering.
export function sharedNames(cats, dogs, order = "cat") {
  const others = new Map(dogs.map(([name, count, rank]) => [name, {count, rank}]));
  const pairs = [];
  for (const [name, count, rank] of cats) {
    if (others.has(name))
      pairs.push({name, cat: {count, rank}, dog: others.get(name)});
  }
  return pairs.sort((a, b) => a[order].rank - b[order].rank);
}
