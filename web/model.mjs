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
