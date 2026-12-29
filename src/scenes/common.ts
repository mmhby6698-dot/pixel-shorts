import { rect } from "../engine/canvas";
import type { PaletteName } from "../engine/palette";
import type { ActorId, ActorSnapshot, Episode, PropName, PropSnapshot, PropStates } from "../episodes/types";

export interface SceneWorld {
  t: number;
  props: PropStates;
  actors: Record<ActorId, ActorSnapshot>;
  episode: Episode;
}

export interface PropPosition {
  x: number;
  y: number;
  follow?: ActorId;
  snapshot: PropSnapshot;
}

/** Resolve a prop's draw anchor, either absolute or following an actor. */
export function propPos(world: SceneWorld, name: PropName): PropPosition | null {
  const p = world.props[name];
  if (!p || !p.visible) return null;
  if (p.follow) {
    const a = world.actors[p.follow];
    return { x: a.x + p.offsetX, y: a.y + p.offsetY, follow: p.follow, snapshot: p };
  }
  return { x: p.x, y: p.y, snapshot: p };
}

/** Top half of a pixel ring (used for rainbows). */
export function drawTopArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  thickness: number,
  color: PaletteName,
  alpha: number,
  yMax = 320,
): void {
  for (let dx = -r; dx <= r; dx++) {
    const yy = cy - Math.sqrt(Math.max(0, r * r - dx * dx));
    if (yy <= yMax) {
      rect(ctx, cx + dx, yy, 1, thickness, color, alpha);
    }
  }
}

export function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: PaletteName,
  alpha: number,
  big = false,
): void {
  rect(ctx, x, y, 1, 1, color, alpha);
  if (big) {
    rect(ctx, x - 1, y, 1, 1, color, alpha * 0.7);
    rect(ctx, x + 1, y, 1, 1, color, alpha * 0.7);
    rect(ctx, x, y - 1, 1, 1, color, alpha * 0.7);
    rect(ctx, x, y + 1, 1, 1, color, alpha * 0.7);
  }
}
