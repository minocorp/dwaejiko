#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_PATH = path.join(ROOT, "data", "dwaejiko_dataset.json");
const OG_DIR = path.join(ROOT, "dist", "og");
const FONT_DIR = path.join(ROOT, "assets", "fonts");

const INK = "#111111";
const MUTED = "#666662";
const LINE = "#E6E6E4";
const RED = "#D92D20";
const GREEN = "#067647";
const LEFT = 72;
const RIGHT = 1128;

const FONT_FILES = ["Pretendard-Bold.otf", "Pretendard-Regular.otf"].map((file) => path.join(FONT_DIR, file));

const rasterize = (svg) =>
  new Resvg(svg, {
    font: {
      fontFiles: FONT_FILES,
      loadSystemFonts: /[\u3040-\u30ff\u4e00-\u9fff\uff00-\uffef]/.test(svg),
      defaultFontFamily: "Pretendard",
    },
  });

const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

const text = (value, x, y, { size, weight = 700, fill = INK, anchor = "start" }) =>
  `<text x="${x}" y="${y}" font-family="Pretendard" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(value)}</text>`;

const unitWidths = new Map();
function widthOf(value, size) {
  if (!unitWidths.has(value)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="200">${text(value, 0, 120, { size: 100 })}</svg>`;
    unitWidths.set(value, (rasterize(svg).getBBox()?.width ?? 0) / 100);
  }
  return unitWidths.get(value) * size;
}

function fit(value, size, min, maxWidth) {
  const fitted = Math.max(min, Math.floor(Math.min(size, (size * maxWidth) / widthOf(value, size))));
  let line = value;
  while (widthOf(line, fitted) > maxWidth) line = `${line.replace(/…$/, "").slice(0, -1)}…`;
  return { line, size: fitted };
}

const PINS = {
  "220V": '<circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/>',
  "100V": '<rect x="7.25" y="8" width="2" height="8" rx=".5"/><rect x="14.75" y="8" width="2" height="8" rx=".5"/>',
  "120V": '<rect x="7.25" y="6" width="2" height="7" rx=".5"/><rect x="14.75" y="6" width="2" height="7" rx=".5"/><circle cx="12" cy="17" r="1.75"/>',
};
const plug = (volt, x, y, size, stroke = 1.2) =>
  `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${INK}"><circle cx="12" cy="12" r="11" fill="none" stroke="${INK}" stroke-width="${stroke}"/>${PINS[volt]}</svg>`;

function tag(label, installable) {
  const color = installable ? GREEN : RED;
  const width = Math.ceil(widthOf(label, 26)) + 68;
  return `<rect x="${LEFT}" y="406" width="${width}" height="56" rx="10" fill="${installable ? "#ECFDF3" : "#FEF3F2"}"/>
  <circle cx="${LEFT + 26}" cy="434" r="7" fill="${color}"/>
  ${text(label, LEFT + 46, 443, { size: 26 })}`;
}

function adapter(volt, blocked) {
  const wire = blocked ? `stroke="${RED}" stroke-dasharray="9 8"` : `stroke="${INK}"`;
  return `${plug("220V", 812, 60, 64)}
  <line x1="888" y1="92" x2="1052" y2="92" stroke-width="3" ${wire}/>
  ${plug(volt, 1064, 60, 64)}`;
}

function frame({ volt, headline, accent, note, label, installable, blocked, week }) {
  const first = fit(headline, 68, 48, RIGHT - LEFT);
  const second = fit(accent, 68, 48, RIGHT - LEFT);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#FFFFFF"/>
  ${plug("220V", LEFT, 70, 44, 1.6)}
  ${text("돼지코", LEFT + 58, 104, { size: 34 })}
  ${adapter(volt, blocked)}
  <rect x="${LEFT}" y="152" width="${RIGHT - LEFT}" height="2" fill="${INK}"/>
  ${text(first.line, LEFT, 256, { size: first.size })}
  ${text(second.line, LEFT, 342, { size: second.size, fill: blocked ? RED : INK })}
  ${tag(label, installable)}
  ${text(note, LEFT, 510, { size: 26, weight: 400, fill: MUTED })}
  <rect x="${LEFT}" y="542" width="${RIGHT - LEFT}" height="1.5" fill="${LINE}"/>
  ${text("출처: GenRank.com", LEFT, 586, { size: 24 })}
  ${text(week, RIGHT, 586, { size: 24, weight: 400, fill: MUTED, anchor: "end" })}
</svg>`;
}

function staticPages({ stats, editions }) {
  const jpCount = `도쿄에선 ${stats.jp_measured}개 중 ${stats.jp_blocked_in_kr}개 안 꽂힘`;
  return {
    home: {
      volt: "100V",
      headline: "출국 전, 내 한국 앱",
      accent: jpCount,
      label: `한국 계정 대안 ${stats.jp_blocked_with_kr_fallback}개`,
      installable: true,
      note: "한국 앱을 현지 1위 앱으로 바꿔 보고 대안 찾기",
      blocked: true,
      week: editions.ko,
    },
    jp: {
      volt: "100V",
      headline: "도쿄 AI 1위 앱",
      accent: `${stats.jp_measured}개 중 ${stats.jp_blocked_in_kr}개 안 꽂힘`,
      label: `KR 차단 ${stats.jp_blocked_pct}%`,
      note: `한국 계정 대안 ${stats.jp_blocked_with_kr_fallback}개`,
      blocked: true,
      week: editions.ja,
    },
    us: {
      volt: "120V",
      headline: "뉴욕 AI 1위 앱",
      accent: `${stats.us_measured}개 중 ${stats.us_blocked_in_kr}개 안 꽂힘`,
      label: `KR 차단 ${stats.us_blocked_pct}%`,
      note: `한국어 없는 앱 ${stats.us_no_ko_lang}개`,
      blocked: true,
      week: editions.en,
    },
    data: {
      volt: "100V",
      headline: `한·일·미 1위 앱 ${stats.tracked_categories}개`,
      accent: "한국 앱스토어 비교표",
      label: `도쿄 ${stats.jp_blocked_in_kr}개, 뉴욕 ${stats.us_blocked_in_kr}개 KR 차단`,
      note: `공통 카테고리 ${stats.broad_shared_categories}개 중 ${stats.broad_ko_vs_ja_diff}개는 한·일 1위가 다름`,
      blocked: true,
      week: editions.ko,
    },
    guide: {
      volt: "100V",
      headline: "구독은 그대로",
      accent: "일본·미국 앱만 받기",
      label: "60초 2계정 방법",
      installable: true,
      note: "iCloud는 두고 미디어 및 구입 항목만 전환",
      blocked: false,
      week: editions.ko,
    },
  };
}

function swapPage(cat) {
  const { ja, en } = cat;
  const label = !ja.blocked_in_kr
    ? "한국 계정으로 설치 가능"
    : ja.kr_fallback
      ? `한국 계정 대안 #${ja.kr_fallback.rank} ${ja.kr_fallback.name}`
      : "해외 계정 필요";
  return {
    volt: "100V",
    headline: `${cat.ko.name} → ${ja.name}`,
    accent: ja.blocked_in_kr ? "한국 앱스토어에 없음" : "그대로 꽂힘",
    label,
    installable: !ja.blocked_in_kr || Boolean(ja.kr_fallback),
    note: `${cat.short_ko} 1위, 뉴욕은 ${en.name}`,
    blocked: ja.blocked_in_kr,
    week: cat.weeks.ja,
  };
}

function main() {
  if (!fs.existsSync(DATA_PATH)) {
    console.error("Missing data/dwaejiko_dataset.json");
    process.exit(1);
  }
  const data = JSON.parse(fs.readFileSync(DATA_PATH, "utf-8"));
  const images = {
    ...staticPages(data),
    ...Object.fromEntries(data.categories.map((cat) => [`swap-${cat.key}`, swapPage(cat)])),
  };
  fs.mkdirSync(OG_DIR, { recursive: true });
  for (const [name, page] of Object.entries(images)) {
    fs.writeFileSync(path.join(OG_DIR, `${name}.png`), rasterize(frame(page)).render().asPng());
  }
  console.log(`Generated ${Object.keys(images).length} PNG OG images in dist/og/!`);
}

main();
