/**
 * Shared 16-color palette for the whole series.
 * Every sprite, scene and particle draws only from these colors.
 * Swap values here to re-skin every episode at once.
 */
export const PALETTE = {
  ink: "#1a1c2c",
  navy: "#29366f",
  blue: "#3b5dc9",
  sky: "#41a6f6",
  cyan: "#73eff7",
  white: "#f4f4f4",
  cream: "#f0d8b0",
  sand: "#c9a66b",
  wood: "#8f563b",
  red: "#e43b44",
  orange: "#f77622",
  yellow: "#feae34",
  lime: "#a7f070",
  green: "#38b764",
  purple: "#7b53ad",
  pink: "#ff77a8",
} as const;

export type PaletteName = keyof typeof PALETTE;

export const PALETTE_NAMES = Object.keys(PALETTE) as PaletteName[];

/** Single-character codes used inside pixel-array sprites. '.' is transparent. */
export const CHAR_TO_PALETTE: Record<string, PaletteName> = {
  k: "ink",
  n: "navy",
  b: "blue",
  s: "sky",
  c: "cyan",
  w: "white",
  m: "cream",
  a: "sand",
  o: "wood",
  r: "red",
  g: "orange",
  y: "yellow",
  l: "lime",
  e: "green",
  p: "purple",
  i: "pink",
};

export const colorOf = (name: PaletteName): string => PALETTE[name];
