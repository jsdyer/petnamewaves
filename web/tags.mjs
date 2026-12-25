import { $, el, box, link, button, params, num, read } from "./common.mjs";
import { title } from "./model.mjs";
import { equalCounts } from "./tag-pairs.mjs";

const snapshot = "tags-20261207";
export async function mountTags(follow) {
  const {lists, refresh, checked} = await read(snapshot);
  const pairs = equalCounts(lists);
  if (!pairs.length) return;
  const requested = pairs.find(p => p.id === params.get("tags"));
  let chosen = requested || pairs[0], flipped = !!requested && params.get("face") === "rank";
  function render() {
    const {name, year, cat, dog, count, kind, id} = chosen;
    const printed = title(name), n = num(count);
    const historical = kind === "historical";
    $("tag-year").textContent = "Toronto · " + (historical ? year + " licence lists" : "Partial " + year + " · " + refresh);
    $("tag-question").textContent = n + " cats. " + n + " dogs. Where did " + printed + " rank?";
    [...$("tag-choices").children].forEach((b,i) => b.setAttribute("aria-pressed", String(chosen === pairs[i])));
    $("tag-flip").textContent = flipped ? "Flip back to counts" : "Flip the tags";
    $("tag-follow").textContent = "Follow " + printed + " by year";
    const tag = (species, row) => box("div","pet-tag "+species,
      el("span",printed),el("strong",flipped ? "#"+row.position : n),
      el("span",title(species)+(flipped ? " list" : " licences")));
    $("tag-pair").replaceChildren(tag("cat",cat),tag("dog",dog));
    $("tag-notes").hidden = !flipped;
    const story = (species, row) => {
      const other = row.tied.map(title);
      const p = box("p","",el("b",species+" · #"+row.position+"  "));
      p.append(row.higher + " names had more than " + n + " licences.");
      if (other.length) p.append(" " + new Intl.ListFormat("en-CA").format(other) +
        (other.length === 1 ? " also had " : " each had ") + n + ".");
      return p;
    };
    $("tag-notes").replaceChildren(...(flipped ? [
      story("Cats",cat),story("Dogs",dog),
      el("p",historical
        ? "Names with the same count share a place in these older lists."
        : "Toronto gives each name its own position, even when the counts match. These counts can change as licences are added.", "sub")
    ] : []));
    $("tag-method").textContent = "City of Toronto Animal Services · " + year + " · " + printed +
      ". Saved " + checked.slice(0,10) + " UTC. " + (historical
        ? "After combining spellings that differ only by case or spacing and removing placeholders, rank equals one plus the number of names with higher counts."
        : "Filter Year, ANIMAL_TYPE and ANIMAL_NAME in the city file. Check AnimalCnt and Rank. The live file and chart below may have changed since this snapshot.");
    $("tag-links").replaceChildren(
      ...(historical ? [link("Cats · XLS",cat.url),link("Dogs · XLS",dog.url)] : [link("City file · CSV",cat.url)]),
      link("Saved lists · JSON","./data/"+snapshot+".json"));
    const url = new URL(location.href);
    url.hash = new URLSearchParams({tags:id,face:flipped?"rank":"count"});
    $("tag-link").href = url.href;
  }
  $("tag-choices").replaceChildren(...pairs.map(p => button(title(p.name)+" · "+p.year,()=>{
    chosen=p;
    flipped=false;
    render();
  })));
  $("tag-flip").onclick = () => {flipped=!flipped;render();};
  $("tag-follow").onclick = () => follow(chosen.name,chosen.year);
  render();
  $("tags").hidden = false;
  if (requested && !params.has("name")) $("tags").scrollIntoView({block:"start"});
  return () => ({tags:chosen.id,face:flipped?"rank":"count"});
}
