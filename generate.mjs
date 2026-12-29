import sharp from "sharp";
import { readFileSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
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
for (const name of ["item", "pokemon", "habitat"]) {
  const input = "public/" + name + ".webp";
  const { height } = await sharp(input).metadata();
  const pixels = await sharp(input).ensureAlpha().raw().toBuffer();
  const slice = (left, top, width, h, out) =>
    sharp(pixels, { raw: { width: 2560, height, channels: 4 } })
      .extract({ left, top, width, height: h })
      .webp({ quality: 87 })
      .toFile(dir + "/" + out + ".webp");
  for (let row = 0; row < height / 128; row += 3)
    await slice(
      0,
      row * 128,
      2560,
      Math.min(384, height - row * 128),
      name + "-" + row / 3,
    );
  for (const id of featured) {
    const d = db[id];
    if (name === d.img)
      await slice(
        (d.icon % 20) * 128,
        Math.floor(d.icon / 20) * 128,
        128,
        128,
        "home-" + name + "-" + d.icon,
      );
  }
}
