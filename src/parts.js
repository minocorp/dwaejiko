import {
  CIRCUITS,
  PLACES,
  QUICK_TESTS,
  STATES,
  appOf,
  bypassOf,
  outcomeOf,
  quickLabel,
  rankingOf,
  ro,
  slotsOf,
  stateOf,
  tally,
  weekOf,
} from "./model.js";

const KST_MS = 9 * 3_600_000;

export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
export const name = (value) => (/[\u3040-\u30ff\u4e00-\u9fff]/.test(value) ? `<span lang="ja">${esc(value)}</span>` : esc(value));
export const out = (href, label, cls = "link") => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener">${label}</a>`;
export const week = (cat, place) => `<span class="num">${esc(weekOf(cat, place))}</span>`;
export function editionList({ ko, ja, en }) {
  const weeks = new Map();
  for (const [country, at] of [["한국", ko], ["일본", ja], ["미국", en]]) weeks.set(at, [...(weeks.get(at) ?? []), country]);
  return [...weeks].map(([at, countries]) => `<span class="edition">${countries.join("·")} <b class="num">${esc(at)}</b></span>`).join(" ");
}
export const lamp = (state) => `<i class="lamp ${STATES[state].lamp}"></i>`;
export const tag = (state) => `<span class="tag ${STATES[state].lamp}">${lamp(state)}${STATES[state].label}</span>`;

export function icon(app, size = 48) {
  const mark = esc([...app.name].slice(0, 2).join(""));
  const box = `class="icon" style="--size:${size}px"`;
  if (!app.icon_url) return `<span ${box}>${mark}</span>`;
  return `<img ${box} src="${esc(app.icon_url)}" alt="" width="${size}" height="${size}" data-mark="${mark}" loading="lazy" decoding="async" />`;
}

export const nose = (size = 24) =>
  `<svg class="nose" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><circle class="nose-ring" cx="24" cy="24" r="21"/><circle class="nose-hole" cx="16" cy="24" r="4.4"/><circle class="nose-hole" cx="32" cy="24" r="4.4"/></svg>`;

const FACES = {
  kr: `<circle class="face" cx="24" cy="24" r="21"/><circle class="recess" cx="24" cy="24" r="16.5"/><path class="earth" d="M21.5 8.5h5v4h-5zM21.5 35.5h5v4h-5z"/><circle class="hole" cx="16.5" cy="24" r="2.7"/><circle class="hole" cx="31.5" cy="24" r="2.7"/>`,
  jp: `<rect class="face" x="8" y="4" width="32" height="40" rx="5"/><rect class="hole" x="17" y="16.5" width="3.2" height="14" rx=".6"/><rect class="hole" x="27.8" y="18" width="3.2" height="11.5" rx=".6"/>`,
  us: `<path class="face" d="M13.5 4h21a24 24 0 0 1 0 40h-21a24 24 0 0 1 0-40z"/><rect class="hole" x="16.5" y="12" width="3.2" height="12.5" rx=".6"/><rect class="hole" x="28.3" y="13.5" width="3.2" height="10" rx=".6"/><path class="hole" d="M20.5 31.5h7V34a3.5 3.5 0 0 1-7 0z"/>`,
};
export const socket = (place) => `<svg class="socket" viewBox="0 0 48 48" aria-hidden="true">${FACES[place]}</svg>`;

export const plugHead = () => `<svg viewBox="0 0 76 44" aria-hidden="true">
  <g class="pins" data-pins="kr"><rect x="54" y="10.5" width="21" height="5.5" rx="2.7"/><rect x="54" y="28" width="21" height="5.5" rx="2.7"/></g>
  <g class="pins" data-pins="jp"><path d="M54 11h20l1.5 1.6v1.8L74 16H54zM54 28h20l1.5 1.6v1.8L74 33H54z"/><circle cx="69" cy="13.5" r="1.2"/><circle cx="69" cy="30.5" r="1.2"/></g>
  <g class="pins" data-pins="us"><path d="M54 8h18l1.5 1.6v1.8L72 13H54zM54 31h18l1.5 1.6v1.8L72 36H54z"/><rect x="54" y="19.5" width="21" height="5" rx="2.5"/><circle cx="67" cy="10.5" r="1.2"/><circle cx="67" cy="33.5" r="1.2"/></g>
  <path class="boot" d="M0 18.5h6v-1.5h4v-1.5h4V14h6v16h-6v-1.5h-4V27H6v-1.5H0z"/>
  <rect class="body" x="19" y="3" width="32" height="38" rx="7"/><rect class="body" x="49" y="6" width="6" height="32" rx="1.5"/>
  <path class="ribs" d="M27 7v30M32 6.5v31M37 6.5v31M42 7v30"/>
</svg>`;

export const volts = (place) => (place === "kr" ? "220V" : `220→${PLACES[place].volt}V`);

export function headline(cats, place) {
  const { total, measured, cut } = tally(cats, place);
  if (place === "kr") return `${PLACES.kr.city}에선 ${total}개 모두 꽂힘`;
  return `${PLACES[place].city}에선 ${measured}개 중 <em>${cut}개</em> 안 꽂힘`;
}

export const sourcePlate = (cat, cats) => `${icon(cat.ko, 60)}
  <div class="source-name"><strong>${name(cat.ko.name)}</strong><span>한국 ${esc(cat.short_ko)} 1위</span><span>${out(cat.ko.genrank_url, "GenRank")} ${week(cat, "kr")}</span></div>
  <label class="pick"><span>다른 한국 앱 꽂기</span><select id="pick">${Object.entries(CIRCUITS)
    .map(([title, keys]) => {
      const members = cats.filter((item) => keys.includes(item.key));
      return `<optgroup label="${title}">${members.map((item) => `<option value="${esc(item.key)}"${item === cat ? " selected" : ""}>${esc(item.ko.name)} (${esc(item.short_ko)})</option>`).join("")}</optgroup>`;
    })
    .join("")}</select></label>`;

export const quickTests = (cats, key, place) =>
  QUICK_TESTS.map(([quickKey, quickPlace]) => {
    const cat = cats.find((item) => item.key === quickKey);
    const on = quickKey === key && quickPlace === place;
    return `<button type="button" class="chip" data-load="${quickKey}" data-to="${quickPlace}" aria-pressed="${on}">${lamp(stateOf(appOf(cat, quickPlace)))}<span>${name(quickLabel(cat, quickPlace))}</span></button>`;
  }).join("");

export const rack = (cat, place, live = true) =>
  slotsOf(cat, place)
    .map((slot) => {
      const known = place !== "kr" || slot.state !== "unknown";
      const face = `${socket(place)}<span class="num">#${slot.rank}</span><strong>${name(slot.name)}</strong>${known ? tag(slot.state) : ""}`;
      return `<li class="outlet" data-rank="${slot.rank}" data-state="${slot.state}">
        ${live ? `<button type="button" class="outlet-key" data-plug="${slot.rank}">${face}</button>` : `<div class="outlet-key">${face}</div>`}
        ${out(slot.genrank_url, "GenRank", "outlet-link")}
      </li>`;
    })
    .join("");

const VERDICTS = {
  blocked: "한국 앱스토어에 없음",
  locked: "설치돼도 가입에서 막힘",
  ok: "한국 계정으로 바로 설치",
  web: "앱 없이 브라우저에서 사용",
  unknown: "한국 앱스토어 등록 미확인",
};

function language({ supports_ko, languages = [] }) {
  if (supports_ko) return "한국어 지원";
  if (languages.includes("EN")) return "한국어 없음, 영어 지원";
  return languages.length ? "한국어·영어 없음" : "";
}

export function diagnose(cat, place, rank = 1) {
  const { city } = PLACES[place];
  const app = appOf(cat, place);
  const slot = slotsOf(cat, place).find((item) => item.rank === rank);
  const arrived = slot.state === "ok" || slot.state === "locked";
  const target = arrived ? slot : bypassOf(cat, place);
  const detail = rank === 1 ? app : app.kr_fallback?.rank === rank ? app.kr_fallback : {};
  const facts = [
    rank === 1 && app.local_auth && `가입에 ${esc(app.local_auth.type)} 필요 ${out(app.local_auth.source_url, "공식 안내")}`,
    slot.state === "blocked" && !target && "1~5위에 한국 계정으로 설치되는 앱 0개",
    slot.state !== "web" && language(detail),
  ].filter(Boolean);
  const verdict = `<div class="verdict">${lamp(slot.state)}<strong>${name(slot.name)}, ${VERDICTS[slot.state]}</strong></div>
    <p class="facts">${facts.join(" · ") || `${city} ${esc(cat.short_ko)} ${slot.rank}위`}</p>`;
  return { slot, arrived, target, verdict };
}

export function readout(cat, place, rank, packed) {
  const { country, volt } = PLACES[place];
  const { slot, arrived, target, verdict } = diagnose(cat, place, rank);
  const key = (attrs, label, tone = "") => `<button type="button" class="key ${tone}" ${attrs}>${label}</button>`;
  const more = `<a class="key" href="/swap/${esc(cat.key)}/">회로 상세</a>`;
  if (place === "kr") {
    return `<div class="verdict">${lamp(slot.state)}<strong>${name(slot.name)}, ${slot.state === "ok" ? `서울 ${volt}V에선 그대로 꽂힘` : `${country} ${esc(cat.short_ko)} ${rank}위`}</strong></div>
      <p class="facts">${name(cat.ko.name)} 자리를 도쿄 100V나 뉴욕 120V로 옮기면 결과가 달라집니다.</p>
      <div class="acts">${key('data-place="jp"', "도쿄 100V로 옮겨 꽂기", "go")}${key('data-place="us"', "뉴욕 120V로 옮겨 꽂기")}${more}</div>`;
  }
  const guide = slot.state === "blocked" ? `<a class="key go" href="/guide/">${country} 보조 계정 가이드</a>` : "";
  const reroute = target ? key(`data-plug="${target.rank}"`, `#${target.rank} ${name(target.name)}${ro(target.name)} 회로 우회 꽂기`, "go") : guide;
  const store = target ? out(target.store_url, "App Store 바로 열기", arrived ? "key go" : "key") : "";
  const pack = key(`data-pack="${esc(cat.key)}" aria-pressed="${packed}"`, packed ? "가방에 담김" : "출국 가방에 담기");
  return `${verdict}
    <div class="acts">${arrived ? "" : reroute}${store}${pack}${key("data-ask", "AI에게 되물을 문장 복사")}${more}</div>`;
}

export const bench = (cats, cat, place, packed) => `<section class="bench" id="bench" data-place="${place}" data-wire="${stateOf(appOf(cat, place)) === "blocked" ? "cut" : "open"}" aria-label="변압 벤치">
  <div class="source" id="source">${sourcePlate(cat, cats)}</div>
  <div class="core" id="core">${nose(48)}<span class="num" id="core-volt">${volts(place)}</span></div>
  <ol class="rack" id="rack" aria-label="${PLACES[place].city} ${PLACES[place].volt}V 콘센트">${rack(cat, place)}</ol>
  <svg class="cable" id="cable" aria-hidden="true"><path class="lead"/><path class="rope"/><path class="rope"/><path class="flow"/><path class="gap"/><path class="fray"/><g class="spark"></g></svg>
  <div class="plug" id="plug" role="slider" tabindex="0" aria-orientation="vertical" aria-label="플러그. 위아래 화살표로 콘센트를 고르고 Enter로 우회합니다" aria-valuemin="1" aria-valuemax="5" aria-valuenow="1">${plugHead()}</div>
  <div class="readout" id="readout" aria-live="polite">${readout(cat, place, 1, packed)}</div>
  <div class="note" id="bench-note" role="status"></div>
  <div class="tests" id="tests" role="group" aria-label="바로 꽂아 보는 회로">${quickTests(cats, cat.key, place)}</div>
</section>`;

export function resultChip(cat, place) {
  const outcome = outcomeOf(cat, place);
  const bypass = bypassOf(cat, place);
  if (outcome === "bypass") return `<span class="tag red">${lamp("blocked")}<span>차단 → #${bypass.rank} ${name(bypass.name)}</span></span>`;
  if (outcome === "dead") return `<span class="tag red">${lamp("blocked")}1~5위 전멸</span>`;
  return tag(outcome);
}

export function breaker(cat, place, packed) {
  const app = appOf(cat, place);
  return `<li class="breaker" data-lamp="${STATES[stateOf(app)].lamp}">
    <a class="breaker-line" href="/swap/${esc(cat.key)}/" data-load="${esc(cat.key)}"><i class="lever"></i><span class="breaker-kind">${esc(cat.short_ko)}</span><span class="breaker-apps">${name(cat.ko.name)} → <b>${name(app.name)}</b></span>${resultChip(cat, place)}</a>
    <span class="breaker-tools">${week(cat, place)}${out(rankingOf(cat, place), "GenRank")}<a class="link" href="/swap/${esc(cat.key)}/">상세</a><button type="button" class="add" data-pack="${esc(cat.key)}" aria-pressed="${packed}">${packed ? "담김" : "+가방"}</button></span>
  </li>`;
}

export const panel = (cats, place, bag) =>
  Object.entries(CIRCUITS)
    .map(([title, keys]) => [title, cats.filter((cat) => keys.includes(cat.key))])
    .filter(([, members]) => members.length)
    .map(([title, members]) => `<section class="rail"><h3>${title} <span class="num">${members.length}</span></h3><ul>${members.map((cat) => breaker(cat, place, bag.has(cat.key))).join("")}</ul></section>`)
    .join("");

export function flap(cat, place, on, order) {
  const app = appOf(cat, place);
  const face = (side, item, state) => `<span class="${side}">${icon(item, 48)}${state ? lamp(state) : ""}<span class="flap-name">${name(item.name)}</span></span>`;
  return `<li><button type="button" class="flap" data-flap="${esc(cat.key)}" aria-pressed="${on}" data-auth="${Boolean(app.local_auth)}" style="--order:${order}">${face("front", cat.ko)}${face("back", app, stateOf(app))}</button></li>`;
}

export const phoneVerdict = (cats, place) => {
  const { cut, bypass, dead } = tally(cats, place);
  return `내 폰 ${cats.length}개 중 <em>${cut}개 단선</em> · <span>${bypass}개 우회 가능</span> · <span>${dead}개 전멸</span>`;
};

export function dayWire({ homework, stops }, place, landed) {
  const line = (cat) => {
    const app = appOf(cat, place);
    const sms = landed && app.local_auth ? `<span class="tag amber">${lamp("locked")}현지 번호 필요</span>` : "";
    return `<li><a href="/swap/${esc(cat.key)}/">${name(cat.ko.name)} → <b>${name(app.name)}</b></a>${resultChip(cat, place)}${sms}</li>`;
  };
  const first = `<li class="stop"><h4><span class="num">D-1</span>인천 출국 전</h4><ul>${
    homework.length
      ? homework.map(({ cat, install }) => `<li>${out(install.store_url, `${name(install.name)} 받기`)}<span class="muted">${esc(cat.short_ko)}</span></li>`).join("")
      : "<li>미리 받을 대안 앱 없음</li>"
  }</ul></li>`;
  const rest = stops.map(
    ({ time, title, members, cut }) =>
      `<li class="stop" data-cut="${cut.length > 0}"><h4><span class="num">${time}</span>${title}${cut.length ? `<em>${cut.length > 1 ? `${cut.length}개` : name(appOf(cut[0], place).name)} 단선</em>` : ""}</h4><ul>${members.map(line).join("")}</ul></li>`
  );
  return first + rest.join("");
}

export function mondayLog({ categories, editions, status }, changes, monday) {
  const find = (key) => categories.find((cat) => cat.key === key);
  const checked = new Date(Date.parse(status.checked_at) + KST_MS).toISOString().slice(0, 10);
  const healthy = status.state === "ok";
  return `<h3>매주 월요일 변동 추적</h3>
    <dl>
      <div><dt>현재 반영 주</dt><dd>${editionList(editions)}</dd></div>
      <div><dt>다음 월요일 집계 예정</dt><dd class="num" id="monday-next">${esc(monday)}</dd></div>
      <div><dt>내 가방 앱 변동 건수</dt><dd><b id="monday-count">${changes.length}건</b></dd></div>
      <div><dt>동기화 상태</dt><dd>${lamp(healthy ? "ok" : "locked")}${healthy ? `<span class="num">${checked}</span> 확인, 정상` : esc(status.message)}</dd></div>
    </dl>
    ${changes.length ? `<ul>${changes.map(({ key, was, is }) => `<li><b>${esc(find(key).short_ko)}</b> ${name(was)} → ${name(is)}</li>`).join("")}</ul><button type="button" class="key small" data-accept>확인함</button>` : ""}
    <h4>지난주와 1위가 바뀐 회로 ${status.weekly_diffs.length}개</h4>
    <ul>${status.weekly_diffs.map(({ key, side, week: at, before, after }) => `<li>${out(find(key).genrank_category_urls[side], esc(find(key).short_ko))} ${name(before)} → <b>${name(after)}</b> <span class="num">${esc(at)}</span></li>`).join("") || "<li>이번 주에는 그대로입니다.</li>"}</ul>`;
}

export function answerReport({ parts, found }, place) {
  const language = parts.some(({ text }) => /[\u3040-\u30ff]/.test(text)) ? "ja" : "ko";
  if (!found.length) return `<p class="report-none" role="status">${PLACES[place].city} 32회로 1~5위에 있는 앱 이름이 이 글에는 없습니다. 앱 이름이 들어간 문단을 붙여 넣어 주세요.</p>`;
  const cut = found.filter(({ slot }) => slot.state === "blocked");
  const locked = found.filter(({ slot, cat }) => slot.rank === 1 && appOf(cat, place).local_auth);
  const fixes = new Map(cut.map(({ cat }) => [cat.key, { cat, bypass: bypassOf(cat, place) }]));
  return `<p class="report-sum">앱 ${found.length}개 중 ${cut.length ? `<em>${cut.length}개는 한국 앱스토어에 없음</em>` : "차단 앱 없음"}${locked.length ? ` · ${locked.length}개는 현지 번호나 신분증 필요` : ""}</p>
    <p class="report-text" lang="${language}">${parts.map((part) => (part.slot ? `<mark class="${STATES[part.slot.state].lamp}">${esc(part.text)}</mark>` : esc(part.text))).join("")}</p>
    <ul class="report-fixes">${[...fixes.values()]
      .map(({ cat, bypass }) => `<li><span>${esc(cat.short_ko)}</span>${bypass ? `${out(bypass.store_url, `#${bypass.rank} ${name(bypass.name)} 설치`)}${out(bypass.genrank_url, "GenRank")}` : `<a class="link" href="/guide/">1~5위 전멸, 보조 계정 필요</a>`}</li>`)
      .join("")}</ul>`;
}
