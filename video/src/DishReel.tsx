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
import { DISPLAY_FONT, ensureGoogleFonts, MONO_FONT, SANS_FONT } from "./fonts";

const STEPS = [
  "01 · Boil spaghetti al dente & save 1 cup pasta water.",
  "02 · Crisp pancetta until golden; whisk eggs, pecorino & pepper.",
  "03 · Toss hot pasta off the heat with egg emulsion until silky.",
];

const DishReelInner: React.FC = () => {
  ensureGoogleFonts();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: "#140e0b" }}>
      <CanvasImage
        src={staticFile("images/feat-carbonara.jpg")}
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          objectFit: "cover",
          scale: interpolate(frame, [0, durationInFrames], [1.04, 1.18], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            output: "perceptual-scale",
          }),
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(20,14,11,0.72) 0%, rgba(20,14,11,0.18) 38%, rgba(20,14,11,0.94) 100%)",
        }}
      />

      {/* Vertical Safe-Area Layout (1080x1920) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "130px 84px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <Interactive.Div
          name="Reel Header"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            opacity: interpolate(frame, [0, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <span
            style={{
              alignSelf: "flex-start",
              padding: "12px 26px",
              borderRadius: 999,
              backgroundColor: "#c43d22",
              color: "#ffffff",
              fontFamily: MONO_FONT,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: "0.08em",
            }}
          >
            ITALY · 25 MIN · 7 INGREDIENTS
          </span>
          <div
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: 108,
              fontWeight: 800,
              lineHeight: 1.02,
              color: "#fffaf2",
            }}
          >
            Spaghetti
            <br />
            <span style={{ color: "#f6c453", fontStyle: "italic" }}>Carbonara</span>
          </div>
        </Interactive.Div>

        {/* Bottom Animated Steps */}
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {STEPS.map((st, idx) => {
            const start = 36 + idx * 52;
            return (
              <div
                key={st}
                style={{
                  padding: "28px 32px",
                  borderRadius: 28,
                  backgroundColor: "rgba(22,17,15,0.84)",
                  border: "1.5px solid rgba(246,196,83,0.38)",
                  color: "#fffaf2",
                  fontFamily: SANS_FONT,
                  fontSize: 36,
                  fontWeight: 600,
                  lineHeight: 1.32,
                  opacity: interpolate(frame, [start, start + 18], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                  translate: interpolate(frame, [start, start + 18], ["0px 32px", "0px 0px"], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: Easing.bezier(0.16, 1, 0.3, 1),
                  }),
                }}
              >
                {st}
              </div>
            );
          })}

          <div
            style={{
              marginTop: 14,
              alignSelf: "center",
              padding: "16px 36px",
              borderRadius: 999,
              backgroundColor: "#f6c453",
              color: "#1c1613",
              fontFamily: MONO_FONT,
              fontSize: 26,
              fontWeight: 700,
              opacity: interpolate(frame, [205, 225], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            RECIPE KITCHEN · 171 WORLD DISHES
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const DishReel = Interactive.create({
  Component: DishReelInner,
  layout: "absolute-fill",
});
