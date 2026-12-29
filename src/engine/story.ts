import { H, W, clamp, easeInOut, easeOutBack } from "./canvas";
import { drawActor } from "./actors";
import { drawParticleCues } from "./particles";
import { ICON_SPRITES, drawSprite, type IconName } from "./sprites";
import { PALETTE, type PaletteName } from "./palette";
import { drawKitchenBack, drawKitchenFront } from "../scenes/kitchen";
import { drawStreetBack, drawStreetFront } from "../scenes/street";
import { drawGardenBack, drawGardenFront } from "../scenes/garden";
import type { SceneWorld } from "../scenes/common";
import type {
  ActorAction,
  ActorCue,
  ActorId,
  ActorSnapshot,
  CameraCue,
  Episode,
  IconCue,
  PropCue,
  PropName,
  PropSnapshot,
  PropStates,
} from "../episodes/types";

export interface CameraState {
  zoom: 1 | 2;
  cx: number;
  cy: number;
  shakeX: number;
  shakeY: number;
  flash: "white" | "yellow" | "red" | null;
}

/**
 * Maps a composition frame to story time.
 * The first `bookend` seconds replay the frozen final tableau, and the last
 * stretch is frozen too, so the first and last frames are pixel-identical.
 */
export function storyTimeForFrame(episode: Episode, frame: number): number {
  const fps = episode.fps;
  const bookendFrames = Math.round(episode.bookend * fps);
  const freezeFrame = Math.round(episode.freezeAt * fps);
  if (frame < bookendFrames) return episode.freezeAt;
  if (frame >= freezeFrame) return episode.freezeAt;
  return frame / fps;
}

export function episodeDurationInFrames(episode: Episode): number {
  return Math.round(episode.duration * episode.fps);
}

function posAt(time: number, start: number, target: number, moveStart: number, moveDur: number): number {
  if (moveDur <= 0) return target;
  return start + (target - start) * easeInOut(clamp((time - moveStart) / moveDur));
}

export function resolveActors(episode: Episode, t: number): Record<ActorId, ActorSnapshot> {
  const out = {} as Record<ActorId, ActorSnapshot>;
  (["pip", "bolt"] as const).forEach((id) => {
    const init = episode.initial[id];
    let x = init.x;
    let y = init.y;
    let facing: 1 | -1 = init.facing;
    let visible = init.visible ?? true;

    // movement state
    let targetX = init.x;
    let targetY = init.y;
    let startX = init.x;
    let startY = init.y;
    let moveStart = -10;
    let moveDur = 0;

    let active: ActorCue | null = null;
    const cues = episode.actors.filter((c) => c.actor === id).sort((a, b) => a.at - b.at);
    for (const cue of cues) {
      if (cue.at > t + 1e-6) break;
      // advance current position to this cue's start
      x = posAt(cue.at, startX, targetX, moveStart, moveDur);
      y = posAt(cue.at, startY, targetY, moveStart, moveDur);
      if (cue.facing !== undefined) facing = cue.facing;
      if (cue.visible !== undefined) visible = cue.visible;
      if (cue.x !== undefined || cue.y !== undefined) {
        startX = x;
        startY = y;
        targetX = cue.x ?? targetX;
        targetY = cue.y ?? targetY;
        moveStart = cue.at;
        moveDur = cue.moveDur ?? cue.dur ?? 0.5;
      }
      active = cue;
    }
    if (active) {
      x = posAt(t, startX, targetX, moveStart, moveDur);
      y = posAt(t, startY, targetY, moveStart, moveDur);
    }

    let action: ActorAction = "idle";
    let actionTime = 0;
    let actionDur = 0.5;
    let holding = false;
    let cueTime = 0;
    if (active) {
      cueTime = Math.max(0, t - active.at);
      const dur = active.dur ?? 0.5;
      if (active.hold || cueTime <= dur) {
        action = active.action;
        actionTime = cueTime;
        actionDur = dur;
        holding = active.hold ?? false;
      } else {
        action = "idle";
        actionTime = cueTime - dur;
        actionDur = 0.5;
      }
    }
    const moving = moveDur > 0 && t < moveStart + moveDur && (startX !== targetX || startY !== targetY);
    out[id] = {
      id,
      x,
      y,
      facing,
      visible,
      action,
      actionTime,
      actionDur,
      cueTime,
      holding,
      moving,
      moveProgress: moveDur > 0 ? clamp((t - moveStart) / moveDur) : 1,
    };
  });
  return out;
}

export function resolveProps(episode: Episode, t: number): PropStates {
  const out: PropStates = {};
  const names = new Set<PropName>();
  for (const c of episode.props) names.add(c.prop);

  for (const name of names) {
    const cues = episode.props.filter((c) => c.prop === name).sort((a, b) => a.at - b.at);
    let value = 0;
    let state: string | null = null;
    let visible = true;
    let x = 0;
    let y = 0;
    let follow: ActorId | undefined;
    let offsetX = 0;
    let offsetY = 0;
    let since = 0;
    let fromValue = 0;
    let toValue = 0;
    let tweenStart = -10;
    let tweenDur = 0;
    let hideAt: number | null = null;
    let matched = false;

    const tweenAt = (time: number): number => {
      if (tweenDur <= 0) return toValue;
      return fromValue + (toValue - fromValue) * easeInOut(clamp((time - tweenStart) / tweenDur));
    };

    for (const cue of cues) {
      if (cue.at > t + 1e-6) break;
      matched = true;
      value = tweenAt(cue.at);
      if (cue.value !== undefined) {
        fromValue = value;
        toValue = cue.value;
        tweenStart = cue.at;
        tweenDur = cue.dur ?? 0;
        value = tweenAt(cue.at);
        visible = true;
      }
      if (cue.state !== undefined) {
        state = cue.state;
        visible = !["off", "gone", "hidden", "none"].includes(cue.state);
      }
      if (cue.follow !== undefined) {
        follow = cue.follow;
        visible = true;
      }
      if (cue.offsetX !== undefined) offsetX = cue.offsetX;
      if (cue.offsetY !== undefined) offsetY = cue.offsetY;
      if (cue.x !== undefined) {
        x = cue.x;
        visible = true;
      }
      if (cue.y !== undefined) y = cue.y;
      if (cue.hideAfter) hideAt = cue.at + (cue.dur ?? 0);
      else hideAt = null;
      since = cue.at;
    }
    if (!matched) continue;
    value = tweenAt(t);
    if (hideAt !== null && t >= hideAt) visible = false;

    const snap: PropSnapshot = {
      value,
      state,
      visible,
      x,
      y,
      follow,
      offsetX,
      offsetY,
      since,
    };
    out[name] = snap;
  }
  return out;
}

export function resolveCamera(episode: Episode, t: number): CameraState {
  let zoom: 1 | 2 = 1;
  let targetCx = 90;
  let targetCy = 160;
  let startCx = 90;
  let startCy = 160;
  let panStart = -10;
  let panDur = 0;
  let shakeAmp = 0;
  let shakeStart = -10;
  let flash: "white" | "yellow" | "red" | null = null;
  let flashStart = -10;

  const panAt = (time: number, axis: "x" | "y"): number => {
    const s = axis === "x" ? startCx : startCy;
    const tg = axis === "x" ? targetCx : targetCy;
    return panDur > 0 ? s + (tg - s) * easeInOut(clamp((time - panStart) / panDur)) : tg;
  };

  const cues = [...episode.camera].sort((a, b) => a.at - b.at);
  for (const cue of cues) {
    if (cue.at > t + 1e-6) break;
    const curCx = panAt(cue.at, "x");
    const curCy = panAt(cue.at, "y");
    if (cue.zoom !== undefined) zoom = cue.zoom;
    let nx = cue.cx;
    let ny = cue.cy;
    if (zoom === 1) {
      nx = cue.cx ?? 90;
      ny = cue.cy ?? 160;
    } else {
      nx = cue.cx ?? targetCx;
      ny = cue.cy ?? targetCy;
    }
    startCx = curCx;
    startCy = curCy;
    targetCx = nx;
    targetCy = ny;
    panStart = cue.at;
    panDur = cue.dur ?? 0;
    if (cue.shake !== undefined) {
      shakeAmp = cue.shake;
      shakeStart = cue.at;
    }
    if (cue.flash !== undefined) {
      flash = cue.flash;
      flashStart = cue.at;
    }
  }

  const cx = panAt(t, "x");
  const cy = panAt(t, "y");
  const st = t - shakeStart;
  const amp = st >= 0 && st < 0.55 ? shakeAmp * Math.exp(-st * 8.5) : 0;
  const shakeX = Math.round(Math.sin(t * 97) * amp);
  const shakeY = Math.round(Math.cos(t * 83) * amp);
  const flashActive = flash && t - flashStart >= 0 && t - flashStart < 0.07 ? flash : null;
  return { zoom, cx, cy, shakeX, shakeY, flash: flashActive };
}

function drawIcons(
  ctx: CanvasRenderingContext2D,
  episode: Episode,
  t: number,
  actors: Record<ActorId, ActorSnapshot>,
): void {
  const drawOne = (icon: IconName, x: number, y: number, age: number, dur: number): void => {
    if (age < 0 || age > dur) return;
    const pop = age < 0.14 ? easeOutBack(age / 0.14) : 1;
    const sc = 0.7 + 0.38 * pop;
    const floatY = Math.round(age * 3);
    const alpha = age > dur - 0.18 ? clamp((dur - age) / 0.18) : 1;
    drawSprite(ctx, ICON_SPRITES[icon], x, y - floatY, {
      scaleX: sc,
      scaleY: sc,
      anchorX: "center",
      anchorY: "center",
      alpha,
    });
  };

  // icons attached to actor cues
  for (const cue of episode.actors) {
    if (!cue.icon) continue;
    const age = t - cue.at;
    const dur = cue.iconDur ?? 0.95;
    if (age < 0 || age > dur) continue;
    const a = actors[cue.actor];
    const bx = a.x;
    const by = a.y - (cue.actor === "pip" ? 27 : 24);
    drawOne(cue.icon, bx, by, age, dur);
  }

  // standalone icon cues (may follow an actor)
  for (const cue of episode.icons) {
    const age = t - cue.at;
    const dur = cue.dur ?? 1.0;
    if (age < 0 || age > dur) continue;
    let x = cue.x ?? 90;
    let y = cue.y ?? 120;
    if (cue.follow) {
      const a = actors[cue.follow];
      x = a.x + (cue.offsetX ?? 0);
      y = a.y + (cue.offsetY ?? -26);
    }
    drawOne(cue.icon, x, y, age, dur);
  }
}

let worldCanvas: HTMLCanvasElement | null = null;
let worldCtx: CanvasRenderingContext2D | null = null;

function getWorldCtx(): CanvasRenderingContext2D {
  if (!worldCanvas) {
    worldCanvas = document.createElement("canvas");
    worldCanvas.width = W;
    worldCanvas.height = H;
  }
  if (!worldCtx) {
    worldCtx = worldCanvas.getContext("2d");
    if (!worldCtx) throw new Error("2D canvas unavailable");
  }
  worldCtx.imageSmoothingEnabled = false;
  worldCtx.globalAlpha = 1;
  worldCtx.clearRect(0, 0, W, H);
  return worldCtx;
}

const EDGE_COLOR: Record<Episode["scene"], PaletteName> = {
  kitchen: "cream",
  street: "navy",
  garden: "navy",
};

/**
 * Pure frame renderer: given an episode and a frame number, paints the
 * 180x320 low-res canvas. The DOM scales it 6x with nearest-neighbor.
 */
export function drawEpisodeFrame(canvas: HTMLCanvasElement, episode: Episode, frame: number): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;

  const t = storyTimeForFrame(episode, frame);
  const props = resolveProps(episode, t);
  const actors = resolveActors(episode, t);
  const world: SceneWorld = { t, props, actors, episode };
  const wctx = getWorldCtx();

  // background + scene props
  if (episode.scene === "kitchen") drawKitchenBack(wctx, world);
  else if (episode.scene === "street") drawStreetBack(wctx, world);
  else drawGardenBack(wctx, world);

  // actors, sorted so the lower one overlaps
  const cast = [actors.pip, actors.bolt]
    .filter((a) => a.visible)
    .sort((a, b) => a.y - b.y || (a.id === "pip" ? -1 : 1));
  for (const a of cast) drawActor(wctx, a, t);

  // foreground scene props
  if (episode.scene === "kitchen") drawKitchenFront(wctx, world);
  else if (episode.scene === "street") drawStreetFront(wctx, world);
  else drawGardenFront(wctx, world);

  // particles + emotion icons
  drawParticleCues(wctx, episode.particles, t, episode.seed);
  drawIcons(wctx, episode, t, actors);

  // camera: crisp integer zoom + pan + decaying shake
  const cam = resolveCamera(episode, t);
  const viewW = W / cam.zoom;
  const viewH = H / cam.zoom;
  const left = Math.round(clamp(cam.cx - viewW / 2, 0, W - viewW));
  const top = Math.round(clamp(cam.cy - viewH / 2, 0, H - viewH));

  ctx.fillStyle = PALETTE[EDGE_COLOR[episode.scene]];
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(worldCanvas as HTMLCanvasElement, left, top, viewW, viewH, cam.shakeX, cam.shakeY, W, H);

  if (cam.flash) {
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = PALETTE[cam.flash];
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
}
