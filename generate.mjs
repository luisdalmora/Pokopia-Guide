import sharp from "sharp";
import { copyFileSync, readdirSync, readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
const { db, areas, pins } = JSON.parse(readFileSync("src/data/db.json"));
for (const [id, details] of Object.entries(JSON.parse(readFileSync("src/data/acquisition.json")))) Object.assign(db[id],details);
const dir = "public/content";
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const write = (name, value) =>
  writeFileSync(dir + "/" + name + ".json", JSON.stringify(value));
const sections = {},
  entries = [];
for (const d of Object.values(db)) {
  const { id, name, section, img, icon, num, cat, form, recipe, variants } = d;
  entries.push([
    id,
    name,
    section,
    img,
    icon,
    num,
    cat,
    form,
    recipe,
    variants?.length,
    ...(d.friends?[d.friends]:[]),
  ]);
  (sections[section] ??= {})[id] = d;
}
const sources = {};
for (const [name, rows] of Object.entries(sections)) {
  const key = createHash("sha256")
    .update(JSON.stringify(rows))
    .digest("hex")
    .slice(0, 12);
  write(key, rows);
  sources[name] = "/content/" + key + ".json";
}
const featured = [
  "p79-2",
  "h1",
  "i319",
  "i2045",
  "c22",
  "i2340",
  "i99",
  "h2",
  "p108-1",
  "p1-0",
  "p4-0",
];
const art = featured.map((id) => db[id].img + "-" + db[id].icon);
write("index", { entries, areas, pins, sources, art });

const source = "src/illustrations";
const coverage = JSON.parse(readFileSync(source + "/coverage.json"));
for (const file of readdirSync(source)) {
  if (/^(habitat|item|pokemon)-[0-9]+\.webp$/.test(file))
    copyFileSync(source + "/" + file, dir + "/native-" + file);
}
for (const id of featured) {
  const {img, icon} = db[id];
  const {pixels} = coverage[img];
  await sharp(source + "/" + img + "-" + Math.floor(icon / 60) + ".webp")
    .extract({
      left: (icon % 20) * pixels,
      top: Math.floor((icon % 60) / 20) * pixels,
      width: pixels,
      height: pixels,
    })
    .webp({lossless:true})
    .toFile(dir + "/home-native-" + img + "-" + icon + ".webp");
}
