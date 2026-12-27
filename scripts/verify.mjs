#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { STATE_COPY } from "../src/status.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const EXPECTED = { pages: 47, swaps: 32, questions: 10 };
const EMPTY_WORDS = /—|AI 기반|인사이트|스마트한|한눈에|올인원/;
const COMMENT = { ".js": /^\s*(\/\/|\/\*)/m, ".mjs": /^\s*(\/\/|\/\*)/m, ".css": /\/\*/, ".py": /^\s*#(?!!)/m };

const errors = [];
const expect = (passed, message) => passed || errors.push(message);
const read = (...parts) => fs.readFileSync(path.join(...parts), "utf-8");
const readJson = (...parts) => JSON.parse(read(...parts));
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));
const count = (text, pattern) => new Set(text.match(pattern) ?? []).size;

const files = walk(DIST);
const pages = new Map(files.filter((file) => file.endsWith(".html")).map((file) => [path.relative(DIST, file).replace(/index\.html$/, ""), read(file)]));
const images = files.filter((file) => file.includes(`${path.sep}og${path.sep}`) && file.endsWith(".png"));
const { editions } = readJson(ROOT, "data", "dwaejiko_dataset.json");
const seen = { title: new Set(), description: new Set(), "og:image": new Set() };

function checkLink(from, href) {
  const [target, anchor] = href.split("#");
  const file = target.endsWith("/") ? `${target}index.html` : target;
  if (!fs.existsSync(path.join(DIST, file))) errors.push(`${from}: link to missing ${href}`);
  else if (anchor && !anchor.includes("=") && !read(DIST, file).includes(`id="${anchor}"`)) errors.push(`${from}: missing anchor ${href}`);
}

for (const [url, html] of pages) {
  const at = `/${url}`;
  const found = {
    title: html.match(/<title>([^<]+)<\/title>/)?.[1],
    description: html.match(/<meta name="description" content="([^"]+)"/)?.[1],
    "og:image": html.match(/<meta property="og:image" content="[^"]+(\/og\/[^"]+\.png)"/)?.[1],
  };
  for (const [kind, value] of Object.entries(found)) {
    expect(value, `${at}: missing ${kind}`);
    expect(!seen[kind].has(value), `${at}: duplicate ${kind} ${value}`);
    seen[kind].add(value);
  }
  expect(found["og:image"] && fs.existsSync(path.join(DIST, found["og:image"])), `${at}: share image file missing`);
  expect(
    html.includes("<style>") &&
      html.includes("--chassis:#F4F3EE") &&
      html.includes("@media (max-width:899px)") &&
      html.includes("@media (max-width:640px)"),
    `${at}: full minified stylesheet is not inlined`
  );
  expect(html.includes("출처: GenRank.com"), `${at}: missing 출처: GenRank.com`);
  expect(/genrank\.com\/[a-z-]+\/(c|e|q)\//.test(html), `${at}: missing a GenRank deep link`);
  expect(Object.values(editions).every((week) => html.includes(week)), `${at}: missing a measurement week`);
  expect(html.includes('<link rel="canonical"') && !html.includes("noindex"), `${at}: not indexable`);
  expect(!EMPTY_WORDS.test(html), `${at}: empty wording ${html.match(EMPTY_WORDS)?.[0]}`);
  for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"]*|#[^"]+)"/g)) checkLink(at, href.startsWith("#") ? `${at}${href}` : href);
}

const home = pages.get("");
expect(pages.size === EXPECTED.pages, `expected ${EXPECTED.pages} pages, built ${pages.size}`);
expect(images.length === EXPECTED.pages, `expected ${EXPECTED.pages} share images, built ${images.length}`);
expect(images.every((file) => fs.statSync(file).size > 5000), "a share image is blank");
expect(!home.includes('id="ai-paste-audit"'), "home still contains removed paste-auditor");
expect(home.indexOf("<body>") < 36000, `<body> starts too late at char ${home.indexOf("<body>")}`);
expect(count(home, /href="\/swap\/[^"]+"/g) === EXPECTED.swaps, "home does not link every swap page");
expect(count(home, /href="\/q\/[^"]+"/g) === EXPECTED.questions, "home does not link every question page");
expect((home.match(/>GenRank\.com<\/a>/g) ?? []).length >= 40, "home missing explicit GenRank.com link labels adjacent to apps");
const bag = home.slice(home.indexOf('<section class="module" id="bag">'), home.indexOf('<section class="module" id="phone">'));
for (const id of ["depart-date", "bag-ics", "bag-copy", "bag-share", "bag-flip", "monday-next", "bag-items"]) expect(bag.includes(`id="${id}"`), `bag is missing #${id} in the first HTML`);
expect(!/ hidden| disabled/.test(bag), "bag has a hidden or disabled control in the first HTML");
for (const file of ["robots.txt", "sitemap.xml", "data/dataset.json", "data/status.json", "data/audit.json"]) expect(fs.existsSync(path.join(DIST, file)), `missing dist/${file}`);

const readme = read(ROOT, "README.md");
for (const copy of Object.values(STATE_COPY)) expect(readme.includes(copy), `README does not list the message "${copy}"`);
const sources = ["src", "scripts"].flatMap((dir) => walk(path.join(ROOT, dir))).filter((file) => !file.includes("__pycache__"));
for (const file of sources) expect(!COMMENT[path.extname(file)]?.test(read(file)), `${path.relative(ROOT, file)} has a code comment`);
for (const file of [...files, ...sources, ...walk(path.join(ROOT, ".github")), ...walk(path.join(ROOT, "data")), path.join(ROOT, "README.md")]) {
  if (!/\.(png|woff2)$/.test(file)) expect(!/grk_[0-9a-zA-Z]{8,}/.test(read(file)), `possible API key in ${path.relative(ROOT, file)}`);
}

const cat = (key) => readJson(ROOT, "data", "dwaejiko_dataset.json").categories.find((item) => item.key === key);
const jtb = cat("services-travel-booking").ja;
expect(jtb.name !== "JTB" || jtb.track_id === "429610795", "JTB no longer matches the JTB app");
expect(cat("software-ecommerce-secondhand").ja.kr_fallback?.track_id !== "535886823", "secondhand fallback matches Google Chrome");
const zelle = cat("services-financial-payments").en.top5.find((slot) => slot.name === "Zelle");
expect(!zelle || (zelle.web_only && !zelle.store_url), "Zelle must stay web only");
for (const item of readJson(ROOT, "data", "dwaejiko_dataset.json").categories) {
  for (const side of ["ko", "ja", "en"]) expect(item[side].web_only || item[side].icon_url, `missing icon for ${item.key} ${side}`);
}

console.log(`Checked ${pages.size} HTML pages, ${images.length} share images, ${seen.title.size} unique titles.`);
if (errors.length) {
  console.error(`VERIFICATION FAILED:\n  - ${errors.join("\n  - ")}`);
  process.exit(1);
}
console.log("ALL CHECKS PASSED.");
