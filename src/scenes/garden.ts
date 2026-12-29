import { clamp, dither, easeOutBack, pixelCircle, pixelEllipse, px, rect } from "../engine/canvas";
import { hash01 } from "../engine/rng";
import { SEED_SPRITE, drawSprite } from "../engine/sprites";
import type { PaletteName } from "../engine/palette";
import { drawStar, propPos, type SceneWorld } from "./common";

export const GARDEN = {
  baseline: 272,
  plantX: 90,
  soilY: 250,
  planterX: 72,
  planterY: 250,
  planterW: 36,
  planterH: 24,
} as const;

const FLOWERS: Array<[number, number, PaletteName]> = [
  [12, 224, "pink"],
  [28, 238, "yellow"],
  [46, 218, "white"],
  [58, 246, "cyan"],
  [124, 226, "pink"],
  [140, 242, "yellow"],
  [156, 220, "white"],
  [168, 250, "orange"],
  [18, 262, "cyan"],
  [34, 282, "pink"],
  [148, 276, "yellow"],
  [164, 292, "pink"],
  [10, 296, "white"],
  [128, 300, "cyan"],
  [50, 296, "yellow"],
  [62, 286, "white"],
];

function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, color: PaletteName): void {
  rect(ctx, x, y, 1, 5, "green");
  rect(ctx, x - 2, y - 1, 5, 1, color);
  rect(ctx, x - 1, y - 2, 3, 3, color);
  px(ctx, x, y, "yellow");
  px(ctx, x - 2, y - 1, "ink", 0.25);
  px(ctx, x + 2, y + 1, "ink", 0.25);
}

function drawPlanter(ctx: CanvasRenderingContext2D, plantVal: number): void {
  // planter box
  rect(ctx, GARDEN.planterX - 1, GARDEN.planterY - 1, GARDEN.planterW + 2, GARDEN.planterH + 2, "ink");
  rect(ctx, GARDEN.planterX, GARDEN.planterY, GARDEN.planterW, GARDEN.planterH, "wood");
  rect(ctx, GARDEN.planterX, GARDEN.planterY, GARDEN.planterW, 4, "sand");
  rect(ctx, GARDEN.planterX, GARDEN.planterY + 4, GARDEN.planterW, 1, "ink", 0.4);
  rect(ctx, GARDEN.planterX, GARDEN.planterY + GARDEN.planterH - 2, GARDEN.planterW, 2, "ink", 0.5);
  for (let x = GARDEN.planterX + 7; x < GARDEN.planterX + GARDEN.planterW; x += 8) {
    rect(ctx, x, GARDEN.planterY + 6, 1, GARDEN.planterH - 9, "ink", 0.35);
    rect(ctx, x + 1, GARDEN.planterY + 6, 1, GARDEN.planterH - 9, "sand", 0.4);
  }
  // soil
  rect(ctx, GARDEN.planterX + 2, GARDEN.planterY, GARDEN.planterW - 4, 3, "ink");
  for (let x = GARDEN.planterX + 4; x < GARDEN.planterX + GARDEN.planterW - 3; x += 4) {
    px(ctx, x, GARDEN.planterY - 1, "ink");
    px(ctx, x + 1, GARDEN.planterY, "wood");
  }
  // cracks once the tree bursts out
  if (plantVal >= 3.5) {
    const cracks: Array<[number, number]> = [
      [78, 257],
      [80, 260],
      [79, 263],
      [102, 258],
      [100, 261],
      [103, 264],
      [101, 267],
    ];
    for (const [x, y] of cracks) {
      px(ctx, x, y, "ink");
      px(ctx, x + 1, y + 1, "ink", 0.7);
    }
    rect(ctx, GARDEN.planterX + 8, GARDEN.planterY + 12, 4, 1, "ink", 0.7);
  }
}

function drawSprout(ctx: CanvasRenderingContext2D, plantVal: number): void {
  const p = clamp((plantVal - 0.15) / 1.15);
  const h = Math.round(6 + 14 * p);
  const topY = GARDEN.soilY - h;
  rect(ctx, GARDEN.plantX - 1, topY, 2, h, "green");
  rect(ctx, GARDEN.plantX - 1, topY, 1, h, "lime", 0.7);
  const leafY = topY + 2;
  pixelEllipse(ctx, GARDEN.plantX - 6, leafY, 5, 3, "green");
  pixelEllipse(ctx, GARDEN.plantX - 6, leafY - 1, 4, 2, "lime");
  pixelEllipse(ctx, GARDEN.plantX + 6, leafY + 2, 5, 3, "green");
  pixelEllipse(ctx, GARDEN.plantX + 6, leafY + 1, 4, 2, "lime");
  px(ctx, GARDEN.plantX - 7, leafY - 2, "white", 0.6);
}

function drawVine(ctx: CanvasRenderingContext2D, plantVal: number): void {
  const p = clamp((plantVal - 1.3) / 1.7);
  const height = 22 + 168 * p;
  const topY = Math.round(GARDEN.soilY - height);
  const sw = 3 + Math.round(3 * p);
  const wobble = 4 + 6 * p;
  // wavy stem
  for (let y = GARDEN.soilY; y >= topY; y -= 4) {
    const x = Math.round(GARDEN.plantX + Math.sin((GARDEN.soilY - y) * 0.085 + p * 2) * wobble * (1 - (GARDEN.soilY - y) / (height + 30)));
    rect(ctx, x - Math.floor(sw / 2) - 1, y - 4, sw + 2, 5, "ink", 0.35);
    rect(ctx, x - Math.floor(sw / 2), y - 4, sw, 4, "green");
    rect(ctx, x - Math.floor(sw / 2), y - 4, 1, 4, "lime");
  }
  // leaves along the vine
  const leafCount = 5 + Math.floor(p * 7);
  for (let k = 0; k < leafCount; k++) {
    const ly = Math.round(GARDEN.soilY - 18 - (k * (height - 26)) / Math.max(1, leafCount - 1));
    const side = k % 2 === 0 ? -1 : 1;
    const lx = GARDEN.plantX + side * (11 + 6 * p + (k % 3) * 2);
    const rx = 7 + Math.round(4 * p);
    const ry = 4 + Math.round(2 * p);
    pixelEllipse(ctx, lx, ly, rx + 1, ry + 1, "ink", 0.35);
    pixelEllipse(ctx, lx, ly, rx, ry, k % 3 === 0 ? "lime" : "green");
    pixelEllipse(ctx, lx - 1, ly - 1, Math.max(2, rx - 3), Math.max(1, ry - 2), "lime", 0.85);
    rect(ctx, GARDEN.plantX + side * 4, ly, Math.abs(lx - GARDEN.plantX) - 4, 1, "green");
  }
  // curling tendril near the top
  const ty = topY + 4;
  rect(ctx, GARDEN.plantX - 6, ty, 6, 1, "lime");
  rect(ctx, GARDEN.plantX - 7, ty + 1, 1, 4, "lime");
  rect(ctx, GARDEN.plantX - 6, ty + 4, 4, 1, "lime");
  px(ctx, GARDEN.plantX - 3, ty + 3, "green");
}

function drawGiantTree(ctx: CanvasRenderingContext2D, plantVal: number, seed: number): void {
  const p = clamp((plantVal - 2.4) / 2.1);
  const trunkW = Math.round(8 + 18 * p);
  const topY = Math.round(GARDEN.soilY - (120 + 180 * p));
  const half = Math.floor(trunkW / 2);

  // roots
  rect(ctx, GARDEN.plantX - half - 10, 245, 10, 5, "wood");
  rect(ctx, GARDEN.plantX + half, 245, 10, 5, "wood");
  rect(ctx, GARDEN.plantX - half - 12, 248, 12, 2, "ink", 0.5);
  rect(ctx, GARDEN.plantX + half, 248, 12, 2, "ink", 0.5);

  // trunk
  rect(ctx, GARDEN.plantX - half - 1, topY, trunkW + 2, GARDEN.soilY - topY, "ink");
  rect(ctx, GARDEN.plantX - half, topY, trunkW, GARDEN.soilY - topY, "wood");
  rect(ctx, GARDEN.plantX - half + 1, topY, Math.max(2, Math.floor(trunkW * 0.22)), GARDEN.soilY - topY, "sand", 0.65);
  rect(ctx, GARDEN.plantX - half, topY, 1, GARDEN.soilY - topY, "ink", 0.4);
  rect(ctx, GARDEN.plantX + half - 1, topY, 1, GARDEN.soilY - topY, "ink", 0.4);
  // bark texture
  for (let y = topY + 18; y < GARDEN.soilY - 8; y += 22) {
    const bx = GARDEN.plantX - half + 4 + (Math.floor(y / 22) % 2) * 5;
    rect(ctx, bx, y, 1, 9, "ink", 0.5);
    rect(ctx, bx + 2, y + 4, 1, 7, "ink", 0.35);
  }

  // branches
  const branchY = Math.min(topY + 46, 150);
  rect(ctx, GARDEN.plantX - half - 18, branchY, 22, 5, "wood");
  rect(ctx, GARDEN.plantX - half - 20, branchY - 2, 6, 5, "wood");
  rect(ctx, GARDEN.plantX + half - 4, branchY + 8, 24, 5, "wood");
  rect(ctx, GARDEN.plantX + half + 14, branchY + 4, 6, 5, "wood");

  // canopy
  const R = 24 + 40 * p;
  const cy = topY + 24;
  pixelEllipse(ctx, GARDEN.plantX, cy + 12, R + 1, Math.round(R * 0.62) + 1, "ink", 0.35);
  pixelEllipse(ctx, GARDEN.plantX, cy + 10, R, Math.round(R * 0.6), "green");
  pixelEllipse(ctx, GARDEN.plantX - R * 0.62, cy + 28, R * 0.62, R * 0.42, "green");
  pixelEllipse(ctx, GARDEN.plantX + R * 0.62, cy + 26, R * 0.62, R * 0.42, "green");
  pixelEllipse(ctx, GARDEN.plantX, cy - 12, R * 0.72, R * 0.48, "green");
  pixelEllipse(ctx, GARDEN.plantX - R * 0.35, cy - 4, R * 0.55, R * 0.32, "lime", 0.9);
  pixelEllipse(ctx, GARDEN.plantX + R * 0.42, cy + 16, R * 0.42, R * 0.24, "lime", 0.7);
  pixelEllipse(ctx, GARDEN.plantX - R * 0.55, cy + 34, R * 0.38, R * 0.22, "lime", 0.65);
  dither(ctx, Math.round(GARDEN.plantX - R), Math.round(cy - R * 0.5), Math.round(R * 2), Math.round(R * 1.2), "lime", 4, 0, 0.35);
  dither(ctx, Math.round(GARDEN.plantX - R), Math.round(cy + R * 0.2), Math.round(R * 2), Math.round(R * 0.5), "ink", 5, 1, 0.28);

  // leaf clusters around the canopy edges
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.3;
    const lx = GARDEN.plantX + Math.cos(ang) * R * 0.92;
    const ly = cy + 12 + Math.sin(ang) * R * 0.55;
    pixelEllipse(ctx, lx, ly, 8, 5, i % 2 ? "green" : "lime", 0.9);
  }

  // highlight leaves
  for (let i = 0; i < 6; i++) {
    const hx = GARDEN.plantX - R * 0.6 + hash01(seed, i, 41) * R * 1.2;
    const hy = cy - R * 0.2 + hash01(seed, i, 42) * R * 0.7;
    rect(ctx, hx, hy, 2, 1, "lime", 0.85);
    px(ctx, hx + 1, hy - 1, "white", 0.35);
  }
}

function drawTreehouse(ctx: CanvasRenderingContext2D, world: SceneWorld, thVal: number): void {
  const night = clamp(world.props.night?.value ?? 0);
  const lightsOn = world.props.lights?.state === "on";
  const th = clamp(thVal);
  if (th <= 0.02) return;
  const pop = easeOutBack(clamp(th));
  const offsetY = Math.round((1 - pop) * 18);
  const alpha = clamp(th * 2.2);

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(0, offsetY);

  // warm halo at night
  if (night > 0.05 && lightsOn) {
    pixelCircle(ctx, 90, 92, 38, "yellow", 0.08 * night);
    pixelCircle(ctx, 84, 90, 20, "yellow", 0.1 * night);
  }

  // support beams + platform
  rect(ctx, 64, 112, 4, 42, "wood");
  rect(ctx, 64, 112, 1, 42, "sand", 0.6);
  rect(ctx, 112, 112, 4, 42, "wood");
  rect(ctx, 112, 112, 1, 42, "sand", 0.6);
  rect(ctx, 40, 109, 100, 6, "ink");
  rect(ctx, 42, 110, 96, 4, "wood");
  rect(ctx, 42, 110, 96, 1, "sand");
  rect(ctx, 42, 113, 96, 1, "ink", 0.6);

  // rope ladder
  rect(ctx, 124, 115, 1, 76, "ink");
  rect(ctx, 132, 115, 1, 76, "ink");
  for (let y = 122; y < 190; y += 9) {
    rect(ctx, 124, y, 9, 2, "wood");
    rect(ctx, 124, y, 9, 1, "sand", 0.7);
  }
  // platform railing ends
  rect(ctx, 44, 100, 2, 10, "wood");
  rect(ctx, 44, 100, 12, 2, "wood");
  rect(ctx, 132, 100, 2, 10, "wood");
  rect(ctx, 122, 100, 12, 2, "wood");

  // house body
  rect(ctx, 55, 67, 70, 43, "ink");
  rect(ctx, 56, 68, 68, 42, "cream");
  rect(ctx, 56, 68, 68, 2, "sand", 0.55);
  for (let x = 62; x < 122; x += 9) {
    rect(ctx, x, 71, 1, 38, "sand", 0.45);
  }
  rect(ctx, 56, 106, 68, 4, "wood", 0.8);
  rect(ctx, 56, 108, 68, 1, "ink", 0.45);

  // roof
  for (let i = 0; i < 17; i++) {
    const w = 26 + i * 3;
    const x = 90 - Math.floor(w / 2);
    rect(ctx, x - 1, 50 + i, w + 2, 1, "ink");
    rect(ctx, x, 50 + i, w, 1, "red");
    if (i < 4) rect(ctx, x + 3, 50 + i, Math.max(2, w - 12), 1, "pink", 0.75);
    if (i > 12) rect(ctx, x, 50 + i, w, 1, "red");
  }
  rect(ctx, 48, 67, 84, 3, "red");
  rect(ctx, 48, 67, 84, 1, "pink", 0.6);
  rect(ctx, 46, 70, 88, 2, "ink");
  rect(ctx, 46, 70, 88, 1, "wood", 0.5);

  // chimney + smoke
  rect(ctx, 110, 40, 9, 16, "ink");
  rect(ctx, 111, 41, 7, 15, "wood");
  rect(ctx, 111, 41, 7, 2, "sand");
  rect(ctx, 108, 39, 13, 3, "ink");
  rect(ctx, 109, 39, 11, 1, "wood");
  rect(ctx, 114, 34, 2, 2, "cream", 0.5);
  rect(ctx, 116, 29, 3, 2, "cream", 0.35);

  // attic window
  pixelCircle(ctx, 90, 61, 5, "ink");
  pixelCircle(ctx, 90, 61, 3, lightsOn ? "yellow" : "navy");
  px(ctx, 89, 60, "cream", 0.9);

  // main window (Pip sits here at the end)
  rect(ctx, 68, 76, 28, 26, "ink");
  rect(ctx, 70, 78, 24, 22, lightsOn ? "yellow" : "navy");
  if (lightsOn) {
    rect(ctx, 70, 78, 24, 22, "yellow");
    rect(ctx, 72, 80, 20, 8, "cream", 0.55);
    rect(ctx, 72, 94, 20, 6, "orange", 0.5);
    pixelCircle(ctx, 82, 90, 18, "yellow", 0.12);
  } else {
    rect(ctx, 72, 80, 3, 6, "white", 0.25);
  }
  rect(ctx, 67, 102, 30, 3, "wood");
  rect(ctx, 67, 102, 30, 1, "sand");
  // little curtains
  rect(ctx, 70, 78, 4, 14, "red");
  rect(ctx, 70, 78, 1, 14, "pink");
  rect(ctx, 90, 78, 4, 14, "red");
  rect(ctx, 90, 78, 1, 14, "pink");
  // window box flowers
  rect(ctx, 68, 104, 28, 3, "wood");
  rect(ctx, 68, 104, 28, 1, "sand");
  px(ctx, 72, 103, "pink");
  px(ctx, 76, 103, "yellow");
  px(ctx, 88, 103, "cyan");
  px(ctx, 91, 103, "pink");

  // door
  rect(ctx, 99, 83, 17, 27, "ink");
  rect(ctx, 100, 84, 15, 26, "wood");
  rect(ctx, 102, 86, 4, 20, "sand", 0.45);
  rect(ctx, 107, 84, 1, 26, "ink", 0.35);
  rect(ctx, 110, 97, 2, 2, "yellow");
  rect(ctx, 101, 106, 13, 4, "wood");
  rect(ctx, 101, 106, 13, 1, "sand", 0.6);

  // flag on the roof
  rect(ctx, 117, 38, 1, 15, "ink");
  rect(ctx, 118, 38, 10, 6, "pink");
  rect(ctx, 118, 38, 10, 2, "red");
  rect(ctx, 126, 39, 2, 1, "ink");
  rect(ctx, 126, 42, 2, 1, "ink");
  px(ctx, 119, 40, "white", 0.8);

  // string lights along the platform edge
  const bulbColors: PaletteName[] = ["yellow", "orange", "cyan", "pink", "lime", "red"];
  for (let i = 0; i < 9; i++) {
    const bx = 49 + i * 10;
    const by = 115 + Math.round(Math.sin(i * 1.2) * 2);
    px(ctx, bx, by, "ink");
    px(ctx, bx + 1, by + 1, lightsOn ? bulbColors[i % bulbColors.length] : "sand");
    px(ctx, bx + 1, by + 2, lightsOn ? bulbColors[(i + 1) % bulbColors.length] : "wood");
    if (lightsOn && night > 0.1) {
      pixelCircle(ctx, bx + 1, by + 2, 4, bulbColors[i % bulbColors.length], 0.18 * night);
    }
  }

  ctx.restore();
}

function drawNightSky(ctx: CanvasRenderingContext2D, world: SceneWorld, night: number): void {
  if (night <= 0.01) return;
  // darken the whole scene
  rect(ctx, 0, 0, 180, 252, "navy", 0.55 * night);
  rect(ctx, 0, 0, 180, 140, "purple", 0.2 * night);
  // stars
  for (let i = 0; i < 58; i++) {
    const h1 = hash01(world.episode.seed, i, 71);
    const h2 = hash01(world.episode.seed, i, 72);
    const h3 = hash01(world.episode.seed, i, 73);
    const x = Math.round(h1 * 178) + 1;
    const y = Math.round(4 + h2 * 112);
    if (y > 30 && Math.abs(x - 130) < 16) continue; // keep clear around the moon
    const tw = 0.6 + 0.4 * Math.sin(world.t * 2.2 + i * 1.7);
    drawStar(ctx, x, y, h3 > 0.7 ? "cyan" : h3 > 0.35 ? "yellow" : "white", night * tw, h3 > 0.82);
  }
  // moon (kept inside the final treehouse close-up)
  pixelCircle(ctx, 130, 24, 15, "yellow", 0.14 * night);
  pixelCircle(ctx, 130, 24, 10, "cream");
  pixelCircle(ctx, 126, 21, 2, "sand");
  pixelCircle(ctx, 134, 28, 2, "sand");
  pixelCircle(ctx, 124, 29, 1, "sand");
  px(ctx, 132, 19, "white", 0.85);
}

export function drawGardenBack(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  const t = world.t;
  const night = clamp(world.props.night?.value ?? 0);
  const plantVal = clamp(world.props.plant?.value ?? 0, 0, 5);
  const thVal = clamp(world.props.treehouse?.value ?? clamp((plantVal - 4.1) / 0.7));

  // day sky
  rect(ctx, 0, 0, 180, 150, "sky");
  rect(ctx, 0, 0, 180, 44, "blue");
  dither(ctx, 0, 38, 180, 14, "sky", 3, 0, 0.85);
  dither(ctx, 0, 104, 180, 30, "blue", 3, 1, 0.7);
  // clouds
  const drift = Math.round(Math.sin(t * 0.2) * 2);
  for (const [x, y, s] of [
    [12 + drift, 24, 2],
    [108 - drift, 36, 2],
    [62, 14, 1],
  ] as const) {
    rect(ctx, x + 4 * s, y, 8 * s, 2 * s, "white", 0.9);
    rect(ctx, x, y + 2 * s, 14 * s, 3 * s, "white", 0.9);
    rect(ctx, x + 3 * s, y + 5 * s, 10 * s, 1 * s, "white", 0.75);
    rect(ctx, x + 1 * s, y + 1 * s, 3 * s, 2 * s, "white", 0.9);
  }
  // sun
  pixelCircle(ctx, 152, 26, 13, "yellow", 0.22);
  pixelCircle(ctx, 152, 26, 9, "yellow");
  pixelCircle(ctx, 152, 26, 5, "cream");

  // distant hills
  pixelEllipse(ctx, 26, 182, 84, 44, "green");
  pixelEllipse(ctx, 144, 186, 88, 44, "green");
  pixelEllipse(ctx, 60, 172, 50, 26, "lime", 0.55);
  pixelEllipse(ctx, 120, 176, 46, 22, "lime", 0.45);
  // meadow
  rect(ctx, 0, 190, 180, 130, "green");
  rect(ctx, 0, 190, 180, 2, "lime", 0.6);
  dither(ctx, 0, 192, 180, 72, "lime", 3, 0, 0.6);
  dither(ctx, 0, 238, 180, 82, "lime", 4, 1, 0.32);
  dither(ctx, 0, 192, 180, 30, "ink", 5, 0, 0.22);

  // little bushes and distant trees
  pixelEllipse(ctx, 18, 186, 14, 9, "green");
  pixelEllipse(ctx, 16, 183, 9, 5, "lime", 0.8);
  pixelEllipse(ctx, 166, 182, 15, 10, "green");
  pixelEllipse(ctx, 164, 179, 10, 5, "lime", 0.8);
  rect(ctx, 31, 178, 2, 10, "wood");
  pixelEllipse(ctx, 32, 172, 11, 8, "green");
  pixelEllipse(ctx, 30, 170, 7, 4, "lime", 0.85);

  // flowers
  for (const [x, y, c] of FLOWERS) drawFlower(ctx, x, y, c);

  // planter + plant / tree
  drawPlanter(ctx, plantVal);
  if (plantVal >= 0.15 && plantVal < 1.3) drawSprout(ctx, plantVal);
  if (plantVal >= 1.3 && plantVal < 2.8) drawVine(ctx, plantVal);
  if (plantVal >= 2.4) drawGiantTree(ctx, plantVal, world.episode.seed);

  // seed sitting in the soil after planting
  const seed = world.props.seed;
  if (seed && seed.state === "planted" && plantVal < 0.3) {
    drawSprite(ctx, SEED_SPRITE, 87, 243);
  }

  // night overlay + stars/moon
  drawNightSky(ctx, world, night);

  // treehouse pops in on top of the tree, warm and bright
  drawTreehouse(ctx, world, thVal);

  // if the planter cracked, show a broken piece on the grass
  if (plantVal >= 3.8) {
    rect(ctx, 58, 266, 9, 4, "ink");
    rect(ctx, 59, 265, 8, 4, "wood");
    rect(ctx, 60, 265, 5, 1, "sand");
    px(ctx, 66, 268, "ink");
  }
}

export function drawGardenFront(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  const t = world.t;
  const night = clamp(world.props.night?.value ?? 0);
  const plantVal = clamp(world.props.plant?.value ?? 0, 0, 5);

  // held seed follows Pip's hands
  const seed = propPos(world, "seed");
  if (seed && seed.snapshot.state === "held") {
    drawSprite(ctx, SEED_SPRITE, seed.x, seed.y);
  }

  // foreground foliage once the tree is huge
  if (plantVal >= 3.2) {
    const grow = clamp((plantVal - 3.2) / 1.2);
    pixelEllipse(ctx, 2, 18, Math.round(18 * grow), Math.round(9 * grow), "green");
    pixelEllipse(ctx, 0, 14, Math.round(11 * grow), Math.round(5 * grow), "lime", 0.9);
    pixelEllipse(ctx, 178, 26, Math.round(18 * grow), Math.round(9 * grow), "green");
    pixelEllipse(ctx, 180, 22, Math.round(11 * grow), Math.round(5 * grow), "lime", 0.9);
    // hanging vine
    for (let y = 16; y < 16 + 22 * grow; y += 4) {
      px(ctx, 9 + Math.round(Math.sin(y * 0.3) * 2), y, "green");
      if (y % 8 === 0) px(ctx, 8 + Math.round(Math.sin(y * 0.3) * 2), y, "lime");
    }
  }

  // fireflies + twinkles at night
  if (night > 0.15) {
    for (let i = 0; i < 16; i++) {
      const bx = 14 + hash01(world.episode.seed, i, 91) * 152;
      const by = 130 + hash01(world.episode.seed, i, 92) * 130;
      const x = Math.round(bx + Math.sin(t * 0.8 + i * 1.7) * 5);
      const y = Math.round(by + Math.cos(t * 0.6 + i * 1.3) * 4);
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i * 0.9));
      const a = night * pulse;
      px(ctx, x, y, i % 3 === 0 ? "white" : i % 3 === 1 ? "yellow" : "lime", a);
      if (i % 4 === 0) {
        px(ctx, x - 1, y, "yellow", a * 0.5);
        px(ctx, x + 1, y, "yellow", a * 0.5);
        px(ctx, x, y - 1, "yellow", a * 0.5);
        px(ctx, x, y + 1, "yellow", a * 0.5);
      }
    }
    // warm sparkles around the treehouse
    const lightsOn = world.props.lights?.state === "on";
    if (lightsOn) {
      for (let i = 0; i < 8; i++) {
        const x = 56 + Math.round(hash01(world.episode.seed, i, 95) * 68);
        const y = 54 + Math.round(hash01(world.episode.seed, i, 96) * 52);
        const tw = Math.abs(Math.sin(t * 2.4 + i * 1.4));
        if (tw > 0.25) {
          px(ctx, x, y, i % 2 ? "yellow" : "white", night * tw * 0.9);
          if (tw > 0.75) {
            px(ctx, x - 1, y, "yellow", night * 0.5);
            px(ctx, x + 1, y, "yellow", night * 0.5);
            px(ctx, x, y - 1, "yellow", night * 0.5);
            px(ctx, x, y + 1, "yellow", night * 0.5);
          }
        }
      }
    }
  }
}
