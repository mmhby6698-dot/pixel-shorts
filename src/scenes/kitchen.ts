import { dither, pixelCircle, pixelEllipse, px, rect } from "../engine/canvas";
import { COOKIE_HALF, COOKIE_WHOLE, drawSprite } from "../engine/sprites";
import type { SceneWorld } from "./common";

export const KITCHEN = {
  baseline: 268,
  shelfY: 126,
  cookieX: 91,
  cookieY: 118,
  bookX: 88,
  bookBase: 268,
  bookH: 10,
} as const;

const BOOK_COLORS = ["red", "blue", "green", "purple", "orange", "cyan", "pink", "yellow"] as const;

function drawWindow(ctx: CanvasRenderingContext2D): void {
  // frame
  rect(ctx, 10, 28, 58, 76, "wood");
  rect(ctx, 10, 28, 58, 1, "sand");
  rect(ctx, 10, 103, 58, 1, "ink", 0.35);
  rect(ctx, 14, 32, 50, 68, "ink");

  ctx.save();
  ctx.beginPath();
  ctx.rect(16, 34, 46, 64);
  ctx.clip();
  rect(ctx, 16, 34, 46, 64, "sky");
  rect(ctx, 16, 34, 46, 10, "blue", 0.35);
  // sun + clouds
  pixelCircle(ctx, 52, 46, 6, "yellow");
  pixelCircle(ctx, 52, 46, 3, "orange");
  rect(ctx, 22, 44, 14, 3, "white", 0.9);
  rect(ctx, 26, 41, 8, 3, "white", 0.9);
  rect(ctx, 36, 54, 12, 2, "white", 0.75);
  // rolling hills
  pixelEllipse(ctx, 26, 102, 24, 18, "green");
  pixelEllipse(ctx, 52, 104, 24, 20, "lime");
  pixelEllipse(ctx, 18, 108, 18, 16, "green");
  dither(ctx, 16, 86, 46, 12, "lime", 3, 0, 0.5);
  ctx.restore();

  // mullions
  rect(ctx, 38, 34, 2, 64, "wood");
  rect(ctx, 16, 65, 46, 2, "wood");
  rect(ctx, 38, 34, 1, 64, "sand", 0.6);
  rect(ctx, 16, 65, 46, 1, "sand", 0.6);

  // curtains
  rect(ctx, 5, 24, 14, 56, "red");
  rect(ctx, 8, 24, 4, 56, "pink", 0.8);
  rect(ctx, 15, 24, 3, 56, "red");
  rect(ctx, 5, 24, 14, 2, "ink", 0.3);
  rect(ctx, 5, 58, 14, 3, "yellow");
  rect(ctx, 4, 61, 16, 13, "red");
  rect(ctx, 7, 61, 4, 13, "pink", 0.8);
  rect(ctx, 61, 24, 14, 56, "red");
  rect(ctx, 64, 24, 4, 56, "pink", 0.8);
  rect(ctx, 71, 24, 3, 56, "red");
  rect(ctx, 61, 24, 14, 2, "ink", 0.3);
  rect(ctx, 61, 58, 14, 3, "yellow");
  rect(ctx, 60, 61, 16, 13, "red");
  rect(ctx, 63, 61, 4, 13, "pink", 0.8);

  // sill + potted herb
  rect(ctx, 6, 102, 66, 4, "wood");
  rect(ctx, 6, 102, 66, 1, "sand");
  rect(ctx, 9, 106, 60, 2, "ink", 0.2);
  rect(ctx, 25, 93, 11, 9, "wood");
  rect(ctx, 24, 93, 13, 2, "sand");
  rect(ctx, 29, 88, 3, 5, "green");
  pixelEllipse(ctx, 27, 88, 5, 3, "green");
  pixelEllipse(ctx, 35, 87, 5, 3, "lime");
  px(ctx, 29, 86, "lime");
}

function drawHeartPicture(ctx: CanvasRenderingContext2D): void {
  rect(ctx, 120, 38, 38, 34, "wood");
  rect(ctx, 120, 38, 38, 1, "sand");
  rect(ctx, 123, 41, 32, 28, "cream");
  rect(ctx, 123, 41, 32, 2, "sand", 0.35);
  // pixel heart
  rect(ctx, 134, 50, 6, 5, "red");
  rect(ctx, 140, 50, 6, 5, "red");
  rect(ctx, 133, 53, 14, 6, "red");
  rect(ctx, 135, 59, 10, 4, "red");
  rect(ctx, 138, 63, 4, 3, "red");
  rect(ctx, 136, 52, 2, 2, "pink");
  px(ctx, 135, 52, "white");
  rect(ctx, 127, 65, 24, 1, "sand", 0.6);
}

function drawShelfAndItems(ctx: CanvasRenderingContext2D): void {
  // wall shadow under the shelf
  rect(ctx, 32, 132, 124, 4, "ink", 0.1);

  // brackets
  for (const bx of [42, 144]) {
    rect(ctx, bx, 131, 6, 2, "wood");
    rect(ctx, bx + 1, 133, 4, 2, "wood");
    rect(ctx, bx + 2, 135, 2, 3, "wood");
    rect(ctx, bx, 131, 6, 1, "sand", 0.7);
  }

  // board
  rect(ctx, 28, 126, 132, 5, "wood");
  rect(ctx, 28, 126, 132, 1, "sand");
  rect(ctx, 28, 130, 132, 1, "ink");
  rect(ctx, 28, 131, 132, 1, "ink", 0.35);

  // left cookie jar
  rect(ctx, 38, 105, 14, 21, "cyan", 0.35);
  rect(ctx, 38, 105, 1, 21, "ink");
  rect(ctx, 51, 105, 1, 21, "ink");
  rect(ctx, 38, 125, 14, 1, "ink");
  rect(ctx, 40, 102, 10, 3, "wood");
  rect(ctx, 40, 102, 10, 1, "sand");
  rect(ctx, 42, 114, 6, 6, "sand");
  rect(ctx, 44, 116, 2, 2, "wood");
  px(ctx, 41, 108, "white", 0.8);
  px(ctx, 41, 109, "white", 0.6);
  rect(ctx, 45, 109, 4, 4, "sand", 0.85);
  px(ctx, 47, 110, "wood");

  // bowls
  rect(ctx, 111, 121, 16, 5, "white");
  rect(ctx, 111, 121, 16, 1, "ink");
  rect(ctx, 111, 125, 16, 1, "ink");
  rect(ctx, 113, 118, 12, 3, "cyan");
  rect(ctx, 113, 118, 12, 1, "ink");
  rect(ctx, 115, 115, 8, 3, "white");
  rect(ctx, 115, 115, 8, 1, "ink");

  // right jar (jam)
  rect(ctx, 129, 108, 13, 18, "cyan", 0.35);
  rect(ctx, 129, 108, 1, 18, "ink");
  rect(ctx, 141, 108, 1, 18, "ink");
  rect(ctx, 129, 125, 13, 1, "ink");
  rect(ctx, 131, 105, 9, 3, "wood");
  rect(ctx, 131, 105, 9, 1, "sand");
  rect(ctx, 131, 116, 9, 8, "red");
  rect(ctx, 132, 117, 2, 2, "pink");
  px(ctx, 131, 111, "white", 0.8);
}

function drawBooks(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  const n = Math.max(0, Math.min(14, Math.round(world.props.books?.value ?? 0)));
  if (n === 0) return;
  const wob = n >= 8 ? Math.round(Math.sin(world.t * 19)) : 0;
  for (let i = 0; i < n; i++) {
    const w = [28, 24, 30, 26][i % 4];
    const dx = i >= n - 4 ? wob : 0;
    const x = KITCHEN.bookX - Math.floor(w / 2) + (i % 2 === 0 ? 0 : 1) + dx;
    const y = KITCHEN.bookBase - (i + 1) * KITCHEN.bookH;
    const color = BOOK_COLORS[i % BOOK_COLORS.length];
    rect(ctx, x, y, w, 9, color);
    rect(ctx, x, y, w, 1, "ink");
    rect(ctx, x, y + 8, w, 1, "ink");
    rect(ctx, x, y, 1, 9, "ink");
    rect(ctx, x + w - 1, y, 1, 9, "ink");
    rect(ctx, x + 3, y + 2, 2, 5, "sand");
    rect(ctx, x + w - 5, y + 2, 3, 5, "cream");
    rect(ctx, x + 7, y + 3, Math.max(4, w - 14), 1, "white", 0.55);
    rect(ctx, x + 1, y + 1, 1, 7, "white", 0.25);
  }
}

function drawCookieAndCrumbs(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  const cookie = world.props.cookie;
  if (cookie && cookie.visible) {
    if (cookie.state === "whole") {
      drawSprite(ctx, COOKIE_WHOLE, KITCHEN.cookieX, KITCHEN.cookieY);
      // tiny warm glint on the last cookie
      px(ctx, KITCHEN.cookieX + 5, KITCHEN.cookieY + 2, "white", 0.85);
    } else if (cookie.state === "half") {
      drawSprite(ctx, COOKIE_HALF, KITCHEN.cookieX, KITCHEN.cookieY + 1);
    } else if (cookie.state === "eaten") {
      px(ctx, 92, 123, "sand");
      px(ctx, 95, 124, "wood");
      px(ctx, 98, 122, "sand");
      px(ctx, 101, 123, "sand");
      px(ctx, 96, 121, "sand");
    }
  }
  const crumbs = world.props.crumbs;
  if (crumbs && crumbs.state === "on") {
    const spots: Array<[number, number, string]> = [
      [82, 266, "sand"],
      [86, 270, "wood"],
      [89, 265, "sand"],
      [93, 272, "sand"],
      [97, 267, "wood"],
      [101, 271, "sand"],
      [105, 265, "sand"],
      [84, 274, "sand"],
      [99, 275, "wood"],
      [108, 270, "sand"],
    ];
    for (const [x, y, c] of spots) px(ctx, x, y, c as "sand" | "wood");
  }
}

export function drawKitchenBack(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  // wall + wallpaper
  rect(ctx, 0, 0, 180, 252, "cream");
  for (let x = 6; x < 180; x += 16) {
    rect(ctx, x, 4, 3, 180, "sand", 0.22);
    for (let y = 14; y < 184; y += 20) px(ctx, x + 7, y, "sand", 0.55);
  }
  rect(ctx, 0, 0, 180, 4, "wood");
  rect(ctx, 0, 0, 180, 1, "sand");
  rect(ctx, 0, 4, 180, 1, "ink", 0.35);

  drawWindow(ctx);
  drawHeartPicture(ctx);

  // pendant lamp
  rect(ctx, 89, 0, 2, 8, "ink");
  rect(ctx, 84, 8, 12, 3, "wood");
  rect(ctx, 81, 11, 18, 4, "red");
  rect(ctx, 84, 15, 12, 1, "ink");
  rect(ctx, 86, 16, 8, 2, "yellow");
  pixelCircle(ctx, 90, 19, 5, "yellow", 0.18);

  drawShelfAndItems(ctx);

  // wainscot
  rect(ctx, 0, 188, 180, 64, "sand");
  for (let x = 0; x < 180; x += 18) {
    rect(ctx, x, 190, 1, 58, "wood", 0.4);
    rect(ctx, x + 2, 190, 1, 58, "cream", 0.4);
  }
  rect(ctx, 0, 184, 180, 4, "wood");
  rect(ctx, 0, 184, 180, 1, "sand");
  rect(ctx, 0, 187, 180, 1, "ink", 0.3);
  rect(ctx, 0, 248, 180, 4, "wood");
  rect(ctx, 0, 248, 180, 1, "sand");
  rect(ctx, 0, 252, 180, 2, "ink", 0.18);

  // checker floor
  rect(ctx, 0, 254, 180, 66, "cream");
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 10; col++) {
      if ((row + col) % 2 === 1) {
        rect(ctx, col * 18, 254 + row * 17, 18, 17, "sand");
      }
    }
  }
  dither(ctx, 0, 254, 180, 4, "wood", 3, 0, 0.18);

  // rug
  rect(ctx, 36, 270, 108, 38, "red");
  rect(ctx, 39, 273, 102, 32, "pink");
  rect(ctx, 42, 276, 96, 26, "red");
  rect(ctx, 42, 276, 96, 1, "cream");
  rect(ctx, 42, 301, 96, 1, "cream");
  for (let x = 52; x < 132; x += 16) {
    rect(ctx, x, 284, 8, 8, "yellow");
    rect(ctx, x + 2, 286, 4, 4, "purple");
  }
  for (let x = 36; x < 144; x += 4) {
    rect(ctx, x, 308, 2, 2, "yellow");
    rect(ctx, x, 268, 2, 2, "yellow");
  }

  // Dynamic props sit in front of the floor/rug: the book tower stands on the rug.
  drawBooks(ctx, world);
  drawCookieAndCrumbs(ctx, world);
}

export function drawKitchenFront(ctx: CanvasRenderingContext2D, world: SceneWorld): void {
  const halves = world.props.halves;
  if (halves && halves.state === "on") {
    const pip = world.actors.pip;
    const bolt = world.actors.bolt;
    drawSprite(ctx, COOKIE_HALF, pip.x + (pip.facing === 1 ? 4 : -9), pip.y - 10, {
      flipX: pip.facing === -1,
    });
    drawSprite(ctx, COOKIE_HALF, bolt.x + (bolt.facing === 1 ? 5 : -10), bolt.y - 9, {
      flipX: bolt.facing === -1,
    });
  }
}
