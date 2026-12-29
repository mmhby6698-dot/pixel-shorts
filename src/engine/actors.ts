import { clamp, pixelCircle, pixelEllipse, px, rect } from "./canvas";
import {
  BOLT_SPRITES,
  COOKIE_HALF,
  PIP_SPRITES,
  drawSprite,
  type BoltPose,
  type PipPose,
} from "./sprites";
import type { ActorSnapshot } from "../episodes/types";

const TAU = Math.PI * 2;
const BLINK_CYCLE = 2.7;

function isBlink(at: number): boolean {
  return at % BLINK_CYCLE > BLINK_CYCLE - 0.11;
}

function drawPipArms(
  ctx: CanvasRenderingContext2D,
  x: number,
  topY: number,
  arm: "none" | "up" | "out" | "down",
): void {
  if (arm === "none") return;
  if (arm === "up") {
    rect(ctx, x - 5, topY - 5, 2, 6, "red");
    rect(ctx, x + 3, topY - 5, 2, 6, "red");
    rect(ctx, x - 5, topY - 6, 2, 1, "ink");
    rect(ctx, x + 3, topY - 6, 2, 1, "ink");
    rect(ctx, x - 5, topY - 1, 2, 1, "ink");
    rect(ctx, x + 3, topY - 1, 2, 1, "ink");
  } else if (arm === "out") {
    rect(ctx, x - 5, topY + 8, 2, 4, "red");
    rect(ctx, x + 3, topY + 8, 2, 4, "red");
    rect(ctx, x - 6, topY + 11, 1, 1, "ink");
    rect(ctx, x + 5, topY + 11, 1, 1, "ink");
  } else {
    rect(ctx, x - 5, topY + 10, 2, 4, "red");
    rect(ctx, x + 3, topY + 10, 2, 4, "red");
  }
}

function drawPipWateringCan(ctx: CanvasRenderingContext2D, x: number, y: number, at: number): void {
  // Small blue watering can held in front of Pip, tipping toward the right.
  const cx = x + 7;
  const cy = y - 11;
  rect(ctx, cx, cy, 8, 7, "sky");
  rect(ctx, cx, cy, 8, 1, "ink");
  rect(ctx, cx, cy + 6, 8, 1, "ink");
  rect(ctx, cx, cy, 1, 7, "ink");
  rect(ctx, cx + 7, cy, 1, 7, "ink");
  rect(ctx, cx + 2, cy + 2, 3, 2, "cyan");
  rect(ctx, cx + 8, cy + 1, 4, 2, "blue");
  rect(ctx, cx + 11, cy, 2, 2, "ink");
  rect(ctx, cx + 1, cy - 3, 4, 1, "ink");
  rect(ctx, cx + 1, cy - 3, 1, 3, "ink");
  rect(ctx, cx + 4, cy - 3, 1, 3, "ink");
  // animated water stream
  for (let i = 0; i < 5; i++) {
    const ph = (at * 2.4 + i * 0.22) % 1;
    const dx = 14 + Math.round(ph * 4);
    const dy = Math.round(ph * 14);
    rect(ctx, cx + dx, cy + 2 + dy, 1, 2, i % 2 === 0 ? "cyan" : "sky", 1 - ph * 0.5);
  }
}

function drawPip(ctx: CanvasRenderingContext2D, snap: ActorSnapshot, t: number): void {
  const { x, y, facing, action, actionTime: at, actionDur: ad } = snap;
  let pose: PipPose = "idle";
  let sx = 1;
  let sy = 1;
  let hop = 0;
  let xoff = 0;
  let yoff = 0;
  let arm: "none" | "up" | "out" | "down" = "none";
  let shadow = 1;
  let face = facing;

  switch (action) {
    case "idle": {
      pose = isBlink(at) ? "blink" : "idle";
      break;
    }
    case "walk": {
      const step = Math.floor(at * 9);
      pose = step % 2 === 0 ? "walkA" : "walkB";
      hop = step % 2 === 0 ? 1 : 0;
      sx = 1.02;
      break;
    }
    case "jump": {
      const p = clamp(at / Math.max(0.05, ad));
      hop = Math.sin(p * Math.PI) * (ad > 0.75 ? 28 : 18);
      const edge = p < 0.14 || p > 0.86;
      sy = edge ? 0.86 : 1.07;
      sx = 1 / sy;
      arm = p < 0.82 ? "up" : "none";
      shadow = Math.max(0.35, 1 - hop / 42);
      break;
    }
    case "pogo": {
      const cyc = (at % 0.52) / 0.52;
      hop = Math.sin(cyc * Math.PI) * 25;
      const edge = cyc < 0.14 || cyc > 0.86;
      sy = edge ? 0.85 : 1.08;
      sx = 1 / sy;
      pose = cyc > 0.38 && cyc < 0.62 ? "happy" : "idle";
      arm = "up";
      shadow = Math.max(0.35, 1 - hop / 40);
      break;
    }
    case "surprised": {
      pose = "surprised";
      hop = Math.max(0, 1 - at / 0.22) * 3;
      sy = 1.09;
      sx = 0.93;
      arm = "out";
      break;
    }
    case "sad": {
      pose = "sad";
      sy = 0.94;
      sx = 1.05;
      yoff = 1;
      arm = "down";
      break;
    }
    case "happy": {
      pose = isBlink(at) ? "happy" : "happy";
      hop = Math.abs(Math.sin(at * 4.5)) * 2;
      sy = 1.03;
      sx = 0.98;
      shadow = Math.max(0.6, 1 - hop / 14);
      break;
    }
    case "happyDance": {
      const beat = at * 7.5;
      hop = Math.abs(Math.sin(beat)) * 5;
      pose = Math.floor(beat) % 2 === 0 ? "danceA" : "danceB";
      xoff = Math.round(Math.sin(at * 3.75) * 2);
      sy = hop < 1 ? 0.88 : 1.05;
      sx = hop < 1 ? 1.1 : 0.96;
      arm = "up";
      shadow = Math.max(0.55, 1 - hop / 18);
      break;
    }
    case "cheer": {
      pose = "happy";
      hop = Math.abs(Math.sin(at * 6)) * 6;
      arm = "up";
      sy = 1.03;
      sx = 0.98;
      shadow = Math.max(0.5, 1 - hop / 20);
      break;
    }
    case "thinking": {
      pose = "thinking";
      xoff = Math.round(Math.sin(at * 2.2));
      arm = "down";
      break;
    }
    case "reach": {
      pose = isBlink(at) ? "blink" : "idle";
      sy = 1.18;
      sx = 0.88;
      arm = "up";
      xoff = Math.round(Math.sin(at * 17) * 0.7);
      break;
    }
    case "strain": {
      pose = "strain";
      sy = 1.11;
      sx = 0.94;
      xoff = Math.round(Math.sin(at * 38));
      arm = "up";
      break;
    }
    case "munch": {
      const beat = at * 5.5;
      pose = Math.floor(beat) % 2 === 0 ? "munchOpen" : "munchClosed";
      hop = Math.abs(Math.sin(beat)) * 1;
      sy = 1.02;
      sx = 0.99;
      break;
    }
    case "sit": {
      pose = isBlink(at) ? "blink" : "sit";
      break;
    }
    case "soaked": {
      pose = "soaked";
      sy = 0.95;
      sx = 1.05;
      yoff = 1;
      arm = "down";
      break;
    }
    case "plant": {
      pose = isBlink(at) ? "blink" : "idle";
      sy = 0.96;
      sx = 1.04;
      yoff = 1;
      arm = "down";
      break;
    }
    case "water": {
      pose = "thinking";
      arm = "out";
      break;
    }
    default: {
      pose = isBlink(at) ? "blink" : "idle";
      break;
    }
  }

  const drawY = y - Math.round(hop) + yoff;
  const sprite = PIP_SPRITES[pose];

  // ground shadow stays at the baseline while Pip hops
  pixelEllipse(ctx, x, y, Math.max(3, Math.round(6 * shadow)), 2, "ink", 0.22);

  if (action === "soaked") {
    pixelEllipse(ctx, x, y + 1, 8, 2, "cyan", 0.45);
  }

  const topY = drawY - sprite.h;
  if (arm !== "none") drawPipArms(ctx, x + xoff, topY, arm);

  drawSprite(ctx, sprite, x + xoff, drawY, {
    flipX: face === -1,
    scaleX: sx,
    scaleY: sy,
    anchorX: "center",
    anchorY: "bottom",
  });

  if (action === "sad" || action === "soaked") {
    // little animated tear / water drip from the eye on the facing side
    const cyc = (at * 1.1) % 1;
    if (cyc < 0.65) {
      const dx = x + face * 4;
      const dy = drawY - 10 + Math.round(cyc * 6);
      px(ctx, dx, dy, "cyan");
      px(ctx, dx, dy + 1, "white", 0.8);
    }
  }
  if (action === "soaked") {
    for (let i = 0; i < 3; i++) {
      const cyc = (at * 1.3 + i * 0.37) % 1;
      const dx = x - 6 + i * 5;
      const dy = drawY - 9 + Math.round(cyc * 10);
      rect(ctx, dx, dy, 1, 2, "cyan", 1 - cyc * 0.6);
    }
  }
  if (action === "water") {
    drawPipWateringCan(ctx, x + xoff, drawY, at);
  }
}

function drawBolt(ctx: CanvasRenderingContext2D, snap: ActorSnapshot, t: number): void {
  const { x, y, facing, action, actionTime: at, actionDur: ad } = snap;
  let pose: BoltPose = "idle";
  let sx = 1;
  let sy = 1;
  let hop = 0;
  let xoff = 0;
  let yoff = 0;
  let shadow = 1;
  let halo = 0.08;
  let rays = false;

  switch (action) {
    case "idle": {
      pose = isBlink(at + 0.9) ? "blink" : "idle";
      yoff = Math.round(Math.sin(t * 3.2) * 0.6);
      break;
    }
    case "walk": {
      const step = Math.floor(at * 9);
      hop = step % 2 === 0 ? 2 : 0;
      yoff = -1;
      sx = 1.04;
      break;
    }
    case "jump":
    case "pogo": {
      const cyc = action === "pogo" ? (at % 0.52) / 0.52 : clamp(at / Math.max(0.05, ad));
      hop = action === "pogo" ? Math.sin(cyc * Math.PI) * 18 : Math.sin(cyc * Math.PI) * (ad > 0.75 ? 24 : 16);
      pose = "jump";
      const edge = cyc < 0.14 || cyc > 0.86;
      sy = edge ? 0.84 : 1.1;
      sx = 1 / sy;
      shadow = Math.max(0.35, 1 - hop / 34);
      break;
    }
    case "surprised": {
      hop = Math.max(0, 1 - at / 0.22) * 3;
      sy = 1.1;
      sx = 0.9;
      halo = 0.14;
      break;
    }
    case "sneak": {
      pose = "sneak";
      yoff = 1;
      sy = 0.9;
      sx = 1.08;
      hop = Math.abs(Math.sin(at * 8)) * 1;
      break;
    }
    case "guilty": {
      sy = 0.95;
      sx = 1.04;
      // nervous sweat bead
      const cyc = (at * 1.2) % 1;
      if (cyc < 0.7) {
        const dx = x + faceSign(facing) * 6;
        const dy = y - 15 + Math.round(cyc * 4);
        rect(ctx, dx, dy, 1, 2, "cyan");
        px(ctx, dx, dy, "white", 0.9);
      }
      break;
    }
    case "happy": {
      pose = isBlink(at + 0.5) ? "blink" : "happy";
      hop = Math.abs(Math.sin(at * 5)) * 2;
      halo = 0.14;
      shadow = Math.max(0.6, 1 - hop / 14);
      break;
    }
    case "happyDance": {
      const beat = at * 7.5;
      hop = Math.abs(Math.sin(beat)) * 5;
      pose = "happy";
      xoff = Math.round(Math.sin(at * 3.75) * 2);
      sy = hop < 1 ? 0.86 : 1.06;
      sx = hop < 1 ? 1.12 : 0.95;
      halo = 0.18;
      rays = true;
      shadow = Math.max(0.55, 1 - hop / 18);
      break;
    }
    case "cheer": {
      pose = "happy";
      hop = Math.abs(Math.sin(at * 6)) * 6;
      halo = 0.18;
      rays = true;
      shadow = Math.max(0.5, 1 - hop / 20);
      break;
    }
    case "munch": {
      const beat = at * 5.5;
      pose = Math.floor(beat) % 2 === 0 ? "munch" : "happy";
      hop = Math.abs(Math.sin(beat)) * 1;
      break;
    }
    case "share": {
      pose = "happy";
      hop = Math.abs(Math.sin(at * 5)) * 1.5;
      halo = 0.16;
      break;
    }
    case "glow": {
      pose = "happy";
      halo = 0.24;
      rays = true;
      hop = Math.abs(Math.sin(at * 4)) * 1.5;
      break;
    }
    case "thinking": {
      pose = "idle";
      sy = 0.97;
      xoff = Math.round(Math.sin(at * 2.4));
      break;
    }
    case "sad": {
      sy = 0.9;
      sx = 1.06;
      yoff = 1;
      halo = 0.04;
      break;
    }
    case "plant":
    case "water":
    case "sit": {
      yoff = 1;
      break;
    }
    default: {
      pose = isBlink(at + 0.9) ? "blink" : "idle";
      break;
    }
  }

  const face = facing;
  const drawY = y + 1 - Math.round(hop) + yoff;
  const sprite = BOLT_SPRITES[pose];
  const cx = x + xoff;

  pixelEllipse(ctx, x, y, Math.max(3, Math.round(5 * shadow)), 2, "ink", 0.22);

  if (halo > 0) {
    pixelCircle(ctx, cx, drawY - 8, 9, "yellow", halo);
  }
  if (rays) {
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + t * 1.5;
      const r = 11 + Math.round(Math.sin(t * 6 + i) * 1);
      px(ctx, Math.round(cx + Math.cos(ang) * r), Math.round(drawY - 8 + Math.sin(ang) * r), i % 2 ? "yellow" : "white", 0.9);
    }
  }

  drawSprite(ctx, sprite, cx, drawY, {
    flipX: face === -1,
    scaleX: sx,
    scaleY: sy,
    anchorX: "center",
    anchorY: "bottom",
  });

  if (action === "share") {
    const hx = face === 1 ? cx + 7 : cx - 12;
    drawSprite(ctx, COOKIE_HALF, hx, drawY - 10, { flipX: face === -1 });
    // tiny invitation sparkle above the half cookie
    const tw = Math.sin(at * 7) > 0.2;
    if (tw) px(ctx, hx + (face === 1 ? 5 : 0), drawY - 13, "yellow");
  }
}

function faceSign(facing: 1 | -1): number {
  return facing;
}

export function drawActor(ctx: CanvasRenderingContext2D, snap: ActorSnapshot, t: number): void {
  if (!snap.visible) return;
  if (snap.id === "pip") drawPip(ctx, snap, t);
  else drawBolt(ctx, snap, t);
}
