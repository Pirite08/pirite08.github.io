export const monogram = [
  "11000011",
  "11000011",
  "11000011",
  "11111111",
  "11111111",
  "11000011",
  "11000011",
  "11111111",
  "11111111",
];

const glyphPatterns = [
  ["01010", "11111", "01010", "11111", "01010"],
  ["00100", "00100", "11111", "00100", "00100"],
  ["11", "11"],
];

const mint = ["#2e626d", "#38877f", "#4da692", "#61bea4", "#7edab7", "#a1edcc", "#c8fce5"];
const lavender = ["#3d416b", "#505282", "#666398", "#8075a8", "#9c8ec0", "#b2a5d6", "#cac2e6"];
const blue = ["#24365a", "#354975", "#415884", "#4d6c93", "#6387a9", "#82a5c2", "#a2c6d5"];
const reflection = { x: ["#3f426c", "#51547e", "#706b9f"], y: ["#355a78", "#527999", "#7e93b5"] };
const sparkleColors = ["#9ae8d1", "#c3b2e6", "#709ebb", "#c2fade"];

function seedFor(index) {
  const seed = Math.imul(index ^ (index >>> 16), 0x45d9f3b);
  return ((Math.imul(seed ^ (seed >>> 16), 0x45d9f3b) >>> 0) % 4096) / 4096;
}

function makeTiles(pattern, depth) {
  const rows = pattern.length;
  const columns = pattern[0].length;
  const tiles = [];
  const halfDepth = depth / 2;

  for (const [row, line] of pattern.entries()) {
    for (const [column, pixel] of Array.from(line).entries()) {
      if (pixel !== "1") continue;
      const index = row * columns + column;
      const left = column - columns / 2;
      const right = left + 1;
      const top = rows / 2 - row;
      const bottom = top - 1;
      const corners = [
        [left, bottom, halfDepth], [right, bottom, halfDepth],
        [right, top, halfDepth], [left, top, halfDepth],
        [left, bottom, -halfDepth], [right, bottom, -halfDepth],
        [right, top, -halfDepth], [left, top, -halfDepth],
      ];
      const faces = [{ points: [0, 1, 2, 3], axis: "z", direction: 1 }];
      if (line[column - 1] !== "1") faces.push({ points: [4, 0, 3, 7], axis: "x", direction: -1 });
      if (line[column + 1] !== "1") faces.push({ points: [1, 5, 6, 2], axis: "x", direction: 1 });
      if (pattern[row - 1]?.[column] !== "1") faces.push({ points: [3, 2, 6, 7], axis: "y", direction: 1 });
      if (pattern[row + 1]?.[column] !== "1") faces.push({ points: [4, 5, 1, 0], axis: "y", direction: -1 });
      const seed = seedFor(index + 813);
      const light = Math.min(6, Math.round(2 + (1 - row / rows) * 2.8 + (1 - column / columns) * .85 + seed * .9));
      tiles.push({ corners, faces, seed, light, left, top });
    }
  }

  return tiles;
}

const block = makeTiles(monogram, 1.62);
const glyphs = glyphPatterns.map((pattern) => makeTiles(pattern, .61));
const tones = [lavender, mint, blue];

function rotations(yaw, pitch, roll) {
  const cx = Math.cos(pitch);
  const sx = Math.sin(pitch);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cz = Math.cos(roll);
  const sz = Math.sin(roll);
  return {
    x: cy * cz,
    xy: cy * sz,
    xz: -sy,
    yx: sx * sy * cz - cx * sz,
    y: sx * sy * sz + cx * cz,
    yz: sx * cy,
    zx: cx * sy * cz + sx * sz,
    zy: cx * sy * sz - sx * cz,
    z: cx * cy,
  };
}

function paintPolygon(context, points, color, grain, shade) {
  let minimumY = Infinity;
  let maximumY = -Infinity;
  for (const { y } of points) {
    minimumY = Math.min(minimumY, y);
    maximumY = Math.max(maximumY, y);
  }

  for (let y = Math.ceil(minimumY - .5); y < maximumY - .5; y++) {
    let left = Infinity;
    let right = -Infinity;
    for (let index = 0; index < points.length; index++) {
      const start = points[index];
      const end = points[(index + 1) % points.length];
      const lineY = y + .5;
      if (lineY < Math.min(start.y, end.y) || lineY >= Math.max(start.y, end.y)) continue;
      const x = start.x + (end.x - start.x) * (lineY - start.y) / (end.y - start.y);
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
    const start = Math.ceil(left - .5);
    const span = Math.ceil(right - .5) - start;
    if (!Number.isFinite(span) || span <= 0) continue;
    context.fillStyle = color;
    context.fillRect(start, y, span, 1);

    if (!shade || span < 3 || (y + grain) % 3 !== 0) continue;
    context.fillStyle = shade;
    for (let x = start + 1 + (grain % 3); x < start + span - 1; x += 5) {
      context.fillRect(x, y, 1, 1);
    }
  }
}

function collectFaces(output, tiles, matrix, centerX, centerY, scale, palette, scatter) {
  for (const tile of tiles) {
    const spark = tile.seed > .78 && tile.faces.length > 1 ? scatter * (tile.seed - .62) : 0;
    const offsetX = (tile.left < 0 ? -1 : 1) * spark * 2;
    const offsetY = (tile.top < 0 ? -1 : 1) * spark * 1.5;
    const vertices = tile.corners.map(([x, y, z]) => {
      const depth = x * matrix.xz + y * matrix.yz + z * matrix.z + spark * 2.4;
      const projection = 24 / (24 - depth);
      return {
        x: centerX + (x * matrix.x + y * matrix.yx + z * matrix.zx + offsetX) * scale * projection,
        y: centerY - (x * matrix.xy + y * matrix.y + z * matrix.zy + offsetY) * scale * projection,
        depth,
      };
    });

    for (const { points, axis, direction } of tile.faces) {
      const key = axis === "z" ? "z" : `${axis}z`;
      const area = matrix[key] * direction;
      if (area < .025) continue;
      const verticesForFace = points.map((index) => vertices[index]);
      const depth = verticesForFace.reduce((sum, vertex) => sum + vertex.depth, 0) / verticesForFace.length;
      const front = axis === "z";
      const color = front ? palette[tile.light] : reflection[axis][Math.min(2, Math.floor(tile.light * .46))];
      const shade = front && tile.seed > .32 ? palette[Math.max(0, tile.light - 2)] : null;
      output.push({ vertices: verticesForFace, depth, color, shade, grain: Math.floor(tile.seed * 13) });
    }
  }
}

function drawScene(context, width, height, time, compact, steerX, steerY) {
  context.clearRect(0, 0, width, height);
  const angle = -.38 + Math.sin(time * .28) * .17 + steerX * .075;
  const pitch = .32 + Math.sin(time * .34) * .105 + steerY * .05;
  const roll = -.23 + Math.sin(time * .26) * .10;
  const unit = Math.min(width * (compact ? .078 : .083), height * (compact ? .069 : .078));
  const centerX = width * .52;
  const centerY = height * .51 + Math.sin(time * .47) * 2;
  const reassembly = (time + 8.2) % 15;
  const scatter = reassembly > 2 ? 0 : Math.sin(Math.PI * reassembly / 2) ** 2;
  const matrix = rotations(angle, pitch, roll);
  const faces = [];
  collectFaces(faces, block, matrix, centerX, centerY, unit, mint, scatter);
  faces.sort((first, second) => first.depth - second.depth);
  for (const face of faces) paintPolygon(context, face.vertices, face.color, face.grain, face.shade);

  const marks = [
    { x: .18, y: .29, unit: .37, roll: -.28 },
    { x: .86, y: .19, unit: .32, roll: .13 },
    { x: .87, y: .68, unit: .48, roll: -.16 },
  ];
  for (const [index, mark] of marks.entries()) {
    const drift = Math.sin(time * (.31 + .06 * index) + index);
    const matrix = rotations(angle * .66 + index * .12, pitch * .74, mark.roll + drift * .13);
    const faces = [];
    collectFaces(faces, glyphs[index], matrix, width * mark.x + drift * 2.5, height * mark.y + drift * 2,
      unit * mark.unit, tones[index], 0);
    faces.sort((first, second) => first.depth - second.depth);
    context.globalAlpha = compact ? .71 : .79;
    for (const face of faces) paintPolygon(context, face.vertices, face.color, face.grain, null);
    context.globalAlpha = 1;
  }
}

function fitCanvas(canvas, pixelSize) {
  const width = Math.max(1, Math.round(canvas.clientWidth / pixelSize));
  const height = Math.max(1, Math.round(canvas.clientHeight / pixelSize));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

function attachBackdrop(root) {
  const hero = root.closest("[data-bit-hero]");
  const canvas = root.querySelector("[data-pixel-mesh]");
  const wake = root.querySelector("[data-pixel-wake]");
  const context = canvas?.getContext("2d", { alpha: true });
  const cursorContext = wake?.getContext("2d", { alpha: true });
  if (!hero || !context || !cursorContext) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  const small = window.matchMedia("(max-width: 42rem)");
  const particles = [];
  let seed = 1;
  let cursor;
  let frame = 0;
  let previousTime = 0;
  let sceneTime = 0;
  let visible = true;
  let steerX = 0;
  let steerY = 0;

  function repaint() {
    drawScene(context, canvas.width, canvas.height, sceneTime, small.matches, steerX, steerY);
  }

  function clearWake() {
    particles.length = 0;
    cursor = undefined;
    cursorContext.clearRect(0, 0, wake.width, wake.height);
  }

  function resize() {
    const pixelSize = small.matches ? 2.6 : 3.65;
    fitCanvas(canvas, pixelSize);
    fitCanvas(wake, 3.6);
    repaint();
    clearWake();
    root.dataset.pixelReady = "true";
  }

  function drawWake(elapsed) {
    if (!fine.matches || small.matches || !particles.length) return;
    cursorContext.clearRect(0, 0, wake.width, wake.height);
    for (let index = particles.length - 1; index >= 0; index--) {
      const item = particles[index];
      item.age += elapsed;
      if (item.age >= item.life) {
        particles.splice(index, 1);
        continue;
      }
      const x = Math.round(item.x + item.dx * item.age);
      const y = Math.round(item.y + item.dy * item.age);
      cursorContext.globalAlpha = (1 - item.age / item.life) ** 1.7 * item.opacity;
      cursorContext.fillStyle = item.color;
      cursorContext.fillRect(x, y, item.size, item.size);
    }
    cursorContext.globalAlpha = 1;
  }

  function move(event) {
    if (event.pointerType !== "mouse" || !fine.matches || small.matches || reduce.matches || !visible) return;
    const bounds = wake.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * wake.width;
    const y = (event.clientY - bounds.top) / bounds.height * wake.height;
    if (!cursor) {
      cursor = { x, y };
      return;
    }
    if (Math.hypot(x - cursor.x, y - cursor.y) < 2.8) return;

    for (let index = 0; index < 3; index++) {
      seed++;
      const variance = seedFor(seed + 405);
      const tilt = seedFor(seed + 799) - .5;
      particles.push({
        x: cursor.x + tilt * 6,
        y: cursor.y + (variance - .5) * 5,
        dx: tilt * 7,
        dy: variance * 4 - 5,
        color: sparkleColors[seed % sparkleColors.length],
        size: variance > .77 ? 2 : 1,
        opacity: .30 + variance * .40,
        age: 0,
        life: .24 + variance * .24,
      });
    }
    if (particles.length > 26) particles.splice(0, particles.length - 26);
    cursor = { x, y };
  }

  function tick(now) {
    frame = 0;
    if (!visible || reduce.matches || document.hidden) return;
    if (!previousTime) previousTime = now;
    if (now - previousTime >= 32) {
      const elapsed = Math.min(72, now - previousTime) / 1000;
      previousTime = now;
      sceneTime += elapsed;
      steerX += ((cursor ? cursor.x / wake.width - .5 : 0) - steerX) * .07;
      steerY += ((cursor ? cursor.y / wake.height - .5 : 0) - steerY) * .07;
      repaint();
      drawWake(elapsed);
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (visible && !document.hidden && !reduce.matches) {
      if (!frame) frame = requestAnimationFrame(tick);
      return;
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    clearWake();
    if (reduce.matches) {
      sceneTime = steerX = steerY = 0;
      repaint();
    }
  }

  if ("ResizeObserver" in window) {
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
  } else window.addEventListener("resize", resize, { passive: true });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(hero);
  }

  hero.addEventListener("pointermove", move, { passive: true });
  hero.addEventListener("pointerleave", clearWake, { passive: true });
  document.addEventListener("visibilitychange", sync);
  reduce.addEventListener("change", sync);
  small.addEventListener("change", resize);
  fine.addEventListener("change", clearWake);
  resize();
  sync();
}

if (typeof document !== "undefined") {
  document.querySelectorAll("[data-pixel-backdrop]").forEach(attachBackdrop);
}
