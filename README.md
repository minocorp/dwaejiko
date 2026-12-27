# 돼지코 DWJ-220

출국 전날 밤, 한국 앱 플러그를 도쿄 100V·뉴욕 120V 콘센트에 직접 꽂아 보고 끊기는 앱을 한국 계정으로 받을 수 있는 앱으로 갈아끼우는 물리 변압 벤치입니다.

- 열기: https://dwaejiko.minocorp.io (개별 회로 예시: [/swap/services-financial-payments/](https://dwaejiko.minocorp.io/swap/services-financial-payments/), 질문 원문 감사 예시: [/q/digital-payment-services-ja/](https://dwaejiko.minocorp.io/q/digital-payment-services-ja/), 비교표: [/data/](https://dwaejiko.minocorp.io/data/))
- 43초 영상: https://www.youtube.com/watch?v=N8_nA6q5PdU
- **출처: GenRank.com** (한국 `2026-12-20`, 일본·미국 `2026-11-29` 측정 주), 설치 여부는 Apple App Store 한국 스토어 조회

핵심 경험:
- **물리 플러그·케이블 변압 벤치 (`/`):** 220V 플러그를 끌어 100V·120V 1~5위 콘센트에 꽂으면 한국 앱스토어에 없는 앱에서 고무 케이블이 끊어지고 불꽃이 튀며, 한국 계정 대안(`#3 Wise` 등)에 꽂으면 50Hz 전원 험이 화음으로 풀립니다.
- **내 출국 가방·D-day `.ics`·월요일 변동 추적 (`/#bag`):** 첫 화면에 바로 열린 가방에 앱을 담고 출국일을 넣으면 전날 밤 8시 캘린더 알림(`.ics`)과 `localStorage`+링크 저장, 매주 월요일 GenRank·앱스토어 변동 비교가 작동합니다.
- **내 폰 홈화면 꽂아보기 (`/#phone`):** 쓰는 한국 앱만 켜 두고 도쿄 100V에 꽂으면 12개 앱이 뒤집히며 공항에서 호텔까지 24시간 단선 순서와 1080×1350 PNG 처방전 카드를 만듭니다.

<img src="docs/phone.png" width="220" alt="휴대폰 첫 화면"> <img src="docs/desktop.png" width="600" alt="PC 첫 화면">

## 실행

```bash
bun install
bun run build:all    # HTML 47쪽, 공유 그림 47장, 검사
bun run serve        # http://localhost:4173
```

데이터 갱신. 키는 환경 변수로만 읽습니다.

```bash
export GENRANK_API_KEY=...
bun run sync:genrank && bun run sync:itunes && bun run sync:audit
```

화면 점검. Playwright는 저장소에 넣지 않습니다.

```bash
bun add --no-save playwright && bunx playwright install chromium
bun run audit:phone
```

## 쓴 GenRank.com API v2

| 경로 | 얻는 것 | 코드 |
|---|---|---|
| `GET /api/v2/runs?language={ko,ja,en}&scope=national&weeks=4` | 새 측정 주가 나왔는지 | `scripts/sync_genrank.py` `latest_weeks` |
| `GET /api/v2/categories?language={ko,ja,en}&limit=1000` | 공통 소비자 카테고리 76개의 나라별 1위 | `scripts/sync_genrank.py` `count_different_leaders` |
| `GET /api/v2/categories/{key}/rankings?language={ko,ja,en}&limit=10` | 32회로의 1~10위 | `scripts/sync_genrank.py` `refresh` |
| `GET /api/v2/categories/{key}/matrix?language=ja&limit=15` | AI 모델별 앱 언급 횟수 | `scripts/audit_answers.py` `count_mentions` |
| `GET /api/v2/questions/results?slugs={10개}&language=ja` | AI 답변 원문 56편 | `scripts/audit_answers.py` `read_answers` |

응답은 `data/`에 저장해 두고 씁니다. `.github/workflows/weekly-sync.yml`이 월요일과 화요일 05:00(한국 시간)에 측정 주를 확인해 바뀐 나라만 다시 받고 배포합니다. 호출 한도에 걸리거나 오류가 나면 마지막 순위를 지키고 `data/sync_status.json`에 적어 화면에 알립니다.

함께 쓴 데이터: Apple iTunes Search·Lookup API(한국 스토어 등록, 지원 언어, 아이콘), PayPay·メルカリ·楽天銀行·SBI証券·GMOコイン·Pairs 공식 도움말의 가입 조건.

## 데이터에서 찾은 것

1. **3박4일은 6/7 통과, 살기 시작하면 0/11 전멸.** 한국 앱스토어 설치, 한국어, 현지 인증 없음을 모두 넘은 도쿄 1위 앱은 단기여행 85.7%(6/7), 핵심생활 0.0%(0/11)입니다. 지리적으로 10배 가까운 도쿄의 장벽이 뉴욕 핵심생활(45.5%, 5/11)보다 훨씬 높습니다. 근거: [지도](https://www.genrank.com/ja-jp/c/software-lifestyle-navigation), [은행](https://www.genrank.com/ja-jp/c/services-financial-banks), `2026-11-29`.
2. **한국 회사가 만든 해외 1위도 한국 계정에는 막힘.** 도쿄 웹툰 1위 ピッコマ(카카오)와 3위 LINEマンガ(네이버)를 포함해 1~5위가 모두 차단이고, 뉴욕 1위 WEBTOON(네이버)은 한국어가 있는데도 차단입니다. 근거: [도쿄 웹툰](https://www.genrank.com/ja-jp/c/software-entertainment-webtoon), [뉴욕 웹툰](https://www.genrank.com/en-us/c/software-entertainment-webtoon), `2026-11-29`.
3. **차단 앱을 권한 AI 답변 48편 중 경고는 0편.** 일본어 질문 10개에 AI 6곳이 낸 답변 원문 56편 중 48편(85.7%)이 한국 앱스토어 차단 앱을, 38편이 일본 번호나 재류카드 필수 앱을 권했지만 경고는 모두 0편이었고 7편은 일본 앱스토어 주소를 직접 인용했습니다. 근거: [스마트폰 결제](https://www.genrank.com/ja-jp/q/digital-payment-services-ja), [중고거래](https://www.genrank.com/ja-jp/q/ecommerce-best-general-2-ja), [만화 앱](https://www.genrank.com/ja-jp/q/apps-reading-manga-ja), `2026-11-29`.
4. **한국 1위 32개 중 20개(62.5%)는 도쿄와 뉴욕 10위 안에 없음.** 핵심생활은 10/11(90.9%). 도쿄에서 막힌 14개 중 11개는 2~5위에 대안이 있지만 그중 9개(81.8%)는 한국어가 없습니다. 공통 카테고리 76개로 넓히면 한국과 일본은 68개(89.5%), 한국과 미국은 63개(82.9%)의 1위가 다릅니다.

모델별 1~5위 차단 앱 추천 비율: GPT-6 Luna 78.7%(48/61), Gemini 3.5 Flash-Lite 77.6%(59/76), Google AI Overviews 75.6%(59/78), Claude Haiku 5.5 74.4%(64/86), Google AI Mode 72.7%(48/66), Yahoo! JAPAN Agent i 67.4%(31/46).

## 심사 항목마다 볼 곳

| 항목 | 화면 | 코드 |
|---|---|---|
| 독창성 | 첫 화면 변압 벤치(플러그 끌기, 단선 불꽃, 50Hz 화음) + 내 폰 홈화면 뒤집기 | `src/circuit.js` `mountCircuit`, `src/audio.js` `playSnapSpark` `playPlugConnect` |
| 데이터의 새 쓰임 | 3박4일 vs 핵심생활 0/11, 한국산 역차단, AI 원문 0/48 `/#audit`, 질문 10쪽 `/q/{slug}/` | `scripts/audit_answers.py` `read_answers` `survival`, `src/home.mjs` `findings`, `src/pages.mjs` `questionPage` |
| 사용자와 문제 | 첫 줄, 첫 화면 상시 출국 가방, D-day `.ics`, 매주 월요일 변동 추적 `/#bag` | `src/home.mjs` `homePage` `bagBay`, `src/retention.js` `readChanges` `buildCalendar` |
| 핵심 기능 | 우회 꽂기, App Store 열기, 가방 담기, AI에게 되묻기, 내 폰 꽂아보기, 처방전 PNG 카드 | `src/model.js` `bypassOf` `askAgain`, `src/parts.js` `readout`, `src/retention.js` `drawCard` |
| 디자인과 만듦새 | 모든 페이지 첫 HTML `<style>`에 압축 CSS 전부 인라인 + 아래 휴대폰 실측 | `src/style.css`, `src/mobile.css`, `scripts/phone_audit.mjs` |
| 검색 노출 | `/`, `/jp/`, `/us/`, `/data/`, `/guide/`, `/swap/{key}/` 32쪽, `/q/{slug}/` 10쪽. 페이지마다 고유 제목·설명·OG | `src/build.mjs` `build`, `src/layout.mjs` `layout`, `src/pages.mjs`, `scripts/gen_og.mjs`, `scripts/verify.mjs` |
| GenRank.com 연결 | 모든 순위·앱·가방·분전반·질문 옆 `GenRank.com` 딥링크와 측정 주 | `src/parts.js` `rack` `breaker` `sourcePlate`, `src/retention.js` `bagRow`, `.github/workflows/weekly-sync.yml` |
| 안정성 | 측정 주 아래 상태 줄, 검색 결과 없음 상자, `?state=empty|slow|error` 미리보기 | `src/status.js` `STATE_COPY` `checkLatest`, `scripts/verify.mjs` |

## 디자인·SEO·오류 처리 실제 코드 발췌

디자인과 휴대폰 규칙(`src/style.css`, `src/mobile.css` — 빌드 시 47개 페이지 첫 HTML `<style>`에 전부 인라인):

```css
:root { --chassis: #F4F3EE; --well: #FFFFFF; --ink: #141413; --muted: #5C5B56; --led-red: #D92D20; --led-amber: #B45309; --led-green: #067647; --sans: "DWJ Sans", Pretendard, sans-serif; }
@media (max-width: 899px) { .bench { grid-template-columns: 74px minmax(0, 1fr); } .bag-link { position: fixed; inset: auto 0 0; min-height: 48px; } #phone, #bag { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 640px) { .wrap { padding-inline: 16px; } .volt button { min-height: 46px; } .bench .acts { display: grid; grid-template-columns: 1fr 1fr; } }
```

페이지별 고유 제목·설명·공유 그림(`src/pages.mjs` `swapPage`, `questionPage`):

```js
export function swapPage(site, cat) {
  return layout(site, { path: `/swap/${cat.key}/`, title: `${cat.short_ko}: ${cat.ko.name} → 도쿄 ${cat.ja.name}, 뉴욕 ${cat.en.name} | 돼지코`, description: `${cat.name_ko} 한국 1위 ${cat.ko.name}...`, og: `swap-${cat.key}`, ... });
}
export function questionPage(site, question) {
  return layout(site, { path: `/q/${question.slug}/`, title: `“${title}” AI 답변 ${total}편, 한국 계정 경고 ${warned}편 | 돼지코`, description: `일본어 질문 “${question.text}”에 AI ${total}곳이 답한 원문...`, og: `q-${question.slug}`, ... });
}
```

빈 결과·1.2초 지연·오프라인·서버 오류·월요일 갱신 실패 처리(`src/status.js`):

```js
const SLOW_MS = 1200;
const GIVE_UP_MS = 8000;
async function checkLatest(current, onUpdate) {
  showState("checking");
  const slow = setTimeout(showState, SLOW_MS, "slow");
  try {
    const status = await readJson("/data/status.json");
    const changed = status.checked_at !== current.status.checked_at;
    if (changed) onUpdate({ ...(await readJson("/data/dataset.json")), status });
    showState(status.state === "degraded" ? "degraded" : changed ? "updated" : "ok");
  } catch { showState(navigator.onLine ? "error" : "offline"); }
  finally { clearTimeout(slow); }
}
```

## 잘 안 될 때 화면에 나오는 말

`src/status.js`의 `STATE_COPY`에 모여 있습니다. 주소 뒤에 `?state=empty`, `?state=slow`, `?state=error`를 붙이면 바로 볼 수 있습니다.

| 상황 | 화면 문구 |
|---|---|
| 평소 | 저장해 둔 순위로 표시 중 |
| 확인 중 | 새 측정 주가 나왔는지 확인하는 중 |
| 새 측정 주 도착 | 새 측정 주를 받아 화면을 바꿨습니다. |
| 응답 1.2초 초과 | 응답이 1.2초 넘게 걸립니다. 저장해 둔 순위를 먼저 보여 드립니다. |
| 인터넷 끊김 | 인터넷이 끊겼습니다. 저장해 둔 순위로 계속 쓸 수 있습니다. |
| 서버 오류 | 최신 순위를 받지 못했습니다. 저장해 둔 순위를 보여 드립니다. (`다시 시도` 단추) |
| 월요일 갱신 실패 | 월요일 갱신이 실패했습니다. 마지막으로 성공한 측정 주를 보여 드립니다. |
| 검색 결과 없음 | 조건에 맞는 회로가 없습니다. (`초기화` 단추와 있는 회로 3개) |
| 복사 차단 | 브라우저가 복사를 막았습니다. 아래 칸을 길게 눌러 복사해 주세요. |
| 저장 차단 | 이 브라우저는 저장을 막아 두었습니다. 여행 링크를 복사해 두면 가방이 남습니다. |
| 소리 차단 | 브라우저가 소리를 막았습니다. 한 번 더 눌러 주세요. |
| 자바스크립트 꺼짐 | 자바스크립트가 꺼져 있어 꽂기와 소리는 멈춰 있습니다. 순위, 대안, 링크는 그대로 읽을 수 있습니다. |

## 휴대폰 실측

`scripts/phone_audit.mjs`가 `/`, `/data/`, `/guide/`, `/swap/services-financial-payments/`, `/q/digital-payment-services-ja/`를 폭 6가지로 열어 잰 값입니다. 누를 수 있는 것마다 가운데에서 위아래 21px 지점을 실제로 짚어 확인합니다. 조작 10가지와 장애 14가지도 함께 통과했고 콘솔 오류는 0건입니다.

| 화면 폭 | 가로 넘침 | 깨진 이미지 | 잘린 글자 | 눌리는 높이 44px 미만 |
|---:|---:|---:|---:|---:|
| 320px | 0px | 0개 | 0개 | 558개 중 0개 |
| 360px | 0px | 0개 | 0개 | 583개 중 0개 |
| 390px | 0px | 0개 | 0개 | 583개 중 0개 |
| 430px | 0px | 0개 | 0개 | 583개 중 0개 |
| 768px | 0px | 0개 | 0개 | 583개 중 0개 |
| 1280px | 0px | 0개 | 0개 | 마우스 화면 |

| 390×844 첫 화면 | y 시작 | y 끝 | 높이 |
|---|---:|---:|---:|
| 상단 바 | 0 | 52 | 52 |
| 제목 | 70 | 104 | 34 |
| 한 줄 설명 | 112 | 155 | 43 |
| 전압 스위치 | 169 | 223 | 54 |
| 측정 주와 출처 | 231 | 275 | 44 |
| 한국 앱 플러그 | 293 | 382 | 89 |
| 콘센트 1위 | 394 | 444 | 50 |
| 콘센트 3위 | 494 | 544 | 50 |
| 콘센트 5위 | 594 | 644 | 50 |
| 판정 문장 | 667 | 691 | 24 |
| 우회 단추 | 744 | 790 | 46 |
| 가방 바 | 796 | 844 | 48 |

## 글꼴과 도구

- Pretendard와 이를 줄인 DWJ Sans, Noto Sans JP. 모두 SIL OFL 1.1 (`assets/fonts/OFL.txt`)
- Antigravity, Claude Code로 조사, 코드, 문구, 점검, 시연 영상을 만들었습니다.
