import { isSoundOn, playBreaker, playFlap, tuneMains, turnSoundOff, turnSoundOn } from "./audio.js";
import { mountCircuit } from "./circuit.js";
import { FILTERS, PHONES, PLACES, askAgain, blockedNames, bypassOf, clockDay, dayPlan, inspectAnswer, nextMonday, slotsOf, tally } from "./model.js";
import { answerReport, dayWire, flap, headline, mondayLog, panel, phoneVerdict, quickTests, rack, readout, sourcePlate, volts } from "./parts.js";
import { bagRow, bagTitle, buildCalendar, checklist, countdown, daysLeft, drawCard, readBag, readChanges, saveBag, saveFile, tripHash } from "./retention.js";
import data from "./snapshot.js";
import { STATE_COPY, copyText, watchLatest } from "./status.js";

const $ = (id) => document.getElementById(id);
const paint = (id, html) => {
  if ($(id)) $(id).innerHTML = html;
};
const press = (selector, test) => document.querySelectorAll(selector).forEach((button) => button.setAttribute("aria-pressed", test(button.dataset)));

export default function start(initial) {
  const state = { ...initial, rank: 1, filter: "all", query: "", phone: "trip", apps: [...PHONES.trip.keys], off: new Set(), plugged: false, landed: false };
  const find = (key) => data.categories.find((cat) => cat.key === key);
  const bag = readBag(data.categories, initial.place);
  const dest = () => (state.place === "kr" ? bag.trip : state.place);
  const phoneCats = () => state.apps.filter((key) => !state.off.has(key)).map(find);
  const tripUrl = () => `${location.origin}/${tripHash(bag)}`;

  function showReadout() {
    const cat = find(state.key);
    const slot = slotsOf(cat, state.place).find(({ rank }) => rank === state.rank);
    paint("readout", readout(cat, state.place, state.rank, bag.items.includes(state.key)));
    $("plug").setAttribute("aria-valuenow", state.rank);
    $("plug").setAttribute("aria-valuetext", `${state.rank}위 ${slot.name}`);
  }

  function showBench() {
    const cat = find(state.key);
    $("bench").dataset.place = state.place;
    paint("source", sourcePlate(cat, data.categories));
    paint("tests", quickTests(data.categories, state.key, state.place));
    paint("rack", rack(cat, state.place));
    $("core-volt").textContent = volts(state.place);
    $("bench-note").textContent = "";
    state.rank = 1;
    showReadout();
  }

  function showPanel() {
    const needle = state.query.trim().toLowerCase();
    const words = (cat) => [cat.short_ko, cat.name_ko, cat.ko.name, ...slotsOf(cat, dest()).flatMap(({ name }) => [name, ...(data.aliases[name] ?? [])])].join(" ").toLowerCase();
    const shown = data.categories.filter((cat) => FILTERS[state.filter][1](cat, dest()) && words(cat).includes(needle));
    paint("rails", panel(shown, dest(), new Set(bag.items)));
    $("empty-circuit").hidden = shown.length > 0;
    $("empty-query").textContent = needle ? `“${state.query.trim()}”` : FILTERS[state.filter][0];
    press("[data-filter]", ({ filter }) => filter === state.filter);
    document.querySelectorAll("[data-filter] b").forEach((count) => {
      const [, test] = FILTERS[count.parentElement.dataset.filter];
      count.textContent = data.categories.filter((cat) => test(cat, dest())).length;
    });
  }

  function showPhone({ rebuild = true } = {}) {
    if (!$("phone")) return;
    const [cats, place] = [phoneCats(), dest()];
    if (rebuild) paint("flaps", state.apps.map((key, order) => flap(find(key), place, !state.off.has(key), order)).join(""));
    $("phone-body").dataset.plugged = state.plugged;
    $("phone-body").dataset.landed = state.landed;
    $("carrier").textContent = state.landed ? "eSIM 데이터 전용" : state.plugged ? "로밍 LTE" : "KT 5G";
    const stuck = tally(cats, place).locked;
    paint("phone-verdict", phoneVerdict(cats, place) + (state.landed ? ` · <em>현지 번호·신분증 없이 ${stuck}개 가입 불가</em>` : ""));
    $("phone-plug").textContent = state.plugged ? "서울 220V로 되돌리기" : `${PLACES[place].city} ${PLACES[place].volt}V에 내 폰 꽂기`;
    paint("day", dayWire(dayPlan(cats, place), place, state.landed));
    press("[data-phone]", ({ phone }) => phone === state.phone);
  }

  function showReport() {
    if ($("paste")) paint("report", answerReport(inspectAnswer($("paste").value, data.categories, dest(), data.aliases), dest()));
  }

  function showBag() {
    const other = bag.trip === "jp" ? "us" : "jp";
    paint("bag-items", bag.items.map((key) => bagRow(find(key), bag.trip, bag.done.includes(key))).join("") || "<li>가방이 비었습니다. 아래 분전반에서 +가방을 누르세요.</li>");
    $("bag-title").textContent = bagTitle(bag);
    $("bag-flip").textContent = `내 한국 앱 그대로 ${PLACES[other].city}(${PLACES[other].volt}V)으로 갈아끼우기`;
    $("depart-date").value = bag.date;
    $("countdown").textContent = $("bag-day").textContent = countdown(bag.date);
    $("bag-count").textContent = bag.items.length;
    press(".chip[data-days]", ({ days }) => Boolean(bag.date) && daysLeft(bag.date) === Number(days));
    paint("monday", mondayLog(data, readChanges(data, bag).changes, nextMonday(new Date())));
  }

  function keepBag() {
    $("bag-note").textContent = saveBag(bag);
    showBag();
  }

  function togglePack(key) {
    bag.items = bag.items.includes(key) ? bag.items.filter((item) => item !== key) : [...bag.items, key];
    bag.trip = dest();
    keepBag();
    showReadout();
    showPanel();
  }

  function setPlace(place) {
    if (place === state.place) return;
    state.place = place;
    if (place !== "kr") bag.trip = place;
    playBreaker();
    tuneMains(PLACES[place].hertz);
    $("volt").dataset.at = place;
    $("speaker").setAttribute("aria-label", `${PLACES[place].hertz}Hz 소리 ${isSoundOn() ? "끄기" : "켜기"}`);
    if (!isSoundOn()) $("speaker-label").textContent = `${PLACES[place].hertz}Hz 소리 켜기`;
    press(".volt [data-place]", (button) => button.place === place);
    paint("headline", headline(data.categories, place));
    showBench();
    showPanel();
    showPhone();
    showReport();
    showBag();
  }

  const circuit = mountCircuit($("bench"), {
    onArrive(rank) {
      state.rank = rank;
      showReadout();
    },
    onEnter() {
      circuit.plugInto(bypassOf(find(state.key), state.place)?.rank ?? 1);
    },
  });

  function load(key, place = state.place) {
    state.key = key;
    if (place === state.place) showBench();
    else setPlace(place);
    circuit.plugInto(1);
  }

  async function toggleSound() {
    if (isSoundOn()) turnSoundOff();
    else if (!(await turnSoundOn())) {
      $("bench-note").textContent = STATE_COPY.sound;
      return;
    }
    tuneMains(PLACES[state.place].hertz);
    $("speaker").setAttribute("aria-pressed", isSoundOn());
    $("speaker-label").textContent = isSoundOn() ? "무음" : `${PLACES[state.place].hertz}Hz 소리 켜기`;
  }

  function flipPhone() {
    state.plugged = !state.plugged;
    showPhone({ rebuild: false });
    state.apps.forEach((_, order) => setTimeout(playFlap, order * 45));
  }

  function openCard() {
    const place = dest();
    drawCard($("card-canvas"), phoneCats(), place, bag.date, data.editions[PLACES[place].side]);
    $("card").showModal();
  }

  const cardFile = () => new Promise((resolve) => $("card-canvas").toBlob((blob) => resolve(new File([blob], `dwaejiko-${dest()}.png`, { type: "image/png" })), "image/png"));

  async function shareCard() {
    const file = await cardFile();
    if (!navigator.canShare?.({ files: [file] })) return saveFile(file, file.name);
    return navigator.share({ files: [file], text: `출처: GenRank.com ${tripUrl()}` }).catch(() => {});
  }

  function saveCalendar() {
    if (!bag.date) {
      $("bag-note").textContent = "출국일을 먼저 골라 주세요.";
      $("depart-date").focus();
      return;
    }
    const { text, late } = buildCalendar(data, bag, tripUrl());
    saveFile(new Blob([text], { type: "text/calendar;charset=utf-8" }), `dwaejiko-${bag.trip}-${bag.date}.ics`);
    $("bag-note").textContent = late ? "전날 밤 8시가 지나 15분 뒤 알림으로 저장했습니다." : "출국 전날 밤 8시 알림을 저장했습니다. 받은 파일을 열면 캘린더에 들어갑니다.";
  }

  const ask = () => copyText(askAgain(dest(), [find(state.key).short_ko], blockedNames(find(state.key), dest())), $("bench-note"), "문장을 복사했습니다. 쓰던 AI 대화창에 붙여 넣으세요.");

  function askAboutPaste() {
    const { found } = inspectAnswer($("paste").value, data.categories, dest(), data.aliases);
    const topics = [...new Set(found.map(({ cat }) => cat.short_ko))];
    const banned = found.filter(({ slot }) => slot.state === "blocked").map(({ slot }) => slot.name);
    copyText(askAgain(dest(), topics.length ? topics : ["여행"], banned), $("reask-note"), "문장을 복사했습니다. 쓰던 AI 대화창에 붙여 넣으세요.");
  }

  function search(query, filter = state.filter) {
    Object.assign(state, { query, filter });
    $("search").value = query;
    showPanel();
  }

  const clicks = {
    place: ({ place }) => {
      setPlace(place);
      circuit.plugInto(1);
    },
    load: ({ load: key, to }) => {
      load(key, to ?? dest());
      $("bench").scrollIntoView({ block: "start" });
    },
    plug: ({ plug }) => circuit.plugInto(Number(plug)),
    pack: ({ pack }) => togglePack(pack),
    ask,
    filter: ({ filter }) => search(state.query, filter),
    find: ({ find: word }) => search(word, "all"),
    reset: () => search("", "all"),
    flap: ({ flap: key }) => {
      if (!state.off.delete(key)) state.off.add(key);
      document.querySelector(`[data-flap="${key}"]`).setAttribute("aria-pressed", !state.off.has(key));
      showPhone({ rebuild: false });
    },
    phone: ({ phone }) => {
      Object.assign(state, { phone, apps: [...PHONES[phone].keys], off: new Set() });
      setPlace(PHONES[phone].place);
      showPhone();
      circuit.rest();
    },
    sample: ({ sample }) => {
      $("paste").value = data.samples[sample].text;
      showReport();
    },
    accept: () => {
      readChanges(data, bag).accept();
      showBag();
    },
    days: ({ days }) => {
      const day = new Date();
      day.setDate(day.getDate() + Number(days));
      bag.date = clockDay(day);
      keepBag();
    },
  };
  document.addEventListener("click", (event) => {
    const target = event.target.closest("button, a[data-load]");
    const action = Object.keys(clicks).find((key) => target && key in target.dataset);
    if (!action || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    clicks[action](target.dataset);
  });

  const on = (id, type, handler) => $(id)?.addEventListener(type, handler);
  document.addEventListener("change", ({ target }) => {
    if (target.id === "pick") load(target.value);
    if (target.dataset.done) {
      bag.done = target.checked ? [...bag.done, target.dataset.done] : bag.done.filter((key) => key !== target.dataset.done);
      keepBag();
    }
  });
  on("speaker", "click", toggleSound);
  on("search", "input", ({ target }) => search(target.value));
  on("phone-plug", "click", flipPhone);
  on("phone-add", "change", ({ target }) => {
    state.off.delete(target.value);
    if (target.value && !state.apps.includes(target.value)) state.apps.push(target.value);
    target.value = "";
    showPhone();
  });
  on("landed", "change", ({ target }) => {
    state.landed = target.checked;
    showPhone({ rebuild: false });
  });
  on("card-open", "click", openCard);
  on("card-close", "click", () => $("card").close());
  on("card-save", "click", async () => saveFile(await cardFile(), `dwaejiko-${dest()}.png`));
  on("card-share", "click", shareCard);
  on("paste", "input", showReport);
  on("reask", "click", askAboutPaste);
  on("depart-date", "change", ({ target }) => {
    bag.date = target.value;
    keepBag();
  });
  on("bag-ics", "click", saveCalendar);
  on("bag-copy", "click", () => copyText(checklist(data, bag, tripUrl()), $("bag-note"), `앱 ${bag.items.length}개 체크리스트를 복사했습니다.`));
  on("bag-share", "click", () => copyText(tripUrl(), $("bag-note"), "여행 링크를 복사했습니다. 카카오톡 나와의 채팅에 붙여 두면 다시 열 수 있습니다."));
  on("bag-flip", "click", () => {
    setPlace(bag.trip === "jp" ? "us" : "jp");
    keepBag();
    circuit.rest();
  });

  const wanted = new URLSearchParams(location.hash.slice(1));
  if (find(wanted.get("plug"))) load(wanted.get("plug"), wanted.get("to") === "us" ? "us" : "jp");
  else {
    if (bag.own && location.pathname === "/") setPlace(bag.trip);
    circuit.plugInto(state.rank, { hand: false });
  }
  if (bag.own) showPanel();
  showBag();

  const preview = watchLatest(
    () => data,
    (fresh) => {
      Object.assign(data, fresh);
      paint("headline", headline(data.categories, state.place));
      showBench();
      showPanel();
      showPhone();
      showReport();
      showBag();
      circuit.rest();
    }
  );
  if (preview === "empty") search("없는 앱");
}
