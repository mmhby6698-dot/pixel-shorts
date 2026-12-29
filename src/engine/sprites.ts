import { CHAR_TO_PALETTE, PALETTE, type PaletteName } from "./palette";

export type PixelRows = readonly string[];

export interface Sprite {
  readonly rows: PixelRows;
  readonly w: number;
  readonly h: number;
}

/** Validate + freeze a sprite defined as an array of pixel rows. */
export function defineSprite(rows: PixelRows): Sprite {
  const w = rows[0]?.length ?? 0;
  if (w === 0) throw new Error("Sprite has no columns");
  rows.forEach((row, i) => {
    if (row.length !== w) {
      throw new Error(`Sprite row ${i} has length ${row.length}, expected ${w}`);
    }
    for (const ch of row) {
      if (ch !== "." && !(ch in CHAR_TO_PALETTE)) {
        throw new Error(`Unknown sprite color '${ch}' in row ${i}`);
      }
    }
  });
  return { rows: [...rows], w, h: rows.length };
}

/** Copy a sprite and replace selected rows with new pixel-array rows. */
export function deriveSprite(base: Sprite, patches: Record<number, string>): Sprite {
  const rows = base.rows.map((row, i) => patches[i] ?? row);
  return defineSprite(rows);
}

// ---------------------------------------------------------------------------
// PIP — small round hero with big eyes. 16x16.
// ---------------------------------------------------------------------------

const PIP_BASE = defineSprite([
  ".....kkkkkk.....",
  "...kkrrrrrrkk...",
  "..krrrrrrrrrrk..",
  ".krrrrggggrrrrk.",
  ".krrrggggggrrrk.",
  "krrrrmmmmmmrrrrk",
  "krrrmwwmmwwmrrrk",
  "krrrmkwmmwkmrrrk",
  "krrrmwwmmwwmrrrk",
  "krrrrmmggmmrrrrk",
  ".krrrrmmmmrrrrk.",
  ".kkrrrrrrrrrrkk.",
  "..kkrrrrrrrrkk..",
  "...kkkkkkkkkk...",
  "....kk....kk....",
  "...kook..kook...",
]);

const PIP_BLINK = deriveSprite(PIP_BASE, {
  6: "krrrmmmmmmmmrrrk",
  7: "krrrmkkmmkkmrrrk",
  8: "krrrmmmmmmmmrrrk",
});

const PIP_WALK_A = deriveSprite(PIP_BASE, {
  14: "...kk......kk...",
  15: "..kook....kook..",
});

const PIP_WALK_B = deriveSprite(PIP_BASE, {
  14: "....kk....kk....",
  15: "...kook..kook...",
});

const PIP_SURPRISED = defineSprite([
  ".....kkkkkk.....",
  "...kkrrrrrrkk...",
  "..krrrrrrrrrrk..",
  ".krrrrggggrrrrk.",
  ".krrrggggggrrrk.",
  "krrrrmmmmmmrrrrk",
  "krrrmwwmmwwmrrrk",
  "krrrmwkmmkwmrrrk",
  "krrrmwwmmwwmrrrk",
  "krrrrmmkkmmrrrrk",
  ".krrrrmkkmmrrrk.",
  ".kkrrrrmmmmrrrkk",
  "..kkrrrrrrrrkk..",
  "...kkkkkkkkkk...",
  "....kk....kk....",
  "...kook..kook...",
]);

const PIP_SAD = defineSprite([
  ".....kkkkkk.....",
  "...kkrrrrrrkk...",
  "..krrrrrrrrrrk..",
  ".krrrrggggrrrrk.",
  ".krrrggggggrrrk.",
  "krrrrmmmmmmrrrrk",
  "krrrmmmmmmmmrrrk",
  "krrrmwwmmwwmrrrk",
  "krrrmkwmmkwmrrrk",
  "krrrrmmkkmmrrrrk",
  ".krrrrmmmmrrrrk.",
  ".kkrrrrrrrrrrkk.",
  "..kkrrrrrrrrkk..",
  "...kkkkkkkkkk...",
  "....kk....kk....",
  "...kook..kook...",
]);

const PIP_HAPPY = defineSprite([
  ".....kkkkkk.....",
  "...kkrrrrrrkk...",
  "..krrrrrrrrrrk..",
  ".krrrrggggrrrrk.",
  ".krrrggggggrrrk.",
  "krrrrmmmmmmrrrrk",
  "krrrmmmmmmmmrrrk",
  "krrrmkkmmkkmrrrk",
  "krrrmmmmmmmmrrrk",
  "krrrrmggggmrrrrk",
  ".krrrrmggmmrrrk.",
  ".kkrrrrmmmmrrrkk",
  "..kkrrrrrrrrkk..",
  "...kkkkkkkkkk...",
  "....kk....kk....",
  "...kook..kook...",
]);

const PIP_DANCE_A = deriveSprite(PIP_HAPPY, {
  14: "...kk......kk...",
  15: "..kook....kook..",
});

const PIP_DANCE_B = deriveSprite(PIP_HAPPY, {
  14: "....kk....kk....",
  15: "...kook..kook...",
});

const PIP_THINKING = defineSprite([
  ".....kkkkkk.....",
  "...kkrrrrrrkk...",
  "..krrrrrrrrrrk..",
  ".krrrrggggrrrrk.",
  ".krrrggggggrrrk.",
  "krrrrmmmmmmrrrrk",
  "krrrmwwmmwwmrrrk",
  "krrrmkwmmkwmrrrk",
  "krrrmwwmmwwmrrrk",
  "krrrrmmkkmmrrrrk",
  ".krrrrmmmmrrrrk.",
  ".kkrrrrrrrrrrkk.",
  "..kkrrrrrrrrkk..",
  "...kkkkkkkkkk...",
  "....kk....kk....",
  "...kook..kook...",
]);

const PIP_STRAIN = defineSprite([
  ".....kkkkkk.....",
  "...kkrrrrrrkk...",
  "..krrrrrrrrrrk..",
  ".krrrrggggrrrrk.",
  ".krrrggggggrrrk.",
  "krrrrmmmmmmrrrrk",
  "krrrmmmmmmmmrrrk",
  "krrrmkmkkmkmrrrk",
  "krrrmmmmmmmmrrrk",
  "krrrrmkkkkmmrrrk",
  ".krrrrmmmmmrrrk.",
  ".kkrrrrrrrrrrkk.",
  "..kkrrrrrrrrkk..",
  "...kkkkkkkkkk...",
  "....kk....kk....",
  "...kook..kook...",
]);

const PIP_MUNCH_OPEN = defineSprite([
  ".....kkkkkk.....",
  "...kkrrrrrrkk...",
  "..krrrrrrrrrrk..",
  ".krrrrggggrrrrk.",
  ".krrrggggggrrrk.",
  "krrrrmmmmmmrrrrk",
  "krrrmmmmmmmmrrrk",
  "krrrmkkmmkkmrrrk",
  "krrrmmmmmmmmrrrk",
  "krrrrmmkkmmrrrrk",
  ".krrrrmkkmmrrrk.",
  ".kkrrrrmmmmrrrkk",
  "..kkrrrrrrrrkk..",
  "...kkkkkkkkkk...",
  "....kk....kk....",
  "...kook..kook...",
]);

const PIP_MUNCH_CLOSED = deriveSprite(PIP_MUNCH_OPEN, {
  9: "krrrrmmggmmrrrrk",
  10: ".krrrrmmmmrrrrk.",
});

const PIP_SIT = deriveSprite(PIP_HAPPY, {
  14: "..kkkk....kkkk..",
  15: "..koook..koook..",
});

const PIP_SOAKED = defineSprite([
  ".....kkkkkk.....",
  "...kkrrrrrrkk...",
  "..krrrrrrrrrrk..",
  ".krrrrggggrrrrk.",
  ".krrrggggggrrrk.",
  "krrrrmmmmmmrrrrk",
  "krrrmmmmmmmmrrrk",
  "krrrmwwmmwwmrrrk",
  "krrrmkwmmkwmrrrk",
  "krrrrmmkkmmrrrrk",
  ".krrrrmmmmrrrrk.",
  ".kkrrrrrrrrrrkk.",
  "..kkrrrrrrrrkk..",
  "...kkkkkkkkkk...",
  "....kk....kk....",
  "...kook..kook...",
]);

// ---------------------------------------------------------------------------
// BOLT — tiny mischievous lamp-bot sidekick. 14x14.
// ---------------------------------------------------------------------------

const BOLT_BASE = defineSprite([
  "......yy......",
  ".....kyyk.....",
  "......kk......",
  "....kkkkkk....",
  "...kcccccck...",
  "..kccwwwwcck..",
  "..kcwwkkwwck..",
  "..kcwwkkwwck..",
  "..kccwwwwcck..",
  "..kcccccccck..",
  "...kcccccck...",
  "..kk.cccc.kk..",
  "..gg......gg..",
  "..............",
]);

const BOLT_BLINK = deriveSprite(BOLT_BASE, {
  5: "..kcccccccck..",
  6: "..kcccccccck..",
  7: "..kcckkkkcck..",
  8: "..kcccccccck..",
});

const BOLT_SNEAK = deriveSprite(BOLT_BASE, {
  5: "..kccwwwwcck..",
  6: "..kccwkkwcck..",
  7: "..kccwkkwcck..",
  8: "..kccwwwwcck..",
});

const BOLT_HAPPY = deriveSprite(BOLT_BASE, {
  5: "..kcccccccck..",
  6: "..kcckcckcck..",
  7: "..kccckkccck..",
  8: "..kcccccccck..",
});

const BOLT_MUNCH = deriveSprite(BOLT_HAPPY, {
  10: "...kcckkcck...",
});

const BOLT_JUMP = deriveSprite(BOLT_BASE, {
  11: "...kk.cc.kk...",
  12: "...gg....gg...",
});

// ---------------------------------------------------------------------------
// Small props and icons.
// ---------------------------------------------------------------------------

export const ICON_SPRITES = {
  "!": defineSprite([
    "..kkk..",
    "..kyk..",
    "..kyk..",
    "..kyk..",
    "..kyk..",
    "..kgk..",
    "..kkk..",
    "..kyk..",
    "..kkk..",
  ]),
  "?": defineSprite([
    "..kkk..",
    ".kccck.",
    ".kkkck.",
    "...kck.",
    "..kck..",
    "..kck..",
    "..kkk..",
    "..kck..",
    "..kkk..",
  ]),
  heart: defineSprite([
    ".kk.kk.",
    "krrkrrk",
    "krwrrrk",
    "krrrrrk",
    ".krrrk.",
    "..krk..",
    "...k...",
  ]),
  drop: defineSprite([
    "..k..",
    ".kck.",
    ".kck.",
    "kccck",
    "kcwck",
    "kccck",
    ".kkk.",
  ]),
} as const;

export type IconName = keyof typeof ICON_SPRITES;

/** Tiny 5x5 heart used for floating heart particles. */
export const HEART_SMALL = defineSprite([
  ".r.r.",
  "rprrr",
  "rrrrr",
  ".rrr.",
  "..r..",
]);

export const COOKIE_WHOLE = defineSprite([
  "..kkkk..",
  ".kaaaak.",
  "kaoaaaak",
  "kaaaaoak",
  "kaoaaaak",
  "kaaaoaak",
  ".kaaaak.",
  "..kkkk..",
]);

export const COOKIE_HALF = defineSprite([
  ".kkkk",
  "kaaak",
  "kaoak",
  "kaaak",
  "kaaok",
  "kaaak",
  ".kkk.",
]);

export const SEED_SPRITE = defineSprite([
  ".kkk.",
  "kaaak",
  "kaoak",
  "kaaak",
  ".kkk.",
]);

// ---------------------------------------------------------------------------
// Character pose tables
// ---------------------------------------------------------------------------

export type PipPose =
  | "idle"
  | "blink"
  | "walkA"
  | "walkB"
  | "surprised"
  | "sad"
  | "happy"
  | "danceA"
  | "danceB"
  | "thinking"
  | "strain"
  | "munchOpen"
  | "munchClosed"
  | "sit"
  | "soaked";

export const PIP_SPRITES: Record<PipPose, Sprite> = {
  idle: PIP_BASE,
  blink: PIP_BLINK,
  walkA: PIP_WALK_A,
  walkB: PIP_WALK_B,
  surprised: PIP_SURPRISED,
  sad: PIP_SAD,
  happy: PIP_HAPPY,
  danceA: PIP_DANCE_A,
  danceB: PIP_DANCE_B,
  thinking: PIP_THINKING,
  strain: PIP_STRAIN,
  munchOpen: PIP_MUNCH_OPEN,
  munchClosed: PIP_MUNCH_CLOSED,
  sit: PIP_SIT,
  soaked: PIP_SOAKED,
};

export type BoltPose = "idle" | "blink" | "sneak" | "happy" | "munch" | "jump";

export const BOLT_SPRITES: Record<BoltPose, Sprite> = {
  idle: BOLT_BASE,
  blink: BOLT_BLINK,
  sneak: BOLT_SNEAK,
  happy: BOLT_HAPPY,
  munch: BOLT_MUNCH,
  jump: BOLT_JUMP,
};

// ---------------------------------------------------------------------------
// Canvas sprite renderer (nearest-neighbor, cached)
// ---------------------------------------------------------------------------

const spriteCanvasCache = new WeakMap<Sprite, HTMLCanvasElement>();

function getSpriteCanvas(sprite: Sprite): HTMLCanvasElement {
  const cached = spriteCanvasCache.get(sprite);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = sprite.w;
  canvas.height = sprite.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  ctx.imageSmoothingEnabled = false;
  sprite.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      const name = CHAR_TO_PALETTE[ch] as PaletteName;
      ctx.fillStyle = PALETTE[name];
      ctx.fillRect(x, y, 1, 1);
    }
  });
  spriteCanvasCache.set(sprite, canvas);
  return canvas;
}

export interface DrawSpriteOptions {
  /** Mirror horizontally around the anchor. */
  flipX?: boolean;
  scaleX?: number;
  scaleY?: number;
  anchorX?: "left" | "center" | "right";
  anchorY?: "top" | "center" | "bottom";
  alpha?: number;
}

/**
 * Draw a pixel-array sprite at integer low-res coordinates.
 * Scaling is nearest-neighbor, so squash/stretch stays chunky and crisp.
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  opts: DrawSpriteOptions = {},
): void {
  const {
    flipX = false,
    scaleX = 1,
    scaleY = 1,
    anchorX = "left",
    anchorY = "top",
    alpha = 1,
  } = opts;
  const tw = Math.max(1, Math.round(sprite.w * scaleX));
  const th = Math.max(1, Math.round(sprite.h * scaleY));
  let tx = x;
  let ty = y;
  if (anchorX === "center") tx = x - tw / 2;
  else if (anchorX === "right") tx = x - tw;
  if (anchorY === "center") ty = y - th / 2;
  else if (anchorY === "bottom") ty = y - th;
  tx = Math.round(tx);
  ty = Math.round(ty);

  const src = getSpriteCanvas(sprite);
  const prevAlpha = ctx.globalAlpha;
  if (alpha !== 1) ctx.globalAlpha = prevAlpha * alpha;
  ctx.imageSmoothingEnabled = false;
  if (flipX) {
    ctx.save();
    ctx.translate(tx + tw, ty);
    ctx.scale(-1, 1);
    ctx.drawImage(src, 0, 0, tw, th);
    ctx.restore();
  } else {
    ctx.drawImage(src, tx, ty, tw, th);
  }
  if (alpha !== 1) ctx.globalAlpha = prevAlpha;
}
