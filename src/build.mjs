import fs from "node:fs";
import path from "node:path";
import { CIRCUITS } from "./model.js";
import { cityPage, homePage } from "./home.mjs";
import { dataPage, guidePage, questionPage, swapPage } from "./pages.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const MODULES = ["app.js", "audio.js", "circuit.js", "model.js", "parts.js", "retention.js", "status.js"];
const FONTS = ["dwj-sans-400.woff2", "dwj-sans-700.woff2", "OFL.txt"];

const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf-8");
const readJson = (file) => JSON.parse(read(file));
const minifyCss = (css) =>
  css
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>~])\s*/g, "$1")
    .replace(/;}/g, "}")
    .replace(/@media\(/g, "@media (")
    .replace(/\)and\(/g, ") and (")
    .trim();

function write(file, content) {
  const target = path.join(DIST, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}

function sameApp(aliases) {
  const names = (name) => [name, ...(aliases[name] ?? [])].map((item) => item.toLowerCase());
  return (a, b) => names(a).some((item) => names(b).includes(item));
}

export function loadData() {
  const dataset = readJson("data/dwaejiko_dataset.json");
  const snapshot = readJson("data/genrank_snapshot.json");
  const aliases = readJson("data/app_aliases.json");
  const same = sameApp(aliases);
  const order = Object.values(CIRCUITS).flat();
  const rankings = new Map(snapshot.categories.map((cat) => [cat.key, cat.rankings]));

  const categories = dataset.categories
    .toSorted((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
    .map((cat) => {
      const { ko, ja, en } = rankings.get(cat.key);
      const abroad = [
        ["도쿄", ja],
        ["뉴욕", en],
      ]
        .map(([city, rows]) => [city, rows.find((row) => same(row.name, cat.ko.name))])
        .filter(([, row]) => row)
        .map(([city, row]) => `${city} #${row.rank}`)
        .join(", ");
      const top5 = ko.slice(0, 5).map(({ rank, name, slug }) => ({
        rank,
        name,
        genrank_url: `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`,
        web_only: false,
        itunes_found: rank === 1,
        blocked_in_kr: rank === 1 ? false : null,
        store_url: rank === 1 ? cat.ko.store_url : "",
      }));
      return { ...cat, gone: !abroad, abroad, ko: { ...cat.ko, itunes_found: true, web_only: false, blocked_in_kr: false, local_auth: null, kr_fallback: null, supports_ko: true, top5 } };
    });
  return { dataset: { ...dataset, broad_consumer_stats: snapshot.broad_consumer_stats, categories }, aliases };
}

export function build() {
  const { dataset, aliases } = loadData();
  const site = {
    url: (process.env.SITE_URL || "https://dwaejiko.minocorp.io").replace(/\/$/, ""),
    repo: (process.env.REPO_URL || "https://github.com/minocorp/dwaejiko").replace(/\/$/, ""),
    css: minifyCss(`${read("src/style.css")}\n${read("src/mobile.css")}`),
    data: dataset,
    audit: readJson("data/genrank_audit.json"),
    status: readJson("data/sync_status.json"),
    aliases,
  };

  const pages = {
    "/": homePage(site),
    "/jp/": cityPage(site, "jp"),
    "/us/": cityPage(site, "us"),
    "/data/": dataPage(site),
    "/guide/": guidePage(site),
    ...Object.fromEntries(dataset.categories.map((cat) => [`/swap/${cat.key}/`, swapPage(site, cat)])),
    ...Object.fromEntries(site.audit.transcript_audit.questions.map((question) => [`/q/${question.slug}/`, questionPage(site, question)])),
  };

  fs.rmSync(DIST, { recursive: true, force: true });
  for (const [url, html] of Object.entries(pages)) write(`${url}index.html`, html);
  for (const file of MODULES) write(`assets/${file}`, read(`src/${file}`));
  for (const file of FONTS) write(`assets/fonts/${file}`, fs.readFileSync(path.join(ROOT, "assets/fonts", file)));
  write("assets/snapshot.js", `export default ${JSON.stringify({ ...dataset, status: site.status, aliases })};\n`);
  write("data/dataset.json", JSON.stringify(dataset, null, 2));
  write("data/status.json", JSON.stringify(site.status, null, 2));
  write("data/audit.json", JSON.stringify(site.audit, null, 2));
  write("icon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="#141413"/><circle cx="16" cy="24" r="5" fill="#fff"/><circle cx="32" cy="24" r="5" fill="#fff"/></svg>\n`);
  write("_headers", "/assets/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n");
  write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
  write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(pages)
      .map((url) => `  <url><loc>${site.url}${url}</loc><lastmod>${dataset.synced_at.slice(0, 10)}</lastmod></url>`)
      .join("\n")}\n</urlset>\n`
  );
  console.log(`Built ${Object.keys(pages).length} static HTML pages into dist/`);
}
