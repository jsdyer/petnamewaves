import {sharedNames,norm} from "./model.mjs";

// Keep each annual position, including Toronto's own ordering of equal counts.
// A blank on either list is never a count of zero.
export function contest(data) {
  const years = new Map();
  for (const key of Object.keys(data).sort()) {
    if (!/^\d{4}-cat$/.test(key)) continue;
    const year = key.slice(0,4), cat = data[key], dog = data[year+"-dog"];
    if (!dog) continue;
    const rows = sharedNames(cat.rows,dog.rows).filter(p => [p.cat,p.dog].every(
      v => [v.rank,v.count].every(n => Number.isSafeInteger(n) && n > 0)));
    if (!rows.length) continue;
    const names = new Map(), wins = {cat:0,dog:0,tie:0};
    for (const p of rows) {
      const winner = p.cat.rank === p.dog.rank ? "tie" :
        p.cat.rank < p.dog.rank ? "cat" : "dog";
      wins[winner]++;
      names.set(p.name,{...p,year,winner});
    }
    const bottom = Math.max(...[...cat.rows,...dog.rows].map(r=>r[2]));
    const dogMore=rows.filter(p=>p.dog.count>p.cat.count).length;
    years.set(year,{names,wins,bottom,dogMore,historical:cat.kind==="historical"});
  }
  return years;
}

export function queue(years,order) {
  const featured = order.flatMap(([year,name]) => years.get(String(year))?.names.get(norm(name)) || []);
  if (featured.length) return [...new Set(featured)];
  const newest = [...years.values()].at(-1);
  return newest ? [...newest.names.values()] : [];
}

export function readGame(years,order,params) {
  if (!order.length) return null;
  const requested = params.get("pet");
  const row = params.getAll("pet").length===1 && params.getAll("year").length===1 &&
    years.get(params.get("year"))?.names.get(norm(requested));
  return {
    row:row || order[0],
    unavailable:requested!==null && !row,
    shown:!!row && params.get("view")==="answer"
  };
}

export function shareGame(row,shown) {
  return "#"+new URLSearchParams({pet:row.name,year:row.year,view:shown?"answer":"play"});
}

export function alternative(years,row) {
  const others = [...years.values()].map(y=>y.names.get(row.name))
    .filter(r => r && r.year!==row.year);
  return others.find(r=>r.winner!==row.winner) || others.at(0);
}

// Rank 1 occupies the top of the track. Both species share one rank range.
// In count mode the longer column reaches the top of a scale starting at 0.
export function lane(row,animal,bottom,counts) {
  if (counts) return row[animal].count/Math.max(row.cat.count,row.dog.count);
  return bottom===1 ? 1 : (bottom-row[animal].rank)/(bottom-1);
}
