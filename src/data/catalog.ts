import { reactive } from "vue";
type Row = {
  id: string;
  name: string;
  section: string;
  img: string;
  icon: number | null;
  num: number;
  cat: string;
  form: string;
  recipe: string;
  variantCount: number;
  featured: boolean;
  friends?: string[];
};
async function getJSON(path: string) {
  const r = await fetch(path);
  if (!r.ok) throw Error("Network error");
  return r.json();
}
export async function catalog() {
  const { entries, areas, pins, sources, art } = await getJSON(
    "/content/index.json",
  );
  const db = reactive<Record<string, Row>>({});
  for (const [
    id,
    name,
    section,
    img,
    icon,
    num,
    cat,
    form,
    recipe,
    variantCount,
    friends,
  ] of entries) {
    db[id] = {
      id,
      name,
      section,
      img,
      icon,
      num,
      cat,
      form,
      recipe,
      variantCount,
      friends,
      featured: art.includes(img + "-" + icon),
    };
  }
  const pending = new Map<string, Promise<void>>();
  function load(section: string): Promise<void> {
    const file = sources[section];
    if (!file) return Promise.resolve();
    if (!pending.has(section))
      pending.set(
        section,
        getJSON(file)
          .then((rows) => {
            for (const id of Object.keys(rows)) Object.assign(db[id], rows[id]);
          })
          .catch((err) => {
            pending.delete(section);
            throw err;
          }),
      );
    return pending.get(section)!;
  }
  const recipes = ["Crafting", "Cooking", "Housing", "Habitat Dex", "Options"];
  const related: Record<string, string[]> = {
    Calculator: recipes,
    "Field assistant": [...recipes, "Pokédex"],
    Favorites: Object.keys(sources),
    "My Paradise": ["Pokédex"],
    Mosslax: ["Cooking"],
    "Habitat Dex": ["Habitat Dex", "Pokédex"],
    Crafting: ["Crafting", "Options"],
  };
  async function ensure(section: string) {
    await Promise.all((related[section] || [section]).map(load));
  }
  return { db, areas, pins, ensure };
}
