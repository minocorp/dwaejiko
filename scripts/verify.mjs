#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

const errors = [];
let htmlCount = 0;
let ogCount = 0;

function walk(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const files = walk(DIST);
const titles = new Set();

for (const f of files) {
  const rel = path.relative(DIST, f);
  const ext = path.extname(f);

  if (ext === ".png" && rel.startsWith("og/")) {
    ogCount++;
    const sz = fs.statSync(f).size;
    if (sz < 5000) errors.push(`OG image too small (${sz}B): ${rel}`);
    continue;
  }

  if (ext === ".html") {
    htmlCount++;
    const html = fs.readFileSync(f, "utf-8");

    if (html.includes("grk_")) errors.push(`API key pattern found in ${rel}`);
    if (!html.includes("출처: GenRank.com")) errors.push(`Missing mandatory '출처: GenRank.com' in ${rel}`);
    if (!html.includes("<style>")) errors.push(`Missing inline <style> in ${rel}`);
    if (html.includes("noindex")) errors.push(`Found noindex in ${rel}`);

    const titleM = html.match(/<title>([^<]+)<\/title>/);
    if (!titleM) errors.push(`Missing <title> in ${rel}`);
    else {
      if (titles.has(titleM[1])) errors.push(`Duplicate <title> '${titleM[1]}' in ${rel}`);
      titles.add(titleM[1]);
    }

    if (!html.includes('<meta name="description"')) errors.push(`Missing meta description in ${rel}`);
    const ogM = html.match(/<meta property="og:image" content="[^"]+(\/og\/[^"]+)"/);
    if (!ogM) errors.push(`Missing og:image in ${rel}`);
    else {
      const ogFile = path.join(DIST, ogM[1].slice(1));
      if (!fs.existsSync(ogFile)) errors.push(`Referenced og:image missing on disk: ${ogM[1]} (from ${rel})`);
    }

    if (!html.includes("https://www.genrank.com/")) errors.push(`Missing GenRank.com link in ${rel}`);
  }
}

for (const reqFile of ["robots.txt", "sitemap.xml", "data/dataset.json"]) {
  if (!fs.existsSync(path.join(DIST, reqFile))) errors.push(`Missing required file dist/${reqFile}`);
}

for (const sub of ["scripts", "data", ".github", "README.md", "package.json"]) {
  const full = path.join(ROOT, sub);
  if (!fs.existsSync(full)) continue;
  const targets = fs.statSync(full).isDirectory() ? walk(full) : [full];
  for (const t of targets) {
    if (t.endsWith(".otf") || t.endsWith(".png")) continue;
    const txt = fs.readFileSync(t, "utf-8");
    if (/grk_[0-9a-f]{16,}/.test(txt)) errors.push(`CRITICAL: Possible API key leak in ${path.relative(ROOT, t)}`);
  }
}

const dataset = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "dwaejiko_dataset.json"), "utf-8"));
const jtb = dataset.categories.find((c) => c.key === "services-travel-booking")?.ja;
if (!jtb || jtb.track_id !== "429610795") errors.push(`JTB track_id mismatch: got ${jtb?.track_id}`);
const secondhandFb = dataset.categories.find((c) => c.key === "software-ecommerce-secondhand")?.ja?.kr_fallback;
if (secondhandFb?.track_id === "535886823") errors.push("Secondhand fallback still matched Google Chrome!");
const zelle = dataset.categories
  .find((c) => c.key === "services-financial-payments")
  ?.en?.top5?.find((x) => x.name === "Zelle");
if (!zelle || !zelle.web_only || zelle.store_url.includes("351727428")) {
  errors.push(`Zelle entry mismatch: ${JSON.stringify(zelle)}`);
}
for (const c of dataset.categories) {
  for (const side of ["ko", "ja", "en"]) {
    const a = c[side];
    if (!a.web_only && !a.icon_url) errors.push(`Missing icon_url for ${c.key}.${side} (${a.name})`);
  }
}

console.log(`Verified ${htmlCount} HTML pages, ${ogCount} OG PNGs, ${titles.size} unique titles.`);
if (errors.length) {
  console.error("VERIFICATION FAILED:");
  for (const e of errors) console.error("  - " + e);
  process.exit(1);
}
console.log("ALL CHECKS PASSED.");
