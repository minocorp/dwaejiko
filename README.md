# 돼지코 (Dwaejiko)

출국 전날, 한국 앱을 도쿄(100V)·뉴욕(120V) 현지 AI 1위 앱으로 바꿔 보고 한국 App Store 차단 여부와 한국 계정 대안을 찾는 웹 도구입니다.

- 배포 주소: https://dwaejiko.minocorp.io
- **출처: GenRank.com**

## 실측 요약

GenRank 한국(`2026-12-20` 주) · 일본(`2026-11-29` 주) · 북미(`2026-11-29` 주) 지수와 Apple App Store(iOS) 공식 Lookup API 대조 결과(`data/dwaejiko_dataset.json`):

| 항목 | 수치 | 근거 |
|---|---:|---|
| 한·일 소비자 앱 1위 불일치 | **89.5%** (68 / 76개) | 공통 76개 소비자 카테고리 중 68개 불일치 |
| 한·미 소비자 앱 1위 불일치 | **82.9%** (63 / 76개) | 공통 76개 중 63개 불일치 |
| 도쿄(일본) 1위 KR 앱스토어 차단 | **43.8%** (14 / 32개) | `PayPay`, `メルカリ`, `SUUMO`, `ZOZOTOWN`, `U-NEXT`, `ピッコマ`, `楽天銀行`, `SBI証券`, `GMOコイン`, `マネーフォワード ME`, `あすけん`, `EPARKお薬手帳`, `freee会計`, `クラウドワークス` |
| 도쿄 1위 한국어 미지원 | **53.1%** (17 / 32개) | 32개 중 17개 언어 목록에 `KO` 없음 |
| 도쿄 차단 앱 중 2~5위 한국 대안 확보 | **11 / 14개** | 예: `PayPay` → `#3 Wise`, `SUUMO` → `#2 LIFULL HOME'S`, `U-NEXT` → `#3 Amazonプライム・ビデオ` |
| 뉴욕(미국) 1위 KR 앱스토어 차단 | **16.7%** (5 / 30개) | `Ally Bank`, `WEBTOON`, `Teladoc Health`, `Fidelity`, `Hinge` (웹 전용 `FreeTaxUSA`, `Google Flights` 제외 30개 기준) |
| 뉴욕 1위 한국어 미지원 | **30.0%** (9 / 30개) | 30개 중 9개 한국어 미지원 |

## 사용한 GenRank.com API v2 경로

브라우저에서 API 키를 호출하지 않고, 동기화 스크립트가 측정 주 변경 여부를 확인해 JSON 스냅샷으로 저장한 뒤 정적 HTML 37페이지로 빌드합니다.

1. `GET /api/v2/runs?language={ko|ja|en}&scope=national&weeks=4` — 3개국 최신 측정 주 확인 (`scripts/sync_genrank.py`)
2. `GET /api/v2/categories?language={ko|ja|en}&limit=1000` — 공통 76개 소비자 카테고리 1위 불일치 집계 (`scripts/sync_genrank.py`)
3. `GET /api/v2/categories/{key}/rankings?language={ko|ja|en}&limit=10` — 32개 핵심 카테고리별 1~10위 수집 (`scripts/sync_genrank.py`)

결합 데이터:
- Apple iTunes Search & Batch Lookup API (`itunes.apple.com/search`, `itunes.apple.com/lookup`) — 한국·일본·미국 App Store(iOS) 존재 여부, 아이콘, 지원 언어, 스토어 링크 (`scripts/sync_itunes.py`)
- 일본 현지 SMS·재류카드 인증 안내 — `PayPay`, `メルカリ`, `楽天銀行`, `SBI証券`, `GMOコイン`, `Pairs` 공식 고객센터 링크

## 실행 방법

```bash
bun install

# 선택: GenRank API v2 동기화 (키는 환경 변수로만 전달)
GENRANK_API_KEY="grk_..." python3 scripts/sync_genrank.py

# 선택: Apple App Store 실측 갱신
python3 scripts/sync_itunes.py

# 정적 HTML 37페이지 + OG PNG 37장 빌드 및 검증
bun run build:all

# 로컬 미리보기 (http://localhost:4173)
bun run serve
```

## 반응형·예외 상태 점검

- 폭 6가지(`320, 390, 430, 768, 900, 1280px`)에서 `/`, `/data/`, `/guide/`, `/swap/*` 가로 넘침 `0px`, 최소 터치 높이 `40px`, 깨진 이미지 `0건` 확인.
- 스타일은 모든 페이지 첫 HTML의 `<style>`에 인라인 포함(본문 대비 `18.9:1`, 보조 `5.8:1`, 차단 `4.8:1`).
- 예외 화면: 빈 검색(`초기화`), 최신 JSON 3초 지연 안내, 네트워크 실패(`다시 시도`), 웹 전용 서비스(`웹 전용`), 이미지 로드 실패(2글자 모노그램), 클립보드 복사 제한(수동 복사 `<textarea>`), 재방문 시 주간 갱신 배너.

## 출처 및 도구 고지

- 데이터 출처: **출처: GenRank.com**, Apple iTunes Search & Lookup API
- 글꼴: Pretendard (SIL OFL)
- AI 도구: 코드 작성·정적 생성기·반응형 점검 자동화에 AI 코딩 도구를 사용했으며, 기획·실측 검수·최종 편집은 참가자가 직접 수행했습니다.
