import type { IconName } from "../engine/sprites";

export type ActorId = "pip" | "bolt";
export type SceneId = "kitchen" | "street" | "garden";

export type ActorAction =
  | "idle"
  | "walk"
  | "jump"
  | "pogo"
  | "surprised"
  | "sad"
  | "happy"
  | "happyDance"
  | "thinking"
  | "reach"
  | "strain"
  | "munch"
  | "cheer"
  | "sit"
  | "soaked"
  | "plant"
  | "water"
  | "sneak"
  | "guilty"
  | "share"
  | "glow";

export interface ActorCue {
  /** Seconds from the start of the episode. */
  at: number;
  actor: ActorId;
  action: ActorAction;
  /** Action duration in seconds. Default 0.5. */
  dur?: number;
  /** Movement tween duration; defaults to dur. Use 0 for an instant position jump. */
  moveDur?: number;
  /** Target foot-center x in low-res pixels. Omit to keep current x. */
  x?: number;
  /** Target baseline y (bottom of feet). Omit to keep current y. */
  y?: number;
  /** 1 = face right, -1 = face left. Omit to keep current facing. */
  facing?: 1 | -1;
  /** Keep the action pose/loop after dur until the next cue. */
  hold?: boolean;
  /** Set false to hide the actor until a later cue sets true. */
  visible?: boolean;
  /** Emotion icon that pops above the actor when this cue starts. */
  icon?: IconName;
  iconDur?: number;
}

export type ParticleType =
  | "dust"
  | "sparkle"
  | "tear"
  | "heart"
  | "crumb"
  | "confetti"
  | "splash"
  | "leaf"
  | "drop";

export interface ParticleCue {
  at: number;
  type: ParticleType;
  x: number;
  y: number;
  count?: number;
  /** Lifetime in seconds. Default 0.8. */
  dur?: number;
  /** Initial spread radius. Default 8. */
  spread?: number;
  /** Initial speed scale. Default 1. */
  power?: number;
}

export interface IconCue {
  at: number;
  icon: IconName;
  x?: number;
  y?: number;
  dur?: number;
  /** Attach the icon to an actor's current position instead of x/y. */
  follow?: ActorId;
  offsetX?: number;
  offsetY?: number;
}

export interface CameraCue {
  at: number;
  /** Pan duration when zooming / moving the camera center. */
  dur?: number;
  /** 1 = wide 180x320, 2 = crisp 2x close-up. Snaps at cue start. */
  zoom?: 1 | 2;
  /** World point centered on screen when zoomed. */
  cx?: number;
  cy?: number;
  /** Shake amplitude in low-res pixels, decaying over ~0.4s. */
  shake?: number;
  /** One-to-two-frame impact flash overlay. */
  flash?: "white" | "yellow" | "red";
}

export type PropName =
  | "cookie"
  | "books"
  | "crumbs"
  | "umbrella"
  | "rain"
  | "mood"
  | "rainbow"
  | "leaf"
  | "box"
  | "can"
  | "seed"
  | "plant"
  | "treehouse"
  | "night"
  | "lights"
  | "halves";

export interface PropCue {
  at: number;
  prop: PropName;
  /** Numeric state (count, intensity, growth stage...). Tweens over dur. */
  value?: number;
  /** Discrete state ('whole', 'open', 'on', 'gone'...). */
  state?: string;
  /** Transition duration for numeric values (and optional lifetime). */
  dur?: number;
  /** Follow an actor instead of using x/y. */
  follow?: ActorId;
  offsetX?: number;
  offsetY?: number;
  x?: number;
  y?: number;
  /** Hide the prop once dur has elapsed (useful for transient props). */
  hideAfter?: boolean;
}

export interface SfxCue {
  at: number;
  sfx: string;
  volume?: number;
}

export interface Episode {
  id: string;
  compositionId: string;
  title: string;
  fps: number;
  /** Total length in seconds (15–30). */
  duration: number;
  /** Opening seconds that mirror the frozen final frame for a clean loop. */
  bookend: number;
  /** Story time freezes here, holding the final tableau to the end. */
  freezeAt: number;
  seed: number;
  scene: SceneId;
  /** Filename inside public/audio. */
  music: string;
  musicVolume?: number;
  initial: Record<ActorId, { x: number; y: number; facing: 1 | -1; visible?: boolean }>;
  actors: ActorCue[];
  props: PropCue[];
  camera: CameraCue[];
  particles: ParticleCue[];
  icons: IconCue[];
  sfx: SfxCue[];
}

/** Resolved state of one prop at a given story time. */
export interface PropSnapshot {
  value: number;
  state: string | null;
  visible: boolean;
  x: number;
  y: number;
  follow?: ActorId;
  offsetX: number;
  offsetY: number;
  /** Time since the latest cue for this prop. */
  since: number;
}

export type PropStates = Partial<Record<PropName, PropSnapshot>>;

export interface ActorSnapshot {
  id: ActorId;
  x: number;
  y: number;
  facing: 1 | -1;
  visible: boolean;
  action: ActorAction;
  /** Seconds since the active action cue started. */
  actionTime: number;
  /** Duration of the active action cue. */
  actionDur: number;
  /** Seconds since the active cue started (for icons). */
  cueTime: number;
  /** Whether the active cue is holding its pose. */
  holding: boolean;
  /** Whether the actor is currently moving between positions. */
  moving: boolean;
  /** Progress 0..1 of the move (if moving). */
  moveProgress: number;
}
