const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

function setupPanels(name) {
  document.querySelectorAll(`[data-${name}]`).forEach((group, index) => {
    const selector = `[data-${name}-select]`;
    const buttons = Array.from(group.querySelectorAll(selector));
    const panels = new Map(
      Array.from(group.querySelectorAll(`[data-${name}-panel]`), (panel) => [
        panel.getAttribute(`data-${name}-panel`),
        panel,
      ]),
    );
    const options = buttons.filter((button) =>
      panels.has(button.getAttribute(`data-${name}-select`)),
    );
    if (!options.length) return;

    const tablist = group.querySelector(`[data-${name}-tabs], [role="tablist"]`);
    const useTabs = tablist && options.every((button) => tablist.contains(button));
    if (useTabs) tablist.setAttribute("role", "tablist");
    const workOrientation = useTabs && name === "work" ? window.matchMedia("(min-width: 681px)") : null;
    if (workOrientation) {
      const refreshOrientation = () => tablist.setAttribute("aria-orientation", workOrientation.matches ? "vertical" : "horizontal");
      refreshOrientation();
      workOrientation.addEventListener("change", refreshOrientation);
    }

    let current;
    for (const [position, button] of options.entries()) {
      const panel = panels.get(button.getAttribute(`data-${name}-select`));
      panel.id ||= `${name}-${index + 1}-panel-${position + 1}`;
      button.setAttribute("aria-controls", panel.id);
      if (useTabs) {
        button.id ||= `${name}-${index + 1}-tab-${position + 1}`;
        button.setAttribute("role", "tab");
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", button.id);
      }
    }

    function select(button, animate = false) {
      if (current === button) return;
      current = button;
      const activeKey = button.getAttribute(`data-${name}-select`);
      for (const option of options) {
        const active = current === option;
        option.setAttribute(useTabs ? "aria-selected" : "aria-pressed", String(active));
        if (useTabs) {
          option.removeAttribute("aria-pressed");
          option.tabIndex = active ? 0 : -1;
        }
      }

      for (const [key, panel] of panels) {
        panel.hidden = key !== activeKey;
        if (panel.hidden) {
          panel.querySelectorAll("video, audio").forEach((media) => media.pause());
        }
      }

      const activePanel = panels.get(activeKey);
      if (animate && !motionPreference.matches && activePanel.animate) {
        activePanel.animate(
          [{ opacity: 0.55 }, { opacity: 1 }],
          { duration: 300, easing: "cubic-bezier(0.22,1,0.36,1)" },
        );
      }
    }

    function keySelect(event) {
      const button = event.target.closest(selector);
      const position = options.indexOf(button);
      if (position < 0) return;

      if (!workOrientation?.matches && ["ArrowUp", "ArrowDown"].includes(event.key)) return;
      const keys = {
        ArrowLeft: (position + options.length - 1) % options.length,
        ArrowRight: (position + 1) % options.length,
        ArrowUp: (position + options.length - 1) % options.length,
        ArrowDown: (position + 1) % options.length,
        Home: 0,
        End: options.length - 1,
      };
      const next = keys[event.key];
      if (typeof next !== "number") return;
      event.preventDefault();
      options[next].focus();
      select(options[next], true);
    }

    options.forEach((button) => {
      button.disabled = false;
      button.addEventListener("click", () => select(button, true));
    });
    if (useTabs) tablist.addEventListener("keydown", keySelect);

    const initial = options.find((button) => button.getAttribute("aria-selected") === "true"
      || button.getAttribute("aria-pressed") === "true")
      ?? options.find((button) => !panels.get(button.getAttribute(`data-${name}-select`)).hidden);
    select(initial ?? options[0]);
    group.dataset.enhanced = "true";
  });
}

const svgNamespace = "http://www.w3.org/2000/svg";
const formatNumber = new Intl.NumberFormat("ko-KR");

function svgElement(name, attributes) {
  const node = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) {
    node.setAttribute(key, String(value));
  }
  return node;
}

function previousIndex(items, time) {
  let start = 0;
  let end = items.length;
  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    if (items[middle].t <= time) start = middle + 1;
    else end = middle;
  }
  return start - 1;
}

function replayChart(svg, samples, events) {
  const [, , suppliedWidth, suppliedHeight] = svg.getAttribute("viewBox")?.trim()
    .split(/\s+/).map(Number) ?? [];
  const width = suppliedWidth || 680;
  const height = suppliedHeight || 360;
  const padding = Math.min(width, height) * 0.11;
  const xValues = samples.map(({ x }) => x);
  const yValues = samples.map(({ y }) => y);
  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const minY = Math.min(...yValues);
  const maxY = Math.max(...yValues);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const scale = Math.min(
    (width - 2 * padding) / Math.max(maxX - minX, 1),
    (height - 2 * padding) / Math.max(maxY - minY, 1),
  );
  const coordinate = ({ x, y }) => [
    (width / 2 + (x - centerX) * scale).toFixed(1),
    (height / 2 - (y - centerY) * scale).toFixed(1),
  ];
  const coordinates = samples.map(coordinate);
  const pointString = (points) => points.map((point) => point.join(",")).join(" ");
  const grid = svgElement("g", {
    stroke: "var(--route-grid, rgba(117, 180, 150, .19))",
    "stroke-width": 1,
    "aria-hidden": true,
  });
  const gridStep = Math.min(width, height) / 9;
  for (let x = gridStep; x < width; x += gridStep) {
    grid.append(svgElement("line", { x1: x, y1: 0, x2: x, y2: height }));
  }
  for (let y = gridStep; y < height; y += gridStep) {
    grid.append(svgElement("line", { x1: 0, y1: y, x2: width, y2: y }));
  }

  const routeStyle = { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
  const totalRoute = svgElement("polyline", {
    ...routeStyle,
    points: pointString(coordinates),
    stroke: "var(--route-inactive, #5d8272)",
    "stroke-width": 1.5,
    "stroke-dasharray": "4 5",
  });
  const activeRoute = svgElement("polyline", {
    ...routeStyle,
    stroke: "var(--route-active, #80e1aa)",
    "stroke-width": 2.6,
  });
  const robot = svgElement("circle", {
    r: 5,
    fill: "var(--route-current, #f0f8f3)",
    stroke: "var(--route-active, #80e1aa)",
    "stroke-width": 2.2,
  });

  function location(time, stepOnly = false) {
    const index = Math.max(0, previousIndex(samples, time));
    const current = samples[index];
    const next = samples[index + 1];
    if (!next || stepOnly) return [index, coordinates[index]];

    const weight = Math.max(0, (time - current.t) / (next.t - current.t));
    return [
      index,
      coordinate({
        x: current.x + (next.x - current.x) * weight,
        y: current.y + (next.y - current.y) * weight,
      }),
    ];
  }

  const markers = events.map((event) => {
    const [, [cx, cy]] = location(event.t);
    return svgElement("circle", {
      cx,
      cy,
      r: 3.3,
      stroke: "var(--route-inactive, #5d8272)",
      "stroke-width": 1.4,
      fill: "var(--route-bg, #18221e)",
    });
  });
  if (!suppliedWidth || !suppliedHeight) svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.replaceChildren(grid, totalRoute, activeRoute, ...markers, robot);

  return (time, eventIndex) => {
    const [index, position] = location(time, motionPreference.matches);
    activeRoute.setAttribute("points", pointString([...coordinates.slice(0, index + 1), position]));
    robot.setAttribute("cx", position[0]);
    robot.setAttribute("cy", position[1]);
    markers.forEach((marker, index) => {
      const reached = index <= eventIndex;
      marker.setAttribute("fill", reached ? "var(--route-active, #80e1aa)" : "var(--route-bg, #18221e)");
      marker.setAttribute("stroke", reached ? "var(--route-active, #80e1aa)" : "var(--route-inactive, #5d8272)");
    });
  };
}

async function setupReplay(group) {
  const find = (name) => group.querySelector(`[data-replay-${name}]`);
  const toggle = find("toggle");
  const reset = find("reset");
  const range = find("range");
  const status = find("status");
  const svg = find("map");
  const eventList = find("events");
  const timeLabel = find("time");
  const scoreLabel = find("score");
  const countLabel = find("count");
  const eventLabel = find("event-label");
  const source = group.dataset.replaySource;
  if (!source || !toggle || !range || !svg) return;

  try {
    const response = await fetch(new URL(source, document.baseURI));
    if (!response.ok) throw new Error("Replay fetch failed");
    const { duration, samples, events, result } = await response.json();
    if (!Number.isFinite(duration) || duration <= 0 || !Array.isArray(samples)
      || samples.length < 2 || !Array.isArray(events)) {
      throw new Error("Invalid replay data");
    }
    const points = samples.filter(({ t, x, y }) => [t, x, y].every(Number.isFinite))
      .sort((first, second) => first.t - second.t)
      .filter((point, index, all) => index === 0 || point.t > all[index - 1].t);
    const milestones = events.filter(({ t }) => Number.isFinite(t) && t >= 0 && t <= duration)
      .sort((first, second) => first.t - second.t);
    if (points.length < 2) throw new Error("Invalid replay positions");

    if (eventList && !eventList.querySelector("[data-replay-jump]")) {
      for (const event of milestones) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.replayJump = String(event.t);
        button.textContent = `${event.t.toFixed(1)}초`;
        button.setAttribute("aria-label", event.label ? `${button.textContent} ${event.label}` : button.textContent);
        eventList.append(button);
      }
    }
    const eventButtons = Array.from(group.querySelectorAll("[data-replay-jump]"));
    const updateChart = replayChart(svg, points, milestones);
    const rate = Math.max(0.25, Math.min(4, Number(group.dataset.replayRate) || 1));
    let value = 0;
    let frame = 0;
    let previousTime = null;

    const show = (node, text) => {
      if (node && node.textContent !== text) node.textContent = text;
    };
    const speak = (text) => show(status, text);

    function render(time) {
      value = Math.min(duration, Math.max(0, time));
      const eventIndex = previousIndex(milestones, value);
      const latestEvent = milestones[eventIndex];
      const sample = points[Math.max(0, previousIndex(points, value))];
      const summary = value === duration ? result : undefined;
      const measuredScore = summary?.score ?? latestEvent?.score ?? sample.score ?? 0;
      const count = summary?.collected ?? latestEvent?.collected ?? sample.collected ?? 0;
      const total = result?.total;
      const elapsed = value.toFixed(1);
      range.value = elapsed;
      range.setAttribute("aria-valuetext", `전체 ${duration}초 중 ${elapsed}초`);
      show(timeLabel, `${elapsed}초`);
      show(scoreLabel, `${measuredScore > 0 ? "+" : ""}${formatNumber.format(measuredScore)}`);
      show(countLabel, Number.isFinite(total) ? `${count}/${total}` : String(count));
      show(eventLabel, value === duration ? "연습 종료" : latestEvent?.label ?? "연습 시작");
      eventButtons.forEach((button) => {
        const isCurrent = Number(button.dataset.replayJump) === latestEvent?.t;
        if (isCurrent) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
      });
      updateChart(value, eventIndex);
    }

    function pause(message) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      previousTime = null;
      show(toggle, value >= duration ? "다시 재생" : "재생");
      if (message) speak(message);
    }

    function advance(timestamp) {
      if (previousTime !== null) {
        render(value + (Math.min(timestamp - previousTime, 120) / 1000) * rate);
      }
      previousTime = timestamp;
      if (value >= duration) pause("연습 기록 재생이 끝났습니다.");
      else frame = requestAnimationFrame(advance);
    }

    range.min = "0";
    range.max = String(duration);
    range.step = "0.1";
    [toggle, reset, range, ...eventButtons].forEach((control) => {
      if (control) control.disabled = false;
    });
    toggle.addEventListener("click", () => {
      if (frame) {
        pause("재생을 일시 정지했습니다.");
        return;
      }
      if (value >= duration) render(0);
      show(toggle, "일시 정지");
      speak("연습 기록을 재생합니다.");
      frame = requestAnimationFrame(advance);
    });
    range.addEventListener("input", () => {
      const next = Number(range.value);
      render(next);
      pause();
    });
    reset?.addEventListener("click", () => {
      render(0);
      pause("연습 기록의 처음으로 이동했습니다.");
    });
    eventButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const time = Number(button.dataset.replayJump);
        if (!Number.isFinite(time)) return;
        render(time);
        pause(`${time.toFixed(1)}초의 기록으로 이동했습니다.`);
      });
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && frame) pause();
    });

    render(Number(group.dataset.replayStart) || 0);
    group.dataset.enhanced = "true";
    speak("연습 기록을 탐색할 수 있습니다.");
  } catch {
    if (status) {
      status.textContent = "주행 데이터를 불러오지 못했습니다. 페이지를 다시 열어 주세요.";
      status.classList.remove("visually-hidden");
    }
  }
}

for (const name of ["fairflow", "kroute", "research", "work"]) setupPanels(name);
document.querySelectorAll("[data-replay]").forEach(setupReplay);
