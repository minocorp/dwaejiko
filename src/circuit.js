import { playKnock, playPlugConnect, playSnapSpark } from "./audio.js";

const NODES = 16;
const STEP = 1 / 120;
const GRAVITY = 1500;
const RECOIL = 14;
const APPROACH = 24;
const PINS_FROM = 55 / 76;
const WIRE = { ok: "live", locked: "weak", web: "dark", unknown: "dark" };
const SVG = "http://www.w3.org/2000/svg";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function smooth(points) {
  if (points.length < 2) return "";
  let path = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [a, b] = [points[i], points[i + 1]];
    path += `Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
  }
  return `${path}L${points.at(-1).x.toFixed(1)} ${points.at(-1).y.toFixed(1)}`;
}

function strands(end, before) {
  const angle = Math.atan2(end.y - before.y, end.x - before.x);
  return [-0.7, 0, 0.7]
    .map((spread) => `M${end.x.toFixed(1)} ${end.y.toFixed(1)}l${(Math.cos(angle + spread) * 8).toFixed(1)} ${(Math.sin(angle + spread) * 8).toFixed(1)}`)
    .join("");
}

export function mountCircuit(bench, { onArrive, onEnter }) {
  const part = (id) => document.getElementById(id);
  const [plug, rack, core, source, cable] = ["plug", "rack", "core", "source", "cable"].map(part);
  const [lead, ropeA, ropeB, flow, gap, fray] = cable.querySelectorAll("path");
  const spark = cable.querySelector(".spark");

  const head = { x: 0, y: 0, vx: 0, vy: 0 };
  let nodes = [];
  let slack = 0;
  let cutAt = -1;
  let rank = 1;
  let phase = "rest";
  let byHand = false;
  let grip = null;
  let frame = 0;
  let clock = 0;
  let debt = 0;
  let still = 0;
  let snapTimer = 0;

  const outlet = (wanted) => rack.querySelector(`[data-rank="${wanted}"]`);
  const size = () => ({ width: plug.offsetWidth, height: plug.offsetHeight });

  function boxOf(element) {
    const [box, base] = [element.getBoundingClientRect(), bench.getBoundingClientRect()];
    const [left, top] = [box.left - base.left, box.top - base.top];
    return { left, top, right: left + box.width, bottom: top + box.height, midX: left + box.width / 2, midY: top + box.height / 2 };
  }

  function anchor() {
    const [hub, wall] = [boxOf(core), boxOf(rack)];
    return wall.left - hub.right > 40 ? { x: hub.right, y: hub.midY, dx: 9, dy: 0 } : { x: hub.left + 13, y: hub.bottom, dx: 0, dy: 9 };
  }

  function berth(wanted, depth) {
    const [wall, { width, height }] = [boxOf(outlet(wanted)), size()];
    const x = { away: wall.left - width - APPROACH, mouth: wall.left - width, recoil: wall.left - width - RECOIL, seat: wall.left - width * PINS_FROM }[depth];
    return { x: Math.max(x, -10), y: wall.midY - height / 2 };
  }

  const tail = () => ({ x: head.x + 2, y: head.y + size().height / 2 });

  function layRope() {
    const [from, to] = [anchor(), tail()];
    nodes = Array.from({ length: NODES }, (_, i) => {
      const t = i / (NODES - 1);
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t + Math.sin(Math.PI * t) * 12;
      return { x, y, px: x, py: y };
    });
    slack = Math.hypot(to.x - from.x, to.y - from.y) * 1.1 + 14;
  }

  function moveRope() {
    const [from, to] = [anchor(), tail()];
    const reach = Math.hypot(to.x - from.x, to.y - from.y) * 1.1 + 14;
    if (cutAt < 0) slack += (reach - slack) * 0.06;
    const link = slack / (NODES - 1);
    for (const node of nodes) {
      const [vx, vy] = [(node.x - node.px) * 0.968, (node.y - node.py) * 0.968];
      [node.px, node.py] = [node.x, node.y];
      node.x += vx;
      node.y += vy + GRAVITY * STEP * STEP;
    }
    for (let pass = 0; pass < 14; pass += 1) {
      Object.assign(nodes[0], { x: from.x, y: from.y });
      Object.assign(nodes[1], { x: from.x + from.dx, y: from.y + from.dy });
      Object.assign(nodes[NODES - 2], { x: to.x - 8, y: to.y });
      Object.assign(nodes[NODES - 1], to);
      for (const [span, grip, length] of [[3, 0.1, link * 2.9], [2, 0.18, link * 1.96], [1, 0.5, link]]) {
        for (let i = 0; i + span < NODES; i += 1) {
          if (cutAt >= i && cutAt < i + span) continue;
          const [a, b] = [nodes[i], nodes[i + span]];
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const distance = Math.hypot(dx, dy) || 1;
          const pull = ((distance - length) / distance) * grip;
          a.x += dx * pull;
          a.y += dy * pull;
          b.x -= dx * pull;
          b.y -= dy * pull;
        }
      }
    }
  }

  function moveHead() {
    if (phase === "drag") return;
    const wanted = phase === "fly" ? "away" : phase === "push" ? "mouth" : phase === "seat" ? "seat" : outlet(rank).dataset.state === "blocked" ? "recoil" : "seat";
    const goal = berth(rank, wanted);
    const [pull, drag] = phase === "push" ? [900, 26] : [520, 38];
    head.vx += ((goal.x - head.x) * pull - head.vx * drag) * STEP;
    head.vy += ((goal.y - head.y) * pull - head.vy * drag) * STEP;
    head.x += head.vx * STEP;
    head.y += head.vy * STEP;
    const near = Math.hypot(goal.x - head.x, goal.y - head.y);
    if (phase === "fly" && near < 5) phase = outlet(rank).dataset.state === "blocked" ? "push" : "seat";
    else if (phase === "push" && near < 2) reject();
    else if (phase === "seat" && near < 1) connect();
  }

  function draw() {
    plug.style.transform = `translate(${head.x.toFixed(1)}px, ${head.y.toFixed(1)}px)`;
    const whole = cutAt < 0;
    const [first, second] = whole ? [nodes, []] : [nodes.slice(0, cutAt + 1), nodes.slice(cutAt + 1)];
    ropeA.setAttribute("d", smooth(first));
    ropeB.setAttribute("d", smooth(second));
    flow.setAttribute("d", whole ? smooth(nodes) : "");
    if (whole) {
      gap.setAttribute("d", "");
      fray.setAttribute("d", "");
      return;
    }
    const [a, b] = [first.at(-1), second[0]];
    gap.setAttribute("d", `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
    fray.setAttribute("d", strands(a, first.at(-2)) + strands(b, second[1]));
  }

  function drawLead() {
    const [plate, hub] = [boxOf(source), boxOf(core)];
    const beside = hub.left - plate.right > 8;
    lead.setAttribute("d", beside ? `M${plate.right} ${hub.midY}L${hub.left} ${hub.midY}` : "");
  }

  function tick(now) {
    debt = Math.min(debt + (now - clock) / 1000, 0.05);
    clock = now;
    for (; debt >= STEP; debt -= STEP) {
      moveHead();
      moveRope();
    }
    draw();
    const speed = nodes.reduce((sum, node) => sum + Math.abs(node.x - node.px) + Math.abs(node.y - node.py), 0);
    still = phase === "rest" && speed < 0.4 ? still + 1 : 0;
    frame = still > 20 ? 0 : requestAnimationFrame(tick);
  }

  function wake() {
    still = 0;
    if (frame) return;
    clock = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function setWire(state) {
    bench.dataset.wire = state;
    rack.querySelectorAll(".outlet").forEach((item) => item.toggleAttribute("data-plugged", state !== "open" && item === outlet(rank)));
  }

  function throwSparks({ x, y }) {
    spark.replaceChildren(
      ...Array.from({ length: 9 }, (_, i) => {
        const angle = (i / 9) * Math.PI * 2 + 0.3;
        const reach = 16 + (i % 3) * 9;
        const ray = document.createElementNS(SVG, "line");
        const at = (distance) => [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
        const [[x1, y1], [x2, y2]] = [at(5), at(reach)];
        for (const [key, value] of Object.entries({ x1, y1, x2, y2, pathLength: 1 })) ray.setAttribute(key, value);
        return ray;
      })
    );
  }

  function snap() {
    cutAt = Math.floor(NODES * 0.55);
    nodes.forEach((node, i) => {
      node.px = node.x + (i <= cutAt ? 1.6 : -0.8);
      node.py = node.y + 1.2;
    });
    if (!calm.matches) throwSparks(nodes[cutAt]);
    setWire("cut");
    phase = "rest";
    playSnapSpark();
    if (byHand) navigator.vibrate?.([18, 28, 28]);
    onArrive(rank);
    wake();
  }

  function reject() {
    phase = "rest";
    head.vx = -260;
    playKnock();
    snapTimer = setTimeout(snap, 110);
  }

  function connect() {
    phase = "rest";
    setWire(WIRE[outlet(rank).dataset.state]);
    playPlugConnect();
    if (byHand) navigator.vibrate?.([10, 24, 12]);
    onArrive(rank);
  }

  function rest() {
    const blocked = outlet(rank).dataset.state === "blocked";
    Object.assign(head, berth(rank, blocked ? "recoil" : "seat"), { vx: 0, vy: 0 });
    cutAt = -1;
    layRope();
    if (blocked) cutAt = Math.floor(NODES * 0.55);
    for (let i = 0; i < 360; i += 1) moveRope();
    setWire(blocked ? "cut" : WIRE[outlet(rank).dataset.state]);
    drawLead();
    draw();
  }

  function plugInto(wanted, { hand = true } = {}) {
    clearTimeout(snapTimer);
    rank = wanted;
    byHand = hand;
    if (calm.matches) {
      rest();
      onArrive(rank);
      return;
    }
    cutAt = -1;
    phase = "fly";
    setWire("open");
    wake();
  }

  function nearest() {
    const { width, height } = size();
    const tip = { x: head.x + width, y: head.y + height / 2 };
    return [...rack.querySelectorAll(".outlet")]
      .map((item) => ({ item, box: boxOf(item) }))
      .filter(({ box }) => tip.x > box.left - 48)
      .sort((a, b) => Math.abs(a.box.midY - tip.y) - Math.abs(b.box.midY - tip.y))
      .find(({ box }) => Math.abs(box.midY - tip.y) < 56)?.item;
  }

  plug.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    plug.focus({ preventScroll: true });
    clearTimeout(snapTimer);
    plug.setPointerCapture(event.pointerId);
    grip = { x: event.clientX - head.x, y: event.clientY - head.y };
    cutAt = -1;
    phase = "drag";
    plug.dataset.held = "";
    setWire("open");
    wake();
  });
  plug.addEventListener("pointermove", (event) => {
    if (phase !== "drag") return;
    const { width, height } = size();
    head.x = clamp(event.clientX - grip.x, -10, bench.clientWidth - width);
    head.y = clamp(event.clientY - grip.y, 0, bench.clientHeight - height);
    const target = nearest();
    rack.querySelectorAll(".outlet").forEach((item) => item.toggleAttribute("data-near", item === target));
    wake();
  });
  const release = () => {
    if (phase !== "drag") return;
    delete plug.dataset.held;
    const target = nearest();
    rack.querySelectorAll("[data-near]").forEach((item) => item.removeAttribute("data-near"));
    plugInto(target ? Number(target.dataset.rank) : rank);
  };
  plug.addEventListener("pointerup", release);
  plug.addEventListener("pointercancel", release);
  plug.addEventListener("keydown", (event) => {
    const last = rack.children.length;
    const next = { ArrowDown: rank + 1, ArrowRight: rank + 1, ArrowUp: rank - 1, ArrowLeft: rank - 1, Home: 1, End: last }[event.key];
    if (next === undefined && event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (next === undefined) onEnter();
    else plugInto(clamp(next, 1, last));
  });

  new ResizeObserver(() => {
    if (phase === "rest") rest();
  }).observe(bench);
  document.fonts?.ready.then(() => phase === "rest" && rest());
  rest();

  return { plugInto, rest };
}
