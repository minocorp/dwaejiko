export const STATE_COPY = {
  ok: "저장해 둔 순위로 표시 중",
  checking: "새 측정 주가 나왔는지 확인하는 중",
  updated: "새 측정 주를 받아 화면을 바꿨습니다.",
  slow: "응답이 1.2초 넘게 걸립니다. 저장해 둔 순위를 먼저 보여 드립니다.",
  offline: "인터넷이 끊겼습니다. 저장해 둔 순위로 계속 쓸 수 있습니다.",
  error: "최신 순위를 받지 못했습니다. 저장해 둔 순위를 보여 드립니다.",
  degraded: "월요일 갱신이 실패했습니다. 마지막으로 성공한 측정 주를 보여 드립니다.",
  empty: "조건에 맞는 회로가 없습니다.",
  clipboard: "브라우저가 복사를 막았습니다. 아래 칸을 길게 눌러 복사해 주세요.",
  storage: "이 브라우저는 저장을 막아 두었습니다. 여행 링크를 복사해 두면 가방이 남습니다.",
  sound: "브라우저가 소리를 막았습니다. 한 번 더 눌러 주세요.",
  noscript: "자바스크립트가 꺼져 있어 꽂기와 소리는 멈춰 있습니다. 순위, 대안, 링크는 그대로 읽을 수 있습니다.",
};

import { editionList } from "./parts.js";

const TONES = { slow: "amber", checking: "amber", degraded: "amber", empty: "amber", offline: "red", error: "red" };
const SLOW_MS = 1200;
const GIVE_UP_MS = 8000;

export const statusBar = (editions) => `<div class="status" id="status-bar" data-state="ok" role="status">
  <i class="lamp green"></i>
  <p><span id="status-text">${STATE_COPY.ok}</span> <span class="status-weeks">${editionList(editions)}</span> <strong>출처: GenRank.com</strong></p>
  <button type="button" class="key small" id="status-check">최신 확인</button>
  <noscript><p>${STATE_COPY.noscript}</p></noscript>
</div>`;

export const emptyCircuit = () => `<div class="empty" id="empty-circuit" role="status" hidden>
  <p><b id="empty-query"></b> ${STATE_COPY.empty}</p>
  <span>이런 회로는 있습니다</span>
  <button type="button" class="chip" data-find="PayPay">PayPay</button><button type="button" class="chip" data-find="웹툰">웹툰</button><button type="button" class="chip" data-find="택시">택시</button>
  <button type="button" class="key small" data-reset>초기화</button>
</div>`;

function showState(state) {
  const bar = document.getElementById("status-bar");
  bar.dataset.state = state;
  bar.querySelector(".lamp").className = `lamp ${TONES[state] ?? "green"}`;
  document.getElementById("status-text").textContent = STATE_COPY[state];
  document.getElementById("status-check").textContent = TONES[state] === "red" ? "다시 시도" : "최신 확인";
}

async function readJson(path) {
  const response = await fetch(path, { cache: "no-cache", signal: AbortSignal.timeout(GIVE_UP_MS) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function checkLatest(current, onUpdate) {
  showState("checking");
  const slow = setTimeout(showState, SLOW_MS, "slow");
  try {
    const status = await readJson("/data/status.json");
    const changed = status.checked_at !== current.status.checked_at;
    if (changed) onUpdate({ ...(await readJson("/data/dataset.json")), status });
    showState(status.state === "degraded" ? "degraded" : changed ? "updated" : "ok");
  } catch {
    showState(navigator.onLine ? "error" : "offline");
  } finally {
    clearTimeout(slow);
  }
}

export function watchLatest(current, onUpdate) {
  const check = () => checkLatest(current(), onUpdate);
  document.getElementById("status-check").addEventListener("click", check);
  addEventListener("online", check);
  addEventListener("offline", () => showState("offline"));
  const preview = new URLSearchParams(location.search).get("state");
  if (preview && Object.hasOwn(STATE_COPY, preview)) showState(preview);
  else check();
  return preview;
}

export async function copyText(text, note, done) {
  try {
    await navigator.clipboard.writeText(text);
    note.textContent = done;
  } catch {
    note.innerHTML = `<p>${STATE_COPY.clipboard}</p><textarea readonly rows="4" aria-label="직접 복사할 내용"></textarea>`;
    note.lastChild.value = text;
    note.lastChild.select();
  }
}
