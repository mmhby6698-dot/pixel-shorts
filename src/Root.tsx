import React from "react";
import { Composition } from "remotion";
import { episodeDurationInFrames } from "./engine/story";
import { EPISODES } from "./episodes";
import { StoryVideo } from "./StoryVideo";

/**
 * Registers one 1080x1920 / 30fps composition per episode in the registry.
 * Adding an episode to src/episodes/index.ts is enough to get a new render.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      {EPISODES.map((episode) => (
        <Composition
          key={episode.id}
          id={episode.compositionId}
          component={StoryVideo}
          durationInFrames={episodeDurationInFrames(episode)}
          fps={episode.fps}
          width={1080}
          height={1920}
          defaultProps={{ episode }}
        />
      ))}
    </>
  );
};
