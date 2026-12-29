import { PALETTE, type PaletteName } from "./palette";

export const W = 180;
export const H = 320;
export const SCALE = 6;

export const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const easeInOut = (t: number): number => {
  const x = clamp(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};
export const easeOut = (t: number): number => 1 - Math.pow(1 - clamp(t), 3);
export const easeOutBack = (t: number): number => {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Crisp low-res rectangle. Coordinates are rounded so edges stay sharp. */
export function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: PaletteName,
  alpha = 1,
): void {
  if (w <= 0 || h <= 0) return;
  const prev = ctx.globalAlpha;
  if (alpha !== 1) ctx.globalAlpha = prev * alpha;
  ctx.fillStyle = PALETTE[color];
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  if (alpha !== 1) ctx.globalAlpha = prev;
}

export function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: PaletteName, alpha = 1): void {
  rect(ctx, x, y, 1, 1, color, alpha);
}

/** Checkerboard dithering used for wallpaper, grass and shading. */
export function dither(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: PaletteName,
  step = 2,
  phase = 0,
  alpha = 1,
): void {
  const prev = ctx.globalAlpha;
  if (alpha !== 1) ctx.globalAlpha = prev * alpha;
  ctx.fillStyle = PALETTE[color];
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  const x1 = x0 + Math.round(w);
  const y1 = y0 + Math.round(h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0 + ((yy + phase) % step === 0 ? 0 : 1); xx < x1; xx += step) {
      ctx.fillRect(xx, yy, 1, 1);
    }
  }
  if (alpha !== 1) ctx.globalAlpha = prev;
}

/** Filled pixel-perfect circle (low-res). */
export function pixelCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: PaletteName,
  alpha = 1,
): void {
  const prev = ctx.globalAlpha;
  if (alpha !== 1) ctx.globalAlpha = prev * alpha;
  ctx.fillStyle = PALETTE[color];
  const ri = Math.max(0, Math.round(r));
  const cxi = Math.round(cx);
  const cyi = Math.round(cy);
  for (let dy = -ri; dy <= ri; dy++) {
    const hw = Math.floor(Math.sqrt(Math.max(0, ri * ri - dy * dy)));
    ctx.fillRect(cxi - hw, cyi + dy, hw * 2 + 1, 1);
  }
  if (alpha !== 1) ctx.globalAlpha = prev;
}

/** Filled pixel ellipse (low-res). */
export function pixelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: PaletteName,
  alpha = 1,
): void {
  const prev = ctx.globalAlpha;
  if (alpha !== 1) ctx.globalAlpha = prev * alpha;
  ctx.fillStyle = PALETTE[color];
  const rxi = Math.max(0, Math.round(rx));
  const ryi = Math.max(0, Math.round(ry));
  const cxi = Math.round(cx);
  const cyi = Math.round(cy);
  for (let dy = -ryi; dy <= ryi; dy++) {
    const t = ryi === 0 ? 0 : dy / ryi;
    const hw = Math.floor(rxi * Math.sqrt(Math.max(0, 1 - t * t)));
    ctx.fillRect(cxi - hw, cyi + dy, hw * 2 + 1, 1);
  }
  if (alpha !== 1) ctx.globalAlpha = prev;
}

/** Pixel outline circle / ring. */
export function pixelRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  color: PaletteName,
  alpha = 1,
): void {
  const prev = ctx.globalAlpha;
  if (alpha !== 1) ctx.globalAlpha = prev * alpha;
  ctx.fillStyle = PALETTE[color];
  const ro = Math.max(0, Math.round(rOuter));
  const ri = Math.max(-1, Math.round(rInner));
  const cxi = Math.round(cx);
  const cyi = Math.round(cy);
  for (let dy = -ro; dy <= ro; dy++) {
    const hwo = Math.floor(Math.sqrt(Math.max(0, ro * ro - dy * dy)));
    const hwi = Math.abs(dy) <= ri ? Math.floor(Math.sqrt(Math.max(0, ri * ri - dy * dy))) : -1;
    if (hwi < 0) {
      ctx.fillRect(cxi - hwo, cyi + dy, hwo * 2 + 1, 1);
    } else {
      ctx.fillRect(cxi - hwo, cyi + dy, hwo - hwi, 1);
      ctx.fillRect(cxi + hwi + 1, cyi + dy, hwo - hwi, 1);
    }
  }
  if (alpha !== 1) ctx.globalAlpha = prev;
}

/** Rounded pixel blob helper for clouds/bushes. */
export function pixelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: PaletteName,
  alpha = 1,
): void {
  const s = Math.round(scale);
  rect(ctx, x + 2 * s, y, 8 * s, 2 * s, color, alpha);
  rect(ctx, x, y + 2 * s, 14 * s, 3 * s, color, alpha);
  rect(ctx, x + 3 * s, y + 5 * s, 10 * s, 1 * s, color, alpha);
  rect(ctx, x + 1 * s, y + 1 * s, 3 * s, 2 * s, color, alpha);
  rect(ctx, x + 9 * s, y + 1 * s, 4 * s, 2 * s, color, alpha);
}
