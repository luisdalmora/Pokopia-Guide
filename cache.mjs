import {
  readdirSync,
  readFileSync,
  writeFileSync,
  statSync,
  rmSync,
} from "node:fs";
import { createHash } from "node:crypto";
for (const name of ["item", "habitat", "pokemon"])
  rmSync("dist/" + name + ".webp", { force: true });
const files = readdirSync("dist", { recursive: true })
  .filter((x) => statSync("dist/" + x).isFile() && x !== "sw.js")
  .map((x) => "/" + x.replaceAll("\\", "/"))
  .sort();
const core = files.filter(
  (f) =>
    /\.(html|css|js|webmanifest|png)$/.test(f) ||
    f === "/icon.svg" ||
    f === "/content/index.json" ||
    f.startsWith("/content/home-"),
);
const pack = files.filter((f) => !core.includes(f) && f !== "/progress.json");
const bytes = pack.reduce((n, f) => n + statSync("dist" + f).size, 0);
const sw = readFileSync("worker.js", "utf8");
const hash = createHash("sha256").update(sw);
for (const f of files) hash.update(f).update(readFileSync("dist" + f));
const version = "pokopia-" + hash.digest("hex").slice(0, 16);
writeFileSync(
  "dist/sw.js",
  "const " +
    Object.entries({ version, core, pack, bytes })
      .map(([k, v]) => k + "=" + JSON.stringify(v))
      .join(",") +
    ";\n" +
    sw,
);
