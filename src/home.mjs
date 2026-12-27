import { FILTERS, PHONES, PLACES, STARTER_BAG, appOf, dayPlan, funnel, inspectAnswer, outcomeOf, percent, slotsOf, stateOf, tally } from "./model.js";
import { answerReport, bench, dayWire, esc, flap, lamp, mondayLog, name, out, panel, phoneVerdict, resultChip, week } from "./parts.js";
import { bagRow, bagTitle, starterBag } from "./retention.js";
import { emptyCircuit, statusBar } from "./status.js";
import { hero, lampBoard, layout, live, modelBars, plain, ref } from "./layout.mjs";

const MAKERS = { "ピッコマ": "카카오", "LINEマンガ": "네이버", WEBTOON: "네이버" };

function phoneBay(cats) {
  const { place, keys } = PHONES.trip;
  const mine = keys.map((key) => cats.find((cat) => cat.key === key));
  return `<section class="module" id="phone">
  <header><h2>내 폰 홈화면 꽂아보기</h2><p>안 쓰는 앱은 눌러서 끄세요. 켜 둔 앱만 셉니다.</p></header>
  <div class="presets" role="group" aria-label="홈화면 고르기">${Object.entries(PHONES).map(([id, preset]) => `<button type="button" class="chip" data-phone="${id}" aria-pressed="${id === "trip"}">${preset.label}</button>`).join("")}</div>
  <div class="phone" id="phone-body" data-plugged="false">
    <p class="phone-top num"><span>21:40</span><span id="carrier">KT 5G</span></p>
    <ul class="flaps" id="flaps">${mine.map((cat, order) => flap(cat, place, true, order)).join("")}</ul>
    <label class="pick"><span>홈화면에 앱 추가</span><select id="phone-add"><option value="">앱 추가</option>${cats.map((cat) => `<option value="${esc(cat.key)}">${esc(cat.ko.name)}</option>`).join("")}</select></label>
  </div>
  <div class="phone-side">
    <p class="phone-verdict" id="phone-verdict" aria-live="polite">${phoneVerdict(mine, place)}</p>
    <div class="acts"><button type="button" class="key go" id="phone-plug">도쿄 100V에 내 폰 꽂기</button><button type="button" class="key" id="card-open">처방전 카드 만들기</button></div>
    <label class="switch"><input type="checkbox" id="landed" role="switch" /><i></i><span>비행기 착륙 모드 <small>로밍·eSIM 데이터 전용</small></span></label>
    <h3>공항에서 호텔까지 24시간</h3>
    <ol class="day" id="day">${dayWire(dayPlan(mine, place), place, false)}</ol>
  </div>
  <dialog class="card" id="card" aria-label="처방전 카드"><canvas id="card-canvas" width="1080" height="1350" role="img" aria-label="내 폰 변압 처방전"></canvas><div class="acts"><button type="button" class="key go" id="card-save">PNG 저장</button><button type="button" class="key" id="card-share">일행에게 보내기</button><button type="button" class="key" id="card-close">닫기</button></div></dialog>
</section>`;
}

export function pickSamples(site) {
  const seen = new Set();
  return site.audit.transcript_audit.questions
    .flatMap((question) => question.responses.map((response) => ({ question, response, text: plain(response.excerpt) })))
    .map((sample) => ({ ...sample, hits: inspectAnswer(sample.text, site.data.categories, "jp", site.aliases).found.filter(({ slot }) => slot.state === "blocked").length }))
    .sort((a, b) => b.hits - a.hits)
    .filter(({ question }) => !seen.has(question.category_key) && seen.add(question.category_key))
    .slice(0, 2)
    .map(({ question, response, text }) => ({ label: `${response.model_name}, ${site.data.categories.find((cat) => cat.key === question.category_key).short_ko}`, text, slug: question.slug, url: question.genrank_url, week: question.week_start }));
}

const pasteBay = (site, samples) => `<section class="module" id="ai-paste-audit">
  <header><h2>AI에게 받은 여행 앱 추천문 바로 검산하기</h2><p>ChatGPT, Claude, Gemini가 준 답을 붙여 넣으면 한국 계정으로 못 받는 앱에 줄을 긋고 대안을 찾습니다.</p></header>
  <div class="paste-in">
    <label for="paste">받은 답변</label>
    <textarea id="paste" rows="7">${esc(samples[0].text)}</textarea>
    <div class="samples"><span>GenRank에 실린 실제 답변</span>${samples.map((sample, index) => `<button type="button" class="chip" data-sample="${index}">${esc(sample.label)}</button>`).join("")}${out(samples[0].url, "원문")} <span class="num">${esc(samples[0].week)}</span></div>
  </div>
  <div class="paste-out">
    <div id="report" aria-live="polite">${answerReport(inspectAnswer(samples[0].text, site.data.categories, "jp", site.aliases), "jp")}</div>
    <button type="button" class="key go" id="reask">차단 앱 빼고 AI에게 다시 묻기 문장 복사</button>
    <div class="note" id="reask-note" role="status"></div>
  </div>
</section>`;

function bagBay({ data, status }, trip) {
  const bag = starterBag(trip);
  const next = PLACES[trip === "jp" ? "us" : "jp"];
  const find = (key) => data.categories.find((cat) => cat.key === key);
  return `<section class="module" id="bag">
  <header><h2>내 출국 가방</h2><p>출국일을 넣으면 전날 밤 알림을 만들고, 매주 월요일 순위와 차단이 바뀐 앱을 알려 줍니다.</p></header>
  <div class="bag-day">
    <output id="countdown" for="depart-date">미정</output>
    <label for="depart-date">출국일</label><input type="date" id="depart-date" />
    <div class="quick" role="group" aria-label="출국일 빠른 선택"><button type="button" class="chip" data-days="1">내일 D-1</button><button type="button" class="chip" data-days="7">7일 뒤</button><button type="button" class="chip" data-days="30">30일 뒤</button></div>
  </div>
  <div class="bag-list">
    <p id="bag-title">${bagTitle(bag)}</p>
    <ul id="bag-items">${bag.items.map((key) => bagRow(find(key), bag.trip, false)).join("")}</ul>
    <div class="acts"><button type="button" class="key go" id="bag-ics">출국 전날 밤 8시 .ics 캘린더 알림 저장</button><button type="button" class="key" id="bag-copy">체크리스트 복사</button><button type="button" class="key" id="bag-share">내 여행 링크 복사</button><button type="button" class="key" id="bag-flip">내 한국 앱 그대로 ${next.city}(${next.volt}V)으로 갈아끼우기</button></div>
    <div class="note" id="bag-note" role="status"></div>
  </div>
  <div class="monday" id="monday">${mondayLog({ ...data, status }, [], status.next_monday_check)}</div>
</section>`;
}

const lampRow = (items, lit) => `<span class="lamps" aria-hidden="true">${items.map((item) => `<i class="lamp ${lit(item) ? "green" : "off"}"></i>`).join("")}</span>`;

function cliff(cats) {
  const rows = [
    ["도쿄 단기여행", "travel", "jp"],
    ["도쿄 핵심생활", "core", "jp"],
    ["뉴욕 핵심생활", "core", "us"],
  ];
  return `<ul class="cliff">${rows
    .map(([label, preset, place]) => {
      const members = cats.filter((cat) => cat.preset === preset && appOf(cat, place).itunes_found);
      const { total, cut, alive } = funnel(members, place);
      const passes = (cat) => stateOf(appOf(cat, place)) === "ok" && appOf(cat, place).supports_ko;
      const sorted = [...members].sort((a, b) => Number(passes(b)) - Number(passes(a)));
      return `<li><span>${label} ${total}종</span>${lampRow(sorted, passes)}<b>${percent(alive, total)}%</b><span class="muted">통과 ${alive}/${total}, 차단 ${cut}/${total} (${percent(cut, total)}%)</span></li>`;
    })
    .join("")}</ul>`;
}

const slotLine = (slot) =>
  `<li>${lamp(slot.state)}<span class="num">#${slot.rank}</span> ${out(slot.genrank_url, name(slot.name))}${MAKERS[slot.name] ? ` <span class="muted">${MAKERS[slot.name]}</span>` : ""}</li>`;
const installable = (cat, place) => slotsOf(cat, place).filter((slot) => slot.state === "ok" || slot.state === "locked").length;

function silentAnswers(site, by) {
  const { model_matrix: matrix, transcript_audit: talk } = site.audit;
  const mentions = talk.questions.flatMap((question) => question.responses.flatMap((response) => response.auth_apps));
  const times = (app) => mentions.filter((mention) => mention === app).length;
  const gated = [...new Set(mentions)].sort((a, b) => times(b) - times(a));
  const korean = talk.warned_appstore_region + talk.warned_korean_lang;
  return `<article class="trap">
    <h3>차단 앱은 ${talk.answers_recommending_blocked}편이 추천, 경고는 ${talk.warned_appstore_region}편</h3>
    <div class="zeros">
      <p><b>${talk.warned_appstore_region} / ${talk.answers_recommending_blocked}</b>답변 ${talk.total_answers}편 중 ${talk.answers_recommending_blocked}편(${talk.answers_recommending_blocked_pct}%)이 한국 앱스토어에 없는 앱을 권했고, 해외 계정에서 못 받는다고 적은 답변은 ${talk.warned_appstore_region}편. 한국어가 없다고 적은 답변은 ${talk.warned_korean_lang}편.</p>
      <p><b>${talk.warned_local_auth} / ${talk.answers_recommending_local_auth}</b>일본 번호나 재류카드, 신분증이 있어야 가입되는 ${gated.slice(0, 4).map(name).join(", ")}${gated.length > 4 ? " 등" : ""}. 이 앱을 권한 답변 ${talk.answers_recommending_local_auth}편 중 그 조건을 적은 답변은 ${talk.warned_local_auth}편.</p>
      <p><b>${talk.cited_jp_appstore_links}편</b>일본 앱스토어 주소(apps.apple.com/jp)를 직접 인용한 답변.${korean ? "" : " 여기에도 한국 계정 이야기는 없음."}</p>
    </div>
    ${lampBoard(site)}
    <h4>모델별 차단 앱 추천 비율</h4>
    <p class="muted">차단 카테고리 ${matrix.categories_count}개에서 1~5위 앱을 언급한 횟수 중 한국 앱스토어 차단 앱의 몫.</p>
    ${modelBars(site)}
    <p>${ref("jp", ...matrix.categories.map(({ category_key: key }) => by(key)))}</p>
  </article>`;
}

function stayCliff(cats, by) {
  const [trip, life] = ["travel", "core"].map((preset) => funnel(cats.filter((cat) => cat.preset === preset), "jp"));
  const title = trip.cut + life.alive ? `3박4일은 ${trip.alive}/${trip.total} 통과, 살기 시작하면 ${life.alive}/${life.total}` : "3박4일은 멀쩡하고, 살기 시작하면 전부 막힘";
  return `<article class="trap">
    <h3>${title}</h3>
    <p>한국 앱스토어 설치, 한국어, 현지 인증 없음. 이 세 관문을 모두 넘은 1위 앱만 불이 켜집니다.</p>
    ${cliff(cats)}
    <p>${ref("jp", by("software-lifestyle-navigation"), by("services-financial-banks"))}${ref("us", by("services-financial-banks"))}</p>
  </article>`;
}

function shutOut(cats, by) {
  const toon = by("software-entertainment-webtoon");
  const exiled = ["jp", "us"].some((place) => MAKERS[appOf(toon, place).name] && stateOf(appOf(toon, place)) === "blocked");
  const korean = stateOf(toon.en) === "blocked" && toon.en.supports_ko;
  const dead = cats.filter((cat) => cat !== toon && outcomeOf(cat, "jp") === "dead");
  const gated = cats.filter((cat) => outcomeOf(cat, "jp") === "locked");
  return `<article class="trap">
    <h3>${exiled ? "한국 회사가 만든 해외 1위도 한국 계정에는 안 꽂힘" : "1~5위를 다 뒤져도 한국 계정에는 안 꽂히는 회로"}</h3>
    <div class="made"><div><h4>도쿄 웹툰 1~5위 중 설치 가능 ${installable(toon, "jp")}개</h4><ul>${slotsOf(toon, "jp").map(slotLine).join("")}</ul><p>${ref("jp", toon)}</p></div>
    <div><h4>${korean ? "뉴욕 웹툰 1위, 한국어가 있어도 차단" : `뉴욕 웹툰 1~5위 중 설치 가능 ${installable(toon, "us")}개`}</h4><ul>${slotsOf(toon, "us").slice(0, 2).map(slotLine).join("")}</ul><p>${ref("us", toon)}</p></div>
    ${dead.length ? `<div><h4>1~5위에 설치되는 앱이 없는 곳</h4><ul>${dead.map((cat) => `<li><b>${installable(cat, "jp")}/${cat.ja.top5.length}</b> ${ref("jp", cat)}</li>`).join("")}</ul></div>` : ""}
    ${gated.map((cat) => `<div><h4>${cat.ja.supports_ko ? "설치되고 한국어도 되는데" : "설치는 되는데"} 가입에서 막히는 ${name(cat.ja.name)}</h4><p>${esc(cat.ja.local_auth.type)}이 있어야 합니다. ${out(cat.ja.local_auth.source_url, "공식 안내")}</p><p>${ref("jp", cat)}</p></div>`).join("")}</div>
  </article>`;
}

function vanishedLeaders(cats, editions, broad) {
  const gone = cats.filter((cat) => cat.gone);
  const core = cats.filter((cat) => cat.preset === "core");
  const coreGone = core.filter((cat) => cat.gone).length;
  const detours = cats.filter((cat) => outcomeOf(cat, "jp") === "bypass");
  const mute = detours.filter((cat) => !cat.ja.kr_fallback.supports_ko);
  const broadLine = broad
    ? ` 공통 소비자 카테고리 ${broad.total_shared_categories}개로 넓히면 한국·일본 ${broad.ko_vs_ja_diff_leader}개(${percent(broad.ko_vs_ja_diff_leader, broad.total_shared_categories)}%), 한국·미국 ${broad.ko_vs_en_diff_leader}개(${percent(broad.ko_vs_en_diff_leader, broad.total_shared_categories)}%)의 1위가 다릅니다.`
    : "";
  return `<article class="trap">
    <h3>한국 1위 앱 ${gone.length}개는 도쿄에도 뉴욕에도 10위 안에 없음</h3>
    <p>${cats.length}개 중 ${gone.length}개(${percent(gone.length, cats.length)}%), 핵심생활만 보면 ${coreGone}/${core.length}(${percent(coreGone, core.length)}%). 불이 켜진 앱만 해외 10위 안에 남았습니다.${broadLine}</p>
    ${lampRow([...cats].sort((a, b) => Number(a.gone) - Number(b.gone)), (cat) => !cat.gone)}
    <ul class="words">${cats.filter((cat) => !cat.gone).map((cat) => `<li>${out(cat.ko.genrank_url, name(cat.ko.name))}<span class="muted">${cat.abroad}</span></li>`).join("")}</ul>
    <h4>도쿄 대안 앱도 ${detours.length}개 중 ${mute.length}개(${percent(mute.length, detours.length)}%)는 한국어가 없음</h4>
    <ul class="words">${mute.map((cat) => `<li>${out(cat.ja.kr_fallback.genrank_url, name(cat.ja.kr_fallback.name))}<span class="muted">${esc(cat.short_ko)} #${cat.ja.kr_fallback.rank}</span></li>`).join("")}<li class="num">${esc(editions.ja)}</li></ul>
  </article>`;
}

function findings(site) {
  const { categories: cats, editions, broad_consumer_stats: broad } = site.data;
  const { transcript_audit: talk, week_start: at } = site.audit;
  const by = (key) => cats.find((cat) => cat.key === key);
  const korean = talk.warned_appstore_region + talk.warned_korean_lang;
  return `<section class="module" id="audit">
  <header><h2>AI 답변 원문 ${talk.total_answers}편에서 드러난 4가지 회로 함정</h2><p>일본어 질문 ${talk.questions_count}개에 AI 6곳이 낸 답변 전문에서 지역 제한, 일본 번호, 한국어 안내 문구를 찾았습니다. 일본에 사는 사람을 두고 쓴 답이라 한국 계정 이야기는 ${korean ? "드뭅니다" : "한 줄도 없습니다"}. <span class="num">${esc(at)}</span> 측정 주, 출처: GenRank.com</p></header>
  ${silentAnswers(site, by)}${stayCliff(cats, by)}${shutOut(cats, by)}${vanishedLeaders(cats, editions, broad)}
</section>`;
}

const panelBay = (cats, place, bag) => `<section class="module" id="panel">
  <header><h2>${cats.length}회로 분전반</h2><p>줄을 누르면 위 벤치에 꽂히고, 상세를 누르면 회로 페이지가 열립니다.</p></header>
  <div class="tools"><input type="search" id="search" placeholder="앱·카테고리 검색" aria-label="앱·카테고리 검색" autocomplete="off" />
    <div class="filters" id="filters" role="group" aria-label="회로 거르기">${Object.entries(FILTERS).map(([id, [label, test]]) => `<button type="button" class="chip" data-filter="${id}" aria-pressed="${id === "all"}">${label} <b class="num">${cats.filter((cat) => test(cat, place)).length}</b></button>`).join("")}</div></div>
  ${emptyCircuit()}
  <div class="rails" id="rails">${panel(cats, place, bag)}</div>
</section>`;

export function homePage(site) {
  const cats = site.data.categories;
  const first = cats.find((cat) => cat.key === STARTER_BAG[0]);
  const jp = tally(cats, "jp");
  return layout(site, {
    path: "/",
    title: "돼지코 | 도쿄·뉴욕에서 안 꽂히는 한국 앱 찾기",
    description: `출국 전날, 한국 앱을 도쿄 100V와 뉴욕 120V 콘센트에 꽂아 보는 변압 벤치. 일본 AI 1위 앱 ${jp.measured}개 중 ${jp.cut}개는 한국 앱스토어에 없고, ${jp.bypass}개는 대안 앱이 있습니다.`,
    og: "home",
    active: "home",
    schema: { "@type": "WebApplication", name: "돼지코", applicationCategory: "TravelApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" } },
    main: `${hero(cats, "jp", "출국 전날, 한국 앱 플러그를 도쿄 100V·뉴욕 120V 콘센트에 직접 꽂아 보고 끊긴 회로를 대안 앱으로 우회합니다.")}${statusBar(site.data.editions)}${bench(cats, first, "jp", true)}${bagBay(site, "jp")}${findings(site)}${pasteBay(site, site.samples)}${phoneBay(cats)}${panelBay(cats, "jp", new Set(STARTER_BAG))}`,
    live: live("jp", first.key),
  });
}

export function cityPage(site, place) {
  const cats = site.data.categories;
  const { city, volt, country } = PLACES[place];
  const { measured, cut, bypass, dead } = tally(cats, place);
  const broken = cats.filter((cat) => stateOf(appOf(cat, place)) === "blocked");
  const first = broken.find((cat) => cat.key === STARTER_BAG[0]) ?? broken[0];
  return layout(site, {
    path: `/${place}/`,
    title: `${city} ${volt}V | 한국 앱스토어에 없는 ${country} 1위 앱 ${cut}개와 대안`,
    description: `${country} AI 1위 앱 ${measured}개를 한국 앱스토어와 대조한 결과. ${broken.slice(0, 4).map((cat) => appOf(cat, place).name).join(", ")} 등 ${cut}개가 없고, ${bypass}개는 한국 계정으로 받는 대안이 있습니다.`,
    og: place,
    active: "home",
    schema: { "@type": "WebPage", name: `${city} ${volt}V 변압 벤치` },
    main: `${hero(cats, place, `${city}행 짐을 싸는 밤, 한국 1위 앱을 ${city} ${volt}V에 꽂아 보고 끊기는 앱만 골라 대안을 받습니다.`)}${statusBar(site.data.editions)}${bench(cats, first, place, STARTER_BAG.includes(first.key))}
    <section class="module" id="cut"><header><h2>${city}에서 끊기는 ${cut}개</h2><p>대안 있음 ${bypass}개, 1~5위 전멸 ${dead}개.</p></header><ul class="cuts">${broken.map((cat) => `<li><a class="link" href="/swap/${esc(cat.key)}/">${esc(cat.short_ko)}</a><span>${name(cat.ko.name)} → <b>${out(appOf(cat, place).genrank_url, name(appOf(cat, place).name))}</b></span>${resultChip(cat, place)}${week(cat, place)}</li>`).join("")}</ul></section>
    ${bagBay(site, place)}${panelBay(cats, place, new Set(STARTER_BAG))}`,
    live: live(place, first.key),
  });
}
