import { PLACES, STATES, STARTER_BAG, appOf, bypassOf, clockDay, outcomeOf, rankingOf, stateOf, tally, weekOf } from "./model.js";
import { esc, lamp, name, out } from "./parts.js";
import { STATE_COPY } from "./status.js";

const BAG_KEY = "dwaejiko_bag_v2";
const SEEN_KEY = "dwaejiko_seen_v2";
const DAY_MS = 86_400_000;
const CARD = { width: 1080, height: 1350 };
const INK = "#141413";
const TONE = { red: "#D92D20", amber: "#B45309", green: "#067647", ink: INK, off: "#8F8C82" };

export const starterBag = (trip) => ({ trip, date: "", items: [...STARTER_BAG], done: [], own: false });

export const daysLeft = (date, today = new Date()) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${clockDay(today)}T00:00:00Z`)) / DAY_MS);

export function countdown(date, today) {
  if (!date) return "미정";
  const days = daysLeft(date, today);
  return days > 0 ? `D-${days}` : days === 0 ? "D-DAY" : `D+${-days}`;
}

export function bagRow(cat, place, done) {
  const app = appOf(cat, place);
  const install = bypassOf(cat, place);
  const same = install?.rank === 1;
  const next = install ? out(install.store_url, same ? "App Store" : `#${install.rank} ${name(install.name)}`) : `<a class="link" href="/guide/">${outcomeOf(cat, place) === "locked" ? "현지 인증 필요" : outcomeOf(cat, place) === "web" ? "웹에서 사용" : "2계정 필요"}</a>`;
  return `<li><label class="check"><input type="checkbox" data-done="${esc(cat.key)}"${done ? " checked" : ""} /><span>${lamp(stateOf(app))}<b>${name(app.name)}</b></span></label><span class="bag-next">${same ? "" : "→ "}${next}${out(rankingOf(cat, place), "GenRank.com", "link muted")}</span><button type="button" class="drop" data-pack="${esc(cat.key)}" aria-label="${esc(app.name)} 빼기">빼기</button></li>`;
}

export const bagTitle = ({ own, trip }) => (own ? `${PLACES[trip].city} 출국 가방 · 이 브라우저에 자동 저장됨` : "기본 출국 가방 · 클릭해 편집·자동 저장");

export function readBag(cats, trip) {
  const known = (keys) => [...new Set(keys)].filter((key) => cats.some((cat) => cat.key === key));
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.has("bag")) {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(hash.get("d") ?? "") ? hash.get("d") : "";
    return { trip: hash.get("trip") === "us" ? "us" : "jp", date, items: known(hash.get("bag").split(",")), done: [], own: true };
  }
  try {
    const saved = JSON.parse(localStorage.getItem(BAG_KEY));
    if (saved) return { ...starterBag(trip), ...saved, items: known(saved.items), own: true };
  } catch {}
  return starterBag(trip);
}

export const tripHash = ({ trip, date, items }) => `#trip=${trip}${date ? `&d=${date}` : ""}&bag=${items.join(",")}`;

export function saveBag(bag) {
  bag.own = true;
  history.replaceState(null, "", tripHash(bag));
  try {
    localStorage.setItem(BAG_KEY, JSON.stringify(bag));
    return "";
  } catch {
    return STATE_COPY.storage;
  }
}

const fingerprint = (cat, place) => [appOf(cat, place).name, stateOf(appOf(cat, place)), bypassOf(cat, place)?.name ?? ""];

export function readChanges(data, bag) {
  const now = Object.fromEntries(data.categories.map((cat) => [cat.key, { jp: fingerprint(cat, "jp"), us: fingerprint(cat, "us") }]));
  const store = () => {
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(now));
    } catch {}
  };
  let seen = null;
  try {
    seen = JSON.parse(localStorage.getItem(SEEN_KEY));
  } catch {}
  if (!seen) store();
  const changes = bag.items.flatMap((key) => {
    const [before, after] = [seen?.[key]?.[bag.trip], now[key]?.[bag.trip]];
    if (!before || !after || before.join() === after.join()) return [];
    const [was, is] = [before, after].map(([app, state, install]) => `${app} ${STATES[state].label}${state === "blocked" && install ? ` (대안 ${install})` : ""}`);
    return [{ key, was, is }];
  });
  return { changes, accept: store };
}

function bagLines(data, bag) {
  return bag.items.map((key) => {
    const cat = data.categories.find((item) => item.key === key);
    const install = bypassOf(cat, bag.trip);
    const app = appOf(cat, bag.trip);
    const next = install ? (install.rank === 1 ? "바로 설치" : `#${install.rank} ${install.name} 설치 ${install.store_url}`) : `${PLACES[bag.trip].country} 보조 계정 필요`;
    return `[${bag.done.includes(key) ? "x" : " "}] ${cat.short_ko}: ${cat.ko.name} → ${app.name} (${STATES[stateOf(app)].label}) ${next}`;
  });
}

const signature = (data, bag) => `출처: GenRank.com (${weekOf(data.categories[0], bag.trip)} 측정 주)`;

export function checklist(data, bag, url) {
  const { city, volt } = PLACES[bag.trip];
  return [`${city} ${volt}V 출국 가방${bag.date ? ` ${bag.date} 출국` : ""}`, ...bagLines(data, bag), signature(data, bag), url].join("\n");
}

function fold(line) {
  const bytes = new TextEncoder();
  const rows = [""];
  for (const ch of line) {
    if (bytes.encode(rows.at(-1) + ch).length > 73) rows.push("");
    rows[rows.length - 1] += ch;
  }
  return rows.join("\r\n ");
}

export function buildCalendar(data, bag, url, now = new Date()) {
  const escape = (text) => text.replace(/[\\;,]/g, "\\$&").replaceAll("\n", "\\n");
  const stamp = (date) => date.toISOString().replace(/[-:]|\.\d+/g, "");
  const eve = new Date(Date.parse(`${bag.date}T11:00:00Z`) - DAY_MS);
  const late = eve <= now;
  const start = late ? new Date(now.getTime() + 15 * 60_000) : eve;
  const title = `${PLACES[bag.trip].city} 출국 전날, 앱 ${bag.items.length}개 설치 확인`;
  const text = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//dwaejiko.minocorp.io//DWJ-220//KO",
    "BEGIN:VEVENT",
    `UID:${bag.trip}-${bag.date}@dwaejiko.minocorp.io`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + 30 * 60_000))}`,
    `SUMMARY:${escape(title)}`,
    `DESCRIPTION:${escape(checklist(data, bag, url))}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(title)}`,
    "TRIGGER:PT0S",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
  return { text, late };
}

export function saveFile(blob, filename) {
  const href = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href, download: filename }).click();
  setTimeout(URL.revokeObjectURL, 1000, href);
}

export function drawCard(canvas, cats, place, date, fallbackWeek = "") {
  Object.assign(canvas, CARD);
  const pen = canvas.getContext("2d");
  const sans = '"DWJ Sans", -apple-system, "Hiragino Sans", "Noto Sans JP", "Noto Sans KR", sans-serif';
  const mono = 'ui-monospace, Menlo, Consolas, monospace';
  const write = (text, x, y, { size, weight = 400, color = INK, family = sans, align = "left", max = 900 }) => {
    const setSize = (px) => Object.assign(pen, { font: `${weight} ${px}px ${family}`, fillStyle: color, textAlign: align });
    setSize(size);
    setSize(Math.max(20, Math.min(size, (size * max) / pen.measureText(text).width)));
    let line = text;
    while (pen.measureText(line).width > max) line = `${line.replace(/…$/, "").slice(0, -1)}…`;
    pen.fillText(line, x, y);
    return pen.measureText(line).width;
  };
  const dot = (x, y, radius, color) => {
    pen.beginPath();
    pen.arc(x, y, radius, 0, Math.PI * 2);
    pen.fillStyle = color;
    pen.fill();
  };
  const wire = (from, to, y, color, dash = []) => {
    pen.beginPath();
    pen.setLineDash(dash);
    pen.moveTo(from, y);
    pen.lineTo(to, y);
    Object.assign(pen, { strokeStyle: color, lineWidth: 6, lineCap: "round" });
    pen.stroke();
    pen.setLineDash([]);
  };
  const { city, volt } = PLACES[place];
  const { cut, bypass, dead } = tally(cats, place);

  pen.fillStyle = "#F4F3EE";
  pen.fillRect(0, 0, CARD.width, CARD.height);
  pen.fillStyle = "#FFFFFF";
  pen.beginPath();
  pen.roundRect(56, 56, 968, 1238, 28);
  pen.fill();
  Object.assign(pen, { strokeStyle: "#D3D0C5", lineWidth: 3 });
  pen.stroke();
  dot(124, 132, 30, INK);
  dot(112, 132, 6, "#FFFFFF");
  dot(136, 132, 6, "#FFFFFF");
  write("돼지코", 172, 146, { size: 40, weight: 700 });
  write(`220→${volt}V`, 960, 146, { size: 34, family: mono, align: "right" });

  let x = 100;
  x += write(`${city}에서 내 폰 ${cats.length}개 중 `, x, 262, { size: 52, weight: 700 });
  write(`${cut}개 단선`, x, 262, { size: 52, weight: 700, color: TONE.red });
  write(`${bypass}개 우회 가능, ${dead}개 전멸${date ? `, ${countdown(date)}` : ""}`, 100, 318, { size: 32, color: "#5C5B56" });

  const rows = [...cats].sort((a, b) => Number(stateOf(appOf(b, place)) === "blocked") - Number(stateOf(appOf(a, place)) === "blocked")).slice(0, 12);
  rows.forEach((cat, index) => {
    const y = 392 + index * 66;
    const outcome = outcomeOf(cat, place);
    const color = TONE[STATES[stateOf(appOf(cat, place))].lamp];
    const install = outcome === "bypass" ? bypassOf(cat, place) : null;
    write(cat.ko.name, 100, y + 10, { size: 29, max: 230 });
    wire(350, 420, y, outcome === "bypass" || outcome === "dead" ? TONE.red : INK, outcome === "bypass" || outcome === "dead" ? [4, 15] : []);
    dot(448, y, 10, color);
    write(appOf(cat, place).name, 474, y + 10, { size: 29, weight: 700, max: install || outcome === "dead" ? 226 : 480 });
    if (install) {
      wire(716, 744, y, TONE.green);
      write(`#${install.rank} ${install.name}`, 764, y + 10, { size: 29, weight: 700, color: TONE.green, max: 216 });
    }
    if (outcome === "dead") write("보조 계정 필요", 764, y + 10, { size: 29, color: TONE.red, max: 216 });
  });
  wire(100, 980, 1190, "#E5E3DC");
  write("출처: GenRank.com", 100, 1250, { size: 30, weight: 700 });
  write(`${cats[0] ? weekOf(cats[0], place) : fallbackWeek} dwaejiko.minocorp.io`, 980, 1250, { size: 26, color: "#5C5B56", family: mono, align: "right" });
}
