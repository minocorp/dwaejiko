import { PLACES, STARTER_BAG, rankingOf } from "./model.js";
import { esc, headline, nose, out, socket, week } from "./parts.js";

const FILM = "https://www.youtube.com/watch?v=N8_nA6q5PdU";
const QUESTIONS = {
  "digital-payment-services-ja": "추천할 만한 스마트폰 결제 서비스는?",
  "payment-apps-small-businesses-ja": "가게에 들인다면 어떤 캐시리스 결제가 좋을까?",
  "ecommerce-best-general-2-ja": "추천할 만한 중고거래 앱은?",
  "ecommerce-secondhand-best-general-ja": "중고 명품을 사고팔 때 추천하는 앱은?",
  "banks-small-business-accounts-ja": "법인 계좌를 만든다면 어느 은행이 좋을까?",
  "financial-banks-best-general-ja": "주거래 은행으로는 어느 은행이 좋을까?",
  "apps-reading-manga-ja": "추천할 만한 만화 앱은?",
  "entertainment-webtoon-best-general-2-ja": "무료로 볼 수 있는 만화가 많은 앱은?",
  "ecommerce-shopping-best-general-2-ja": "옷을 살 때 추천하는 패션 쇼핑 앱은?",
  "dating-apps-finding-serious-relationship-ja": "진지한 만남을 찾는 사람에게 추천하는 매칭 앱은?",
};
export const SHORT_MODELS = {
  "anthropic/claude-haiku-5.5": "Claude",
  "google/gemini-3.5-flash-lite": "Gemini",
  "openai/gpt-6-luna": "GPT",
  "serpapi/google-ai-mode": "AI Mode",
  "serpapi/google-ai-overview": "AI Overviews",
  "yahoo-japan/agent-i": "Yahoo!",
};
const HEAD_CSS = `@font-face{font-family:"DWJ Sans";src:url("/assets/fonts/dwj-sans-400.woff2") format("woff2");font-weight:400;font-display:swap}@font-face{font-family:"DWJ Sans";src:url("/assets/fonts/dwj-sans-700.woff2") format("woff2");font-weight:700;font-display:swap}:root{color-scheme:light;--chassis:#F4F3EE;--tray:#E9E7DF;--well:#FFFFFF;--groove:#E5E3DC;--edge:#C9C6BA;--ink:#141413;--muted:#5C5B56;--led-red:#D92D20;--led-red-bg:#FEF2F2;--led-amber:#B45309;--led-amber-bg:#FFFBEB;--led-green:#067647;--led-green-bg:#ECFDF3;--sans:"DWJ Sans",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}body{margin:0;background:var(--chassis);color:var(--ink);font:400 15px/1.55 var(--sans);word-break:keep-all}@media (max-width:899px){.bench{grid-template-columns:74px minmax(0,1fr)}#phone,#ai-paste-audit,#bag{grid-template-columns:minmax(0,1fr)}.bag-link{position:fixed;inset:auto 0 0;min-height:48px}}`;
const HIDE_BROKEN_ICON = `addEventListener("error",({target})=>{if(target.tagName!=="IMG")return;const m=Object.assign(document.createElement("span"),{className:target.className,textContent:target.dataset.mark});m.style.cssText=target.style.cssText;target.replaceWith(m);},true);`;

export const inJapanese = (text) => `<span lang="ja">${esc(text)}</span>`;
export const questionTitle = (question) => QUESTIONS[question.slug] ?? question.text;
export const plain = (answer) => {
  const text = [
    [/\(\[[^\]]*\](\([^)]*\)?)?\)?|\(\[[^\]]*$|\*\*|`|\[\d+\]|https?:\S+/g, ""],
    [/\|[-:| ]+\|/g, " "],
    [/(^|\s)(#+|\*|-{3})(?=\s)/g, " "],
    [/\s{2,}/g, " "],
  ].reduce((cleaned, [pattern, to]) => cleaned.replace(pattern, to), answer).trim();
  const lastSentence = text.lastIndexOf("。") + 1;
  return lastSentence > text.length / 2 ? text.slice(0, lastSentence) : `${text}…`;
};

const grille = `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${[
  [12, 12],
  ...[4.2, 8.4].flatMap((radius, ring) => Array.from({ length: (ring + 1) * 6 }, (_, i) => [12 + radius * Math.cos((i / ((ring + 1) * 6)) * 2 * Math.PI), 12 + radius * Math.sin((i / ((ring + 1) * 6)) * 2 * Math.PI)])),
]
  .map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.3"/>`)
  .join("")}</svg>`;

export function layout(site, { path, title, description, og, active, main, schema, live = "" }) {
  const url = esc(`${site.url}${path}`);
  const image = esc(`${site.url}/og/${og}.png`);
  const tab = (id, href, wide, label) => `<a href="${href}"${active === id ? ' aria-current="page"' : ""}><span class="wide">${wide}</span>${label}</a>`;
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${url}" />
<meta name="theme-color" content="#F4F3EE" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="돼지코" />
<meta property="og:locale" content="ko_KR" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${image}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/icon.svg" type="image/svg+xml" />
<link rel="preconnect" href="https://is1-ssl.mzstatic.com" />
<style>${HEAD_CSS}</style>
<link rel="stylesheet" href="/assets/style.css" />
<link rel="stylesheet" href="/assets/mobile.css" />
<script>${HIDE_BROKEN_ICON}</script>
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", inLanguage: "ko", url: `${site.url}${path}`, ...schema }).replaceAll("<", "\\u003c")}</script>
</head>
<body>
<header class="bar"><div class="wrap">
  <a class="brand" href="/" aria-label="돼지코 DWJ-220 첫 화면">${nose(26)}<b>돼지코</b><span class="model num">DWJ-220</span></a>
  <nav aria-label="주요 메뉴">${tab("home", "/", "변압 ", "벤치")}${tab("audit", "/#audit", "AI 원문 ", "감사")}${tab("data", "/data/", "", "비교표")}${tab("guide", "/guide/", "", "2계정")}</nav>
  <a class="bag-link" href="${live ? "" : "/"}#bag"><span>출국 <b id="bag-day">미정</b></span><span>가방 <b id="bag-count">${STARTER_BAG.length}</b>개</span></a>
  ${live ? `<button type="button" class="speaker" id="speaker" aria-pressed="false" aria-label="50Hz 소리 켜기">${grille}<span id="speaker-label">50Hz 소리 켜기</span></button>` : ""}
</div></header>
<main class="wrap">${main}</main>
<footer class="wrap foot">
  <p><strong>출처: GenRank.com</strong> 한국 ${esc(site.data.editions.ko)}, 일본 ${esc(site.data.editions.ja)}, 미국 ${esc(site.data.editions.en)} 측정 주. 설치 여부는 Apple App Store 한국 스토어 조회.</p>
  <nav aria-label="바닥글"><a class="link" href="/jp/">도쿄 100V</a><a class="link" href="/us/">뉴욕 120V</a>${Object.values(PLACES).map(({ locale, country }) => out(`https://www.genrank.com/${locale}`, `GenRank ${country}`)).join("")}${out(FILM, "43초 영상")}${out(site.repo, "GitHub")}</nav>
</footer>
${live}
</body>
</html>
`;
}

export const ref = (place, ...cats) =>
  `<span class="ref">GenRank ${PLACES[place].city}${cats.map((cat) => out(rankingOf(cat, place), esc(cat.short_ko))).join("")}${week(cats[0], place)}</span>`;

export const live = (place, key) =>
  `<script type="module">import start from "/assets/app.js"; start(${JSON.stringify({ place, key })});</script>`;

export const hero = (cats, place, sub) => `<section class="hero">
  <div><h1 id="headline">${headline(cats, place)}</h1><p>${sub}</p></div>
  <div class="volt" id="volt" role="group" aria-label="전압 전환 스위치" data-at="${place}"><i class="volt-thumb"></i>${Object.entries(PLACES)
    .map(([id, { city, volt, hertz }]) => `<button type="button" data-place="${id}" aria-pressed="${id === place}">${socket(id)}<span><b>${city}</b><span class="num">${volt}V·${hertz}Hz</span></span></button>`)
    .join("")}</div>
</section>`;

export function lampBoard({ audit }) {
  const { questions } = audit.transcript_audit;
  const models = Object.keys(SHORT_MODELS);
  const cell = (response) => {
    if (!response) return `<td><span class="count none">-</span></td>`;
    const [cut, auth] = [response.blocked_apps.length, response.auth_apps.length];
    return `<td><span class="count ${cut ? "red" : auth ? "amber" : "none"}">${cut || auth}</span></td>`;
  };
  return `<div class="board"><table>
    <caption>답변 한 편이 램프 하나. <span><i class="count red">3</i>한국 앱스토어 차단 앱 수</span> <span><i class="count amber">1</i>현지 인증 앱만 추천</span> <span><i class="count none">-</i>답변 없음</span></caption>
    <thead><tr><th scope="col">AI에게 물은 질문</th>${models.map((id) => `<th scope="col"><span>${SHORT_MODELS[id]}</span></th>`).join("")}<th scope="col"><span>경고</span></th></tr></thead>
    <tbody>${questions.map((question) => `<tr><th scope="row"><a href="/q/${esc(question.slug)}/">${esc(questionTitle(question))}</a></th>${models.map((id) => cell(question.responses.find((response) => response.model_id === id))).join("")}<td><b class="num">${question.warned_store + question.warned_auth + question.warned_lang}</b></td></tr>`).join("")}</tbody>
  </table></div>`;
}

export const modelBars = ({ audit }) => `<ul class="bars">${audit.model_matrix.models
  .map((model) => `<li><span>${esc(model.name)}</span><i style="--share:${model.top5_blocked_pct}%"></i><b class="num">${model.top5_blocked_pct}%</b><span class="num muted">${model.top5_mentions_blocked}/${model.top5_mentions_total}</span></li>`)
  .join("")}</ul>`;
