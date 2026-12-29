import { clamp, dither, pixelCircle, pixelEllipse, px, rect } from "../engine/canvas";
import { hash01 } from "../engine/rng";
import { drawTopArc, propPos, type SceneWorld } from "./common";

export const STREET = {
  baseline: 262,
  awningX: 4,
  awningY: 156,
  awningW: 70,
} as const;

function drawBuilding(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: "navy" | "blue" | "purple",
  t: number,
  seed: number,
): void {
  rect(ctx, x, y, w, h, color);
  rect(ctx, x, y, w, 2, "ink", 0.35);
  rect(ctx, x, y, 1, h, "ink", 0.3);
  rect(ctx, x + w - 1, y, 1, h, "ink", 0.3);
  rect(ctx, x, y + h - 2, w, 2, "ink", 0.4);
  // roof lip
  rect(ctx, x - 1, y - 2, w + 2, 2, "ink");
  rect(ctx, x - 1, y - 2, w + 2, 1, "sand", 0.35);
  // windows
  const cols = Math.max(1, Math.floor((w - 6) / 9));
  const rows = Math.max(1, Math.floor((h - 10) / 12));
  const padX = Math.floor((w - cols * 9 + 3) / 2);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + padX + c * 9;
      const wy = y + 7 + r * 12;
      if (wy > y + h - 8) continue;
      const hsh = hash01(seed + r * 31, c, 5);
      const lit = hsh > 0.42;
      if (lit) {
        const flick = hsh > 0.88 ? 0.65 + 0.35 * Math.sin(t * 3 + hsh * 20) : 1;
        rect(ctx, wx, wy, 5, 6, hsh > 0.72 ? "yellow" : "cyan", 0.9 * flick);
        rect(ctx, wx, wy, 5, 1, "ink", 0.35);
        px(ctx, wx + 2, wy + 3, "orange", 0.8);
      } else {
        rect(ctx, wx, wy, 5, 6, "ink", 0.55);
        rect(ctx, wx + 1, wy + 1, 1, 2, "blue", 0.5);
      }
    }
  }
}

function drawRainbow(ctx: CanvasRenderingContext2D, alpha: number): void {
  if (alpha <= 0.01) return;
  const cx = 90;
  const cy = 192;
  const bands: Array<["red" | "orange" | "yellow" | "lime" | "cyan" | "blue" | "purple", number]> = [
    ["red", 100],
    ["orange", 96],
    ["yellow", 92],
    ["lime", 88],
    ["cyan", 84],
    ["blue", 80],
    ["purple", 76],
  ];
  for (const [color, r] of bands) {
    drawTopArc(ctx, cx, cy, r, 4, color, alpha * 0.9, 150);
  }
}

function drawSkyAndSkyline(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  const t = world.t;
  const mood = clamp(world.props.mood?.value ?? 0);
  const rainbow = world.props.rainbow?.state === "on";

  // dusk sky bands
  rect(ctx, 0, 0, 180, 48, "navy");
  rect(ctx, 0, 48, 180, 44, "blue");
  rect(ctx, 0, 92, 180, 42, "purple");
  dither(ctx, 0, 44, 180, 10, "blue", 3, 0, 0.7);
  dither(ctx, 0, 84, 180, 12, "purple", 3, 1, 0.7);
  rect(ctx, 0, 130, 180, 102, "navy");

  // slow clouds
  const drift = Math.round(Math.sin(t * 0.22) * 3);
  for (const [x, y, c, a] of [
    [14 + drift, 26, "navy", 0.9],
    [92 - drift, 18, "blue", 0.75],
    [120 + drift, 54, "purple", 0.8],
    [40, 66, "blue", 0.55],
  ] as const) {
    rect(ctx, x + 4, y, 18, 3, c, a);
    rect(ctx, x, y + 3, 30, 5, c, a);
    rect(ctx, x + 5, y + 8, 20, 2, c, a);
    rect(ctx, x + 8, y + 1, 10, 2, "white", 0.18 + mood * 0.2);
  }

  if (mood > 0.01) {
    // warm break in the clouds
    rect(ctx, 0, 100, 180, 34, "yellow", 0.12 * mood);
    rect(ctx, 0, 112, 180, 16, "orange", 0.12 * mood);
    pixelCircle(ctx, 154, 112, 13, "yellow", 0.35 * mood);
    pixelCircle(ctx, 154, 112, 7, "cream", 0.55 * mood);
    dither(ctx, 0, 88, 180, 44, "yellow", 4, 0, 0.2 * mood);
  }

  if (rainbow) drawRainbow(ctx, 0.9 * Math.max(0.35, mood));

  // skyline
  drawBuilding(ctx, -2, 116, 46, 116, "navy", t, 11);
  drawBuilding(ctx, 44, 146, 34, 86, "purple", t, 22);
  drawBuilding(ctx, 78, 130, 34, 102, "blue", t, 33);
  drawBuilding(ctx, 112, 158, 32, 74, "purple", t, 44);
  drawBuilding(ctx, 144, 122, 38, 110, "navy", t, 55);

  // rooftop details
  rect(ctx, 16, 106, 2, 10, "ink");
  rect(ctx, 12, 106, 10, 2, "ink");
  rect(ctx, 54, 136, 10, 8, "navy");
  rect(ctx, 54, 136, 10, 1, "ink");
  rect(ctx, 57, 144, 1, 3, "ink");
  rect(ctx, 60, 144, 1, 3, "ink");
  rect(ctx, 92, 116, 1, 14, "ink");
  rect(ctx, 88, 118, 9, 1, "ink");
  rect(ctx, 160, 112, 2, 10, "ink");
}

function drawStreetFurniture(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  const t = world.t;
  const mood = clamp(world.props.mood?.value ?? 0);
  const rain = clamp(world.props.rain?.value ?? 0);

  // sidewalk
  rect(ctx, 0, 232, 180, 38, "sand");
  dither(ctx, 0, 232, 180, 36, "cream", 3, 0, 0.55);
  for (let x = 0; x < 180; x += 22) rect(ctx, x, 234, 1, 32, "wood", 0.3);
  rect(ctx, 0, 232, 180, 2, "wood", 0.8);
  rect(ctx, 0, 232, 180, 1, "cream", 0.6);
  rect(ctx, 0, 266, 180, 4, "wood");
  rect(ctx, 0, 266, 180, 1, "sand");
  rect(ctx, 0, 270, 180, 1, "ink");

  // street
  rect(ctx, 0, 270, 180, 50, "navy");
  dither(ctx, 0, 271, 180, 48, "blue", 3, 1, 0.6);
  for (let x = 8; x < 180; x += 44) {
    rect(ctx, x, 298, 24, 2, "yellow", 0.75);
    rect(ctx, x + 2, 298, 20, 1, "cream", 0.5);
  }
  rect(ctx, 0, 270, 180, 1, "ink", 0.5);

  // puddles with rainy ripples
  const puddles: Array<[number, number, number, number]> = [
    [52, 282, 22, 6],
    [118, 293, 26, 7],
    [24, 302, 14, 4],
    [150, 310, 16, 4],
  ];
  for (const [cx, cy, rx, ry] of puddles) {
    pixelEllipse(ctx, cx, cy, rx + 1, ry + 1, "ink", 0.55);
    pixelEllipse(ctx, cx, cy, rx, ry, "sky", 0.8);
    pixelEllipse(ctx, cx, cy + 1, Math.round(rx * 0.72), Math.max(1, ry - 2), "blue", 0.75);
    rect(ctx, cx - Math.round(rx * 0.55), cy - ry + 1, Math.round(rx * 0.5), 1, "white", 0.85);
    px(ctx, cx + Math.round(rx * 0.3), cy, "cyan", 0.9);
    if (rain > 0.1) {
      for (let k = 0; k < 2; k++) {
        const ph = (t * 0.9 + k * 0.5) % 1;
        const rr = Math.round(2 + ph * (rx * 0.55));
        rect(ctx, cx - rr, cy - 1 + k * 2, rr * 2, 1, "cyan", (1 - ph) * 0.55 * rain);
      }
    }
  }

  // awning on the left building (the dry spot)
  const ax = STREET.awningX;
  const ay = STREET.awningY;
  rect(ctx, ax, ay - 2, STREET.awningW + 2, 2, "ink");
  for (let i = 0; i < 9; i++) {
    const sx = ax + i * 8;
    const c = i % 2 === 0 ? "red" : "cream";
    rect(ctx, sx, ay, 8, 18, c);
    rect(ctx, sx, ay, 1, 18, "ink", 0.35);
    rect(ctx, sx + 1, ay, 6, 2, "white", 0.25);
    rect(ctx, sx, 174, 8, 3, c);
    rect(ctx, sx + 1, 177, 6, 2, c);
    rect(ctx, sx + 2, 179, 4, 1, c);
    rect(ctx, sx + 1, 178, 6, 1, "ink", 0.3);
  }
  rect(ctx, ax, 174, STREET.awningW, 1, "ink", 0.45);
  rect(ctx, ax + 2, 180, 2, 52, "wood");
  rect(ctx, ax + 2, 180, 1, 52, "sand", 0.6);
  rect(ctx, ax + STREET.awningW - 4, 180, 2, 52, "wood");
  rect(ctx, ax + STREET.awningW - 4, 180, 1, 52, "sand", 0.6);

  // streetlamp
  pixelCircle(ctx, 150, 131, 13, "yellow", 0.16 + mood * 0.05);
  rect(ctx, 150, 132, 2, 104, "ink");
  rect(ctx, 150, 132, 1, 104, "wood", 0.8);
  rect(ctx, 146, 128, 10, 5, "ink");
  rect(ctx, 147, 129, 8, 3, "yellow");
  rect(ctx, 148, 130, 6, 1, "cream");
  rect(ctx, 147, 236, 8, 3, "ink");
  rect(ctx, 146, 239, 10, 2, "ink");
  pixelEllipse(ctx, 150, 246, 16, 4, "yellow", 0.18);
}

function drawRain(ctx: CanvasRenderingContext2D, t: number, intensity: number, seed: number, front: boolean): void {
  if (intensity <= 0.01) return;
  const count = Math.round(intensity * (front ? 26 : 78));
  for (let i = 0; i < count; i++) {
    const h1 = hash01(seed + (front ? 900 : 100), i, 1);
    const h2 = hash01(seed + (front ? 900 : 100), i, 2);
    const h3 = hash01(seed + (front ? 900 : 100), i, 3);
    const h4 = hash01(seed + (front ? 900 : 100), i, 4);
    const x = ((h1 * 200 + t * (24 + h2 * 22)) % 200) - 10;
    const y = ((h2 * 360 + t * (150 + h3 * 100)) % 350) - 20;
    const len = 4 + Math.floor(h3 * 4);
    const col = h4 < 0.45 ? "sky" : h4 < 0.82 ? "cyan" : "white";
    const alpha = front ? 0.32 : 0.62;
    for (let k = 0; k < len; k++) {
      px(ctx, x + (k >= len / 2 ? 1 : 0), y + k, col, alpha);
    }
    if (!front && h4 > 0.72 && y > 250 && y < 266) {
      rect(ctx, x - 1, 258, 4, 1, "cyan", 0.55);
      px(ctx, x, 256, "white", 0.55);
    }
  }
}

function drawUmbrella(ctx: CanvasRenderingContext2D, cx: number, baseY: number, state: string, t: number): void {
  if (state !== "open" && state !== "broken") return;
  const x = Math.round(cx);
  const y = Math.round(baseY);
  if (state === "open") {
    const top = y - 28;
    const outer = [10, 16, 22, 28, 30];
    for (let r = 0; r < outer.length; r++) {
      rect(ctx, x - outer[r] / 2, top + r, outer[r], 1, "ink");
    }
    const inner = [8, 14, 20, 26, 28];
    for (let r = 0; r < inner.length; r++) {
      const w = inner[r];
      const left = x - w / 2;
      const yy = top + 1 + r;
      rect(ctx, left, yy, w, 1, "red");
      if (r >= 1) {
        rect(ctx, x - 2, yy, 4, 1, "pink");
        rect(ctx, x - 4, yy, 1, 1, "cream");
        rect(ctx, x + 3, yy, 1, 1, "cream");
      }
    }
    // scalloped rim
    const cols = ["red", "cream", "red", "pink", "red", "cream", "red"];
    for (let i = 0; i < 7; i++) {
      rect(ctx, x - 14 + i * 4, top + 6, 3, 2, cols[i] as "red" | "cream" | "pink");
      px(ctx, x - 14 + i * 4 + 3, top + 7, "ink", 0.5);
    }
    // pole + hook
    rect(ctx, x - 1, top + 7, 2, y - top - 12, "wood");
    rect(ctx, x - 1, top + 7, 1, y - top - 12, "sand", 0.7);
    rect(ctx, x - 1, y - 6, 2, 4, "ink");
    rect(ctx, x - 4, y - 3, 4, 2, "ink");
    // sparkle on the favorite umbrella
    const tw = Math.sin(t * 4) > 0.3;
    if (tw) {
      px(ctx, x + 8, top + 1, "yellow");
      px(ctx, x + 7, top + 2, "white", 0.8);
    }
  } else {
    // inside-out, broken umbrella
    const top = y - 30;
    const widths = [28, 26, 20, 14, 8];
    for (let r = 0; r < widths.length; r++) {
      const w = widths[r];
      const left = x - w / 2;
      rect(ctx, left, top + r, w, 1, "ink");
      if (w > 4) rect(ctx, left + 1, top + r, w - 2, 1, r < 2 ? "red" : "pink");
      if (r < 2) {
        rect(ctx, x - 2, top + r, 4, 1, "pink");
        px(ctx, x - 4, top + r, "cream");
        px(ctx, x + 3, top + r, "cream");
      }
    }
    // bent pole
    for (let i = 0; i < 11; i++) {
      const pxX = x + Math.round(Math.sin(i * 0.75) * 2);
      rect(ctx, pxX, top + 5 + i * 2, 2, 2, i < 2 ? "ink" : "wood");
    }
    // drips
    for (let i = 0; i < 3; i++) {
      const cyc = (t * 1.6 + i * 0.33) % 1;
      const dx = x - 10 + i * 9;
      const dy = top + 4 + Math.round(cyc * 12);
      rect(ctx, dx, dy, 1, 2, i % 2 ? "sky" : "cyan", 1 - cyc * 0.5);
    }
    // broken rib sticking out
    rect(ctx, x + 6, top - 2, 6, 1, "wood");
    px(ctx, x + 11, top - 1, "wood");
  }
}

function drawLeaf(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x);
  const cy = Math.round(y - 14);
  pixelEllipse(ctx, cx, cy, 17, 6, "ink");
  pixelEllipse(ctx, cx, cy, 16, 5, "green");
  pixelEllipse(ctx, cx, cy - 1, 12, 3, "lime");
  rect(ctx, cx - 9, cy, 18, 1, "wood", 0.85);
  rect(ctx, cx, cy + 5, 1, 8, "wood");
  rect(ctx, cx - 2, cy - 4, 3, 1, "white", 0.45);
  // drips from the leaf edge
  px(ctx, cx + 12, cy + 5, "cyan");
  px(ctx, cx + 12, cy + 6, "sky");
}

function drawBox(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const cx = Math.round(x);
  const cy = Math.round(y);
  rect(ctx, cx - 14, cy - 24, 28, 25, "ink");
  rect(ctx, cx - 13, cy - 23, 26, 23, "wood");
  rect(ctx, cx - 13, cy - 23, 26, 3, "sand");
  rect(ctx, cx - 13, cy - 20, 26, 1, "ink", 0.35);
  rect(ctx, cx - 1, cy - 23, 2, 23, "cream", 0.9);
  // peepholes showing Pip's big eyes inside
  rect(ctx, cx - 6, cy - 12, 6, 5, "ink");
  rect(ctx, cx + 1, cy - 12, 6, 5, "ink");
  rect(ctx, cx - 4, cy - 11, 2, 2, "white");
  rect(ctx, cx + 2, cy - 11, 2, 2, "white");
  px(ctx, cx - 3, cy - 10, "ink");
  px(ctx, cx + 3, cy - 10, "ink");
  rect(ctx, cx - 13, cy - 2, 26, 1, "ink", 0.4);
}

export function drawStreetBack(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  const t = world.t;
  const rain = clamp(world.props.rain?.value ?? 0);
  drawSkyAndSkyline(ctx, world);
  drawStreetFurniture(ctx, world);
  drawRain(ctx, t, rain, world.episode.seed, false);

  // drips from the awning edge
  if (rain > 0.1) {
    for (let i = 0; i < 5; i++) {
      const cyc = (t * 1.4 + i * 0.23) % 1;
      const dx = STREET.awningX + 6 + i * 14;
      rect(ctx, dx, 181 + Math.round(cyc * 22), 1, 2, "cyan", 0.8 * (1 - cyc * 0.5) * rain);
    }
  }
}

export function drawStreetFront(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  const t = world.t;
  const rain = clamp(world.props.rain?.value ?? 0);

  const umbrella = propPos(world, "umbrella");
  if (umbrella) {
    drawUmbrella(ctx, umbrella.x, umbrella.y, umbrella.snapshot.state ?? "gone", t);
  }

  const leaf = propPos(world, "leaf");
  if (leaf) drawLeaf(ctx, leaf.x, leaf.y);

  const box = propPos(world, "box");
  if (box) drawBox(ctx, box.x, box.y);

  // light foreground rain streaks for depth
  drawRain(ctx, t, rain, world.episode.seed + 5, true);
}
