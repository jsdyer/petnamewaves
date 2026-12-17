import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (name) =>
  JSON.parse(
    readFileSync(new URL("../web/data/" + name + ".json", import.meta.url)),
  );
import { historyFor, peak, namesOf, width } from "../web/model.mjs";
test("coverage, sources and counts", () => {
  const data = read("names");
  assert.equal(
    Object.values(data).reduce((n, g) => n + g.rows.length, 0),
    read("status").count,
  );
  assert.equal(historyFor(data, ["2012"], " Max ", "cat")[0].count, 198);
  for (const g of Object.values(data)) {
    assert.ok(g.url.startsWith("https://"));
    assert.ok(g.rows.every(([n, c, r]) => n && c > 0 && r > 0));
  }
});
test("new spellings and missing years stay distinct", () => {
  const rows = historyFor(
    { "2030-dog": { rows: [["A NEW NAME", 8, 2]] } },
    ["2029", "2030"],
    "A new name",
    "dog",
  );
  assert.equal(rows[0].count, null);
  assert.equal(peak(rows).count, 8);
  assert.equal(width(rows[1], "rank", 200), 199);
  assert.deepEqual(namesOf([" New ", "new"]), ["NEW"]);
});

import { babyListings } from "../web/model.mjs";
test("only exact, released birth counts with separate series and explicit years", () => {
  const data = { MAX: { "canada/M": [[2022,100],[2023,90]], "canada/F": [[2022,null],[2023,6]] } };
  const hits = babyListings("MAX",data,2022);
  assert.equal(hits[0].date,2023);
  assert.equal(hits[1].url,"/namewaves/?name=MAX&area=canada&sex=M&year=2022");
  assert.deepEqual(babyListings("MA",data,2022),[]);
  assert.deepEqual(babyListings("MÁX",data,2022),[]);
  assert.deepEqual(babyListings("MAX",null,2022),[]);
});
