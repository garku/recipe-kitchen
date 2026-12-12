import React from "react";
import { Track, useVideoConfig } from "remotion";
import { OpeningScene } from "./scenes/OpeningScene";
import { TastingMontageScene } from "./scenes/TastingMontageScene";
import { GlobeFlyoverScene } from "./scenes/GlobeFlyoverScene";
import { KitchenFeaturesScene } from "./scenes/KitchenFeaturesScene";
import { ClosingScene } from "./scenes/ClosingScene";

export const RecipeKitchenPromo: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <Track name="Launch Trailer Scenes">
      <OpeningScene name="Opening Hero" durationInFrames={4.5 * fps} />
      <TastingMontageScene name="World Tasting Montage" from={4.5 * fps} durationInFrames={6 * fps} />
      <GlobeFlyoverScene name="3D Culinary Globe Flyover" from={10.5 * fps} durationInFrames={5.5 * fps} />
      <KitchenFeaturesScene name="Smart Kitchen Features" from={16 * fps} durationInFrames={4.5 * fps} />
      <ClosingScene name="Closing CTA" from={20.5 * fps} durationInFrames={3.5 * fps} />
    </Track>
  );
};
