import React from "react";
import {
  AbsoluteFill,
  CanvasImage,
  Easing,
  Interactive,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DISPLAY_FONT, ensureGoogleFonts, MONO_FONT, SANS_FONT } from "../fonts";

const FEATURES = [
  {
    num: "01",
    title: "Scale 1–50 & Chef Swaps",
    desc: "Instant Metric ↔ US conversion, estimated macros, and 75+ specialty ingredient swaps.",
    pill: "GUANCIALE → SMOKED BACON",
    photo: "images/dal-tadka.jpg",
    accent: "#c43d22",
  },
  {
    num: "02",
    title: "Voice Hands-Free Cook Mode",
    desc: "Say “Next step” or “Start timer” while cooking with giant readable steps & live timers.",
    pill: "🎙 LISTENING · 14:58 TIMER",
    photo: "images/feat-shakshuka.jpg",
    accent: "#e69f1f",
  },
  {
    num: "03",
    title: "Fridge Match & Aisle Carts",
    desc: "Cook with what’s in your fridge, plan 7 global dinners, and export aisle-sorted lists.",
    pill: "92% MATCH · 1-CLICK CART",
    photo: "images/pozole-rojo.jpg",
    accent: "#3d6b47",
  },
];

const KitchenFeaturesSceneInner: React.FC = () => {
  ensureGoogleFonts();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const fadeOut = interpolate(
    frame,
    [durationInFrames - 12, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#faf6f0",
        opacity: fadeOut,
        padding: "88px 100px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Header */}
      <Interactive.Div
        name="Features Header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          opacity: interpolate(frame, [0, 18], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div>
          <div
            style={{
              fontFamily: MONO_FONT,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#c43d22",
            }}
          >
            BUILT FOR REAL HOME KITCHENS
          </div>
          <div
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: 82,
              fontWeight: 800,
              color: "#1c1613",
              marginTop: 8,
              lineHeight: 1.04,
            }}
          >
            From Inspiration to Dinner Table.
          </div>
        </div>
      </Interactive.Div>

      {/* 3 Staggered Editorial Feature Cards */}
      <div style={{ display: "flex", gap: 36, flex: 1, marginTop: 48 }}>
        {FEATURES.map((feat, i) => {
          const delay = 10 + i * 14;
          return (
            <div
              key={feat.num}
              style={{
                flex: 1,
                backgroundColor: "#ffffff",
                borderRadius: 36,
                border: "2px solid #e6dcd0",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                boxShadow: "0 24px 48px -18px rgba(28,22,19,0.12)",
                opacity: interpolate(frame, [delay, delay + 20], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(0.16, 1, 0.3, 1),
                }),
                translate: interpolate(frame, [delay, delay + 22], ["0px 48px", "0px 0px"], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(0.16, 1, 0.3, 1),
                }),
              }}
            >
              <div style={{ position: "relative", height: 290, overflow: "hidden" }}>
                <CanvasImage
                  src={staticFile(feat.photo)}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    scale: interpolate(frame, [delay, durationInFrames], [1.02, 1.1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      output: "perceptual-scale",
                    }),
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: 22,
                    left: 22,
                    padding: "8px 18px",
                    borderRadius: 999,
                    backgroundColor: feat.accent,
                    color: "#ffffff",
                    fontFamily: MONO_FONT,
                    fontSize: 20,
                    fontWeight: 700,
                  }}
                >
                  {feat.num}
                </div>
              </div>

              <div style={{ padding: 34, display: "flex", flexDirection: "column", flex: 1, gap: 16 }}>
                <div
                  style={{
                    fontFamily: DISPLAY_FONT,
                    fontSize: 40,
                    fontWeight: 800,
                    lineHeight: 1.12,
                    color: "#1c1613",
                  }}
                >
                  {feat.title}
                </div>
                <div
                  style={{
                    fontFamily: SANS_FONT,
                    fontSize: 25,
                    lineHeight: 1.45,
                    color: "#574b44",
                    flex: 1,
                  }}
                >
                  {feat.desc}
                </div>
                <div
                  style={{
                    alignSelf: "flex-start",
                    padding: "10px 18px",
                    borderRadius: 14,
                    backgroundColor: "#f3ece2",
                    color: "#1c1613",
                    fontFamily: MONO_FONT,
                    fontSize: 18,
                    fontWeight: 700,
                  }}
                >
                  {feat.pill}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const KitchenFeaturesScene = Interactive.create({
  Component: KitchenFeaturesSceneInner,
  layout: "absolute-fill",
});
