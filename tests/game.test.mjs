import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {contest,queue,alternative,lane,readGame,shareGame} from "../web/game-model.mjs";

const read=k=>JSON.parse(readFileSync(new URL("../web/data/"+k+".json",import.meta.url)));
const data=read("names"),cfg=read("settings");
const years=contest(data),order=queue(years,cfg.featured);
const season=years.get("2025");
const mango=season.names.get("MANGO");

test("all 2025 spellings retain the city's counts and ranks",()=>{
  assert.equal(season.names.size,120);
  assert.deepEqual(season.wins,{cat:43,dog:74,tie:3});
  assert.equal(season.dogMore,120);
  assert.deepEqual(mango.cat,{count:24,rank:84});
  assert.deepEqual(mango.dog,{count:37,rank:200});
  assert.equal(mango.winner,"cat");
  assert.equal(order[0],mango);
  assert.equal(order[1].winner,"dog");
  assert.equal(order[2].winner,"tie");
  assert.deepEqual(order.slice(3,5).map(row=>[row.name,row.year,row.winner]),[
    ["SUNNY","2021","cat"],["SUNNY","2022","dog"]
  ]);
});

test("only full shared records qualify, including in future editions",()=>{
  const source={"2035-cat":{rows:[["ZIG",6,2],["ZAG",6,2],["MISSING",20,1]]},
    "2035-dog":{rows:[["ZIG",12,2],["ZAG",14,1],["MISSING",0,3],["ONLY DOGS",21,1]]},
    "2034-cat":{rows:[]}};
  const added=contest(source);
  assert.equal(added.size,1);
  assert.deepEqual(added.get("2035").wins,{cat:0,dog:1,tie:1});
  assert.equal(queue(added,cfg.featured).length,2);
  const expanded=queue(added,[...cfg.featured,[2035,"Zig"],[2035,"zig"]]);
  assert.equal(expanded.length,1);
  assert.equal(expanded[0].name,"ZIG");
  assert.equal(alternative(added,expanded[0]),undefined);
  assert.equal(readGame(new Map(),[],new URLSearchParams()),null);
});

test("missing names stay missing and historical positions are respected",()=>{
  for(const [year,{names}] of years){
    for(const row of names.values()){
      for(const animal of ["cat","dog"]){
        const original=data[year+"-"+animal].rows.find(r=>r[0]===row.name);
        assert.deepEqual(original.slice(1),[row[animal].count,row[animal].rank]);
      }
    }
  }
  assert.equal(years.get("2012").names.has("MANGO"),false);
  assert.equal(years.get("2012").historical,true);
  assert.equal(alternative(years,order[3]).winner,"dog");
});

test("Mango changes sides when the scale changes",()=>{
  assert.equal(lane(mango,"dog",200,false),0);
  assert.equal(lane(mango,"cat",200,false),116/199);
  assert.equal(lane(mango,"cat",200,true),24/37);
  assert.equal(lane(mango,"dog",200,true),1);
  assert.equal(lane(order[2],"dog",200,false),1);
});

test("a link reveals only its own answer, including historical entries",()=>{
  for(const row of [mango,order[3],years.get("2012").names.get("LUNA")]){
    for(const shown of [false,true]){
      const hash=shareGame(row,shown);
      const p=new URLSearchParams(hash.slice(1));
      assert.deepEqual([...p.keys()],["pet","year","view"]);
      assert.deepEqual(readGame(years,order,p),{row,shown,unavailable:false});
    }
  }
  for(const q of ["pet=BAD&year=2025","pet=MANGO&year=2012","pet=MANGO",
    "pet=MANGO&pet=SUNNY&year=2025","pet=MANGO&year=2025&year=2015"]){
    assert.deepEqual(readGame(years,order,new URLSearchParams(q+"&view=answer")),
      {row:mango,shown:false,unavailable:true});
  }
});
