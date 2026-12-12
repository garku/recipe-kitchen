import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Geometry } from "geojson";
import countriesAtlas from "world-atlas/countries-110m.json";
import { DISPLAY_FONT, ensureGoogleFonts, MONO_FONT, SANS_FONT } from "../fonts";

const STOPS: { name: string; coords: [number, number]; dish: string }[] = [
  { name: "Italy", coords: [12.5, 42.5], dish: "Spaghetti Carbonara" },
  { name: "India", coords: [78.9, 21.0], dish: "Chicken Tikka Masala" },
  { name: "Japan", coords: [138.2, 36.2], dish: "Shoyu Ramen" },
  { name: "Mexico", coords: [-102.5, 23.6], dish: "Beef Tacos" },
];

const HIGHLIGHT_NAMES = new Set([
  "Italy",
  "India",
  "Japan",
  "Mexico",
  "France",
  "Spain",
  "Thailand",
  "Vietnam",
  "Nigeria",
  "Morocco",
  "Peru",
  "Brazil",
  "United States of America",
  "Turkey",
  "Greece",
  "China",
  "South Korea",
  "Australia",
  "Iran",
  "Lebanon",
  "Ethiopia",
]);

const GlobeFlyoverSceneInner: React.FC = () => {
  ensureGoogleFonts();
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const countries = useMemo(() => {
    const topo = countriesAtlas as unknown as Topology<{
      countries: GeometryCollection<{ name: string }>;
    }>;
    const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<
      Geometry,
      { name: string }
    >;
    return fc.features;
  }, []);

  const graticule = useMemo(() => geoGraticule10(), []);

  // Rotate smoothly from Europe -> South Asia -> East Asia -> Pacific/Americas
  const rotLng = interpolate(frame, [0, durationInFrames], [-12, -165], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  });
  const rotLat = interpolate(frame, [0, durationInFrames * 0.5, durationInFrames], [-32, -22, -26], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const proj = geoOrthographic()
    .scale(410)
    .translate([470, 470])
    .rotate([rotLng, rotLat, 0])
    .clipAngle(90);

  const pathGen = geoPath(proj);

  // Build flight arcs between Italy -> India -> Japan
  const arc1Progress = interpolate(frame, [12, 62], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const arc2Progress = interpolate(frame, [52, 112], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const buildArcPath = (from: [number, number], to: [number, number], progress: number) => {
    if (progress <= 0.02) return "";
    const interp = geoInterpolate(from, to);
    const steps = 36;
    const pts: string[] = [];
    for (let i = 0; i <= Math.floor(steps * progress); i++) {
      const g = interp(i / steps) as [number, number];
      const pt = proj(g);
      if (pt) pts.push(`${pts.length === 0 ? "M" : "L"}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const arc1D = buildArcPath(STOPS[0].coords, STOPS[1].coords, arc1Progress);
  const arc2D = buildArcPath(STOPS[1].coords, STOPS[2].coords, arc2Progress);

  const fadeOut = interpolate(
    frame,
    [durationInFrames - 12, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#14100e",
        opacity: fadeOut,
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        padding: "70px 100px",
        gap: 60,
      }}
    >
      {/* Left: Real 3D Orthographic Earth */}
      <div
        style={{
          position: "relative",
          width: 940,
          height: 940,
          flexShrink: 0,
          scale: interpolate(frame, [0, 26], [0.92, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
          }),
        }}
      >
        <svg viewBox="0 0 940 940" width={940} height={940}>
          <defs>
            <radialGradient id="ocean3d" cx="35%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#263b52" />
              <stop offset="65%" stopColor="#142130" />
              <stop offset="100%" stopColor="#0a111a" />
            </radialGradient>
            <radialGradient id="atmoHalo" cx="50%" cy="50%" r="50%">
              <stop offset="78%" stopColor="rgba(246,196,83,0.22)" />
              <stop offset="100%" stopColor="rgba(20,16,14,0)" />
            </radialGradient>
          </defs>

          <circle cx="470" cy="470" r="465" fill="url(#atmoHalo)" />
          <path d={pathGen({ type: "Sphere" }) || ""} fill="url(#ocean3d)" stroke="rgba(246,196,83,0.35)" strokeWidth="2.5" />
          <path d={pathGen(graticule) || ""} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

          {countries.map((c, idx) => {
            const name = c.properties.name;
            const isStamped = name === "Italy" || name === "India" || name === "Japan";
            const isLit = HIGHLIGHT_NAMES.has(name);
            const d = pathGen(c as never);
            if (!d) return null;
            return (
              <path
                key={idx}
                d={d}
                fill={isStamped ? "#2f9d60" : isLit ? "#c95335" : "#2c2420"}
                stroke="rgba(20,16,14,0.75)"
                strokeWidth={isStamped ? 2 : 0.9}
              />
            );
          })}

          {/* Golden Great-Circle Flight Arcs */}
          {arc1D && (
            <path d={arc1D} fill="none" stroke="#f6c453" strokeWidth="5" strokeDasharray="10 8" strokeLinecap="round" />
          )}
          {arc2D && (
            <path d={arc2D} fill="none" stroke="#f6c453" strokeWidth="5" strokeDasharray="10 8" strokeLinecap="round" />
          )}

          {/* Pulsing beacons on stamped stops */}
          {STOPS.slice(0, 3).map((s) => {
            const pt = proj(s.coords);
            if (!pt) return null;
            return (
              <g key={s.name} transform={`translate(${pt[0]}, ${pt[1]})`}>
                <circle r="16" fill="rgba(246,196,83,0.28)" />
                <circle r="8" fill="#f6c453" stroke="#14100e" strokeWidth="2.5" />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Right: Editorial Copy & Passport Callout */}
      <Interactive.Div
        name="Globe Headline"
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 28,
          opacity: interpolate(frame, [8, 30], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(frame, [8, 30], ["40px 0px", "0px 0px"], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }),
        }}
      >
        <div
          style={{
            alignSelf: "flex-start",
            padding: "12px 24px",
            borderRadius: 999,
            backgroundColor: "rgba(47,157,96,0.2)",
            border: "1.5px solid rgba(74,222,128,0.45)",
            color: "#4ade80",
            fontFamily: MONO_FONT,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "0.08em",
          }}
        >
          360° 3D CULINARY GLOBE
        </div>

        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 92,
            fontWeight: 800,
            lineHeight: 1.05,
            color: "#fffaf2",
          }}
        >
          Spin the Earth.
          <br />
          <span style={{ color: "#f6c453", fontStyle: "italic" }}>Stamp 101 Nations.</span>
        </div>

        <div
          style={{
            fontFamily: SANS_FONT,
            fontSize: 34,
            lineHeight: 1.45,
            color: "rgba(255,250,242,0.78)",
          }}
        >
          Trace global spice routes, unlock regional chef badges, and watch golden flight trails connect every dish you cook.
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 8 }}>
          {["360° Free Rotation", "Ingredient Trails", "Culinary Passport"].map((pill) => (
            <span
              key={pill}
              style={{
                padding: "14px 24px",
                borderRadius: 18,
                backgroundColor: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.16)",
                color: "#fffaf2",
                fontFamily: SANS_FONT,
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              {pill}
            </span>
          ))}
        </div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const GlobeFlyoverScene = Interactive.create({
  Component: GlobeFlyoverSceneInner,
  layout: "absolute-fill",
});
