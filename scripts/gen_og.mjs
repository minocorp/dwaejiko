#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { loadData } from "../src/build.mjs";
import { PLACES, appOf, bypassOf, outcomeOf, tally, weekOf } from "../src/model.js";
import { esc, nose, plugHead, socket } from "../src/parts.js";
import { questionTitle } from "../src/layout.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "dist", "og");
const FONT_FILES = ["Pretendard-Bold.otf", "Pretendard-Regular.otf", "NotoSansJP-Kanji-Bold.ttf"].map((file) => path.join(ROOT, "assets", "fonts", file));
const TEXT_WIDTH = 580;
const WALL = { x: 888, size: 296, left: { jp: 8, us: 1.5 } };
const INK = "#141413";
const MUTED = "#5C5B56";
const LAMPS = { red: "#D92D20", amber: "#B45309", green: "#067647" };

const STYLE = `
.face{fill:#FFFFFF;stroke:#CFCCC1;stroke-width:.6}.recess{fill:#EDEBE4}.earth{fill:#B9B6AB}.hole{fill:${INK}}
.cut .hole{fill:${LAMPS.red}}.nose-ring{fill:none;stroke:${INK};stroke-width:3.4}.nose-hole,.boot,.body{fill:${INK}}
.ribs{fill:none;stroke:#3A3A37;stroke-width:1.6}.pins{display:none;fill:#A9A69B}.pins circle{fill:#77746A}
.jp [data-pins=jp],.us [data-pins=us]{display:inline}.cable{fill:none;stroke:${INK};stroke-width:20;stroke-linecap:round}
.gap{fill:none;stroke:${LAMPS.red};stroke-width:6;stroke-dasharray:6 16;stroke-linecap:round}.fray{fill:none;stroke:#C6763A;stroke-width:5;stroke-linecap:round}`;

const rasterize = (svg) => new Resvg(svg, { font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: "Pretendard" } });

const text = (value, x, y, { size, weight = 700, fill = INK, anchor = "start" }) =>
  `<text x="${x}" y="${y}" font-family="Pretendard" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(value)}</text>`;

const widths = new Map();
function widthOf(value, size) {
  if (!widths.has(value)) {
    const box = rasterize(`<svg xmlns="http://www.w3.org/2000/svg" width="6000" height="200">${text(value, 0, 120, { size: 100 })}</svg>`).getBBox();
    widths.set(value, (box?.width ?? 0) / 100);
  }
  return widths.get(value) * size;
}

function breakLines(value, size) {
  if (widthOf(value, size) <= TEXT_WIDTH) return [value];
  const words = value.split(" ");
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const widest = (lines) => Math.max(...lines.map((line) => widthOf(line, size)));
  return splits.sort((a, b) => widest(a) - widest(b))[0] ?? [value];
}

function fitTitle(value) {
  for (let size = 78; ; size -= 2) {
    const lines = breakLines(value, size);
    if (size <= 40 || lines.every((line) => widthOf(line, size) <= TEXT_WIDTH)) return { size, lines };
  }
}

function hardware(place, state) {
  const edge = WALL.x + (WALL.size * WALL.left[place]) / 48;
  const wall = socket(place).replace('class="socket"', `x="${WALL.x}" y="168" width="${WALL.size}" height="${WALL.size}"`);
  const plug = (x) => plugHead().replace("<svg", `<svg x="${x}" y="260" width="193" height="112"`);
  if (state !== "red") {
    const x = edge - 140;
    return `<path class="cable" d="M${x - 90} 640C${x - 90} 520 ${x - 90} 316 ${x + 6} 316"/>${plug(x)}${wall}`;
  }
  const x = edge - 210;
  return `<g transform="translate(${x} 0)"><path class="cable" d="M-52 640C-52 590 -60 556 -80 520"/><path class="fray" d="M-80 520l-14-14M-80 520l2-22M-80 520l-22-4"/>
    <path class="gap" d="M-78 500C-96 440 -88 372 -50 340"/>
    <path class="cable" d="M-28 318C-14 316 -6 316 8 316"/><path class="fray" d="M-32 320l-20 6M-32 320l-16-10M-32 320l-12 16"/></g>${plug(x)}${wall}`;
}

function frame({ place, state, kicker, title, verdict, week }) {
  const { size, lines } = fitTitle(title);
  const top = 292 - (lines.length - 1) * size * 0.32;
  const verdictY = top + (lines.length - 1) * size * 1.2 + 84;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><style>${STYLE}</style>
  <rect width="1200" height="630" fill="#F4F3EE"/>
  <g class="${place}${state === "red" ? " cut" : ""}">${hardware(place, state)}</g>
  <rect y="540" width="1200" height="90" fill="#F4F3EE"/><rect x="64" y="540" width="1072" height="2" fill="#D3D0C5"/>
  ${nose(52).replace("<svg", '<svg x="64" y="56"')}${text("돼지코", 130, 95, { size: 36 })}${text(`220→${PLACES[place].volt}V`, 1136, 95, { size: 32, weight: 400, fill: MUTED, anchor: "end" })}
  ${text(kicker, 64, top - size - 18, { size: 30, weight: 400, fill: MUTED })}
  ${lines.map((line, index) => text(line, 64, top + index * size * 1.2, { size })).join("")}
  <circle cx="76" cy="${verdictY - 12}" r="11" fill="${LAMPS[state]}"/>${text(verdict, 102, verdictY, { size: Math.min(34, (34 * (TEXT_WIDTH - 70)) / widthOf(verdict, 34)), fill: LAMPS[state] })}
  ${text("출처: GenRank.com", 64, 594, { size: 28 })}${text(`${week} 측정 주`, 1136, 594, { size: 26, weight: 400, fill: MUTED, anchor: "end" })}
</svg>`;
}

function cityCard(cats, place, kicker) {
  const { measured, cut, bypass } = tally(cats, place);
  return { place, state: "red", kicker, title: `${PLACES[place].city}에선 ${measured}개 중 ${cut}개 안 꽂힘`, verdict: `한국 계정 대안 ${bypass}개`, week: weekOf(cats[0], place) };
}

function swapCard(cat) {
  const bypass = bypassOf(cat, "jp");
  const outcome = outcomeOf(cat, "jp");
  const verdict = { bypass: `차단, #${bypass?.rank} ${bypass?.name} 우회`, dead: "1~5위 전멸, 보조 계정 필요", locked: "설치돼도 가입에서 막힘", ok: "한국 계정으로 바로 설치" }[outcome] ?? "웹에서 사용";
  const state = { bypass: "red", dead: "red", locked: "amber" }[outcome] ?? "green";
  return { place: "jp", state, kicker: `${cat.short_ko}, 한국 1위 ${cat.ko.name}`, title: `도쿄 1위 ${appOf(cat, "jp").name}`, verdict, week: weekOf(cat, "jp") };
}

const questionCard = (question) => ({
  place: "jp",
  state: "red",
  kicker: `AI ${question.answers_total}곳에 물은 말`,
  title: questionTitle(question),
  verdict: `한국 계정 경고 ${question.warned_store + question.warned_auth + question.warned_lang}편`,
  week: question.week_start,
});

const { dataset } = loadData();
const cats = dataset.categories;
const audit = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "genrank_audit.json"), "utf-8"));
const cards = {
  home: cityCard(cats, "jp", "출국 전날, 한국 앱 꽂아 보기"),
  jp: cityCard(cats, "jp", "도쿄 100V 변압 벤치"),
  us: cityCard(cats, "us", "뉴욕 120V 변압 벤치"),
  data: { ...cityCard(cats, "jp", "서울 220V, 도쿄 100V, 뉴욕 120V"), title: `한·일·미 1위 앱 ${cats.length}개 비교표`, verdict: `AI 답변 ${audit.transcript_audit.total_answers}편 기록 포함` },
  guide: { place: "jp", state: "green", kicker: "보조 Apple 계정 60초", title: "구독은 그대로, 일본·미국 앱만 받기", verdict: "iCloud와 구독은 건드리지 않음", week: dataset.editions.ko },
  ...Object.fromEntries(cats.map((cat) => [`swap-${cat.key}`, swapCard(cat)])),
  ...Object.fromEntries(audit.transcript_audit.questions.map((question) => [`q-${question.slug}`, questionCard(question)])),
};
fs.mkdirSync(OUT, { recursive: true });
for (const [file, card] of Object.entries(cards)) fs.writeFileSync(path.join(OUT, `${file}.png`), rasterize(frame(card)).render().asPng());
console.log(`Generated ${Object.keys(cards).length} share images in dist/og/`);
