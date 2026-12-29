import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { H, W } from "./engine/canvas";
import { PALETTE } from "./engine/palette";
import { drawEpisodeFrame } from "./engine/story";
import type { Episode } from "./episodes/types";

export type StoryVideoProps = {
  episode: Episode;
};

/**
 * Renders one episode: a 180x320 canvas scaled 6x to 1080x1920 with
 * nearest-neighbor scaling, plus the generated chiptune track and SFX cues.
 */
export const StoryVideo: React.FC<StoryVideoProps> = ({ episode }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawEpisodeFrame(canvas, episode, frame);
  }, [episode, frame]);

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.ink }}>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{
          width: 1080,
          height: 1920,
          display: "block",
          imageRendering: "pixelated",
        }}
      />
      <Audio
        src={staticFile(`audio/${episode.music}`)}
        volume={Math.min(1, (episode.musicVolume ?? 0.55) * 0.85)}
        loop
      />
      {episode.sfx.map((cue, i) => (
        <Sequence key={`${cue.sfx}-${i}`} from={Math.max(0, Math.round(cue.at * fps))} layout="none">
          <Audio src={staticFile(`audio/sfx-${cue.sfx}.wav`)} volume={Math.min(1, (cue.volume ?? 0.72) * 0.85)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
