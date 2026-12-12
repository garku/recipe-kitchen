import React from "react";
import { Composition } from "remotion";
import { RecipeKitchenPromo } from "./RecipeKitchenPromo";
import { DishReel } from "./DishReel";
import { OpeningScene } from "./scenes/OpeningScene";
import { TastingMontageScene } from "./scenes/TastingMontageScene";
import { GlobeFlyoverScene } from "./scenes/GlobeFlyoverScene";
import { KitchenFeaturesScene } from "./scenes/KitchenFeaturesScene";
import { ClosingScene } from "./scenes/ClosingScene";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="RecipeKitchenPromo"
        component={RecipeKitchenPromo}
        durationInFrames={720}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="CarbonaraReel"
        component={DishReel}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="OpeningScene"
        component={OpeningScene}
        durationInFrames={135}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="TastingMontageScene"
        component={TastingMontageScene}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="GlobeFlyoverScene"
        component={GlobeFlyoverScene}
        durationInFrames={165}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="KitchenFeaturesScene"
        component={KitchenFeaturesScene}
        durationInFrames={135}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="ClosingScene"
        component={ClosingScene}
        durationInFrames={105}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
