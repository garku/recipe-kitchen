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

const BG_TILES = [
  "images/feat-pavlova.jpg",
  "images/feat-ceviche.jpg",
  "images/egusi-soup.jpg",
  "images/feat-carbonara.jpg",
];

const ClosingSceneInner: React.FC = () => {
  ensureGoogleFonts();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: "#16110f" }}>
      {/* Soft 2x2 culinary mosaic backdrop */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gridTemplateRows: "1fr 1fr",
          opacity: 0.28,
          scale: interpolate(frame, [0, durationInFrames], [1.02, 1.1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            output: "perceptual-scale",
          }),
        }}
      >
        {BG_TILES.map((img) => (
          <CanvasImage key={img} src={staticFile(img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ))}
      </div>

      {/* Warm radial scrim */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 50%, rgba(22,17,15,0.68) 0%, rgba(22,17,15,0.95) 82%)",
        }}
      />

      {/* Centered Editorial Lockup */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: 120,
          gap: 32,
        }}
      >
        <div
          style={{
            width: 112,
            height: 112,
            borderRadius: 32,
            backgroundColor: "#c43d22",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 24px 60px rgba(196,61,34,0.45)",
            scale: interpolate(frame, [0, 22], [0.6, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({ damping: 14, mass: 0.9 }),
              output: "perceptual-scale",
            }),
          }}
        >
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#fffaf2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8" />
            <path d="M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7" />
            <path d="m2.1 21.8 6.4-6.3" />
            <path d="m19 5-7 7" />
          </svg>
        </div>

        <Interactive.Div
          name="Closing CTA"
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 124,
            fontWeight: 800,
            lineHeight: 1.02,
            color: "#fffaf2",
            opacity: interpolate(frame, [10, 32], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [10, 32], ["0px 30px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          Cook the World Tonight.
        </Interactive.Div>

        <Interactive.Div
          name="Brand Pill"
          style={{
            padding: "18px 42px",
            borderRadius: 999,
            backgroundColor: "#f6c453",
            color: "#1c1613",
            fontFamily: SANS_FONT,
            fontSize: 32,
            fontWeight: 800,
            letterSpacing: "0.02em",
            opacity: interpolate(frame, [24, 46], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            scale: interpolate(frame, [24, 46], [0.9, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
              output: "perceptual-scale",
            }),
          }}
        >
          Recipe Kitchen · World Culinary Atlas
        </Interactive.Div>

        <div
          style={{
            fontFamily: MONO_FONT,
            fontSize: 22,
            color: "rgba(255,250,242,0.58)",
            letterSpacing: "0.1em",
            opacity: interpolate(frame, [36, 56], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          171 RECIPES · 101 COUNTRIES · 360° GLOBE · VOICE COOK MODE
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const ClosingScene = Interactive.create({
  Component: ClosingSceneInner,
  layout: "absolute-fill",
});
