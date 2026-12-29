import { easeOut, pixelEllipse, px, rect } from "./canvas";
import { hash01 } from "./rng";
import { HEART_SMALL, drawSprite } from "./sprites";
import type { ParticleCue } from "../episodes/types";

const TAU = Math.PI * 2;

/**
 * Deterministic particle bursts driven by episode data.
 * Each cue's particles are a pure function of (cue, index, time), so any
 * frame can be rendered in isolation and the final freeze is stable.
 */
export function drawParticleCues(
  ctx: CanvasRenderingContext2D,
  cues: readonly ParticleCue[],
  t: number,
  seed: number,
): void {
  cues.forEach((cue, ci) => {
    const dur = cue.dur ?? 0.8;
    const age = t - cue.at;
    if (age < 0 || age > dur) return;
    const p = Math.min(1, age / dur);
    const count = cue.count ?? 10;
    const spread = cue.spread ?? 8;
    const power = cue.power ?? 1;

    for (let i = 0; i < count; i++) {
      const h1 = hash01(seed + ci * 131 + 7, i, 1);
      const h2 = hash01(seed + ci * 131 + 7, i, 2);
      const h3 = hash01(seed + ci * 131 + 7, i, 3);
      const h4 = hash01(seed + ci * 131 + 7, i, 4);
      const fade = Math.max(0, 1 - Math.pow(p, 1.8));

      switch (cue.type) {
        case "dust": {
          const ang = -Math.PI * (0.15 + 0.7 * h1);
          const sp = (6 + 10 * h2) * power;
          const x = cue.x + (h3 - 0.5) * spread * 1.4 + Math.cos(ang) * sp * easeOut(p);
          const y = cue.y + (h4 - 0.5) * 3 + Math.sin(ang) * sp * 0.55 * easeOut(p) - 2 * p;
          const col = h4 < 0.45 ? "cream" : h4 < 0.8 ? "sand" : "white";
          const s = p < 0.5 ? 2 : 1;
          rect(ctx, x, y, s, s, col, fade * 0.85);
          break;
        }
        case "sparkle": {
          const ang = h1 * TAU;
          const rad = spread * (0.4 + 0.8 * h2) + 12 * easeOut(p) * power;
          const x = Math.round(cue.x + Math.cos(ang) * rad);
          const y = Math.round(cue.y + Math.sin(ang) * rad * 0.85 - 6 * p);
          const col = h3 < 0.45 ? "yellow" : h3 < 0.75 ? "white" : "cyan";
          const tw = Math.sin(p * Math.PI);
          if (tw < 0.15) break;
          px(ctx, x, y, col, fade);
          if (h4 > 0.35) {
            px(ctx, x - 1, y, col, fade * 0.7);
            px(ctx, x + 1, y, col, fade * 0.7);
            px(ctx, x, y - 1, col, fade * 0.7);
            px(ctx, x, y + 1, col, fade * 0.7);
          }
          break;
        }
        case "tear": {
          const x = cue.x + (h1 - 0.5) * spread * 2 + (h2 - 0.5) * 8 * p;
          const y = cue.y + 16 * h2 + 34 * age * age * power + 12 * age;
          rect(ctx, x, y, 1, 2, h3 < 0.6 ? "cyan" : "sky", fade);
          if (h4 > 0.6) px(ctx, x, y, "white", fade);
          break;
        }
        case "heart": {
          const x = cue.x + (h1 - 0.5) * spread * 2 + Math.sin(age * 4 + h2 * 6) * 3;
          const y = cue.y - (8 + 20 * h2) * easeOut(p) * power;
          drawSprite(ctx, HEART_SMALL, x, y, {
            scaleX: 1,
            scaleY: 1,
            anchorX: "center",
            anchorY: "center",
            alpha: fade,
          });
          break;
        }
        case "crumb": {
          const x = cue.x + (h1 - 0.5) * spread * 2 + (h2 - 0.5) * 6 * p;
          const y = cue.y + (h3 - 0.5) * 4 + 26 * age * age + 18 * age * (0.5 + h2);
          const s = h4 > 0.5 ? 2 : 1;
          rect(ctx, x, y, s, s, h1 < 0.6 ? "sand" : "wood", Math.min(1, fade * 1.5));
          break;
        }
        case "confetti": {
          const x = cue.x + (h1 - 0.5) * spread * 2 + Math.sin(age * 5 + h2 * 6) * 4;
          const y = cue.y + (h3 - 0.5) * spread + (16 + 24 * h2) * age * power + 8 * age * age;
          const colors = ["red", "orange", "yellow", "lime", "cyan", "pink", "purple"] as const;
          const col = colors[Math.floor(h4 * colors.length) % colors.length];
          rect(ctx, x, y, 2, h3 > 0.5 ? 1 : 2, col, fade);
          break;
        }
        case "splash": {
          const ang = -Math.PI * (0.16 + 0.68 * h1);
          const sp = (16 + 26 * h2) * power;
          const x = cue.x + Math.cos(ang) * sp * age + (h3 - 0.5) * spread * 0.6;
          const y = cue.y + Math.sin(ang) * sp * age + 56 * age * age;
          const col = h4 < 0.45 ? "cyan" : h4 < 0.8 ? "white" : "sky";
          rect(ctx, x, y, 1, 2, col, fade);
          if (p < 0.55) {
            const rw = Math.round(3 + 18 * p);
            rect(ctx, cue.x - rw, cue.y, rw * 2, 1, "cyan", (1 - p / 0.55) * 0.7);
            if (p > 0.2) rect(ctx, cue.x - rw + 3, cue.y + 2, rw * 2 - 6, 1, "sky", (1 - p / 0.55) * 0.45);
          }
          break;
        }
        case "leaf": {
          const x = cue.x + (h1 - 0.5) * spread * 2 + Math.sin(age * 3 + h2 * 6) * 6;
          const y = cue.y + (h3 - 0.5) * spread * 1.5 - (4 + 10 * h2) * age * power + 14 * age * age;
          rect(ctx, x, y, 2, 2, h4 < 0.45 ? "lime" : h4 < 0.8 ? "green" : "yellow", fade);
          break;
        }
        case "drop": {
          const x = cue.x + (h1 - 0.5) * spread * 2;
          const y = cue.y + (h3 - 0.5) * spread + (10 + 22 * h2) * age * power + 30 * age * age;
          rect(ctx, x, y, 1, 2, h4 < 0.6 ? "cyan" : "white", fade);
          break;
        }
        default:
          break;
      }
    }

    // splash ripples even for single drops
    if (cue.type === "splash" && p < 0.6) {
      pixelEllipse(ctx, cue.x, cue.y, 6 + 14 * p, 1 + 2 * p, "sky", (1 - p / 0.6) * 0.5);
    }
  });
}
