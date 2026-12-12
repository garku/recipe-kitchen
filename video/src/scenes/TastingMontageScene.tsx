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

const DISHES = [
  {
    title: "Spaghetti Carbonara",
    country: "ITALY",
    region: "Europe",
    time: "25 MIN",
    image: "images/feat-carbonara.jpg",
    note: "Silky Roman pasta with pecorino & crisp pancetta",
  },
  {
    title: "Chicken Tikka Masala",
    country: "INDIA",
    region: "South Asia",
    time: "50 MIN",
    image: "images/feat-tikka-masala.jpg",
    note: "Charred yogurt-marinated chicken in spiced tomato sauce",
  },
  {
    title: "Shoyu Ramen",
    country: "JAPAN",
    region: "East Asia",
    time: "40 MIN",
    image: "images/feat-ramen.jpg",
    note: "Rich soy-seasoned broth with jammy egg & nori",
  },
  {
    title: "Beef Tacos",
    country: "MEXICO",
    region: "North America",
    time: "25 MIN",
    image: "images/feat-tacos.jpg",
    note: "Warm heirloom tortillas with spiced beef & fresh lime",
  },
  {
    title: "Pad Thai",
    country: "THAILAND",
    region: "Southeast Asia",
    time: "30 MIN",
    image: "images/feat-pad-thai.jpg",
    note: "Wok-tossed rice noodles with shrimp, peanuts & tamarind",
  },
  {
    title: "Jollof Rice",
    country: "NIGERIA",
    region: "Africa",
    time: "60 MIN",
    image: "images/feat-jollof.jpg",
    note: "Smoky one-pot rice cooked in rich pepper-tomato sauce",
  },
];

const TastingMontageSceneInner: React.FC = () => {
  ensureGoogleFonts();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const perDish = Math.floor(durationInFrames / DISHES.length); // 30 frames (1.0s) each
  const idx = Math.min(DISHES.length - 1, Math.floor(frame / perDish));
  const local = frame - idx * perDish;
  const dish = DISHES[idx];

  const fadeOut = interpolate(
    frame,
    [durationInFrames - 10, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#140e0b", opacity: fadeOut }}>
      {/* Full-bleed dish photograph with brisk Ken Burns motion */}
      <CanvasImage
        src={staticFile(dish.image)}
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          objectFit: "cover",
          scale: interpolate(local, [0, perDish], [1.04, 1.13], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            output: "perceptual-scale",
          }),
        }}
      />

      {/* Editorial vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(18,12,9,0.28) 0%, rgba(18,12,9,0.12) 45%, rgba(18,12,9,0.92) 100%)",
        }}
      />

      {/* Top progress dots across the 6 dishes */}
      <div
        style={{
          position: "absolute",
          top: 72,
          left: 110,
          right: 110,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            padding: "12px 24px",
            borderRadius: 999,
            backgroundColor: "rgba(20,14,11,0.72)",
            border: "1.5px solid rgba(255,255,255,0.22)",
            color: "#fffaf2",
            fontFamily: MONO_FONT,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "0.1em",
          }}
        >
          WORLD TASTING TABLE · {String(idx + 1).padStart(2, "0")} / 06
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          {DISHES.map((d, i) => (
            <div
              key={d.title}
              style={{
                width: i === idx ? 54 : 18,
                height: 8,
                borderRadius: 999,
                backgroundColor: i === idx ? "#f6c453" : "rgba(255,255,255,0.35)",
              }}
            />
          ))}
        </div>
      </div>

      {/* Bottom editorial dish card */}
      <Interactive.Div
        name="Dish caption"
        style={{
          position: "absolute",
          left: 110,
          right: 110,
          bottom: 96,
          display: "flex",
          flexDirection: "column",
          gap: 18,
          opacity: interpolate(local, [0, 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
          translate: interpolate(local, [0, 10], ["0px 32px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              backgroundColor: "#c43d22",
              color: "#ffffff",
              fontFamily: MONO_FONT,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.08em",
            }}
          >
            {dish.country} · {dish.region.toUpperCase()}
          </span>
          <span
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              backgroundColor: "#f6c453",
              color: "#1c1613",
              fontFamily: MONO_FONT,
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            {dish.time}
          </span>
        </div>

        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 108,
            fontWeight: 800,
            lineHeight: 1.02,
            color: "#fffaf2",
            letterSpacing: "-0.02em",
          }}
        >
          {dish.title}
        </div>

        <div
          style={{
            fontFamily: SANS_FONT,
            fontSize: 38,
            fontWeight: 500,
            color: "rgba(255,250,242,0.86)",
          }}
        >
          {dish.note}
        </div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const TastingMontageScene = Interactive.create({
  Component: TastingMontageSceneInner,
  layout: "absolute-fill",
});
