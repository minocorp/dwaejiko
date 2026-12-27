import { PLACES, appOf, askAgain, blockedNames, bypassOf, funnel, inspectAnswer, outcomeOf, percent, stateOf } from "./model.js";
import { diagnose, esc, icon, lamp, name, out, rack, resultChip, tag, week } from "./parts.js";
import { inJapanese, lampBoard, layout, modelBars, plain, questionTitle, ref } from "./layout.mjs";

function stand(cat, place) {
  const { city, volt, country } = PLACES[place];
  const top = `<h2>${city} <span class="num">${volt}V</span> 1~5위</h2><p>${ref(place, cat)}</p><ol class="rack">${rack(cat, place, false)}</ol>`;
  if (place === "kr") return `<section class="stand">${top}</section>`;
  const { slot, target, verdict } = diagnose(cat, place);
  const install = target && out(target.store_url, `${target.rank === 1 ? "" : `#${target.rank} `}${name(target.name)} App Store에서 받기`, "key go");
  const guide = slot.state === "blocked" ? `<a class="key go" href="/guide/">${country} 보조 계정 가이드</a>` : "";
  return `<section class="stand">${top}<div class="readout">${verdict}<div class="acts">${install || guide}<a class="key" href="/#plug=${esc(cat.key)}&to=${place}">${city} 벤치에 꽂아 보기</a></div></div></section>`;
}

const askBay = (cat, place) => `<section class="module"><header><h2>AI에게 이렇게 되물으세요</h2><p>한 번 누르면 문장 전체가 선택됩니다.</p></header><p class="prompt">${esc(askAgain(place, [cat.short_ko], blockedNames(cat, place)))}</p></section>`;

export function swapPage(site, cat) {
  const verdict = (place) => ({ bypass: `차단, #${bypassOf(cat, place)?.rank} ${bypassOf(cat, place)?.name} 대안`, dead: "차단, 1~5위 전멸", locked: "설치 후 현지 인증", ok: "설치 가능", web: "웹 전용", unknown: "미확인" })[outcomeOf(cat, place)];
  return layout(site, {
    path: `/swap/${cat.key}/`,
    title: `${cat.short_ko}: ${cat.ko.name} → 도쿄 ${cat.ja.name}, 뉴욕 ${cat.en.name} | 돼지코`,
    description: `${cat.name_ko} 한국 1위 ${cat.ko.name}. 도쿄 1위 ${cat.ja.name}: ${verdict("jp")}. 뉴욕 1위 ${cat.en.name}: ${verdict("us")}. 한국 계정 기준 실측.`,
    og: `swap-${cat.key}`,
    schema: { "@type": "WebPage", name: `${cat.short_ko} 회로`, about: cat.name_ko },
    main: `<section class="plain"><p class="crumb"><a class="link" href="/#panel">${site.data.categories.length}회로 분전반</a></p><h1>${esc(cat.short_ko)} 1위, 도쿄는 ${name(cat.ja.name)} 뉴욕은 ${name(cat.en.name)}</h1>
      <p>${icon(cat.ko, 40)} 한국에서는 ${out(cat.ko.genrank_url, name(cat.ko.name))} ${week(cat, "kr")}</p></section>
      <div class="stands">${["jp", "us", "kr"].map((place) => stand(cat, place)).join("")}</div>
      ${askBay(cat, "jp")}`,
  });
}

export function questionPage(site, question) {
  const cat = site.data.categories.find((item) => item.key === question.category_key);
  const total = question.answers_total;
  const warned = question.warned_store + question.warned_auth + question.warned_lang;
  const title = questionTitle(question);
  const checks = [
    [question.answers_with_blocked, question.warned_store, "한국 앱스토어 차단 앱을 권한 답변", "해외 계정에서 못 받는다고 적은 답변"],
    [question.answers_with_auth, question.warned_auth, "현지 번호나 신분증이 필요한 앱을 권한 답변", "그 조건을 적은 답변"],
  ].filter(([asked]) => asked);
  const answer = (response) => {
    const text = plain(response.excerpt);
    const { parts } = inspectAnswer(text, site.data.categories, "jp", site.aliases);
    return `<li><h2>${esc(response.model_name)}</h2><blockquote lang="ja">${parts.map((part) => (part.slot ? `<mark class="${{ blocked: "red", locked: "amber", ok: "green" }[part.slot.state] ?? "off"}">${esc(part.text)}</mark>` : esc(part.text))).join("")}</blockquote>
      <p>${response.blocked_apps.length ? `${lamp("blocked")}한국 앱스토어 차단: ${response.blocked_apps.map(name).join(", ")}` : `${lamp("unknown")}차단 앱 없음`}${response.auth_apps.length ? `<br />${lamp("locked")}현지 번호·신분증 필요: ${response.auth_apps.map(name).join(", ")}` : ""}${response.cited_jp_appstore ? "<br />일본 앱스토어 주소를 직접 인용" : ""}</p></li>`;
  };
  return layout(site, {
    path: `/q/${question.slug}/`,
    title: `“${title}” AI 답변 ${total}편, 한국 계정 경고 ${warned}편 | 돼지코`,
    description: `일본어 질문 “${question.text}”에 AI ${total}곳이 답한 원문. ${checks.map(([asked, told, risk, warning]) => `${risk} ${asked}편, ${warning} ${told}편.`).join(" ")}`,
    og: `q-${question.slug}`,
    active: "audit",
    schema: { "@type": "WebPage", name: title, about: question.text },
    main: `<section class="plain"><p class="crumb"><a class="link" href="/#audit">AI 답변 원문 감사</a></p><h1>${esc(title)}</h1><p>${inJapanese(question.text)}</p>
      <p>${out(question.genrank_url, "GenRank에서 답변 전문 보기")} <span class="num">${esc(question.week_start)}</span> 측정 주. 아래에는 답변 앞부분만 옮겼습니다.</p></section>
      <div class="zeros">${checks.map(([asked, told, risk, warning]) => `<p><b>${told} / ${asked}</b>${risk} ${asked}편 중 ${warning}</p>`).join("")}</div>
      <ol class="answers">${question.responses.map(answer).join("")}</ol>
      <section class="module"><header><h2>${esc(cat.short_ko)} 회로에서 갈아 끼울 앱</h2><p><a class="link" href="/swap/${esc(cat.key)}/">${esc(cat.short_ko)} 회로 전체 보기</a></p></header>${stand(cat, "jp")}</section>
      ${askBay(cat, "jp")}`,
  });
}

export function dataPage(site) {
  const { data, audit } = site;
  const cats = data.categories;
  const broad = data.broad_consumer_stats;
  const broadNote = broad
    ? ` 공통 소비자 카테고리 ${broad.total_shared_categories}개로 넓히면 한국·일본 ${broad.ko_vs_ja_diff_leader}개(${percent(broad.ko_vs_ja_diff_leader, broad.total_shared_categories)}%), 한국·미국 ${broad.ko_vs_en_diff_leader}개(${percent(broad.ko_vs_en_diff_leader, broad.total_shared_categories)}%)의 1위가 다릅니다.`
    : "";
  const app = (item, state) => `${out(item.genrank_url, `${icon(item, 24)}${name(item.name)}`, "app")}${state ? tag(state) : ""}`;
  const funnels = [["jp", "travel"], ["jp", "core"], ["jp", "living"], ["us", "travel"], ["us", "core"], ["us", "living"]];
  const label = { travel: "단기여행", core: "핵심생활", living: "여가·업무" };
  const { categories } = audit.model_matrix;
  return layout(site, {
    path: "/data/",
    title: `한·일·미 1위 앱 ${cats.length}개 비교표와 AI 답변 ${audit.transcript_audit.total_answers}편 기록 | 돼지코`,
    description: `GenRank 한국·일본·미국 1위 앱 ${cats.length}개 회로와 한국 앱스토어 설치 여부, 대안 앱, 현지 인증, AI 모델 6곳의 차단 앱 추천 비율을 표로 정리했습니다.`,
    og: "data",
    active: "data",
    schema: { "@type": "Dataset", name: `한·일·미 1위 앱 ${cats.length}개 비교표`, description: "GenRank 순위와 Apple App Store 한국 스토어 조회를 대조한 표", creator: { "@type": "Person", name: "Mino" }, distribution: { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${site.url}/data/dataset.json` } },
    main: `<section class="plain"><h1>한·일·미 1위 앱 ${cats.length}개 비교표</h1><p>한국 ${esc(data.editions.ko)}, 일본 ${esc(data.editions.ja)}, 미국 ${esc(data.editions.en)} 측정 주.${broadNote} 원본: <a class="link" href="/data/dataset.json">dataset.json</a> <a class="link" href="/data/audit.json">audit.json</a> <a class="link" href="/data/status.json">status.json</a></p></section>
      <table class="sheet"><thead><tr><th scope="col">회로</th><th scope="col">서울 1위 <span class="num">${esc(data.editions.ko)}</span></th><th scope="col">도쿄 1위 <span class="num">${esc(data.editions.ja)}</span></th><th scope="col">도쿄 대안</th><th scope="col">뉴욕 1위 <span class="num">${esc(data.editions.en)}</span></th><th scope="col">뉴욕 대안</th></tr></thead>
      <tbody>${cats
        .map((cat) => {
          const detour = (place) => {
            const outcome = outcomeOf(cat, place);
            if (outcome === "dead") return `<a class="link" href="/guide/">1~5위 전멸</a>`;
            if (outcome === "bypass") return app({ ...appOf(cat, place).kr_fallback, name: `#${bypassOf(cat, place).rank} ${bypassOf(cat, place).name}` });
            return outcome === "locked" ? esc(appOf(cat, place).local_auth.type) : `<span class="muted">${outcome === "web" ? "웹에서 사용" : "그대로 설치"}</span>`;
          };
          const cell = (place) => `<td data-label="${PLACES[place].city} 대안" data-idle="${["ok", "web"].includes(outcomeOf(cat, place))}">${detour(place)}</td>`;
          return `<tr><th scope="row"><a href="/swap/${esc(cat.key)}/">${esc(cat.short_ko)}</a></th><td data-label="서울">${app(cat.ko)}</td><td data-label="도쿄">${app(cat.ja, stateOf(cat.ja))}</td>${cell("jp")}<td data-label="뉴욕">${app(cat.en, stateOf(cat.en))}</td>${cell("us")}</tr>`;
        })
        .join("")}</tbody></table>
      <section class="module"><header><h2>세 관문을 모두 넘은 1위 앱</h2><p>한국 앱스토어 설치, 한국어, 현지 인증 없음.</p></header><table class="grid"><thead><tr><th scope="col">구간</th><th scope="col">실측</th><th scope="col">차단</th><th scope="col">통과</th></tr></thead><tbody>${funnels
        .map(([place, preset]) => {
          const { total, cut, alive } = funnel(cats.filter((cat) => cat.preset === preset), place);
          return `<tr><th scope="row">${PLACES[place].city} ${label[preset]}</th><td>${total}</td><td>${cut} (${percent(cut, total)}%)</td><td>${alive} (${percent(alive, total)}%)</td></tr>`;
        })
        .join("")}</tbody></table></section>
      <section class="module"><header><h2>AI 모델이 1~5위를 말할 때 차단 앱이 섞인 비율</h2><p>차단 앱 언급 / 1~5위 앱 언급. <span class="num">${esc(audit.week_start)}</span> 측정 주, 출처: GenRank.com</p></header><div class="board"><table class="grid"><thead><tr><th scope="col">회로</th>${categories[0].surfaces.map((surface) => `<th scope="col">${esc(surface.name)}</th>`).join("")}</tr></thead><tbody>${categories
        .map((row) => `<tr><th scope="row">${out(row.genrank_url, esc(cats.find((cat) => cat.key === row.category_key).short_ko))}</th>${row.surfaces.map((surface) => `<td class="num">${surface.top5_mentions ? `${surface.blocked_mentions}/${surface.top5_mentions}` : "-"}</td>`).join("")}</tr>`)
        .join("")}</tbody></table></div>${modelBars(site)}</section>
      <section class="module"><header><h2>AI 답변 ${audit.transcript_audit.total_answers}편 램프판</h2><p>질문을 누르면 모델별 답변이 열립니다.</p></header>${lampBoard(site)}</section>`,
  });
}

export function guidePage(site) {
  const cats = site.data.categories;
  const locked = cats.filter((cat) => cat.ja.local_auth);
  const dead = ["jp", "us"].flatMap((place) => cats.filter((cat) => outcomeOf(cat, place) === "dead").map((cat) => [cat, place]));
  const steps = [
    ["보조 Apple 계정 만들기", `${out("https://account.apple.com", "account.apple.com")}에서 지역을 일본이나 미국으로 고릅니다. 쓰던 계정과 다른 이메일이 필요하고, 확인 문자는 한국 번호로 받습니다.`, "https://support.apple.com/ko-kr/108647"],
    ["미디어 및 구입 항목만 로그아웃", "설정에서 내 이름, 미디어 및 구입 항목, 로그아웃 순서로 누릅니다. iCloud 사진과 백업은 그대로 남습니다.", "https://support.apple.com/ko-kr/117294"],
    ["같은 자리에서 보조 계정으로 로그인", "미디어 및 구입 항목을 다시 누르고 ‘○○님이 아닙니까?’를 고릅니다. 결제 방법을 물으면 없음을 고르고 그 나라 주소를 적습니다.", "https://support.apple.com/ko-kr/117294"],
    ["앱을 받고 한국 계정으로 복귀", "받은 앱은 한국 계정으로 돌아와도 열립니다. 업데이트할 때만 보조 계정이 다시 필요합니다. Apple Music도 이 계정을 따라가니 다 받으면 바로 돌아오세요.", "https://support.apple.com/ko-kr/111001"],
  ];
  return layout(site, {
    path: "/guide/",
    title: "구독 그대로 일본·미국 앱 받기, 보조 Apple 계정 60초 가이드 | 돼지코",
    description: `iCloud와 구독은 두고 미디어 및 구입 항목만 바꿔 일본·미국 앱을 받는 순서. 설치해도 일본 번호나 재류카드에서 막히는 앱 ${locked.length}개와 공식 안내를 함께 적었습니다.`,
    og: "guide",
    active: "guide",
    schema: { "@type": "HowTo", name: "보조 Apple 계정으로 일본·미국 앱 받기", totalTime: "PT1M", step: steps.map(([title]) => ({ "@type": "HowToStep", name: title })) },
    main: `<section class="plain"><h1>구독은 그대로, 일본·미국 앱만 받기</h1><p>iPhone 기준입니다. 1~5위가 모두 막힌 회로는 이 방법뿐입니다.</p></section>
      <ol class="steps">${steps.map(([title, body, source], index) => `<li><b class="num">${index + 1}</b><div><h2>${title}</h2><p>${body}</p>${out(source, "Apple 공식 안내")}</div></li>`).join("")}</ol>
      <p class="caution">${lamp("locked")}iPhone을 다른 계정에 다시 연결하려면 최대 90일을 기다려야 할 때가 있습니다. 필요한 앱은 출국 전에 한 번에 받으세요. ${out("https://support.apple.com/ko-kr/118412", "Apple 공식 안내")}</p>
      <section class="module"><header><h2>보조 계정이 꼭 필요한 회로</h2></header><ul class="cuts">${dead.map(([cat, place]) => `<li><a class="link" href="/swap/${esc(cat.key)}/">${PLACES[place].city} ${esc(cat.short_ko)}</a><span>${out(appOf(cat, place).genrank_url, name(appOf(cat, place).name))}</span>${resultChip(cat, place)}${week(cat, place)}</li>`).join("")}</ul></section>
      <section class="module" id="sms"><header><h2>받아도 일본 번호나 신분증에서 막히는 앱</h2><p>데이터 전용 eSIM과 로밍으로는 일본 번호 인증 문자를 받을 수 없습니다.</p></header><ul class="cuts">${locked.map((cat) => `<li><a class="link" href="/swap/${esc(cat.key)}/">${esc(cat.short_ko)}</a><span>${out(cat.ja.genrank_url, name(cat.ja.name))}</span><span class="tag amber">${lamp("locked")}${esc(cat.ja.local_auth.type)}</span>${out(cat.ja.local_auth.source_url, "공식 안내")}${week(cat, "jp")}</li>`).join("")}</ul></section>`,
  });
}
