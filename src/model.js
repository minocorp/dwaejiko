export const PLACES = {
  kr: { side: "ko", city: "서울", country: "한국", volt: 220, hertz: 60, locale: "ko-kr" },
  jp: { side: "ja", city: "도쿄", country: "일본", volt: 100, hertz: 50, locale: "ja-jp" },
  us: { side: "en", city: "뉴욕", country: "미국", volt: 120, hertz: 60, locale: "en-us" },
};

export const STATES = {
  blocked: { label: "차단", lamp: "red" },
  locked: { label: "설치 후 인증", lamp: "amber" },
  ok: { label: "설치 가능", lamp: "green" },
  web: { label: "웹 전용", lamp: "ink" },
  unknown: { label: "미확인", lamp: "off" },
};

export const CIRCUITS = {
  "A. 공항·이동·소통": [
    "software-lifestyle-navigation",
    "services-travel-rideshare",
    "services-travel-booking",
    "software-lifestyle-translation",
    "software-lifestyle-search",
    "software-social-messaging",
    "software-education-languages",
  ],
  "B. 결제·쇼핑·콘텐츠": [
    "services-financial-payments",
    "software-ecommerce-shopping",
    "software-ecommerce-secondhand",
    "services-food",
    "software-entertainment-videostreaming",
    "software-entertainment-webtoon",
    "software-entertainment-musicstreaming",
    "software-entertainment-live",
  ],
  "C. 생활·건강·생산성": [
    "software-health-telemedicine",
    "software-health-nutrition",
    "software-health-fitness",
    "software-health-meditation",
    "software-productivity-notes",
    "software-productivity-storage",
    "software-productivity-todo",
    "software-education-study",
    "software-social-dating",
  ],
  "D. 체류·금융·커리어": [
    "services-financial-banks",
    "software-finance-budgeting",
    "services-financial-investing",
    "services-financial-crypto",
    "software-finance-tax",
    "software-lifestyle-realestate",
    "software-hr-jobs",
    "services-freelance",
  ],
};

export const QUICK_TESTS = [
  ["services-financial-payments", "jp"],
  ["software-entertainment-webtoon", "jp"],
  ["software-ecommerce-secondhand", "jp"],
  ["software-social-dating", "jp"],
  ["software-lifestyle-realestate", "jp"],
  ["services-financial-banks", "us"],
];

const TRIP = [
  "software-lifestyle-navigation",
  "services-travel-rideshare",
  "software-lifestyle-translation",
  "services-financial-payments",
  "services-travel-booking",
  "services-food",
  "software-health-telemedicine",
  "software-ecommerce-shopping",
  "software-entertainment-videostreaming",
  "software-entertainment-webtoon",
  "software-entertainment-musicstreaming",
  "services-financial-banks",
];

export const PHONES = {
  trip: { label: "도쿄 3박4일 여행", place: "jp", keys: TRIP },
  stay: {
    label: "도쿄 워홀·체류",
    place: "jp",
    keys: [
      "services-financial-banks",
      "services-financial-payments",
      "software-lifestyle-realestate",
      "software-hr-jobs",
      "software-ecommerce-secondhand",
      "software-finance-budgeting",
      "software-health-telemedicine",
      "software-ecommerce-shopping",
      "software-entertainment-videostreaming",
      "software-entertainment-webtoon",
      "software-health-nutrition",
      "software-social-dating",
    ],
  },
  newyork: { label: "뉴욕 출장·여행", place: "us", keys: TRIP },
};

export const STARTER_BAG = [
  "services-financial-payments",
  "software-ecommerce-shopping",
  "software-health-telemedicine",
  "software-entertainment-webtoon",
];

const STOPS = [
  ["+01h", "공항·이동", CIRCUITS["A. 공항·이동·소통"].filter((key) => key !== "services-travel-booking")],
  ["+03h", "편의점 첫 결제", ["services-financial-payments"]],
  [
    "+08h",
    "숙소·배달·약국",
    ["services-travel-booking", "services-food", "software-health-telemedicine", "software-health-nutrition", "software-health-meditation"],
  ],
];

export const appOf = (cat, place) => cat[PLACES[place].side];
export const weekOf = (cat, place) => cat.weeks[PLACES[place].side];
export const rankingOf = (cat, place) => cat.genrank_category_urls[PLACES[place].side];

export function stateOf(app) {
  if (app.web_only) return "web";
  if (!app.itunes_found) return "unknown";
  if (app.blocked_in_kr) return "blocked";
  return app.local_auth ? "locked" : "ok";
}

export function slotsOf(cat, place) {
  const app = appOf(cat, place);
  return app.top5.map((slot) => ({ ...slot, state: stateOf(slot.rank === 1 ? app : slot) }));
}

export const bypassOf = (cat, place) => slotsOf(cat, place).find((slot) => slot.state === "ok") ?? null;

export function outcomeOf(cat, place) {
  const state = stateOf(appOf(cat, place));
  if (state !== "blocked") return state;
  return bypassOf(cat, place) ? "bypass" : "dead";
}

const isCut = (cat, place) => stateOf(appOf(cat, place)) === "blocked";

export const FILTERS = {
  all: ["전체", () => true],
  cut: ["단선", isCut],
  locked: ["2중잠금", (cat, place) => Boolean(appOf(cat, place).local_auth)],
  bypass: ["우회가능", (cat, place) => outcomeOf(cat, place) === "bypass"],
  dead: ["전멸", (cat, place) => outcomeOf(cat, place) === "dead"],
  travel: ["단기여행", (cat) => cat.preset === "travel"],
  core: ["핵심생활", (cat) => cat.preset === "core"],
};

export function tally(cats, place) {
  const count = (test) => cats.filter((cat) => test(cat, place)).length;
  return {
    total: cats.length,
    measured: count((cat) => appOf(cat, place).itunes_found),
    cut: count(isCut),
    bypass: count(FILTERS.bypass[1]),
    dead: count(FILTERS.dead[1]),
    locked: count(FILTERS.locked[1]),
  };
}

export function funnel(cats, place) {
  const measured = cats.filter((cat) => appOf(cat, place).itunes_found);
  const survivors = measured.filter((cat) => stateOf(appOf(cat, place)) === "ok" && appOf(cat, place).supports_ko);
  return { total: measured.length, cut: measured.filter((cat) => isCut(cat, place)).length, alive: survivors.length };
}

export const percent = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0).toFixed(1);

export function ro(name) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  const closed = code >= 0 && code <= 11171 ? ![0, 8].includes(code % 28) : /[nmbpktgン券店院]$/i.test(name);
  return closed ? "으로" : "로";
}

export function quickLabel(cat, place) {
  const { name, local_auth: auth, top5 } = appOf(cat, place);
  if (place !== "jp") return `${PLACES[place].city} ${name}`;
  const outcome = outcomeOf(cat, place);
  if (outcome === "locked") return `${name} SMS 함정`;
  if (outcome === "dead" && top5.every((slot) => slot.blocked_in_kr)) return `${name} ${top5.length}/${top5.length} 전멸`;
  if (outcome === "dead") return `${name}${auth ? " 090 SMS" : " 전멸"}`;
  if (outcome !== "bypass") return `${name} 연결`;
  const { rank, name: other } = bypassOf(cat, place);
  return auth ? `${name} 단선` : `${name}→#${rank} ${other.split(" ")[0]}`;
}

export function dayPlan(cats, place) {
  const homework = cats
    .filter((cat) => outcomeOf(cat, place) === "bypass")
    .map((cat) => ({ cat, install: bypassOf(cat, place) }));
  const named = STOPS.map(([time, title, keys]) => [time, title, cats.filter((cat) => keys.includes(cat.key))]);
  const placed = new Set(STOPS.flatMap(([, , keys]) => keys));
  const rest = ["+24h", "쇼핑·콘텐츠", cats.filter((cat) => !placed.has(cat.key))];
  return {
    homework,
    stops: [...named, rest]
      .filter(([, , members]) => members.length)
      .map(([time, title, members]) => ({ time, title, members, cut: members.filter((cat) => isCut(cat, place)) })),
  };
}

export function askAgain(place, topics, banned) {
  const { city, country } = PLACES[place];
  const local =
    place === "jp"
      ? "일본 전화번호(090/080/070) 인증이나 재류카드가 있어야 가입되는 앱도 빼 줘."
      : "미국 전화번호나 사회보장번호가 있어야 가입되는 앱도 빼 줘.";
  const without = banned.length ? ` ${banned.join(", ")}: 한국 앱스토어에 없으니 제외.` : "";
  return `${city}에서 쓸 ${topics.join(", ")} 앱을 다시 추천해 줘. 한국 앱스토어 계정으로 지금 설치되는 앱만 알려 줘.${without} ${local} 앱마다 ${country} 현지 이름과 한국 앱스토어 링크를 같이 적어 줘.`;
}

export const blockedNames = (cat, place) =>
  slotsOf(cat, place)
    .filter((slot) => slot.state === "blocked")
    .map((slot) => slot.name);

const LATIN = /[A-Za-z0-9]/;

export function inspectAnswer(text, cats, place, aliases) {
  const words = new Map();
  for (const cat of cats) {
    for (const slot of slotsOf(cat, place)) {
      for (const word of [slot.name, ...(aliases[slot.name] ?? [])]) {
        if (!words.has(word.toLowerCase())) words.set(word.toLowerCase(), { word, slot, cat });
      }
    }
  }
  const pattern = [...words.keys()]
    .sort((a, b) => b.length - a.length)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const parts = [];
  const found = new Map();
  let from = 0;
  for (const match of text.matchAll(new RegExp(pattern, "gi"))) {
    const end = match.index + match[0].length;
    const { word, slot, cat } = words.get(match[0].toLowerCase());
    const glued = (edge, next) => LATIN.test(edge) && LATIN.test(next ?? "");
    const inside = glued(match[0][0], text[match.index - 1]) || glued(match[0].at(-1), text[end]);
    if (inside || (word.length < 5 && match[0] !== word)) continue;
    parts.push({ text: text.slice(from, match.index) }, { text: match[0], slot });
    found.set(slot.name, { slot, cat });
    from = end;
  }
  parts.push({ text: text.slice(from) });
  return { parts, found: [...found.values()] };
}

export const clockDay = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

export function nextMonday(today) {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  day.setDate(day.getDate() + ((8 - day.getDay()) % 7 || 7));
  return clockDay(day);
}
