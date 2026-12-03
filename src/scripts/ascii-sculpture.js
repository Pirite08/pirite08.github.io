const turn = Math.PI * 2;
const pointSize = 7;
const lengthSegments = 136;
const widthSegments = 35;
const glyphs = ".,:;-+=*oxO%#@";
const palettes = [
  ["#354c68", "#435f81", "#557696", "#7196b5", "#8cb6ca", "#a9cddb", "#bee1e8", "#d5eef1"],
  ["#315a64", "#3d727b", "#589393", "#67b6ad", "#82d2be", "#9ce8ce", "#b8f3da", "#d8ffea"],
  ["#504867", "#62567f", "#796a9e", "#9286b7", "#b09ed3", "#c4b3e6", "#d6c9f4", "#eee2ff"],
];

function hash(value) {
  const mixed = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return ((Math.imul(mixed ^ (mixed >>> 16), 0x45d9f3b) >>> 0) % 4096) / 4096;
}

function makeForm(shape) {
  const result = new Float32Array(lengthSegments * widthSegments * pointSize);

  for (let column = 0; column < lengthSegments; column++) {
    for (let row = 0; row < widthSegments; row++) {
      const index = column * widthSegments + row;
      const offset = index * pointSize;
      const seed = hash(index + 53);
      const u = (column + 0.5 + (hash(index + 307) - 0.5) * 0.9) / lengthSegments;
      const v = (row + 0.5 + (hash(index + 831) - 0.5) * 0.9) / widthSegments;
      const cosine = Math.cos(u * turn);
      const sine = Math.sin(u * turn);
      let x;
      let y;
      let z;
      let normalX;
      let normalY;
      let normalZ;

      if (shape === "sphere") {
        normalZ = v * 2 - 1;
        const latitude = Math.sqrt(1 - normalZ ** 2);
        normalX = latitude * cosine;
        normalY = latitude * sine;
        const radius = 1.29 + 0.06 * Math.sin(u * turn * 5 + v * 7) * latitude;
        x = normalX * radius;
        y = normalY * radius;
        z = normalZ * radius;
      } else if (shape === "wave") {
        x = (u - 0.5) * 3.36;
        const fold = v * 2 - 1;
        const contour = 1.9 * x + 1.7 * fold;
        const envelope = 0.75 + 0.25 * Math.cos(x * 1.35);
        y = 0.50 * Math.sin(1.85 * x) + 0.66 * fold * envelope;
        z = 0.50 * Math.cos(contour) + 0.25 * fold * Math.sin(2.14 * x);
        const dyDx = 0.925 * Math.cos(1.85 * x) - 0.223 * fold * Math.sin(x * 1.35);
        const dyDf = 0.66 * envelope;
        const dzDx = -0.95 * Math.sin(contour) + 0.535 * fold * Math.cos(2.14 * x);
        const dzDf = -0.85 * Math.sin(contour) + 0.25 * Math.sin(2.14 * x);
        normalX = dyDx * dzDf - dzDx * dyDf;
        normalY = -dzDf;
        normalZ = dyDf;
      } else {
        const contour = v * turn;
        const radius = 0.425 + 0.043 * Math.sin(u * turn * 2 + .9);
        const profile = 1.19 + radius * Math.cos(contour);
        x = cosine * profile;
        y = sine * profile;
        z = radius * Math.sin(contour);
        normalX = cosine * Math.cos(contour);
        normalY = sine * Math.cos(contour);
        normalZ = Math.sin(contour);
      }

      const normalLength = Math.hypot(normalX, normalY, normalZ);
      const grain = (seed - 0.5) * 0.031;
      result[offset] = x + normalX * grain;
      result[offset + 1] = y + normalY * grain;
      result[offset + 2] = z + normalZ * grain;
      result[offset + 3] = normalX / normalLength;
      result[offset + 4] = normalY / normalLength;
      result[offset + 5] = normalZ / normalLength;
      result[offset + 6] = seed;
    }
  }

  return result;
}

function orientation(time, pointerX, pointerY) {
  const tilt = 0.8 + Math.sin(time * .41) * .22 + pointerY * .19;
  const turn = -0.15 + Math.sin(time * .29) * .30 + pointerX * .26;
  const roll = -.34 + Math.sin(time * .22) * .19 + pointerX * .08;
  return [
    Math.cos(tilt), Math.sin(tilt),
    Math.cos(turn), Math.sin(turn),
    Math.cos(roll), Math.sin(roll),
  ];
}

function makeGrid(width, height, characterWidth, characterHeight) {
  const columns = Math.max(1, Math.floor(width / characterWidth));
  const rows = Math.max(1, Math.floor(height / characterHeight));
  return {
    width, height, columns, rows, characterWidth, characterHeight,
    depths: new Float32Array(columns * rows),
    letters: new Int8Array(columns * rows),
    colors: new Int8Array(columns * rows),
  };
}

function project(grid, current, target, progress, time, pointerX = 0, pointerY = 0) {
  const { width, height, columns, rows, characterWidth, characterHeight, depths, letters, colors } = grid;
  const [cosX, sinX, cosY, sinY, cosZ, sinZ] = orientation(time, pointerX, pointerY);
  const scale = Math.min(width * .26, height * .34);
  const centerX = columns / 2;
  const centerY = rows * .51;
  const camera = 5.5;
  depths.fill(-Infinity);

  for (let offset = 0; offset < current.length; offset += pointSize) {
    const x = current[offset] + (target[offset] - current[offset]) * progress;
    const y = current[offset + 1] + (target[offset + 1] - current[offset + 1]) * progress;
    const z = current[offset + 2] + (target[offset + 2] - current[offset + 2]) * progress;
    const nx = current[offset + 3] + (target[offset + 3] - current[offset + 3]) * progress;
    const ny = current[offset + 4] + (target[offset + 4] - current[offset + 4]) * progress;
    const nz = current[offset + 5] + (target[offset + 5] - current[offset + 5]) * progress;
    const grain = current[offset + 6];

    const tiltedY = y * cosX - z * sinX;
    const tiltedZ = y * sinX + z * cosX;
    const turnedX = x * cosY + tiltedZ * sinY;
    const depth = -x * sinY + tiltedZ * cosY;
    const viewX = turnedX * cosZ - tiltedY * sinZ;
    const viewY = turnedX * sinZ + tiltedY * cosZ;
    const perspective = (camera / (camera - depth)) * scale;
    const column = Math.floor(centerX + viewX * perspective / characterWidth);
    const row = Math.floor(centerY - viewY * perspective / characterHeight);
    if (column < 0 || column >= columns || row < 0 || row >= rows) continue;

    const cell = row * columns + column;
    if (depth <= depths[cell]) continue;
    depths[cell] = depth;

    const tiltedNormalY = ny * cosX - nz * sinX;
    const tiltedNormalZ = ny * sinX + nz * cosX;
    const turnedNormalX = nx * cosY + tiltedNormalZ * sinY;
    const normalDepth = -nx * sinY + tiltedNormalZ * cosY;
    const viewNormalX = turnedNormalX * cosZ - tiltedNormalY * sinZ;
    const viewNormalY = turnedNormalX * sinZ + tiltedNormalY * cosZ;
    const diffuse = Math.max(0, viewNormalX * -.48 + viewNormalY * .58 + normalDepth * .68);
    const luminance = Math.min(1, .23 + diffuse * .50 + (depth + 1.45) * .085 + (grain - .5) * .12);

    letters[cell] = Math.min(glyphs.length - 1, Math.floor(luminance * 9 + grain * 4.8));
    const lightLevel = Math.min(7, Math.floor(luminance * 8));
    const hueField = viewX * .53 + viewY * .2 + depth * .24 + (grain - .5) * .44;
    const palette = hueField > .04 ? 1 : viewY < -.13 && hueField > -.9 ? 2 : 0;
    colors[cell] = 8 * palette + lightLevel;
  }
}

export function stillSculpture() {
  const shape = makeForm("ring");
  const grid = makeGrid(660, 492, 10.3, 13.3);
  project(grid, shape, shape, 0, 0);
  const lines = [];
  for (let row = 0; row < grid.rows; row++) {
    let line = "";
    for (let column = 0; column < grid.columns; column++) {
      const cell = row * grid.columns + column;
      line += grid.depths[cell] === -Infinity ? " " : glyphs[grid.letters[cell]];
    }
    lines.push(line);
  }
  return lines.join("\n");
}

function startSculpture(root) {
  const stage = root.querySelector("[data-sculpture-stage]");
  const canvas = root.querySelector("canvas");
  const context = canvas?.getContext("2d");
  if (!stage || !context) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const buttons = Array.from(root.querySelectorAll("[data-sculpture-form]"));
  const playback = root.querySelector("[data-sculpture-playback]");
  const shapeNames = new Set(["ring", "sphere", "wave"]);
  const forms = new Map([["ring", makeForm("ring")]]);
  const ink = palettes.flat();
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const morphDuration = 880;
  let active = "ring";
  let source = forms.get(active);
  let target = source;
  let morphTime = morphDuration;
  let sceneTime = 0;
  let frame = 0;
  let previousTime = null;
  let inView = true;
  let paused = false;
  let grid;

  function morphProgress() {
    const t = Math.min(1, morphTime / morphDuration);
    return t * t * (3 - 2 * t);
  }

  function draw() {
    if (!grid) return;
    const { width, height, columns, characterWidth, characterHeight, depths, letters, colors } = grid;
    project(grid, source, target, morphProgress(), sceneTime / 1000, pointer.x, pointer.y);
    context.clearRect(0, 0, width, height);
    for (let cell = 0; cell < depths.length; cell++) {
      if (depths[cell] === -Infinity) continue;
      context.fillStyle = ink[colors[cell]];
      context.fillText(
        glyphs[letters[cell]],
        ((cell % columns) + 0.5) * characterWidth,
        (Math.floor(cell / columns) + 0.5) * characterHeight,
      );
    }
  }

  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    const deviceScale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * deviceScale);
    canvas.height = Math.round(height * deviceScale);
    context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0);
    const size = Math.max(7.5, Math.min(11, width * .018));
    context.font = `500 ${size}px ui-monospace, "SFMono-Regular", Consolas, monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    grid = makeGrid(width, height, size * .72, size * 1.12);
    draw();
    root.dataset.sculptureReady = "true";
  }

  function canAnimate() {
    return inView && !document.hidden && !motion.matches && !paused;
  }

  function tick(now) {
    frame = 0;
    if (!canAnimate()) return;
    if (previousTime === null) previousTime = now;
    const elapsed = now - previousTime;

    if (elapsed >= 27) {
      const interval = Math.min(75, elapsed);
      sceneTime += interval;
      morphTime = Math.min(morphDuration, morphTime + interval);
      pointer.x += (pointer.targetX - pointer.x) * .1;
      pointer.y += (pointer.targetY - pointer.y) * .1;
      draw();
      previousTime = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    if (canAnimate()) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      previousTime = null;
    }
  }

  function select(name) {
    if (active === name || !shapeNames.has(name)) return;
    if (!forms.has(name)) forms.set(name, makeForm(name));
    if (morphTime === morphDuration) {
      source = target;
    } else {
      const progress = morphProgress();
      source = Float32Array.from(source, (value, index) => value + (target[index] - value) * progress);
    }
    target = forms.get(name);
    active = name;
    morphTime = motion.matches || paused ? morphDuration : 0;
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.sculptureForm === active));
    });
    draw();
  }

  buttons.forEach((button) => {
    button.disabled = false;
    button.addEventListener("click", () => select(button.dataset.sculptureForm));
  });

  function updatePlaybackButton() {
    if (!playback) return;
    const label = paused ? "조형 움직임 재생" : "조형 움직임 일시정지";
    playback.hidden = motion.matches;
    playback.toggleAttribute("data-paused", paused);
    playback.setAttribute("aria-label", label);
    playback.title = label;
  }

  playback?.addEventListener("click", () => {
    paused = !paused;
    if (paused && morphTime < morphDuration) {
      morphTime = morphDuration;
      draw();
    }
    updatePlaybackButton();
    syncPlayback();
  });
  updatePlaybackButton();

  stage.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || motion.matches || paused) return;
    const bounds = stage.getBoundingClientRect();
    pointer.targetX = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    pointer.targetY = (event.clientY - bounds.top) / bounds.height * 2 - 1;
  });

  stage.addEventListener("pointerleave", () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  });

  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener("resize", resize);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }).observe(root);
  }

  motion.addEventListener("change", () => {
    if (motion.matches) {
      sceneTime = 0;
      pointer.x = pointer.y = pointer.targetX = pointer.targetY = 0;
      morphTime = morphDuration;
      draw();
    }
    updatePlaybackButton();
    syncPlayback();
  });
  document.addEventListener("visibilitychange", syncPlayback);
  resize();
  syncPlayback();
}

if (typeof document !== "undefined") {
  document.querySelectorAll("[data-ascii-sculpture]").forEach(startSculpture);
}
