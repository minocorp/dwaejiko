#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { PHONES, QUICK_TESTS, STARTER_BAG, appOf, bypassOf, inspectAnswer, outcomeOf, ro, tally } from "../src/model.js";
import { STATE_COPY } from "../src/status.js";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");

const ROOT = path.resolve(import.meta.dirname, "..");
const DIST = path.join(ROOT, "dist");
const WIDTHS = { 320: 568, 360: 740, 390: 844, 430: 932, 768: 1024, 1280: 800 };
const ROUTES = ["/", "/data/", "/guide/", "/swap/services-financial-payments/", "/q/digital-payment-services-ja/"];
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const FIRST_SCREEN = {
  "상단 바": ".bar",
  제목: "h1",
  "한 줄 설명": ".hero p",
  "전압 스위치": "#volt",
  "측정 주와 출처": "#status-bar",
  "한국 앱 플러그": "#source",
  "콘센트 1위": '[data-rank="1"]',
  "콘센트 3위": '[data-rank="3"]',
  "콘센트 5위": '[data-rank="5"]',
  "판정 문장": ".bench .verdict",
  "우회 단추": ".bench .key.go",
  "가방 바": ".bag-link",
};
const STATUS_URL = "**/data/status.json";
const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(...parts), "utf-8"));
const status = readJson(DIST, "data", "status.json");
const dataset = readJson(DIST, "data", "dataset.json");
const aliases = readJson(ROOT, "data", "app_aliases.json");
const cats = dataset.categories;
const find = (key) => cats.find((cat) => cat.key === key);
const cut = cats.find((cat) => outcomeOf(cat, "jp") === "bypass");
const detour = bypassOf(cut, "jp");
const bench = `/#plug=${cut.key}&to=jp`;
const jp = tally(cats, "jp");
const us = tally(cats, "us");

const server = http.createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const file = path.join(DIST, pathname.endsWith("/") ? `${pathname}index.html` : pathname);
  if (!file.startsWith(DIST) || !fs.existsSync(file)) return response.writeHead(404).end();
  return response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "text/plain" }).end(fs.readFileSync(file));
});
await new Promise((resolve) => server.listen(0, resolve));
const origin = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();
const complaints = [];

const device = (width) => ({
  viewport: { width, height: WIDTHS[width] },
  deviceScaleFactor: width < 700 ? 2 : 1,
  isMobile: width < 900,
  hasTouch: width < 900,
  permissions: ["clipboard-read", "clipboard-write"],
});

async function open(url, { width = 390, context, routes = {}, setup, broken = false, ...options } = {}) {
  const page = await (context ?? (await browser.newContext({ ...device(width), ...options }))).newPage();
  page.setDefaultTimeout(8000);
  page.lostImages = new Set();
  const lose = (request) => request.resourceType() === "image" && page.lostImages.add(request.url());
  page.on("requestfailed", lose);
  page.on("response", (response) => response.status() >= 400 && lose(response.request()));
  page.on("pageerror", ({ message }) => complaints.push(`${url} ${width}: ${message}`));
  page.on("console", (message) => {
    const expected = broken && message.text().startsWith("Failed to load resource");
    if (message.type() === "error" && !expected) complaints.push(`${url} ${width}: ${message.text()}`);
  });
  if (setup) await page.addInitScript(setup);
  for (const [pattern, handler] of Object.entries(routes)) await page.route(pattern, handler);
  await page.goto(origin + url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const wire = (page, state) => page.waitForFunction((wanted) => document.getElementById("bench").dataset.wire === wanted, state);
const reports = (page, state) => page.waitForFunction((wanted) => document.getElementById("status-bar").dataset.state === wanted, state);
const shows = (page, selector, words) => page.waitForFunction(([target, wanted]) => document.querySelector(target).innerText.replace(/\s+/g, " ").includes(wanted), [selector, words]);
const textOf = (page, selector) => page.locator(selector).innerText();
const copied = (page) => page.evaluate(() => navigator.clipboard.readText());
const saysCopied = async (page, ...words) => {
  const text = await copied(page);
  for (const word of words) assert.ok(text.includes(word), `copied text misses ${word}`);
};

async function download(page, selector) {
  const [saved] = await Promise.all([page.waitForEvent("download"), page.click(selector)]);
  return fs.readFileSync(await saved.path());
}

function inspectPage(width) {
  const controls = [...document.querySelectorAll("a, button, select, textarea, input:not([type=checkbox]), .check, .switch")].filter((node) => node.getClientRects().length);
  const small = controls.filter((node) => {
    node.scrollIntoView({ block: "center", inline: "center" });
    const { left, top, width, height } = node.getBoundingClientRect();
    return ![-21, 0, 21].every((offset) => node.contains(document.elementFromPoint(left + width / 2, top + height / 2 + offset)));
  });
  const clipped = [...document.querySelectorAll(".bar a, .volt button, .key, .chip, .tests .chip span, .tag")].filter((node) => node.getClientRects().length && node.scrollWidth > node.clientWidth + 1);
  const label = (node) => `${node.className || node.tagName} "${node.innerText.slice(0, 20)}"`;
  return {
    overflow: document.documentElement.scrollWidth - width,
    controls: controls.length,
    small: small.map(label),
    clipped: clipped.map(label),
  };
}

async function checkWidth(width) {
  const context = await browser.newContext(device(width));
  const total = { width, overflow: 0, broken: 0, controls: 0, small: [], clipped: [] };
  for (const route of ROUTES) {
    const page = await open(route, { width, context });
    await page.evaluate(() => {
      const images = [...document.images];
      images.forEach((image) => (image.loading = "eager"));
      return Promise.allSettled(images.map((image) => image.decode()));
    });
    const seen = await page.evaluate(inspectPage, width);
    total.overflow = Math.max(total.overflow, seen.overflow);
    total.broken += page.lostImages.size;
    total.clipped.push(...seen.clipped.map((control) => `${route} ${control}`));
    if (width < 900) {
      total.controls += seen.controls;
      total.small.push(...seen.small.map((control) => `${route} ${control}`));
    }
    await page.close();
  }
  await context.close();
  return total;
}

async function photograph() {
  fs.mkdirSync(path.join(ROOT, "docs"), { recursive: true });
  const phone = await open("/");
  await phone.waitForTimeout(2400);
  const boxes = await phone.evaluate((places) => Object.entries(places).map(([label, selector]) => ({ label, ...document.querySelector(selector).getBoundingClientRect().toJSON() })), FIRST_SCREEN);
  await phone.screenshot({ path: path.join(ROOT, "docs", "phone.png") });
  await phone.context().close();
  const desktop = await open(bench, { width: 1280 });
  await wire(desktop, "cut");
  await desktop.click(".bench .key.go");
  await wire(desktop, "live");
  await desktop.waitForTimeout(900);
  await desktop.screenshot({ path: path.join(ROOT, "docs", "desktop.png") });
  await desktop.context().close();
  return boxes;
}

const phoneText = (keys) => {
  const mine = tally(keys.map(find), "jp");
  return `내 폰 ${mine.total}개 중 ${mine.cut}개 단선 · ${mine.bypass}개 우회 가능 · ${mine.dead}개 전멸`;
};
const outcomeText = (cat, place) => {
  const other = bypassOf(cat, place);
  return { bypass: () => `#${other.rank} ${other.name}${ro(other.name)} 회로 우회 꽂기`, dead: () => "보조 계정 가이드", locked: () => "가입에서 막힘" }[outcomeOf(cat, place)]?.() ?? appOf(cat, place).name;
};
const FLOWS = {
  "단선 뒤 단추로 우회": [{ url: bench }, async (page) => {
    await shows(page, "#readout", `${cut.ja.name}, 한국 앱스토어에 없음`);
    await page.tap(".bench .key.go");
    await wire(page, "live");
    await shows(page, "#readout", `${detour.name}, 한국 계정으로 바로 설치`);
    assert.equal(await page.getAttribute("#readout a.go", "href"), detour.store_url);
  }],
  "플러그를 끌어 대안에 꽂기": [{ url: bench, width: 1280 }, async (page) => {
    await wire(page, "cut");
    await page.waitForTimeout(700);
    const [plug, slot] = [await page.locator("#plug").boundingBox(), await page.locator(`[data-rank="${detour.rank}"]`).boundingBox()];
    await page.mouse.move(plug.x + 30, plug.y + 20);
    await page.mouse.down();
    await page.mouse.move(plug.x - 40, slot.y - 40, { steps: 8 });
    await page.mouse.move(slot.x - 40, slot.y + slot.height / 2, { steps: 8 });
    await page.mouse.up();
    await wire(page, "live");
    await shows(page, "#readout", detour.name);
  }],
  "화살표와 Enter로 꽂기": [{ url: bench, width: 1280 }, async (page) => {
    await page.focus("#plug");
    await page.keyboard.press("ArrowDown");
    await page.waitForFunction(() => document.getElementById("plug").getAttribute("aria-valuenow") === "2");
    await page.keyboard.press("Enter");
    await wire(page, "live");
    assert.equal(await page.getAttribute("#plug", "aria-valuetext"), `${detour.rank}위 ${detour.name}`);
  }],
  "빠른 회로 6개와 전압 스위치": [{}, async (page) => {
    for (const [key, place] of QUICK_TESTS) {
      await page.tap(`#tests [data-load="${key}"]`);
      await shows(page, "#readout", outcomeText(find(key), place));
    }
    await page.tap('.volt [data-place="us"]');
    assert.equal(await textOf(page, "h1"), `뉴욕에선 ${us.measured}개 중 ${us.cut}개 안 꽂힘`);
    await page.tap('.volt [data-place="kr"]');
    assert.equal(await textOf(page, "h1"), `서울에선 ${cats.length}개 모두 꽂힘`);
  }],
  "내 폰 뒤집기, 착륙 모드, 처방전 카드": [{}, async (page) => {
    const { keys } = PHONES.trip;
    await shows(page, "#phone-verdict", phoneText(keys));
    await page.tap("#phone-plug");
    assert.equal(await page.getAttribute("#phone-body", "data-plugged"), "true");
    await page.tap(".switch");
    await shows(page, "#phone-verdict", `현지 번호·신분증 없이 ${tally(keys.map(find), "jp").locked}개 가입 불가`);
    await page.tap(`[data-flap="${keys[0]}"]`);
    await shows(page, "#phone-verdict", phoneText(keys.slice(1)));
    await page.tap('[data-phone="stay"]');
    await shows(page, "#phone-verdict", phoneText(PHONES.stay.keys));
    await page.tap("#card-open");
    const png = await download(page, "#card-save");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]);
    assert.ok(png.length > 40_000, "card is blank");
  }],
  "받은 답변 검산과 되묻기": [{}, async (page) => {
    const answer = "도쿄에서는 페이페이(PayPay)와 메르카리를 깔고, 지도는 구글맵, 택시는 GO를 쓰세요.";
    const { found } = inspectAnswer(answer, cats, "jp", aliases);
    const banned = found.filter(({ slot }) => slot.state === "blocked").map(({ slot }) => slot.name);
    await page.fill("#paste", answer);
    await shows(page, "#report", `앱 ${found.length}개 중 ${banned.length ? `${banned.length}개는 한국 앱스토어에 없음` : "차단 앱 없음"}`);
    await page.tap("#reask");
    await saysCopied(page, "한국 앱스토어 계정으로 지금 설치되는 앱만", ...banned);
    await page.fill("#paste", "점심은 라멘이 좋습니다.");
    await shows(page, "#report", "이 글에는 없습니다");
  }],
  "가방, D-day, .ics, 링크, 다시 열기": [{}, async (page) => {
    const mine = find(STARTER_BAG[0]);
    await page.tap('[data-days="7"]');
    assert.equal(await textOf(page, "#countdown"), "D-7");
    const calendar = (await download(page, "#bag-ics")).toString();
    assert.match(calendar, /DTSTART:\d{8}T110000Z\r\n/);
    assert.ok(calendar.split("\r\n").every((line) => Buffer.byteLength(line) <= 75), "calendar line is longer than 75 bytes");
    const unfolded = calendar.replaceAll("\r\n ", "");
    for (const words of [mine.ja.name, bypassOf(mine, "jp")?.name ?? "보조 계정", "출처: GenRank.com"]) assert.ok(unfolded.includes(words), `calendar misses ${words}`);
    await page.tap("#bag-copy");
    await saysCopied(page, `[ ] ${mine.short_ko}: ${mine.ko.name} → ${mine.ja.name}`);
    await page.tap(`#bag-items [data-pack="${STARTER_BAG[3]}"]`);
    await page.tap("#bag-share");
    await saysCopied(page, "#trip=jp&d=", `&bag=${STARTER_BAG.slice(0, 3).join(",")}`);
    const link = await copied(page);
    await page.tap("#bag-flip");
    await shows(page, "#bag-title", "뉴욕 출국 가방");
    await page.goto(`${origin}/data/`);
    await page.goto(`${origin}/`);
    await shows(page, "#bag-title", "뉴욕 출국 가방 · 이 브라우저에 자동 저장됨");
    assert.equal(await textOf(page, "#bag-count"), "3");
    const friend = await browser.newPage();
    await friend.goto(link);
    await shows(friend, "#bag-title", "도쿄 출국 가방");
    assert.equal(await textOf(friend, "#countdown"), "D-7");
    await friend.close();
  }],
  "순위가 바뀐 주에 다시 열기": [{}, async (page) => {
    await page.tap('[data-days="7"]');
    await page.evaluate((key) => {
      const seen = JSON.parse(localStorage.getItem("dwaejiko_seen_v2"));
      seen[key].jp = ["지난주 1위", "blocked", "지난주 대안"];
      localStorage.setItem("dwaejiko_seen_v2", JSON.stringify(seen));
    }, STARTER_BAG[0]);
    await page.reload();
    await shows(page, "#monday-count", "1건");
    await page.tap("[data-accept]");
    await shows(page, "#monday-count", "0건");
  }],
  "분전반 검색, 거르기, 담기, 벤치로 보내기": [{}, async (page) => {
    const fresh = cats.find((cat) => ["bypass", "dead"].includes(outcomeOf(cat, "jp")) && !STARTER_BAG.includes(cat.key));
    await page.fill("#search", cats.flatMap((cat) => aliases[cat.ja.name] ?? []).find((word) => /[가-힣]/.test(word)));
    await page.waitForFunction((total) => document.querySelectorAll(".breaker").length < total, cats.length);
    assert.ok((await page.locator(".breaker").count()) > 0, "search by Korean app name finds nothing");
    await page.fill("#search", "");
    await page.tap('[data-filter="cut"]');
    assert.equal(await page.locator(".breaker").count(), jp.cut);
    await page.tap(`.breaker [data-pack="${fresh.key}"]`);
    assert.equal(await textOf(page, "#bag-count"), String(STARTER_BAG.length + 1));
    await page.tap(`.breaker-line[data-load="${fresh.key}"]`);
    await shows(page, "#readout", outcomeText(fresh, "jp"));
  }],
  "소리 켜고 끄기": [{ url: bench, width: 1280 }, async (page) => {
    await page.click("#speaker");
    await shows(page, "#speaker", "무음");
    await wire(page, "cut");
    await page.click(".bench .key.go");
    await wire(page, "live");
    await page.click("#speaker");
    await shows(page, "#speaker", "50Hz 소리 켜기");
  }],
  "움직임 줄이기 설정": [{ url: bench, reducedMotion: "reduce" }, async (page) => {
    await page.tap(".bench .key.go");
    await wire(page, "live");
  }],
};

const slowly = async (route) => {
  await new Promise((resolve) => setTimeout(resolve, 1600));
  await route.continue();
};
const FAULTS = {
  empty: [{}, async (page) => {
    await page.fill("#search", "존재하지않는앱");
    await shows(page, "#empty-circuit", STATE_COPY.empty);
    await page.tap('[data-find="웹툰"]');
    assert.equal(await page.locator(".breaker").count(), 1);
  }],
  checking: [{ routes: { [STATUS_URL]: slowly }, width: 1280 }, (page) => shows(page, "#status-bar", STATE_COPY.checking)],
  slow: [{ routes: { [STATUS_URL]: slowly } }, async (page) => {
    await shows(page, "#status-bar", STATE_COPY.slow);
    await reports(page, status.state);
  }],
  error: [{ routes: { [STATUS_URL]: (route) => route.fulfill({ status: 500 }) }, broken: true }, async (page) => {
    await shows(page, "#status-bar", STATE_COPY.error);
    await shows(page, "#status-check", "다시 시도");
    await page.unroute(STATUS_URL);
    await page.tap("#status-check");
    await reports(page, status.state);
  }],
  offline: [{ url: bench, broken: true }, async (page) => {
    await reports(page, status.state);
    await page.context().setOffline(true);
    await shows(page, "#status-bar", STATE_COPY.offline);
    await page.tap(".bench .key.go");
    await wire(page, "live");
    await page.context().setOffline(false);
    await reports(page, status.state);
  }],
  degraded: [{ routes: { [STATUS_URL]: (route) => route.fulfill({ json: { ...status, state: "degraded" } }) } }, (page) => shows(page, "#status-bar", STATE_COPY.degraded)],
  updated: [{ routes: {
    [STATUS_URL]: (route) => route.fulfill({ json: { ...status, state: "ok", checked_at: "2099-01-04T20:00:00Z" } }),
    "**/data/dataset.json": (route) => route.fulfill({ json: { ...dataset, categories: cats.map((cat) => (cat === cut ? { ...cat, ja: { ...cat.ja, blocked_in_kr: false } } : cat)) } }),
  } }, async (page) => {
    await shows(page, "#status-bar", STATE_COPY.updated);
    assert.equal(await textOf(page, "h1"), `도쿄에선 ${jp.measured}개 중 ${jp.cut - 1}개 안 꽂힘`);
  }],
  clipboard: [{ setup: () => Object.defineProperty(navigator, "clipboard", { value: undefined }) }, async (page) => {
    await page.tap("[data-ask]");
    await shows(page, "#bench-note", STATE_COPY.clipboard);
    assert.match(await page.inputValue("#bench-note textarea"), /한국 앱스토어 계정으로 지금 설치되는 앱만/);
  }],
  storage: [{ setup: () => Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("denied", "SecurityError"); } }) }, async (page) => {
    await page.tap('[data-days="7"]');
    await shows(page, "#bag-note", STATE_COPY.storage);
    assert.equal(await textOf(page, "#countdown"), "D-7");
  }],
  sound: [{ setup: () => Object.defineProperty(window, "AudioContext", { value: undefined }) }, async (page) => {
    await page.tap("#speaker");
    await shows(page, "#bench-note", STATE_COPY.sound);
  }],
  noscript: [{ javaScriptEnabled: false }, async (page) => {
    assert.ok((await textOf(page, "#status-bar")).includes(STATE_COPY.noscript));
    assert.equal(await page.locator(".breaker").count(), cats.length);
  }],
};
for (const state of ["empty", "slow", "error"]) FAULTS[`?state=${state}`] = [{ url: `/?state=${state}` }, async (page) => {
  await shows(page, "#status-bar", STATE_COPY[state]);
  assert.equal(await page.isVisible("#empty-circuit"), state === "empty");
}];

async function pool(jobs, workers = 6) {
  const results = [];
  const queue = jobs.entries();
  const work = async () => {
    for (const [index, job] of queue) results[index] = await job();
  };
  await Promise.all(Array.from({ length: workers }, work));
  return results;
}

const attempt = ([title, [{ url = "/", ...options }, run]]) => async () => {
  const page = await open(url, options);
  const problem = await Promise.resolve(run(page)).then(() => null, ({ message }) => message);
  await page.context().close();
  return { title, problem };
};

const layout = await photograph();
const widths = await pool(Object.keys(WIDTHS).map((width) => () => checkWidth(Number(width))));
const flows = await pool(Object.entries(FLOWS).map(attempt));
const faults = await pool(Object.entries(FAULTS).map(attempt));
await browser.close();
server.close();

for (const { title, problem } of [...flows, ...faults]) console.log(`${problem ? "실패" : "통과"}  ${title}${problem ? `\n      ${problem}` : ""}`);
console.log("\n| 화면 폭 | 가로 넘침 | 깨진 이미지 | 잘린 글자 | 눌리는 높이 44px 미만 |\n|---:|---:|---:|---:|---:|");
for (const { width, overflow, broken, clipped, controls, small } of widths) console.log(`| ${width}px | ${overflow}px | ${broken}개 | ${clipped.length}개 | ${controls ? `${controls}개 중 ${small.length}개` : "마우스 화면"} |`);
console.log("\n| 390×844 첫 화면 | y 시작 | y 끝 | 높이 |\n|---|---:|---:|---:|");
for (const { label, top, bottom, height } of layout) console.log(`| ${label} | ${[top, bottom, height].map((value) => Math.round(value)).join(" | ")} |`);

const failures = [
  ...[...flows, ...faults].filter(({ problem }) => problem).map(({ title }) => title),
  ...widths.flatMap(({ width, overflow, broken, clipped, small }) => [...(overflow ? [`${width}px overflows by ${overflow}px`] : []), ...(broken ? [`${width}px has ${broken} broken images`] : []), ...clipped.map((control) => `${width}px ${control} is cut off`), ...small.map((control) => `${width}px ${control} is under 44px`)]),
  ...Object.keys(STATE_COPY).filter((state) => state !== "ok" && !(state in FAULTS)).map((state) => `message ${state} is never shown`),
  ...complaints,
];
if (failures.length) {
  console.error(`\nPHONE AUDIT FAILED:\n  - ${[...new Set(failures)].join("\n  - ")}`);
  process.exit(1);
}
console.log(`\nPHONE AUDIT PASSED. ${flows.length} flows, ${faults.length} fault states, 0 console errors.`);
