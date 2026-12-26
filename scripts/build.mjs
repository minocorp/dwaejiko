#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data", "dwaejiko_dataset.json");
const DIST_DIR = path.join(ROOT, "dist");
const SITE_URL = (process.env.SITE_URL || "https://dwaejiko.minocorp.io").replace(/\/$/, "");
const REPO_URL = (process.env.REPO_URL || "https://github.com/minocorp/dwaejiko").replace(/\/$/, "");

const PRIORITY_KEYS = [
  "services-financial-payments",
  "software-ecommerce-secondhand",
  "software-lifestyle-realestate",
  "software-ecommerce-shopping",
  "software-entertainment-videostreaming",
  "services-financial-banks",
  "software-entertainment-webtoon",
  "software-finance-budgeting",
  "software-health-nutrition",
  "software-health-telemedicine",
];

const INLINE_CSS = `
:root {
  color-scheme: light;
  --canvas: #FFFFFF;
  --subtle: #F5F5F4;
  --line: #E6E6E4;
  --ink: #111111;
  --muted: #666662;
  --red: #D92D20;
  --red-tint: #FEF3F2;
  --green: #067647;
  --green-tint: #ECFDF3;
  --bar: 52px;
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }
html { -webkit-text-size-adjust: 100%; scroll-padding-top: calc(var(--bar) + 16px); }
body {
  margin: 0;
  background: var(--canvas);
  color: var(--ink);
  font: 400 14px/1.5 "Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
  font-variant-numeric: tabular-nums;
  word-break: keep-all;
  overflow-wrap: anywhere;
  -webkit-font-smoothing: antialiased;
}
::selection { background: var(--ink); color: var(--canvas); }
:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
h1, h2, h3, p, dl, dd, ol, ul { margin: 0; padding: 0; }
ol, ul { list-style: none; }
h1 { font-size: clamp(24px, 3.2vw, 32px); line-height: 1.25; font-weight: 700; letter-spacing: -0.02em; text-wrap: balance; }
h2 { font-size: 16px; line-height: 1.4; font-weight: 700; letter-spacing: -0.01em; }
button, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
a { color: inherit; text-underline-offset: 3px; text-decoration-thickness: 1px; text-decoration-color: color-mix(in srgb, currentColor 30%, transparent); }
a:hover { text-decoration-color: currentColor; }
.num { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
.muted { color: var(--muted); }
.red { color: var(--red); }
.wrap { width: 100%; max-width: 1144px; margin: 0 auto; padding-inline: 20px; }
.tap { display: inline-flex; align-items: center; min-height: 40px; }

.bar { position: sticky; top: 0; z-index: 20; background: var(--canvas); border-bottom: 1px solid var(--line); }
.bar .wrap { height: var(--bar); display: flex; align-items: center; justify-content: space-between; }
.brand { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; font-size: 16px; font-weight: 700; text-decoration: none; }
.nav { display: flex; gap: 4px; margin-right: -10px; }
.nav a { display: inline-flex; align-items: center; min-height: 40px; padding-inline: 10px; color: var(--muted); text-decoration: none; }
.nav a:hover { color: var(--ink); }
.nav a[aria-current] { color: var(--ink); font-weight: 600; }

.head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 20px 32px; padding-block: 28px; }
.head p { margin-top: 6px; color: var(--muted); }

.volt { --at: 0; position: relative; display: grid; grid-template-columns: repeat(3, 1fr); width: 348px; max-width: 100%; padding: 4px; border-radius: 12px; background: var(--subtle); }
.volt::before { content: ""; position: absolute; inset: 4px auto 4px 4px; width: calc((100% - 8px) / 3); border-radius: 8px; background: var(--ink); transform: translateX(calc(100% * var(--at))); transition: transform 180ms cubic-bezier(0.2, 0.8, 0.2, 1); }
.volt button { position: relative; display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 52px; padding: 0; border: 0; border-radius: 8px; background: none; color: var(--muted); text-align: left; line-height: 1.3; transition: color 180ms; }
.volt button:hover { color: var(--ink); }
.volt button[aria-pressed="true"] { color: var(--canvas); }
.volt b { display: block; font-weight: 600; }

.split { display: grid; grid-template-columns: minmax(0, 1fr); border-top: 1px solid var(--line); }

.tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding-top: 16px; }
.search { flex: 1 1 160px; min-width: 0; height: 40px; padding: 0 12px; border: 1px solid transparent; border-radius: 8px; background: var(--subtle); font-size: 16px; }
.search::placeholder { color: var(--muted); font-size: 14px; }
.search:focus { border-color: var(--ink); background: var(--canvas); outline: none; }
.tabs { order: 1; flex-basis: 100%; display: flex; gap: 20px; }
.tabs button { min-height: 40px; min-width: 36px; padding: 0; border: 0; border-block: 2px solid transparent; background: none; color: var(--muted); }
.tabs button:hover { color: var(--ink); }
.tabs button[aria-pressed="true"] { color: var(--ink); font-weight: 600; border-bottom-color: var(--ink); }

.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 16px; border: 1px solid var(--line); border-radius: 8px; background: var(--canvas); font-weight: 600; text-decoration: none; }
.btn:hover { border-color: var(--ink); }
.btn.small { min-height: 40px; padding-inline: 12px; font-weight: 500; }
.btn.solid { border-color: var(--ink); background: var(--ink); color: var(--canvas); }
.btn.solid:hover { background: #333333; }
.btn.solid[aria-pressed="true"] { background: var(--canvas); color: var(--ink); }

.grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding-block: 12px 16px; overflow-anchor: none; }
.tile { display: flex; flex-direction: column; align-items: center; min-width: 0; padding: 12px 4px 10px; border: 1.5px solid transparent; border-radius: 12px; background: none; line-height: 1.4; }
.tile:hover { border-color: var(--line); }
.tile[aria-current] { border-color: var(--ink); background: var(--subtle); }
.tile[aria-current] .red { color: var(--ink); }
.tile-name, .tile-sub { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tile-name { margin-top: 8px; font-size: 13px; font-weight: 600; }
.tile-sub { font-size: 12px; }
.icon-box { position: relative; }
.icon-box[data-status="blocked"]::after { content: ""; position: absolute; top: -4px; right: -4px; width: 12px; height: 12px; border: 2px solid var(--canvas); border-radius: 50%; background: var(--red); }
.tile[aria-pressed="true"] .icon-box::after { content: ""; position: absolute; top: -6px; right: -6px; width: 20px; height: 20px; border: 2px solid var(--canvas); border-radius: 50%; background: var(--ink) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='white' stroke-width='2.4'%3E%3Cpath d='M4 8.3l2.7 2.7L12 5.6'/%3E%3C/svg%3E") center / 14px no-repeat; }
.tile[aria-pressed="false"] .icon { filter: grayscale(1); opacity: 0.35; }
.tile[aria-pressed="false"] .tile-name { color: var(--muted); font-weight: 400; }
.source { padding-bottom: 20px; font-size: 12px; color: var(--muted); }

.icon { --size: 52px; flex: none; display: flex; align-items: center; justify-content: center; width: var(--size); height: var(--size); border-radius: 23%; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--line); object-fit: cover; font-size: calc(var(--size) * 0.28); font-weight: 600; color: var(--muted); overflow: hidden; white-space: nowrap; }
.icon.m { --size: 40px; }
.icon.s { --size: 24px; }

.adapter { display: flex; align-items: center; gap: 8px; }
.adapter-core { display: inline-flex; align-items: center; gap: 6px; }
.adapter-core .num { font-size: 13px; }
.wire { flex: 1; min-width: 8px; border-top: 1.5px solid var(--ink); }
.adapter[data-status="blocked"] .wire.out { border-top: 2px dashed var(--red); }
.adapter[data-status="web"] .wire.out,
.adapter[data-status="unknown"] .wire.out { border-top: 2px dashed var(--muted); }
.title { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-top: 16px; }
.title h2 { font-size: 22px; line-height: 1.25; letter-spacing: -0.02em; }
.tag { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 24px; padding-inline: 8px; border-radius: 6px; background: var(--subtle); font-size: 12px; font-weight: 600; white-space: nowrap; }
.tag::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--muted); }
.tag.blocked { background: var(--red-tint); }
.tag.blocked::before { background: var(--red); }
.tag.ok { background: var(--green-tint); color: var(--green); }
.tag.ok::before { background: var(--green); }
.alt { margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--line); }
.alt-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-top: 8px; }
.alt-name { flex: 1 1 130px; min-width: 0; }
.alt-name b { display: block; font-weight: 600; }
.alt-links { display: flex; gap: 16px; }
.auth { display: flex; flex-wrap: wrap; align-items: center; column-gap: 12px; margin-top: 8px; color: var(--red); font-weight: 500; }
.spec { margin-top: 12px; border-block: 1px solid var(--line); }
.spec div { display: flex; align-items: center; gap: 12px; min-height: 44px; }
.spec div + div { border-top: 1px solid var(--line); }
.spec dt { flex: none; width: 60px; color: var(--muted); }
.spec dd { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: center; column-gap: 12px; }
.spec dd .num { margin-left: auto; color: var(--muted); }
.acts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 16px; }
.acts :only-child { grid-column: 1 / -1; }
.more { margin-top: 4px; color: var(--muted); font-size: 13px; }

.pack-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; }
.pack-toggle { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0; border: 0; background: none; font-weight: 600; }
.pack-toggle svg { transition: transform 180ms; }
.pack-toggle[aria-expanded="true"] svg { transform: rotate(180deg); }
.pack-acts { display: flex; gap: 8px; }
.pack-list { padding-bottom: 12px; }
.pack-list h3 { padding-top: 8px; font-size: 13px; font-weight: 500; color: var(--muted); }
.pack-list li { display: flex; align-items: center; gap: 12px; border-bottom: 1px solid var(--line); }
.pack-list li a:first-child { font-weight: 600; }
.pack-list li button { min-height: 40px; min-width: 40px; margin-left: auto; padding: 0; border: 0; background: none; color: var(--muted); text-align: right; }
.pack-list li button:hover { color: var(--ink); }
.copy-area { display: block; width: 100%; height: 96px; margin-block: 8px 12px; padding: 8px 12px; border: 1px solid var(--ink); border-radius: 8px; font-size: 13px; }

.notice { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; min-height: 56px; padding-block: 8px; border-top: 1px solid var(--line); }
.empty { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-block: 24px; }

.block { padding-block: 40px 0; }
.block-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 40px; }
.facts li { display: grid; grid-template-columns: 96px minmax(0, 1fr); align-items: baseline; gap: 0 16px; padding-block: 12px; border-top: 1px solid var(--line); }
.facts strong { font-size: 24px; font-weight: 600; letter-spacing: -0.03em; }
.facts p { font-size: 15px; }
.facts .refs { grid-column: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 0 16px; color: var(--muted); }

.ref { display: inline-flex; align-items: center; gap: 8px; }

.rows { width: 100%; border-collapse: collapse; }
.rows thead { display: none; }
.rows tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 16px; padding-block: 8px 12px; border-top: 1px solid var(--line); }
.rows td { padding: 0; text-align: left; }
.rows td[data-label]::before { content: attr(data-label); display: block; font-size: 12px; color: var(--muted); }
.rows .c-cat a { font-weight: 600; }
.rows .c-rank { justify-self: end; }
.rows .c-rank span { display: inline-flex; }
.rows .c-rank a { justify-content: center; min-width: 36px; color: var(--muted); }
.cell { display: flex; flex-wrap: wrap; align-items: center; gap: 0 8px; min-height: 40px; }
.cell a { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; }

.steps li { display: grid; grid-template-columns: 40px minmax(0, 1fr); padding-block: 20px; border-top: 1px solid var(--line); }
.steps .num { font-size: 16px; line-height: 24px; color: var(--muted); }
.steps p { margin-top: 4px; color: var(--muted); font-size: 15px; }
.steps a { display: inline-flex; align-items: center; min-height: 40px; color: var(--ink); }
.top5 { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--line); }
.top5 h3 { font-size: 13px; font-weight: 600; color: var(--muted); margin-bottom: 8px; }
.top5 ol { list-style: none; }
.top5 li { display: flex; align-items: center; gap: 10px; min-height: 40px; border-top: 1px solid var(--line); font-size: 13px; }
.top5 li:first-child { border-top: 0; }
.top5 .rank { width: 22px; color: var(--muted); flex: none; }
.top5 .name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.top5 .name a { text-decoration: none; font-weight: 500; }
.top5 .name a:hover { text-decoration: underline; }
.needs li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0 16px; padding-block: 4px; border-top: 1px solid var(--line); }
.needs p { grid-column: 1; padding-bottom: 8px; color: var(--red); }
.needs .cell a:first-child { font-weight: 600; }

.foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 24px; margin-top: 56px; padding-block: 12px 32px; border-top: 1px solid var(--line); font-size: 13px; color: var(--muted); }
.foot strong { color: var(--ink); font-weight: 600; }
.foot nav { display: flex; gap: 20px; }

.card { width: min(400px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); padding: 8px 20px 20px; border: 1px solid var(--ink); border-radius: 12px; background: var(--canvas); color: var(--ink); }
.card::backdrop { background: rgb(17 17 17 / 0.5); }
.card header { display: flex; align-items: center; justify-content: space-between; min-height: 48px; }
.card header button { min-height: 40px; padding: 0; border: 0; background: none; color: var(--muted); }
.card canvas { display: block; width: 100%; border: 1px solid var(--line); }
.toast { position: fixed; left: 50%; bottom: 72px; z-index: 30; padding: 10px 16px; border-radius: 8px; background: var(--ink); color: var(--canvas); font-weight: 500; white-space: nowrap; opacity: 0; transform: translate(-50%, 8px); transition: opacity 160ms, transform 160ms; pointer-events: none; }
.toast.on { opacity: 1; transform: translate(-50%, 0); }

@media (max-width: 899px) {
  .grid > .inspector { grid-column: 1 / -1; margin-block: 4px; padding-block: 16px 4px; border-block: 1px solid var(--ink); }
  .side { padding-bottom: 8px; }
  .side.has-pack { position: sticky; bottom: 0; z-index: 10; margin-inline: -20px; padding: 0 20px; border-top: 1px solid var(--ink); background: var(--canvas); }
  .side.has-pack .pack-list { max-height: 45dvh; overflow-y: auto; }
  .pair > * { padding-block: 24px; }
  .pair > * + * { border-top: 1px solid var(--line); }
}
@media (max-width: 519px) {
  .volt { width: 100%; }
}
@media (min-width: 640px) {
  .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .rows tr { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .rows .c-cat { grid-column: span 3; }
  .facts li { grid-template-columns: 112px minmax(0, 1fr) auto; }
  .facts .refs { grid-column: 3; }
}
@media (min-width: 900px) {
  .split { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); }
  .split > :first-child { padding-right: 32px; border-right: 1px solid var(--line); }
  .split > :last-child { padding-left: 32px; }
  .split.pair { grid-template-columns: repeat(2, minmax(0, 1fr)); border-bottom: 1px solid var(--line); }
  .split.pair > * { padding-block: 32px; }
  .side { position: sticky; top: var(--bar); align-self: start; max-height: calc(100dvh - var(--bar)); padding-block: 24px 0; overflow-y: auto; }
  .pack { margin-top: 8px; border-top: 1px solid var(--line); }
  .rows thead { display: table-header-group; }
  .rows tr { display: table-row; }
  .rows th { padding: 8px 16px 8px 0; text-align: left; vertical-align: bottom; font-size: 13px; font-weight: 500; color: var(--muted); }
  .rows th .num { display: block; }
  .rows td { padding: 4px 16px 4px 0; border-top: 1px solid var(--line); }
  .rows td[data-label]::before { content: none; }
  .rows :is(th, td):last-child { padding-right: 0; }
}
@media (min-width: 1100px) {
  .tabs { order: 0; flex: none; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; }
}
`;

function createView() {
  const PLACES = {
    kr: { city: "서울", volt: "220V", side: "ko", locale: "한국" },
    jp: { city: "도쿄", volt: "100V", side: "ja", locale: "일본" },
    us: { city: "뉴욕", volt: "120V", side: "en", locale: "북미" },
  };
  const PINS = {
    kr: '<circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/>',
    jp: '<rect x="7.25" y="8" width="2" height="8" rx=".5"/><rect x="14.75" y="8" width="2" height="8" rx=".5"/>',
    us: '<rect x="7.25" y="6" width="2" height="7" rx=".5"/><rect x="14.75" y="6" width="2" height="7" rx=".5"/><circle cx="12" cy="17" r="1.75"/>',
  };
  const STATUS_LABEL = { blocked: "KR 차단", ok: "설치 가능", web: "웹 전용", unknown: "미확인" };

  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const ext = (href, label, cls = "tap") =>
    `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${label}</a>`;
  const plug = (place, size = 22) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" stroke-width="1.5"/>${PINS[place]}</svg>`;

  const appOf = (cat, place) => cat[PLACES[place].side];
  const weekOf = (cat, place) => cat.weeks[PLACES[place].side];
  const rankingOf = (cat, place) => cat.genrank_category_urls[PLACES[place].side];
  const statusOf = (app) => (app.web_only ? "web" : !app.itunes_found ? "unknown" : app.blocked_in_kr ? "blocked" : "ok");
  const orderCats = (cats, place) => {
    if (place === "kr") return cats;
    const rank = (cat) => {
      const s = statusOf(appOf(cat, place));
      return s === "blocked" ? 0 : s === "ok" ? 1 : 2;
    };
    return [...cats].sort((a, b) => rank(a) - rank(b));
  };

  const tag = (status) => `<span class="tag ${status}">${STATUS_LABEL[status]}</span>`;
  const icon = (app, size = "", alt = "") =>
    app.icon_url
      ? `<img class="icon ${size}" src="${esc(app.icon_url)}" alt="${esc(alt)}" data-name="${esc(app.name)}" loading="lazy" onerror="monogram(this)" />`
      : `<span class="icon ${size}">${esc(app.name.slice(0, 2))}</span>`;

  const headline = (cats, place) => {
    const measured = cats.filter((cat) => {
      const s = statusOf(appOf(cat, place));
      return s !== "unknown" && s !== "web";
    });
    const hasWeb = measured.length < cats.length;
    const blocked = measured.filter((cat) => statusOf(appOf(cat, place)) === "blocked").length;
    const lead = `${PLACES[place].city}에선 ${hasWeb ? "앱 " : ""}${measured.length}개`;
    return blocked
      ? { lead: `${lead} 중 `, count: `${blocked}개`, tail: " 안 꽂힘" }
      : { lead: `${lead} 모두 꽂힘`, count: "", tail: "" };
  };
  const headlineHtml = (cats, place) => {
    const { lead, count, tail } = headline(cats, place);
    return `${lead}<span class="red">${count}</span>${tail}`;
  };

  const tiles = (cats, place) =>
    cats
      .map((cat) => {
        const app = appOf(cat, place);
        const st = place === "kr" ? "ok" : statusOf(app);
        const blocked = st === "blocked";
        const sub = st === "web" ? "웹 전용" : esc(cat.short_ko);
        return `<button type="button" class="tile" data-key="${esc(cat.key)}"><span class="icon-box"${blocked ? ' data-status="blocked"' : ""}>${icon(app)}</span><span class="tile-name">${esc(app.name)}</span><span class="tile-sub ${blocked ? "red" : "muted"}">${sub}</span></button>`;
      })
      .join("");

  const source = (cat, place) =>
    `iOS App Store 기준 · 출처: GenRank.com ${ext(`https://www.genrank.com/${{ kr: "ko-kr", jp: "ja-jp", us: "en-us" }[place]}/categories`, `${PLACES[place].locale} 순위`)} <span class="num">${esc(weekOf(cat, place))}</span>`;

  const alternative = (cat, place) => {
    const app = appOf(cat, place);
    const alt = app.kr_fallback;
    if (statusOf(app) === "web") return `<div class="alt muted">iOS 앱 없이 웹으로 바로 쓸 수 있습니다</div>`;
    if (statusOf(app) === "unknown") return `<div class="alt muted">App Store에서 찾지 못한 앱</div>`;
    if (statusOf(app) === "ok") return "";
    if (!alt) return `<div class="alt">2~5위에도 한국 계정용 앱 없음 <a class="tap" href="/guide/">60초 2계정 방법</a></div>`;
    return `<div class="alt"><span class="muted">한국 계정 대안</span>
      <div class="alt-row">${icon(alt, "m")}<div class="alt-name"><b>${esc(alt.name)}</b><span class="num muted">#${alt.rank} ${esc(weekOf(cat, place))}</span></div>
      <div class="alt-links">${ext(alt.store_url, "App Store")}${ext(alt.genrank_url, "GenRank")}</div></div></div>`;
  };

  const languages = (app) => {
    if (app.web_only) return "웹 서비스";
    if (app.supports_ko) return "한국어 지원";
    if (!app.languages.length) return "확인 필요";
    return `${esc(app.languages.slice(0, 4).join(", "))} (한국어 없음)`;
  };

  const detail = (cat, place) => {
    const app = appOf(cat, place);
    const status = statusOf(app);
    const { city, volt } = PLACES[place];
    const row = (label, side) =>
      `<div><dt>${label} 1위</dt><dd>${ext(appOf(cat, side).genrank_url, esc(appOf(cat, side).name))}${ext(rankingOf(cat, side), "순위표", "tap muted")}<span class="num">${esc(weekOf(cat, side))}</span></dd></div>`;
    return `<div class="adapter" data-status="${status}">${icon(cat.ko, "", cat.ko.name)}<span class="wire"></span><span class="adapter-core">${plug("kr", 20)}<span class="num">220V→${volt}</span>${plug(place, 20)}</span><span class="wire out"></span>${icon(app)}</div>
      <div class="title"><div><h2>${esc(app.name)}</h2><span class="muted">${city} ${esc(cat.short_ko)} 1위</span></div>${tag(status)}</div>
      ${alternative(cat, place)}
      ${app.local_auth ? `<p class="auth">${esc(app.local_auth.type)} 필요 ${ext(app.local_auth.source_url, "공식 안내")}</p>` : ""}
      <dl class="spec">${row("한국", "kr")}${row(city, place)}<div><dt>언어</dt><dd>${languages(app)}</dd></div></dl>`;
  };

  const storeAction = (cat, place, cls = "btn") => {
    const app = appOf(cat, place);
    if (app.blocked_in_kr && app.kr_fallback) return ext(app.kr_fallback.store_url, "대안 App Store", cls);
    if (app.blocked_in_kr) return `<a class="${cls}" href="/guide/">2계정 안내</a>`;
    return app.store_url ? ext(app.store_url, "App Store", cls) : ext(app.genrank_url, "GenRank", cls);
  };

  const inspector = (cat, place, saved) =>
    `${detail(cat, place)}
      <div class="acts"><button type="button" class="btn solid" id="pack-add" aria-pressed="${saved}">${saved ? "담김" : "목록에 담기"}</button>${storeAction(cat, place)}</div>
      <a class="tap more" href="/swap/${esc(cat.key)}/">상세 비교</a>`;

  return { PLACES, esc, ext, plug, appOf, weekOf, rankingOf, statusOf, orderCats, tag, icon, headline, headlineHtml, tiles, source, detail, storeAction, inspector };
}

const view = createView();
const { PLACES, esc, ext, plug, icon, tag, statusOf } = view;

function converterApp(data, view) {
  const PACK_KEY = "dwaejiko_saved_v1";
  const EDITION_KEY = "dwaejiko_last_edition_v1";
  const { PLACES, esc, ext, appOf, weekOf, rankingOf, statusOf } = view;
  const $ = (id) => document.getElementById(id);
  const narrow = matchMedia("(max-width: 899px)");
  const grid = $("grid");
  const inspector = $("inspector");
  const side = $("side");
  const tagline = $("tagline").textContent;

  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  const store = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  };

  let place = data.place;
  let filter = "all";
  let query = "";
  let selected = data.selected;
  let gridHtml = "";
  let packOpen = !narrow.matches;
  const unused = new Set();
  const saved = read(PACK_KEY);
  const pack = new Set((Array.isArray(saved) ? saved : []).filter((key) => find(key)));

  function find(key) {
    return data.categories.find((cat) => cat.key === key);
  }
  const target = () => (place === "kr" ? "jp" : place);
  const myApps = () => data.categories.filter((cat) => !unused.has(cat.key));
  const packed = () => [...pack].map(find);
  const isBlocked = (cat) => statusOf(appOf(cat, target())) === "blocked";
  const FILTERS = {
    all: () => true,
    blocked: isBlocked,
    travel: (cat) => cat.preset === "travel",
    stay: (cat) => cat.preset !== "travel",
  };

  function toast(message) {
    const el = $("toast");
    ($("card").open ? $("card") : document.body).append(el);
    el.textContent = message;
    el.classList.add("on");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("on"), 2200);
  }

  function notice(id, message, action, onAction) {
    const el = $(id);
    el.hidden = !message;
    if (!message) return;
    el.innerHTML = `<span>${esc(message)}</span>${action ? `<button type="button" class="btn small">${action}</button>` : ""}`;
    if (action) el.querySelector("button").onclick = onAction;
  }

  function download(href, filename) {
    Object.assign(document.createElement("a"), { href, download: filename }).click();
  }

  function copy(text, message, fallbackHost) {
    const manual = () => {
      fallbackHost.innerHTML = '<textarea class="copy-area" readonly aria-label="직접 복사할 내용"></textarea>';
      fallbackHost.firstChild.value = text;
      fallbackHost.firstChild.select();
      toast("선택된 내용을 직접 복사해 주세요");
    };
    if (!navigator.clipboard) return manual();
    navigator.clipboard.writeText(text).then(() => {
      fallbackHost.textContent = "";
      toast(message);
    }, manual);
  }

  function checkEdition() {
    const edition = `${data.editions.ko}|${data.editions.ja}`;
    let previous = null;
    try {
      previous = localStorage.getItem(EDITION_KEY);
      localStorage.setItem(EDITION_KEY, edition);
    } catch {}
    if (previous && previous !== edition) {
      notice("edition-notice", `새 GenRank 순위가 반영됐습니다 (${data.editions.ko})`, "확인", () => notice("edition-notice"));
    }
  }

  async function checkFreshness() {
    if (location.protocol === "file:") return;
    const slow = setTimeout(() => notice("network-notice", `연결이 느려 ${data.editions.ko} 순위를 먼저 표시합니다`), 3000);
    try {
      const response = await fetch("/data/dataset.json", { cache: "no-cache", signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const fresh = await response.json();
      notice("network-notice");
      if (fresh.synced_at !== data.synced_at && fresh.categories?.length) {
        Object.assign(data, fresh);
        for (const key of pack) if (!find(key)) pack.delete(key);
        checkEdition();
        render();
      }
    } catch {
      notice("network-notice", `최신 순위를 확인하지 못해 ${data.editions.ko} 순위를 표시합니다`, "다시 시도", () => {
        notice("network-notice");
        checkFreshness();
      });
    } finally {
      clearTimeout(slow);
    }
  }

  function placeInspector(visible) {
    inspector.hidden = narrow.matches && (place === "kr" || !visible.length);
    if (!narrow.matches || inspector.hidden) return side.prepend(inspector);
    const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const row = Math.floor(visible.findIndex((cat) => cat.key === selected) / columns);
    grid.insertBefore(inspector, grid.querySelectorAll(".tile")[(row + 1) * columns] ?? null);
  }

  function visibleCats() {
    const pool = view.orderCats(place === "kr" ? data.categories : myApps(), place);
    const needle = query.trim().toLowerCase();
    return pool.filter(
      (cat) =>
        FILTERS[filter](cat) &&
        [cat.short_ko, cat.name_ko, cat.ko.name, cat.ja.name, cat.en.name].join(" ").toLowerCase().includes(needle)
    );
  }

  function render() {
    const pool = place === "kr" ? data.categories : myApps();
    const visible = visibleCats();
    if (visible.length && !visible.some((cat) => cat.key === selected)) selected = visible[0].key;
    if (!find(selected)) selected = data.categories[0].key;

    $("volt").style.setProperty("--at", Object.keys(PLACES).indexOf(place));
    document.querySelectorAll("[data-place]").forEach((el) => el.setAttribute("aria-pressed", el.dataset.place === place));
    document.querySelectorAll("[data-filter]").forEach((el) => {
      el.setAttribute("aria-pressed", el.dataset.filter === filter);
      const count = el.querySelector("span");
      if (count) count.textContent = pool.filter(FILTERS[el.dataset.filter]).length;
    });
    $("headline").innerHTML = place === "kr" ? `서울에서 쓰는 앱 ${myApps().length}개` : view.headlineHtml(myApps(), place);
    $("tagline").textContent = place === "kr" ? "안 쓰는 앱은 눌러서 빼기" : tagline;
    $("source").innerHTML = view.source(data.categories[0], place);

    const html = visible.length
      ? view.tiles(visible, place)
      : '<div class="empty"><span>맞는 앱이 없습니다</span><button type="button" class="btn small" id="reset">초기화</button></div>';
    if (html !== gridHtml) {
      grid.innerHTML = html;
      gridHtml = html;
    }
    grid.querySelectorAll(".tile").forEach((tile) => {
      const { key } = tile.dataset;
      if (place !== "kr" && key === selected) tile.setAttribute("aria-current", "true");
      else tile.removeAttribute("aria-current");
      if (place === "kr") tile.setAttribute("aria-pressed", !unused.has(key));
    });
    placeInspector(visible);
    renderInspector();
    renderPack();
  }

  function renderInspector() {
    const hadFocus = document.activeElement?.id === "pack-add";
    inspector.innerHTML = view.inspector(find(selected), target(), pack.has(selected));
    if (hadFocus) $("pack-add").focus({ preventScroll: true });
  }

  function packGroups() {
    const cats = packed();
    const withStatus = (status) => cats.filter((cat) => statusOf(appOf(cat, target())) === status);
    return [
      ["해외 계정", withStatus("blocked")],
      ["한국 계정", withStatus("ok")],
      ["웹 전용", withStatus("web")],
      ["App Store 미확인", withStatus("unknown")],
    ].filter(([, members]) => members.length);
  }

  function renderPack() {
    const open = pack.size > 0 && packOpen;
    side.classList.toggle("has-pack", pack.size > 0);
    $("pack-count").textContent = pack.size;
    $("pack-toggle").disabled = !pack.size;
    $("pack-toggle").setAttribute("aria-expanded", open);
    $("pack-chevron").toggleAttribute("hidden", !pack.size);
    $("pack-acts").hidden = !pack.size;
    $("pack-list").hidden = !open;
    if (!pack.size) $("pack-copy").textContent = "";
    $("pack-list").innerHTML =
      packGroups()
        .map(
          ([label, members]) =>
            `<h3>${label} ${members.length}</h3><ul>${members
              .map(
                (cat) =>
                  `<li>${ext(appOf(cat, target()).genrank_url, esc(appOf(cat, target()).name))}${ext(rankingOf(cat, target()), esc(cat.short_ko), "tap muted")}<button type="button" data-remove="${esc(cat.key)}" aria-label="${esc(appOf(cat, target()).name)} 빼기">빼기</button></li>`
              )
              .join("")}</ul>`
        )
        .join("") + (pack.size ? `<p class="source" style="padding:8px 0 0">출처: GenRank.com <span class="num">${esc(weekOf(packed()[0], target()))}</span></p>` : "");
  }

  function togglePack(key) {
    if (!pack.delete(key)) pack.add(key);
    store(PACK_KEY, [...pack]);
    renderInspector();
    renderPack();
  }

  const packLines = () =>
    packGroups().flatMap(([label, members]) => members.map((cat) => `[${label}] ${cat.ko.name} -> ${appOf(cat, target()).name}`));

  function downloadCalendar() {
    const text = (value) => value.replace(/[\\;,]/g, "\\$&").replaceAll("\n", "\\n");
    const day = (offset) => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("");
    };
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Dwaejiko//KO",
      "BEGIN:VEVENT",
      `UID:${Date.now()}@dwaejiko`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
      `DTSTART;VALUE=DATE:${day(1)}`,
      `DTEND;VALUE=DATE:${day(2)}`,
      `SUMMARY:${text(`${PLACES[target()].city} 출국 전 앱 ${pack.size}개 설치`)}`,
      `DESCRIPTION:${text([...packLines(), `출처: GenRank.com (${location.origin}/guide/)`].join("\n"))}`,
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n");
    const href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    download(href, `dwaejiko-${target()}.ics`);
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    toast("내일 일정으로 저장했습니다");
  }

  function drawCard() {
    const ctx = $("card-canvas").getContext("2d");
    const [ink, muted, line, red] = ["#111111", "#666662", "#E6E6E4", "#D92D20"];
    const sans = '-apple-system, "Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    const write = (value, x, y, { size, weight = 400, color = ink, family = sans, align = "left", max = 600 }) => {
      ctx.font = `${weight} ${size}px ${family}`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      let fitted = value;
      while (ctx.measureText(fitted).width > max) fitted = `${fitted.replace(/…$/, "").slice(0, -1)}…`;
      ctx.fillText(fitted, x, y);
      return ctx.measureText(fitted).width;
    };
    const rule = (y, color = line) => {
      ctx.fillStyle = color;
      ctx.fillRect(60, y, 600, 2);
    };
    const dot = (x, y, radius) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    };
    const { city, volt } = PLACES[target()];
    const blocked = myApps().filter(isBlocked);
    const { lead, count, tail } = view.headline(myApps(), target());

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 720, 900);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    dot(80, 80, 19);
    ctx.stroke();
    ctx.fillStyle = ink;
    for (const x of [73, 87]) {
      dot(x, 80, 3.6);
      ctx.fill();
    }
    write("돼지코", 112, 90, { size: 28, weight: 700 });
    write(`220V→${volt}`, 660, 88, { size: 22, family: "ui-monospace, Menlo, monospace", align: "right" });
    rule(128, ink);

    let hSize = 46;
    ctx.font = `700 ${hSize}px ${sans}`;
    while (hSize > 32 && ctx.measureText(lead + count + tail).width > 600) {
      hSize -= 2;
      ctx.font = `700 ${hSize}px ${sans}`;
    }
    let x = 60;
    x += write(lead, x, 218, { size: hSize, weight: 700 });
    x += write(count, x, 218, { size: hSize, weight: 700, color: red });
    write(tail, x, 218, { size: hSize, weight: 700 });

    write("한국", 60, 288, { size: 20, color: muted });
    write(`${city} 1위`, 340, 288, { size: 20, color: muted });
    blocked.slice(0, 8).forEach((cat, index) => {
      const y = 308 + index * 58;
      rule(y);
      write(cat.ko.name, 60, y + 38, { size: 24, color: muted, max: 260 });
      write(appOf(cat, target()).name, 340, y + 38, { size: 24, weight: 700, max: 320 });
    });
    if (blocked.length > 8) write(`외 ${blocked.length - 8}개`, 60, 808, { size: 20, color: muted });
    rule(824, ink);
    write("출처: GenRank.com", 60, 860, { size: 20, weight: 600 });
    write(weekOf(data.categories[0], target()), 660, 860, { size: 20, color: muted, family: "ui-monospace, Menlo, monospace", align: "right" });
  }

  document.addEventListener("click", (event) => {
    const el = event.target.closest("button");
    if (!el) return;
    if (el.dataset.place) {
      place = el.dataset.place;
      if (place !== "kr") {
        const ordered = view.orderCats(myApps(), place);
        selected = (ordered.find(isBlocked) ?? ordered[0]).key;
      }
      render();
    } else if (el.dataset.filter) {
      filter = el.dataset.filter;
      render();
    } else if (el.classList.contains("tile")) {
      const { key } = el.dataset;
      if (place === "kr") {
        if (!unused.delete(key) && myApps().length > 1) unused.add(key);
      }
      selected = key;
      const top = el.getBoundingClientRect().top;
      render();
      if (narrow.matches) scrollBy(0, el.getBoundingClientRect().top - top);
    } else if (el.dataset.remove) {
      togglePack(el.dataset.remove);
    }
  });
  const on = (id, handler) => ($(id).onclick = handler);
  grid.addEventListener("click", (event) => {
    if (event.target.id !== "reset") return;
    query = $("search").value = "";
    filter = "all";
    render();
    $("search").focus();
  });
  inspector.addEventListener("click", (event) => {
    if (event.target.id === "pack-add") togglePack(selected);
  });
  $("search").oninput = (event) => {
    query = event.target.value;
    render();
  };
  on("pack-toggle", () => {
    packOpen = !packOpen;
    renderPack();
  });
  on("pack-copy-button", () => copy([...packLines(), `출처: GenRank.com (${location.href})`].join("\n"), `${pack.size}개를 복사했습니다`, $("pack-copy")));
  on("pack-ics", downloadCalendar);
  on("card-open", () => {
    drawCard();
    $("card").showModal();
  });
  on("card-close", () => $("card").close());
  $("card").onclick = (event) => {
    if (event.target === $("card")) $("card").close();
  };
  on("card-save", () => {
    download($("card-canvas").toDataURL("image/png"), `dwaejiko-${target()}.png`);
    toast("PNG로 저장했습니다");
  });
  on("card-copy-button", () => {
    const { lead, count, tail } = view.headline(myApps(), target());
    copy(`${lead}${count}${tail}. 출처: GenRank.com ${location.href}`, "결과를 복사했습니다", $("card-copy"));
  });
  addEventListener("resize", () => placeInspector(visibleCats()));

  checkEdition();
  render();
  checkFreshness();
}

const embedJson = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");

function layout({ title, description, canonicalPath, ogImage, activeNav, jsonLd, main, script = "" }) {
  const canonical = esc(`${SITE_URL}${canonicalPath}`);
  const image = esc(`${SITE_URL}/og/${ogImage}`);
  const navLink = (id, href, label) => `<a href="${href}"${activeNav === id ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${canonical}" />
  <link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#111"/><g fill="#fff"><circle cx="8" cy="12" r="2.2"/><circle cx="16" cy="12" r="2.2"/></g></svg>')}" />
  <link rel="preconnect" href="https://is1-ssl.mzstatic.com" />
  <meta name="theme-color" content="#FFFFFF" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="돼지코" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${image}" />
  <style>${INLINE_CSS}</style>
  <script>
    function monogram(img) {
      const mark = document.createElement("span");
      mark.className = img.className;
      mark.textContent = img.dataset.name.slice(0, 2);
      img.replaceWith(mark);
    }
  </script>
  <script type="application/ld+json">${embedJson(jsonLd)}</script>
</head>
<body>
  <header class="bar">
    <div class="wrap">
      <a href="/" class="brand">${plug("kr")}돼지코</a>
      <nav class="nav" aria-label="주요 메뉴">${navLink("home", "/", "변환")}${navLink("data", "/data/", "비교표")}${navLink("guide", "/guide/", "2계정")}</nav>
    </div>
  </header>
  <main class="wrap">${main}</main>
  <footer class="wrap"><div class="foot">
    <span><strong>출처: GenRank.com</strong>, Apple App Store (iOS)</span>
    <nav aria-label="출처">${ext("https://www.genrank.com/ko-kr", "한국")}${ext("https://www.genrank.com/ja-jp", "일본")}${ext("https://www.genrank.com/en-us", "북미")}${ext(REPO_URL, "GitHub")}</nav>
  </div></footer>
  ${script}
</body>
</html>`;
}

function factsList({ stats, editions }) {
  const LOCALES = { ko: ["ko-kr", "한국 순위"], ja: ["ja-jp", "일본 순위"], en: ["en-us", "북미 순위"] };
  const row = (number, sentence, ...sides) =>
    `<li><strong class="num">${number}%</strong><p>${sentence}</p><span class="refs">${sides
      .map((side) => `<span class="ref">${ext(`https://www.genrank.com/${LOCALES[side][0]}/categories`, LOCALES[side][1])}<span class="num">${esc(editions[side])}</span></span>`)
      .join("")}</span></li>`;
  const mismatch = Math.round((stats.broad_ko_vs_ja_diff / stats.broad_shared_categories) * 1000) / 10;
  return `<ul class="facts">
    ${row(mismatch, `공통 카테고리 ${stats.broad_shared_categories}개 중 ${stats.broad_ko_vs_ja_diff}개는 한국과 일본의 1위가 다름`, "ko", "ja")}
    ${row(stats.jp_blocked_pct, `일본 1위 앱 ${stats.jp_measured}개 중 ${stats.jp_blocked_in_kr}개는 한국 앱스토어에 없음`, "ja")}
    ${row(stats.us_blocked_pct, `미국 1위 앱 ${stats.us_measured}개 중 ${stats.us_blocked_in_kr}개는 한국 앱스토어에 없음`, "en")}
  </ul>`;
}

function categoryTable(cats, editions) {
  const columns = [
    ["서울 1위", editions.ko],
    ["도쿄 1위", editions.ja],
    ["도쿄 대안", editions.ja],
    ["뉴욕 1위", editions.en],
  ];
  const label = (index) => `data-label="${columns[index].join(" ")}"`;
  const app = (item) => ext(item.genrank_url, `${icon(item, "s")}${esc(item.name)}`, "");
  const flag = (item) => (statusOf(item) === "ok" ? "" : tag(statusOf(item)));
  const alternative = ({ blocked_in_kr: blocked, kr_fallback: alt }) => {
    if (!blocked) return `<span class="muted">그대로 설치</span>`;
    return alt ? `${app(alt)}<span class="num muted">#${alt.rank}</span>` : `<a href="/guide/">2계정 필요</a>`;
  };
  const rows = cats.map(
    (cat) => `<tr role="row">
      <td role="cell" class="c-cat"><a class="tap" href="/swap/${esc(cat.key)}/">${esc(cat.short_ko)}</a></td>
      <td role="cell" ${label(0)}><div class="cell">${app(cat.ko)}</div></td>
      <td role="cell" ${label(1)}><div class="cell">${app(cat.ja)}${flag(cat.ja)}</div></td>
      <td role="cell" ${label(2)}><div class="cell">${alternative(cat.ja)}</div></td>
      <td role="cell" ${label(3)}><div class="cell">${app(cat.en)}${flag(cat.en)}</div></td>
      <td role="cell" class="c-rank"><span>${[["ko", "한"], ["ja", "일"], ["en", "미"]].map(([side, name]) => `<a class="tap" href="${esc(cat.genrank_category_urls[side])}" target="_blank" rel="noopener" aria-label="GenRank ${esc(cat.short_ko)} 순위표 (${name})">${name}</a>`).join("")}</span></td>
    </tr>`
  );
  return `<table class="rows" role="table">
    <thead><tr role="row"><th scope="col">카테고리</th>${columns.map(([name, week]) => `<th scope="col">${name}<span class="num">${esc(week)}</span></th>`).join("")}<th scope="col">GenRank 순위표</th></tr></thead>
    <tbody role="rowgroup">${rows.join("")}</tbody>
  </table>`;
}

function buildConverterPage(data, place, { canonicalPath, title, ogImage }) {
  const { stats, editions } = data;
  const cats = view.orderCats(data.categories, place);
  const selected = cats.find((cat) => statusOf(view.appOf(cat, place)) === "blocked") ?? cats[0];
  const placeButton = (id) =>
    `<button type="button" data-place="${id}" aria-pressed="${id === place}">${plug(id)}<span><b>${PLACES[id].city}</b><span class="num">${PLACES[id].volt}</span></span></button>`;
  const filterButton = (id, label, count) =>
    `<button type="button" data-filter="${id}" aria-pressed="${id === "all"}">${label}${count === undefined ? "" : ` <span>${count}</span>`}</button>`;

  const main = `
    <section class="head">
      <div>
        <h1 id="headline">${view.headlineHtml(cats, place)}</h1>
        <p id="tagline">출국 전날, 한국 앱을 현지 앱으로 바꿔 보고 대안을 찾습니다.</p>
      </div>
      <div class="volt" id="volt" role="group" aria-label="도시와 전압" style="--at:${Object.keys(PLACES).indexOf(place)}">${Object.keys(PLACES).map(placeButton).join("")}</div>
    </section>
    <div id="network-notice" class="notice" role="status" hidden></div>
    <div id="edition-notice" class="notice" role="status" hidden></div>

    <div class="split">
      <section aria-label="앱 선택">
        <div class="tools">
          <input id="search" class="search" type="search" placeholder="앱·카테고리 검색" aria-label="앱·카테고리 검색" autocomplete="off" />
          <div class="tabs" role="group" aria-label="앱 필터">
            ${filterButton("all", "전체", cats.length)}
            ${filterButton("blocked", "차단", cats.filter((cat) => statusOf(view.appOf(cat, place)) === "blocked").length)}
            ${filterButton("travel", "여행")}
            ${filterButton("stay", "체류")}
          </div>
          <button type="button" class="btn small" id="card-open">카드 저장</button>
        </div>
        <div class="grid" id="grid">${view.tiles(cats, place)}</div>
        <p class="source" id="source">${view.source(cats[0], place)}</p>
      </section>

      <aside class="side" id="side" aria-label="변환 결과">
        <section class="inspector" id="inspector">${view.inspector(selected, place, false)}</section>
        <section class="pack" aria-label="출국 목록">
          <div class="pack-bar">
            <button type="button" class="pack-toggle" id="pack-toggle" aria-expanded="false" aria-controls="pack-list" disabled><span>출국 목록 <span id="pack-count">0</span>개</span><svg id="pack-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" hidden><path d="M2 4l4 4 4-4"/></svg></button>
            <div class="pack-acts" id="pack-acts" hidden><button type="button" class="btn small" id="pack-copy-button">복사</button><button type="button" class="btn small" id="pack-ics">.ics 알림</button></div>
          </div>
          <div id="pack-copy"></div>
          <div class="pack-list" id="pack-list" hidden></div>
        </section>
      </aside>
    </div>

    <section class="block" style="padding-top:0"><div style="border-top:1px solid var(--line);padding-top:32px">
      <div class="block-head"><h2>요약</h2></div>
      ${factsList(data)}
    </div></section>
    <section class="block">
      <div class="block-head"><h2>카테고리</h2><a class="tap" href="/data/">전체 ${cats.length}개 보기</a></div>
      ${categoryTable(data.categories.slice(0, 12), editions)}
    </section>

    <dialog class="card" id="card" aria-labelledby="card-title">
      <header><h2 id="card-title">변환 카드</h2><button type="button" id="card-close">닫기</button></header>
      <canvas id="card-canvas" width="720" height="900" role="img" aria-label="내 앱 변환 결과 카드"></canvas>
      <div class="acts"><button type="button" class="btn solid" id="card-save">PNG 저장</button><button type="button" class="btn" id="card-copy-button">결과 복사</button></div>
      <div id="card-copy"></div>
    </dialog>
    <div id="toast" class="toast" role="status" aria-live="polite"></div>`;

  return layout({
    title,
    description: `GenRank 한·일·미 3국 AI 1위 소비자 앱 ${stats.tracked_categories}개를 한국 앱스토어 실측과 대조합니다. 일본 1위 ${stats.jp_blocked_pct}%가 한국 앱스토어에 없습니다.`,
    canonicalPath,
    ogImage,
    activeNav: "home",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "돼지코",
      url: `${SITE_URL}${canonicalPath}`,
      applicationCategory: "TravelApplication",
      operatingSystem: "Web",
      inLanguage: "ko",
      description: "한국 소비자 앱을 도쿄(100V)·뉴욕(120V) GenRank AI 1위 앱으로 변환하고 한국 앱스토어 차단 여부와 한국 계정 대안 앱을 확인하는 도구.",
    },
    main,
    script: `<script>(${converterApp})(${embedJson({ ...data, place, selected: selected.key })}, (${createView})());</script>`,
  });
}

function buildSwapPage(cat) {
  const { ja, en } = cat;
  const renderTop5 = (place) => {
    const app = view.appOf(cat, place);
    const items = app.top5 || [];
    if (!items.length) return "";
    const rows = items
      .map((row) => {
        const st = row.web_only ? "web" : !row.itunes_found ? null : row.blocked_in_kr ? "blocked" : "ok";
        const badge = st ? tag(st) : `<span class="muted">GenRank</span>`;
        return `<li><span class="rank num">#${row.rank}</span><span class="name">${ext(row.genrank_url, esc(row.name), "")}</span>${badge}</li>`;
      })
      .join("");
    return `<div class="top5"><h3>${PLACES[place].city} 1~5위 (${esc(view.weekOf(cat, place))})</h3><ol>${rows}</ol></div>`;
  };
  const column = (place) => {
    const app = view.appOf(cat, place);
    const guide = app.kr_fallback ? `<a class="btn" href="/guide/">2계정 안내</a>` : "";
    const primaryCls = app.web_only ? "btn" : "btn solid";
    return `<section aria-label="${PLACES[place].city}">${view.detail(cat, place)}<div class="acts">${view.storeAction(cat, place, primaryCls)}${guide}</div>${renderTop5(place)}</section>`;
  };
  return layout({
    title: `${cat.ko.name} → ${ja.name} · ${en.name} | 돼지코`,
    description: `${cat.name_ko} 카테고리 한국 1위 ${cat.ko.name}의 도쿄 1위(${ja.name})·뉴욕 1위(${en.name}) 변환 및 한국 앱스토어 차단 실측 결과.`,
    canonicalPath: `/swap/${cat.key}/`,
    ogImage: `swap-${cat.key}.png`,
    activeNav: "home",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: `${cat.ko.name} → ${ja.name} · ${en.name}`,
      url: `${SITE_URL}/swap/${cat.key}/`,
      inLanguage: "ko",
    },
    main: `<div class="head"><h1>${esc(cat.short_ko)} 1위, 도쿄는 ${esc(ja.name)} 뉴욕은 ${esc(en.name)}</h1></div>
      <div class="split pair">${column("jp")}${column("us")}</div>`,
  });
}

function buildDataPage(data) {
  const count = data.categories.length;
  return layout({
    title: `한·일·미 ${count}개 앱 비교표 | 돼지코`,
    description: `GenRank 3개국 AI 1위 앱 ${count}개와 한국 앱스토어 설치 가능 여부 비교표.`,
    canonicalPath: "/data/",
    ogImage: "data.png",
    activeNav: "data",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: `돼지코 한·일·미 ${count}개 앱 비교표`,
      description: `GenRank 한국·일본·북미 AI 1위 앱 ${count}개 카테고리와 한국 앱스토어 설치 가능 여부.`,
      url: `${SITE_URL}/data/`,
      inLanguage: "ko",
      creator: { "@type": "Person", name: "Mino" },
    },
    main: `<div class="head"><h1>한·일·미 1위 앱 ${count}개 비교표</h1></div>
      ${factsList(data)}
      <section class="block">${categoryTable(data.categories, data.editions)}</section>`,
  });
}

function buildGuidePage(data) {
  const steps = [
    ["보조 Apple 계정 만들기", `${ext("https://account.apple.com", "account.apple.com", "")}에서 국가는 일본이나 미국, 결제 수단은 없음으로 둡니다.`],
    ["미디어 및 구입 항목만 로그아웃", "설정에서 내 이름, 미디어 및 구입 항목, 로그아웃 순서로 누릅니다. 사진과 iCloud 백업은 그대로입니다."],
    ["앱을 받고 한국 계정으로 복귀", "보조 계정으로 App Store에 로그인해 앱을 받은 뒤 원래 계정으로 돌아옵니다. 받은 앱은 계속 실행됩니다."],
  ];
  const needsLocalId = data.categories
    .filter((cat) => cat.ja.local_auth)
    .map(
      (cat) => `<li><div class="cell">${ext(cat.ja.genrank_url, `${icon(cat.ja, "s")}${esc(cat.ja.name)}`, "")}${ext(cat.genrank_category_urls.ja, esc(cat.short_ko), "muted")}<span class="num muted">${esc(cat.weeks.ja)}</span></div>${ext(cat.ja.local_auth.source_url, "공식 안내")}<p>${esc(cat.ja.local_auth.type)}</p></li>`
    );
  return layout({
    title: "구독 안 날리고 일본·미국 앱 받는 법 | 돼지코",
    description: "아이폰 기존 구독과 iCloud 데이터를 유지한 채 미디어 및 구입 항목만 전환해 일본·미국 앱스토어 앱을 설치하는 60초 가이드.",
    canonicalPath: "/guide/",
    ogImage: "guide.png",
    activeNav: "guide",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: "기존 구독 안 날리고 일본·미국 앱스토어 앱 받는 법",
      step: steps.map(([name]) => ({ "@type": "HowToStep", name })),
    },
    main: `<div style="max-width:720px">
      <div class="head"><div><h1>구독은 그대로, 일본·미국 앱만 받기</h1><p class="muted" style="margin-top:8px">iPhone(iOS) 기준입니다. Android는 Google Play 결제 프로필 국가 제한으로 방식이 다릅니다.</p></div></div>
      <ol class="steps">${steps.map(([name, body], index) => `<li><span class="num">${index + 1}</span><div><h2>${name}</h2><p>${body}</p></div></li>`).join("")}</ol>
      <section class="block">
        <div class="block-head"><h2>설치해도 현지 인증이 필요한 앱</h2></div>
        <p class="muted" style="padding-bottom:12px">데이터 전용 eSIM으로는 인증 문자를 받을 수 없습니다.</p>
        <ul class="needs">${needsLocalId.join("")}</ul>
      </section>
    </div>`,
  });
}

function writeOut(relPath, content) {
  const full = path.join(DIST_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf-8");
}

function main() {
  if (!fs.existsSync(DATA_PATH)) {
    console.error("Missing data/dwaejiko_dataset.json. Run sync_genrank.py and sync_itunes.py first.");
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(DATA_PATH, "utf-8"));
  const priority = (cat) => (PRIORITY_KEYS.includes(cat.key) ? PRIORITY_KEYS.indexOf(cat.key) : PRIORITY_KEYS.length);
  data.categories.sort((a, b) => priority(a) - priority(b));

  const pages = {
    "/": buildConverterPage(data, "jp", { canonicalPath: "/", title: "돼지코 — 도쿄·뉴욕에서 안 꽂히는 내 한국 앱 변환기", ogImage: "home.png" }),
    "/jp/": buildConverterPage(data, "jp", { canonicalPath: "/jp/", title: "돼지코 — 도쿄 100V 앱 변환기", ogImage: "jp.png" }),
    "/us/": buildConverterPage(data, "us", { canonicalPath: "/us/", title: "돼지코 — 뉴욕 120V 앱 변환기", ogImage: "us.png" }),
    "/data/": buildDataPage(data),
    "/guide/": buildGuidePage(data),
    ...Object.fromEntries(data.categories.map((cat) => [`/swap/${cat.key}/`, buildSwapPage(cat)])),
  };

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  for (const [url, html] of Object.entries(pages)) writeOut(`${url}index.html`, html);
  writeOut("data/dataset.json", JSON.stringify(data, null, 2));
  writeOut("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  writeOut(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(pages)
      .map((url) => `  <url><loc>${SITE_URL}${url}</loc><lastmod>${data.editions.ko}</lastmod></url>`)
      .join("\n")}\n</urlset>\n`
  );
  console.log(`Built ${Object.keys(pages).length} static HTML pages into dist/!`);
}

main();
