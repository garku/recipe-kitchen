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
import { DISPLAY_FONT, ensureGoogleFonts, MONO_FONT } from "../fonts";

const OpeningSceneInner: React.FC = () => {
  ensureGoogleFonts();
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const fadeOut = interpolate(
    frame,
    [durationInFrames - 14, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#140e0b", opacity: fadeOut }}>
      {/* Ken Burns hero photography */}
      <CanvasImage
        src={staticFile("images/hero-table.jpg")}
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          objectFit: "cover",
          scale: interpolate(frame, [0, durationInFrames], [1.03, 1.15], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            output: "perceptual-scale",
          }),
          opacity: 0.62,
        }}
      />

      {/* Rich cinematic warm gradient */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(105deg, rgba(20,14,11,0.94) 0%, rgba(20,14,11,0.72) 52%, rgba(20,14,11,0.30) 100%)",
        }}
      />

      {/* Safe-area content container */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "110px 120px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 32,
        }}
      >
        {/* Top editorial pill */}
        <Interactive.Div
          name="Stats badge"
          style={{
            alignSelf: "flex-start",
            display: "inline-flex",
            alignItems: "center",
            gap: 16,
            padding: "14px 28px",
            borderRadius: 999,
            backgroundColor: "rgba(255,250,242,0.12)",
            border: "1.5px solid rgba(246,196,83,0.45)",
            color: "#f6c453",
            fontFamily: MONO_FONT,
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            opacity: interpolate(frame, [6, 26], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            translate: interpolate(frame, [6, 26], ["0px 24px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          171 AUTHENTIC DISHES · 101 COUNTRIES · 9 WORLD REGIONS
        </Interactive.Div>

        {/* Main display headline */}
        <Interactive.Div
          name="Hero title"
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 132,
            fontWeight: 800,
            lineHeight: 1.02,
            letterSpacing: "-0.02em",
            color: "#fffaf2",
            maxWidth: 1380,
            opacity: interpolate(frame, [14, 38], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            translate: interpolate(frame, [14, 38], ["0px 38px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          Recipe Kitchen
        </Interactive.Div>

        {/* Supporting italic subheadline */}
        <Interactive.Div
          name="Hero subtitle"
          style={{
            fontFamily: DISPLAY_FONT,
            fontStyle: "italic",
            fontSize: 64,
            fontWeight: 600,
            lineHeight: 1.18,
            color: "#f6c453",
            maxWidth: 1180,
            opacity: interpolate(frame, [28, 52], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
            translate: interpolate(frame, [28, 52], ["0px 28px", "0px 0px"], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        >
          Every kitchen in the world, on your table tonight.
        </Interactive.Div>

        {/* Subtle terracotta accent bar */}
        <div
          style={{
            marginTop: 12,
            height: 6,
            borderRadius: 999,
            backgroundColor: "#c43d22",
            width: interpolate(frame, [0.9 * fps, 2.0 * fps], [0, 260], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            }),
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const OpeningScene = Interactive.create({
  Component: OpeningSceneInner,
  layout: "absolute-fill",
});
