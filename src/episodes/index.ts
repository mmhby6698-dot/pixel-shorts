import type { Episode } from "./types";
import { ep01 } from "./ep01";
import { ep02 } from "./ep02";
import { ep03 } from "./ep03";

/**
 * Episode registry.
 * To add a new episode: create src/episodes/ep04.ts exporting an Episode,
 * then import it here and add it to this array. Root.tsx auto-registers a
 * Remotion composition for every entry.
 */
export const EPISODES: Episode[] = [ep01, ep02, ep03];

export const EPISODES_BY_ID: Record<string, Episode> = Object.fromEntries(
  EPISODES.map((e) => [e.id, e]),
);

export type { Episode };
