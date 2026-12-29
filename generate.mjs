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
for (const name of ["item", "pokemon", "habitat"]) {
  const input = "public/" + name + ".webp";
  const { height } = await sharp(input).metadata();
  const pixels = await sharp(input).ensureAlpha().raw().toBuffer();
  // Center bottom-aligned artwork without changing its native pixel size.
  if (name === "pokemon") {
    const stride=2560*4;
    for(let y=0;y<height;y+=128) for(let x=0;x<2560;x+=128){
      let top=128,bottom=-1;
      for(let j=0;j<128;j++)for(let i=0;i<128;i++){
        if(pixels[(y+j)*stride+(x+i)*4+3]>10){top=Math.min(top,j);bottom=Math.max(bottom,j)}
      }
      const shift=Math.round((127-top-bottom)/2);
      if(!shift)continue;
      const temp=Buffer.alloc(128*512);
      for(let j=0;j<128;j++){
        const offset=(y+j)*stride+x*4;
        if(j+shift>=0&&j+shift<128)pixels.copy(temp,(j+shift)*512,offset,offset+512);
      }
      for(let j=0;j<128;j++)temp.copy(pixels,(y+j)*stride+x*4,j*512,j*512+512)
    }
  }
  const slice = (left, top, width, h, out) => {
    const tile=sharp(pixels, { raw: { width: 2560, height, channels: 4 } })
      .extract({ left, top, width, height: h })
      ;
    if(name==="habitat") tile.resize(width*2,h*2,{kernel:"lanczos3"}).sharpen({sigma:1.25,m1:0.65,m2:1.55});
    return tile.webp({ lossless:true, effort:2 }).toFile(dir + "/" + out + ".webp");
  };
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
