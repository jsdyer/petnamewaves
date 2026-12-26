import {$,options,link,num} from "./common.mjs";
import {title,norm} from "./model.mjs";
import {contest,queue,readGame,shareGame,alternative,lane} from "./game-model.mjs";

export function mountGame(data,cfg,status,follow) {
  const years = contest(data), order = queue(years,cfg.featured || []);
  if (!order.length) return;
  const scores = new Map(), revealed = new Set(), names = $("pet-name"), year = $("pet-year");
  const game=$("pet-game");
  const all = [...years.values()].flatMap(y=>[...y.names.values()]);
  const partial = y => +y >= +status.source_refresh.slice(0,4);
  options(year,[...years.keys()].reverse().map(y=>[y,partial(y)?y+" · Partial":y]));
  let row, shown, counts;
  function warn(message="") {
    $("pet-error").hidden = !message;
    $("pet-error").textContent = message;
  }
  function showLane() {
    const {bottom}=years.get(row.year);
    for(const animal of ["cat","dog"]) {
      const node=$("pet-"+animal);
      const stats=row[animal];
      node.querySelector("small").textContent = !shown ? "" : counts ? "#"+stats.rank : num(stats.count)+" licences";
      node.style.setProperty("--lift",shown ? lane(row,animal,bottom,counts) : .33);
      node.querySelector("strong").textContent = !shown || counts
        ? num(stats.count)+" licences" : "#"+stats.rank;
    }
    $("pet-toggle").textContent=counts ? "See ranks" : "See counts";
    $("pet-key").textContent = !shown ? "Toronto · "+row.year+" · Licences for "+title(row.name) :
      counts ? "Height by licences · 0 to "+num(Math.max(row.cat.count,row.dog.count)) :
      "Rank · #1 at the top to #"+bottom+" at the bottom";
  }
  function methods() {
    const {names,wins,historical}=years.get(row.year);
    const groups=[data[row.year+"-cat"],data[row.year+"-dog"]];
    const {dogMore}=years.get(row.year);
    $("pet-method").textContent =
      row.year+" · "+names.size+" names on both lists. Cats ranked higher for "+wins.cat+
      ", dogs for "+wins.dog+", with "+wins.tie+" tied. Dogs had more licences for "+dogMore+
      " of those names. Each position comes from the full list for that species. "+
      (historical ? "We rank city spreadsheet counts, sharing places for ties." :
        "The city gives each spelling a position even when licence counts match.")+
      " Missing names have unknown counts. Checked "+status.checked_at.slice(0,10)+" UTC.";
    $("pet-files").replaceChildren(...(historical
      ? [link("Cat sheet",groups[0].url),link("Dog sheet",groups[1].url)]
      : [link("City file (CSV)",groups[0].url)]),
      link("Saved lists (JSON)","./data/names.json"));
  }
  function jump() {
    (shown ? $("pet-result") : $("pet-question")).focus({preventScroll:true});
    game.scrollIntoView({block:"nearest"});
  }
  function play(next,{answer=false,update=true,move=true,notice=""}={}) {
    game.hidden=false;
    row=next;
    counts=false;
    shown=answer;
    warn(notice);
    const printed=title(row.name);
    const changed=year.dataset.display!==row.year;
    year.value=year.dataset.display=row.year;
    if (changed) {
      const shared=[...years.get(row.year).names.keys()].sort();
      options(names,shared.map(n=>[n,title(n)]));
      methods();
    }
    names.value=row.name;
    $("pet-details").open=false;
    $("pet-badge").textContent=printed;
    $("pet-question").textContent="Which list ranks "+printed+" higher?";
    $("pet-edition").textContent=(partial(row.year) ? "Partial " : "")+
      row.year+" · City refresh "+status.source_refresh;
    $("pet-turn").hidden=shown;
    $("pet-reveal").hidden=!shown;
    $("pet-copied").hidden=true;
    $("pet-copy").textContent=shown?"Copy answer":"Copy question";
    if (shown) {
      revealed.add(row);
      const {cat,dog,winner}=row;
      const {dogMore,wins,names:shared}=years.get(row.year);
      const more=cat.count===dog.count ? "" : cat.count>dog.count ? "cat" : "dog";
      const details=printed+" ranks #"+cat.rank+" for cats and #"+dog.rank+" for dogs.";
      const summary=dogMore===shared.size ?
        "Dogs had more licences for all "+shared.size+" shared names. Cats still ranked higher for "+wins.cat+"." :
        "Dogs had more licences for "+dogMore+" of the "+shared.size+" shared names. Cats ranked higher for "+wins.cat+".";
      const twist=winner==="tie" ?
        (more ? "The same rank can mean different counts." : "The licence counts match too.") :
        more && more!==winner ? summary :
        "Of "+shared.size+" shared names, "+wins.cat+" ranked higher for cats, "+wins.dog+" for dogs and "+wins.tie+" tied.";
      $("pet-verdict").textContent=winner==="tie" ? "A tie for "+printed+"!" :
        printed+" ranks higher for "+winner+"s";
      $("pet-why").textContent=details+" "+twist;
      $("pet-history").textContent=printed+" by year";
      const rival=alternative(years,row);
      $("pet-other").hidden=!rival;
      if (rival) {
        $("pet-other").textContent="Try "+rival.year;
        $("pet-other").onclick=()=>play(rival);
      }
    }
    const n=[...scores.values()].filter(Boolean).length;
    $("pet-score").textContent=scores.size ? "Score "+n+"/"+scores.size :
      years.get(row.year).names.size+" shared names";
    if (revealed.has(row) && !shown) $("pet-score").textContent+=" · Replay";
    showLane();
    if (update) history.replaceState(null,"",shareGame(row,shown));
    if (move) jump();
  }
  function guess(animal) {
    if(shown) return;
    const correct=row.winner===animal;
    if(!revealed.has(row))scores.set(row,correct);
    play(row,{answer:true,move:false});
    $("pet-verdict").textContent=(correct ? "Correct! " : "You chose "+
      (animal==="tie"?"a tie":animal+"s")+". ")+$("pet-verdict").textContent;
    jump();
  }
  function shuffle() {
    const others=all.filter(r=>r!==row && !revealed.has(r));
    const pool=others.length?others:all.filter(r=>r!==row);
    play(pool[Math.floor(Math.random()*pool.length)] || row);
  }
  $("pet-cats").onclick=()=>guess("cat");
  $("pet-dogs").onclick=()=>guess("dog");
  $("pet-tie").onclick=()=>guess("tie");
  $("pet-random").onclick=shuffle;
  $("pet-next").onclick=()=>{
    const next=order.find(r=>r!==row && !revealed.has(r));
    if(next)play(next);
    else shuffle();
  };
  $("pet-history").onclick=()=>follow(row.name,row.year);
  $("pet-retry").onclick=()=>play(row);
  $("pet-toggle").onclick=()=>{counts=!counts;showLane();};
  names.onchange=()=>play(years.get(row.year).names.get(names.value),{move:false});
  year.onchange=()=>{
    const group=years.get(year.value);
    const same=group.names.get(row.name);
    play(same || group.names.values().next().value,{move:false,notice:same?"":
      title(row.name)+" isn’t on both "+year.value+" lists. Here’s a shared name instead."});
  };
  $("pet-copy").onclick=async()=>{
    const target=new URL(shareGame(row,shown),location.href);
    const toast=$("pet-copied");
    try {
      await navigator.clipboard.writeText(target.href);
      toast.textContent="Copied without your score.";
    } catch {
      toast.replaceChildren(link("Copy this game link",target.href));
    }
    toast.hidden=false;
  };
  $("play-names").onclick=()=>{
    const selected=years.get($("year").value)?.names.get(norm($("name").value));
    if(game.hidden && selected) play(selected);
    else if(game.hidden) play(order[0]);
    else jump();
  };
  $("go-list").onclick=()=>{
    $("name").focus({preventScroll:true});
    $("find-pet").scrollIntoView({block:"start"});
  };
  $("go-tags").onclick=()=>{
    $("tag-flip").focus({preventScroll:true});
    $("tags").scrollIntoView({block:"start"});
  };
  $("pet-from-list").onclick=()=>{
    const selected=years.get($("year").value)?.names.get(norm($("name").value));
    if(selected) play(selected);
  };
  $("pet-nav").hidden=false;
  function restore() {
    const params=new URLSearchParams(location.hash.slice(1));
    if(!params.has("pet") && location.hash) return;
    const start=readGame(years,order,params);
    play(start.row,{move:false,answer:start.shown,update:false,notice:start.unavailable ?
      "That name and year aren’t available together. Try this example." : ""});
  }
  restore();
  window.addEventListener("hashchange",restore);
}
