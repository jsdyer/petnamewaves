// Preserve the original places in each list. Toronto's CSV can give two
// names with the same count different positions. Earlier lists allow ties.
export function equalCounts(lists) {
  const pairs = [];
  for (const key of Object.keys(lists)) {
    if (!/^\d{4}-cat$/.test(key)) continue;
    const year = key.slice(0, 4);
    const cat = lists[key], dog = lists[year + "-dog"];
    if (!dog) continue;
    const dogs = new Map(dog.rows.map(row => [row[0], row]));
    for (const [name, count, rank] of cat.rows) {
      const match = dogs.get(name);
      if (!match || match[1] !== count || !Number.isSafeInteger(count) || count <= 0) continue;
      const place = (group, position) => ({
        position, url: group.url,
        higher: group.rows.filter(row => row[1] > count).length,
        tied: group.rows.filter(row => row[1] === count && row[0] !== name).map(row => row[0]),
      });
      pairs.push({id: year+"."+name, name, year, count, kind:cat.kind,
        cat:place(cat,rank), dog:place(dog,match[2])});
    }
  }
  return pairs.sort((a,b) => b.year-a.year || b.count-a.count || a.name.localeCompare(b.name));
}
