import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  geoContains,
  geoDistance,
  geoGraticule10,
  geoInterpolate,
  geoNaturalEarth1,
  geoOrthographic,
  geoPath,
} from 'd3-geo';
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Compass,
  Dices,
  Flame,
  Globe2,
  Map as MapIcon,
  Minus,
  Pause,
  Plane,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { Recipe, RegionName } from '../types';
import { REGIONS } from '../data/recipes';
import { getWorldCountryData, REGION_CAMERA } from '../data/geoCountries';
import { formatTime } from '../utils/culinary';

interface Props {
  recipes: Recipe[];
  selectedRegion: RegionName | 'All';
  onSelectRegion: (region: RegionName | 'All') => void;
  onSelectCountry: (country: string) => void;
  onOpenRecipe: (recipe: Recipe) => void;
  cookedCounts: Record<string, number>;
  cookedOrder: string[]; // ordered list of recipeIds cooked
  onMarkCooked: (recipeId: string) => void;
}

type ProjectionMode = 'globe' | 'flat';
type AtlasMode = 'explore' | 'trail' | 'passport';

const TRAIL_INGREDIENTS = [
  'saffron',
  'coconut milk',
  'tamarind',
  'cumin',
  'ginger',
  'soy sauce',
  'chickpeas',
  'lamb',
  'paprika',
  'fish sauce',
  'turmeric',
  'cinnamon',
  'lime',
  'yogurt',
  'peanuts',
  'cilantro',
  'cardamom',
  'feta',
];

const REGION_BADGES: Record<RegionName, { badge: string; icon: string }> = {
  Europe: { badge: 'Bistro Connoisseur', icon: '🥐' },
  'Middle East & Central Asia': { badge: 'Silk Road Alchemist', icon: '✨' },
  'Latin America & Caribbean': { badge: 'Fiesta Flame Master', icon: '🌶️' },
  Africa: { badge: 'Sahara to Cape Explorer', icon: '🌍' },
  'East Asia': { badge: 'Wok & Broth Virtuoso', icon: '🍜' },
  'Southeast Asia': { badge: 'Lemongrass Navigator', icon: '🌿' },
  'South Asia': { badge: 'Spice Market Maestro', icon: '🍛' },
  'North America': { badge: 'Smokehouse & Hearth Chef', icon: '🔥' },
  Oceania: { badge: 'Pacific Coast Voyager', icon: '🌊' },
};

function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
}

export const WorldAtlas: React.FC<Props> = ({
  recipes,
  onSelectRegion,
  onSelectCountry,
  onOpenRecipe,
  cookedCounts,
  cookedOrder,
  onMarkCooked,
}) => {
  const [mode, setMode] = useState<ProjectionMode>('globe');
  const [atlasMode, setAtlasMode] = useState<AtlasMode>('explore');
  const [trailIngredient, setTrailIngredient] = useState<string>('saffron');
  const [customTrailInput, setCustomTrailInput] = useState('');
  const [autoSpin, setAutoSpin] = useState(true);
  const [activeCountry, setActiveCountry] = useState<string>('Italy');
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [countrySearch, setCountrySearch] = useState('');
  const [isSpinningSurprise, setIsSpinningSurprise] = useState(false);
  const [surpriseDish, setSurpriseDish] = useState<Recipe | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1.0);

  // Canvas & animation refs
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef<[number, number, number]>([-14, -36, 0]);
  const velRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const zoomRef = useRef<number>(1.0);
  const isDraggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hoveredRef = useRef<string | null>(null);
  const activeCountryRef = useRef<string>('Italy');
  const modeRef = useRef<ProjectionMode>('globe');
  const atlasModeRef = useRef<AtlasMode>('explore');
  const autoSpinRef = useRef<boolean>(true);

  const animRef = useRef<{
    active: boolean;
    startTime: number;
    duration: number;
    fromRot: [number, number];
    toRot: [number, number];
    fromZoom: number;
    toZoom: number;
    extraSpinDeg: number;
  }>({
    active: false,
    startTime: 0,
    duration: 800,
    fromRot: [0, 0],
    toRot: [0, 0],
    fromZoom: 1,
    toZoom: 1,
    extraSpinDeg: 0,
  });

  useEffect(() => { hoveredRef.current = hoveredCountry; }, [hoveredCountry]);
  useEffect(() => { activeCountryRef.current = activeCountry; }, [activeCountry]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { atlasModeRef.current = atlasMode; }, [atlasMode]);
  useEffect(() => { autoSpinRef.current = autoSpin; }, [autoSpin]);

  const recipeMap = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);

  const recipesByCountry = useMemo(() => {
    const map = new Map<string, Recipe[]>();
    for (const r of recipes) {
      const list = map.get(r.country) || [];
      list.push(r);
      map.set(r.country, list);
    }
    return map;
  }, [recipes]);

  // Ingredient Trail matching recipes & countries
  const trailData = useMemo(() => {
    const q = trailIngredient.trim().toLowerCase();
    const matchedRecipes = q
      ? recipes.filter((r) => r.ingredients.some((i) => i.item.toLowerCase().includes(q)))
      : [];
    const byCountry = new Map<string, Recipe[]>();
    for (const r of matchedRecipes) {
      const list = byCountry.get(r.country) || [];
      list.push(r);
      byCountry.set(r.country, list);
    }
    return {
      recipes: matchedRecipes,
      countries: new Set(byCountry.keys()),
      byCountry,
    };
  }, [recipes, trailIngredient]);

  // Passport stamped countries & flight leg chronology
  const passportData = useMemo(() => {
    const stampedCountries = new Set<string>();
    const stampedRegions = new Set<RegionName>();
    const orderedCountries: string[] = [];

    for (const rid of cookedOrder) {
      const r = recipeMap.get(rid);
      if (!r) continue;
      stampedCountries.add(r.country);
      stampedRegions.add(r.region);
      if (orderedCountries[orderedCountries.length - 1] !== r.country) {
        orderedCountries.push(r.country);
      }
    }
    // Include any legacy cookedCounts not yet in cookedOrder
    for (const [rid, cnt] of Object.entries(cookedCounts)) {
      if (cnt > 0) {
        const r = recipeMap.get(rid);
        if (r && !stampedCountries.has(r.country)) {
          stampedCountries.add(r.country);
          stampedRegions.add(r.region);
          orderedCountries.push(r.country);
        }
      }
    }

    const totalCookedDishes = Object.values(cookedCounts).reduce((a, b) => a + b, 0);
    return { stampedCountries, stampedRegions, orderedCountries, totalCookedDishes };
  }, [cookedCounts, cookedOrder, recipeMap]);

  const trailRef = useRef(trailData);
  const passportRef = useRef(passportData);
  useEffect(() => { trailRef.current = trailData; }, [trailData]);
  useEffect(() => { passportRef.current = passportData; }, [passportData]);

  const knownCountriesSet = useMemo(() => new Set(recipesByCountry.keys()), [recipesByCountry]);
  const allCountryNames = useMemo(
    () => Array.from(recipesByCountry.keys()).sort((a, b) => a.localeCompare(b)),
    [recipesByCountry]
  );

  const { features, centroids } = useMemo(
    () => getWorldCountryData(knownCountriesSet),
    [knownCountriesSet]
  );

  const graticule = useMemo(() => geoGraticule10(), []);

  const buildProjection = useCallback((width: number, height: number, projMode: ProjectionMode) => {
    if (projMode === 'globe') {
      const baseRadius = Math.min(width, height) * 0.43;
      return geoOrthographic()
        .scale(baseRadius * zoomRef.current)
        .translate([width / 2, height / 2])
        .rotate(rotRef.current)
        .clipAngle(90);
    }
    const baseScale = Math.min(width / 5.4, height / 2.75);
    return geoNaturalEarth1()
      .scale(baseScale * Math.min(zoomRef.current, 2.2))
      .translate([width / 2, height / 2 + 12]);
  }, []);

  const flyToCoords = useCallback((coords: [number, number], targetZoom = 1.55, extraSpin = 0, duration = 850) => {
    velRef.current = { x: 0, y: 0 };
    const targetLng = -coords[0];
    const targetLat = -Math.max(-55, Math.min(55, coords[1]));
    animRef.current = {
      active: true,
      startTime: performance.now(),
      duration,
      fromRot: [rotRef.current[0], rotRef.current[1]],
      toRot: [targetLng, targetLat],
      fromZoom: zoomRef.current,
      toZoom: targetZoom,
      extraSpinDeg: extraSpin,
    };
    setZoomLevel(targetZoom);
  }, []);

  const focusCountry = useCallback(
    (country: string, extraSpin = 0, zoom = 1.65) => {
      setActiveCountry(country);
      setAutoSpin(false);
      const coords = centroids[country];
      if (coords) {
        flyToCoords(coords, zoom, extraSpin, extraSpin ? 1350 : 820);
      }
    },
    [centroids, flyToCoords]
  );

  // When switching into Ingredient Trail mode, jump to the first country that uses that spice
  const selectTrailIngredient = (ing: string) => {
    setTrailIngredient(ing);
    const q = ing.trim().toLowerCase();
    const first = recipes.find((r) => r.ingredients.some((i) => i.item.toLowerCase().includes(q)));
    if (first && centroids[first.country]) {
      setActiveCountry(first.country);
      flyToCoords(centroids[first.country], 1.25, 0, 750);
    }
  };

  const handleSpinGlobe = useCallback(() => {
    if (isSpinningSurprise) return;
    setIsSpinningSurprise(true);
    setMode('globe');
    setAtlasMode('explore');
    const pick = recipes[Math.floor(Math.random() * recipes.length)];
    setSurpriseDish(pick);
    focusCountry(pick.country, 360, 1.7);
    window.setTimeout(() => setIsSpinningSurprise(false), 1350);
  }, [isSpinningSurprise, recipes, focusCountry]);

  const handleZoomChange = useCallback((delta: number) => {
    animRef.current.active = false;
    const next = Math.max(0.85, Math.min(3.8, Number((zoomRef.current + delta).toFixed(2))));
    zoomRef.current = next;
    setZoomLevel(next);
  }, []);

  const handleResetView = useCallback(() => {
    setAutoSpin(true);
    flyToCoords([14, 24], 1.0, 0, 700);
  }, [flyToCoords]);

  const hitTestCountry = useCallback(
    (clientX: number, clientY: number): string | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const proj = buildProjection(rect.width, rect.height, modeRef.current);

      const centerGeo: [number, number] = [-rotRef.current[0], -rotRef.current[1]];
      let closestPin: { country: string; dist: number } | null = null;
      for (const country of allCountryNames) {
        const c = centroids[country];
        if (!c) continue;
        if (modeRef.current === 'globe' && geoDistance(c, centerGeo) > Math.PI / 2 - 0.05) continue;
        const pt = proj(c);
        if (!pt) continue;
        const d = Math.hypot(pt[0] - x, pt[1] - y);
        if (d < 14 && (!closestPin || d < closestPin.dist)) {
          closestPin = { country, dist: d };
        }
      }

      const inv = proj.invert?.([x, y]);
      if (inv && Number.isFinite(inv[0]) && Number.isFinite(inv[1])) {
        if (modeRef.current === 'globe') {
          const distFromCenter = Math.hypot(x - rect.width / 2, y - rect.height / 2);
          const radius = Math.min(rect.width, rect.height) * 0.43 * zoomRef.current;
          if (distFromCenter > radius + 6) return null;
        }
        for (const f of features) {
          if (f.properties.recipeCountry && geoContains(f as never, inv)) {
            return f.properties.recipeCountry;
          }
        }
      }
      return closestPin ? closestPin.country : null;
    },
    [allCountryNames, buildProjection, centroids, features]
  );

  // 60fps Canvas Render Loop with Explore, Ingredient Trail, & Passport Flight Arcs!
  useEffect(() => {
    let rafId = 0;

    const render = (now: number) => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      if (!canvas || !stage) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (width === 0 || height === 0) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(render);
        return;
      }

      if (animRef.current.active) {
        const a = animRef.current;
        const t = Math.min(1, (now - a.startTime) / a.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        const dLng = shortestAngleDelta(a.fromRot[0], a.toRot[0]) + a.extraSpinDeg;
        const dLat = a.toRot[1] - a.fromRot[1];
        rotRef.current = [a.fromRot[0] + dLng * ease, a.fromRot[1] + dLat * ease, 0];
        zoomRef.current = a.fromZoom + (a.toZoom - a.fromZoom) * ease;
        if (t >= 1) {
          a.active = false;
          rotRef.current = [((a.toRot[0] + 540) % 360) - 180, a.toRot[1], 0];
          zoomRef.current = a.toZoom;
        }
      } else if (!isDraggingRef.current && modeRef.current === 'globe') {
        if (Math.abs(velRef.current.x) > 0.01 || Math.abs(velRef.current.y) > 0.01) {
          rotRef.current = [
            rotRef.current[0] + velRef.current.x,
            Math.max(-62, Math.min(62, rotRef.current[1] + velRef.current.y)),
            0,
          ];
          velRef.current.x *= 0.93;
          velRef.current.y *= 0.93;
        } else if (autoSpinRef.current && !hoveredRef.current) {
          rotRef.current = [rotRef.current[0] + 0.14, rotRef.current[1], 0];
        }
      }

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const curAtlas = atlasModeRef.current;
      const curTrail = trailRef.current;
      const curPassport = passportRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const proj = buildProjection(width, height, modeRef.current);
      const pathGen = geoPath(proj, ctx);
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.43 * zoomRef.current;

      // 1. Ocean & Atmospheric Halo
      if (modeRef.current === 'globe') {
        const halo = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius * 1.16);
        if (curAtlas === 'passport') {
          halo.addColorStop(0, 'rgba(61, 155, 102, 0.24)');
          halo.addColorStop(0.55, 'rgba(242, 184, 59, 0.09)');
          halo.addColorStop(1, 'rgba(20, 16, 14, 0)');
        } else if (curAtlas === 'trail') {
          halo.addColorStop(0, 'rgba(242, 184, 59, 0.26)');
          halo.addColorStop(0.55, 'rgba(217, 94, 42, 0.10)');
          halo.addColorStop(1, 'rgba(20, 16, 14, 0)');
        } else if (isDark) {
          halo.addColorStop(0, 'rgba(230, 90, 61, 0.22)');
          halo.addColorStop(0.5, 'rgba(242, 184, 59, 0.08)');
          halo.addColorStop(1, 'rgba(20, 16, 14, 0)');
        } else {
          halo.addColorStop(0, 'rgba(56, 118, 168, 0.18)');
          halo.addColorStop(0.6, 'rgba(230, 159, 31, 0.06)');
          halo.addColorStop(1, 'rgba(250, 246, 240, 0)');
        }
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(28,22,19,0.11)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + radius * 1.03, radius * 0.72, radius * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();

        const ocean = ctx.createRadialGradient(
          cx - radius * 0.32,
          cy - radius * 0.34,
          radius * 0.08,
          cx,
          cy,
          radius
        );
        if (isDark) {
          ocean.addColorStop(0, '#203245');
          ocean.addColorStop(0.65, '#14202e');
          ocean.addColorStop(1, '#0c131c');
        } else {
          ocean.addColorStop(0, '#e3f0f8');
          ocean.addColorStop(0.58, '#bfd9ea');
          ocean.addColorStop(1, '#8fb4cf');
        }
        ctx.beginPath();
        pathGen({ type: 'Sphere' });
        ctx.fillStyle = ocean;
        ctx.fill();
      } else {
        ctx.beginPath();
        pathGen({ type: 'Sphere' });
        ctx.fillStyle = isDark ? '#15212f' : '#dcebf5';
        ctx.fill();
      }

      // 2. Graticule
      ctx.beginPath();
      pathGen(graticule);
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(28, 48, 68, 0.09)';
      ctx.lineWidth = 0.75;
      ctx.stroke();

      // 3. Country Polygons (themed per Explore / Ingredient Trail / Passport mode!)
      const hov = hoveredRef.current;
      const sel = activeCountryRef.current;

      for (const f of features) {
        const rc = f.properties.recipeCountry;
        const count = rc ? recipesByCountry.get(rc)?.length || 0 : 0;
        const isHov = rc !== null && rc === hov;
        const isSel = rc !== null && rc === sel;

        ctx.beginPath();
        pathGen(f as never);

        if (curAtlas === 'trail') {
          const inTrail = rc !== null && curTrail.countries.has(rc);
          if (isSel && inTrail) ctx.fillStyle = '#c43d22';
          else if (isHov) ctx.fillStyle = '#f2b83b';
          else if (inTrail) ctx.fillStyle = isDark ? '#f29f2e' : '#e07a24';
          else ctx.fillStyle = isDark ? '#25201e' : '#eae3d8';
        } else if (curAtlas === 'passport') {
          const isStamped = rc !== null && curPassport.stampedCountries.has(rc);
          if (isSel) ctx.fillStyle = isStamped ? '#1f8a52' : '#c43d22';
          else if (isHov) ctx.fillStyle = '#f2b83b';
          else if (isStamped) ctx.fillStyle = isDark ? '#32a866' : '#2f8a57';
          else if (count > 0) ctx.fillStyle = isDark ? '#342c28' : '#e5d8c8';
          else ctx.fillStyle = isDark ? '#231e1c' : '#eee7dc';
        } else {
          if (isSel) ctx.fillStyle = isDark ? '#f26a48' : '#c43d22';
          else if (isHov) ctx.fillStyle = '#f2b83b';
          else if (count >= 5) ctx.fillStyle = isDark ? '#b8482c' : '#c95335';
          else if (count >= 2) ctx.fillStyle = isDark ? '#984c35' : '#db7d52';
          else if (count === 1) ctx.fillStyle = isDark ? '#784838' : '#e6a575';
          else ctx.fillStyle = isDark ? '#2a2422' : '#eee7dc';
        }
        ctx.fill();

        ctx.strokeStyle =
          isSel || isHov
            ? '#ffffff'
            : isDark
              ? 'rgba(20, 16, 14, 0.65)'
              : 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = isSel || isHov ? 1.5 : 0.6;
        ctx.stroke();
      }

      // 4. Animated Great-Circle Flight Arcs (Passport Mode & Spice Route Arcs in Trail Mode!)
      const centerGeo: [number, number] = [-rotRef.current[0], -rotRef.current[1]];

      const drawGreatCircleArc = (
        fromCoords: [number, number],
        toCoords: [number, number],
        strokeColor: string,
        beadColor: string,
        phaseOffset: number
      ) => {
        const interp = geoInterpolate(fromCoords, toCoords);
        const steps = 40;
        const pts: ([number, number] | null)[] = [];
        for (let i = 0; i <= steps; i++) {
          const g = interp(i / steps) as [number, number];
          if (modeRef.current === 'globe' && geoDistance(g, centerGeo) > Math.PI / 2 - 0.02) {
            pts.push(null);
          } else {
            pts.push(proj(g) as [number, number] | null);
          }
        }

        ctx.save();
        ctx.beginPath();
        let drawing = false;
        for (const p of pts) {
          if (!p) {
            drawing = false;
            continue;
          }
          if (!drawing) {
            ctx.moveTo(p[0], p[1]);
            drawing = true;
          } else {
            ctx.lineTo(p[0], p[1]);
          }
        }
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated light bead flying along the arc!
        const t = ((now / 2600 + phaseOffset) % 1);
        const beadGeo = interp(t) as [number, number];
        if (modeRef.current !== 'globe' || geoDistance(beadGeo, centerGeo) <= Math.PI / 2 - 0.02) {
          const bp = proj(beadGeo);
          if (bp) {
            ctx.beginPath();
            ctx.arc(bp[0], bp[1], 3.5, 0, Math.PI * 2);
            ctx.fillStyle = beadColor;
            ctx.shadowColor = beadColor;
            ctx.shadowBlur = 8;
            ctx.fill();
          }
        }
        ctx.restore();
      };

      if (curAtlas === 'passport' && curPassport.orderedCountries.length >= 2) {
        for (let i = 0; i < curPassport.orderedCountries.length - 1; i++) {
          const c1 = centroids[curPassport.orderedCountries[i]];
          const c2 = centroids[curPassport.orderedCountries[i + 1]];
          if (c1 && c2) {
            drawGreatCircleArc(c1, c2, 'rgba(242, 184, 59, 0.85)', '#fff7d6', i * 0.23);
          }
        }
      } else if (curAtlas === 'trail' && curTrail.countries.size >= 2) {
        const list = Array.from(curTrail.countries).slice(0, 12);
        const hub = curTrail.countries.has(sel) ? sel : list[0];
        const hubCoords = centroids[hub];
        if (hubCoords) {
          list.forEach((other, idx) => {
            if (other === hub) return;
            const oc = centroids[other];
            if (oc) {
              drawGreatCircleArc(hubCoords, oc, 'rgba(242, 159, 46, 0.55)', '#ffe39b', idx * 0.17);
            }
          });
        }
      }

      // 5. Specular rim on globe
      if (modeRef.current === 'globe') {
        ctx.beginPath();
        pathGen({ type: 'Sphere' });
        ctx.strokeStyle = isDark ? 'rgba(242, 184, 59, 0.25)' : 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // 6. Country Pins & Pulsing Selected Beacon
      const pulse = (Math.sin(now / 280) + 1) / 2;

      for (const country of allCountryNames) {
        const coords = centroids[country];
        if (!coords) continue;
        if (modeRef.current === 'globe' && geoDistance(coords, centerGeo) > Math.PI / 2 - 0.06) {
          continue;
        }
        const pt = proj(coords);
        if (!pt) continue;

        const isSel = country === sel;
        const isHov = country === hov;
        const isTrailHit = curAtlas === 'trail' && curTrail.countries.has(country);
        const isStamped = curAtlas === 'passport' && curPassport.stampedCountries.has(country);

        // Dim non-matching pins in Trail mode
        if (curAtlas === 'trail' && !isTrailHit && !isSel && !isHov) continue;

        const count =
          curAtlas === 'trail'
            ? curTrail.byCountry.get(country)?.length || 0
            : recipesByCountry.get(country)?.length || 1;

        if (isSel) {
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 7 + pulse * 11, 0, Math.PI * 2);
          ctx.strokeStyle = isStamped
            ? `rgba(74, 222, 128, ${0.85 - pulse * 0.65})`
            : `rgba(242, 184, 59, ${0.85 - pulse * 0.65})`;
          ctx.lineWidth = 2.2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 5.5, 0, Math.PI * 2);
          ctx.fillStyle = isStamped ? '#4ade80' : '#f2b83b';
          ctx.fill();
          ctx.strokeStyle = '#1c1613';
          ctx.lineWidth = 1.8;
          ctx.stroke();

          ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
          const label = isStamped ? `✓ ${country}` : `${country} (${count})`;
          const tw = ctx.measureText(label).width;
          const px = pt[0] - tw / 2 - 8;
          const py = pt[1] - 28;
          ctx.fillStyle = 'rgba(28, 22, 19, 0.92)';
          ctx.beginPath();
          ctx.roundRect(px, py, tw + 16, 22, 11);
          ctx.fill();
          ctx.fillStyle = '#fffaf2';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, pt[0], py + 11.5);
        } else if (isHov) {
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 5, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.strokeStyle = '#c43d22';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (isStamped) {
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#4ade80';
          ctx.fill();
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (isTrailHit) {
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 4, 0, Math.PI * 2);
          ctx.fillStyle = '#fde047';
          ctx.fill();
          ctx.strokeStyle = '#9a3412';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        } else {
          const rDot = count >= 5 ? 3.4 : count >= 2 ? 2.7 : 2.1;
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], rDot, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? '#f6c453' : '#fff8e8';
          ctx.fill();
          ctx.strokeStyle = isDark ? 'rgba(28,22,19,0.85)' : 'rgba(140,38,18,0.65)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [allCountryNames, buildProjection, centroids, features, graticule, recipesByCountry]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode === 'globe') {
      isDraggingRef.current = true;
      dragMovedRef.current = false;
      animRef.current.active = false;
      velRef.current = { x: 0, y: 0 };
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } else {
      dragMovedRef.current = false;
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });

    if (isDraggingRef.current && mode === 'globe') {
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      if (Math.hypot(dx, dy) > 2) dragMovedRef.current = true;
      const sensitivity = 0.34 / Math.max(0.8, zoomRef.current * 0.75);
      rotRef.current = [
        rotRef.current[0] + dx * sensitivity,
        Math.max(-62, Math.min(62, rotRef.current[1] - dy * sensitivity)),
        0,
      ];
      velRef.current = { x: dx * sensitivity * 0.65, y: -dy * sensitivity * 0.65 };
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      setHoveredCountry(null);
      return;
    }

    const hit = hitTestCountry(e.clientX, e.clientY);
    setHoveredCountry(hit);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragMovedRef.current;
    isDraggingRef.current = false;
    if (!wasMoved) {
      const hit = hitTestCountry(e.clientX, e.clientY);
      if (hit) {
        focusCountry(hit, 0, Math.max(zoomRef.current, 1.55));
      }
    }
  };

  const activeRecipes = useMemo(() => {
    if (atlasMode === 'trail') {
      return trailData.byCountry.get(activeCountry) || recipesByCountry.get(activeCountry) || [];
    }
    return recipesByCountry.get(activeCountry) || [];
  }, [atlasMode, trailData, activeCountry, recipesByCountry]);

  const hoveredRecipes = useMemo(
    () => (hoveredCountry ? recipesByCountry.get(hoveredCountry) || [] : []),
    [hoveredCountry, recipesByCountry]
  );

  const filteredCountrySuggestions = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return [];
    return allCountryNames.filter((c) => c.toLowerCase().includes(q)).slice(0, 8);
  }, [countrySearch, allCountryNames]);

  return (
    <section className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
            <Globe2 className="h-4 w-4" />
            Interactive 360° World Culinary Globe
          </div>
          <h2 className="font-display mt-1 text-3xl sm:text-4xl font-bold">
            Spin the Earth. Taste {allCountryNames.length} Countries.
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 3-Mode Globe Lens Switcher: Explore / Ingredient Trail / Passport */}
          <div className="inline-flex rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] p-1 shadow-xs">
            {(
              [
                ['explore', 'Explore', Globe2],
                ['trail', 'Ingredient Trail', Flame],
                ['passport', `Passport (${passportData.stampedCountries.size}/${allCountryNames.length})`, Plane],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setAtlasMode(key)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  atlasMode === key
                    ? 'bg-[var(--ink)] text-[var(--bg-elevated)]'
                    : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* 3D vs Flat projection toggle */}
          <div className="inline-flex rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-1">
            <button
              onClick={() => setMode('globe')}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                mode === 'globe' ? 'bg-[var(--bg-soft-2)] text-[var(--ink)]' : 'text-[var(--mute)]'
              }`}
            >
              3D
            </button>
            <button
              onClick={() => setMode('flat')}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                mode === 'flat' ? 'bg-[var(--bg-soft-2)] text-[var(--ink)]' : 'text-[var(--mute)]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Flat
            </button>
          </div>

          <button
            onClick={handleSpinGlobe}
            disabled={isSpinningSurprise}
            className="inline-flex items-center gap-2 rounded-2xl bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-white shadow-[var(--shadow-sm)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
          >
            <Dices className={`h-4 w-4 ${isSpinningSurprise ? 'animate-spin' : ''}`} />
            {isSpinningSurprise ? 'Spinning…' : 'Spin Globe'}
          </button>
        </div>
      </div>

      {/* Mode-Specific Control Bar */}
      {atlasMode === 'trail' && (
        <div className="animate-fade-in rounded-3xl border border-[var(--saffron)]/50 bg-[var(--saffron-soft)] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                <Flame className="h-3.5 w-3.5" />
                Global Spice & Ingredient Trail
              </div>
              <p className="mt-0.5 text-sm font-semibold text-[var(--ink)]">
                <span className="capitalize font-extrabold text-[var(--accent)]">{trailIngredient}</span> lights up{' '}
                <span className="font-mono-num font-bold">{trailData.countries.size} countries</span> ({trailData.recipes.length} dishes) across the 3D globe!
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!customTrailInput.trim()) return;
                selectTrailIngredient(customTrailInput.trim());
                setCustomTrailInput('');
              }}
              className="flex gap-1.5"
            >
              <input
                value={customTrailInput}
                onChange={(e) => setCustomTrailInput(e.target.value)}
                placeholder="Trace any ingredient…"
                className="h-9 w-44 rounded-xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                className="h-9 rounded-xl bg-[var(--ink)] px-3 text-xs font-bold text-[var(--bg-elevated)] cursor-pointer"
              >
                Trace
              </button>
            </form>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {TRAIL_INGREDIENTS.map((ing) => (
              <button
                key={ing}
                onClick={() => selectTrailIngredient(ing)}
                className={`rounded-full px-3 py-1 text-xs font-bold capitalize transition cursor-pointer ${
                  trailIngredient.toLowerCase() === ing
                    ? 'bg-[var(--accent)] text-white shadow-xs'
                    : 'border border-[var(--line-strong)] bg-[var(--bg-elevated)] text-[var(--ink-soft)] hover:border-[var(--accent)]'
                }`}
              >
                {ing}
              </button>
            ))}
          </div>
        </div>
      )}

      {atlasMode === 'passport' && (
        <div className="animate-fade-in rounded-3xl border border-emerald-500/35 bg-[var(--sage-soft)] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--sage)]">
                <Award className="h-4 w-4" />
                World Culinary Passport & Flight Trails
              </div>
              <p className="mt-0.5 text-sm font-semibold text-[var(--ink)]">
                <span className="font-mono-num text-lg font-extrabold text-[var(--sage)]">
                  {passportData.stampedCountries.size} / {allCountryNames.length}
                </span>{' '}
                countries stamped ·{' '}
                <span className="font-mono-num font-bold">{passportData.stampedRegions.size} / 9</span> world regions ·{' '}
                <span className="font-mono-num font-bold">{passportData.totalCookedDishes}</span> dishes cooked
              </p>
            </div>
            <div className="w-full sm:w-52">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--sage)] to-[var(--saffron)] transition-all duration-500"
                  style={{ width: `${Math.max(2, (passportData.stampedCountries.size / Math.max(1, allCountryNames.length)) * 100)}%` }}
                />
              </div>
              <div className="mt-1 text-right font-mono-num text-[11px] font-bold text-[var(--mute)]">
                {Math.round((passportData.stampedCountries.size / Math.max(1, allCountryNames.length)) * 100)}% of World Atlas
              </div>
            </div>
          </div>

          {/* Regional Master Badges */}
          <div className="flex flex-wrap gap-1.5">
            {REGIONS.map((reg) => {
              const unlocked = passportData.stampedRegions.has(reg);
              const meta = REGION_BADGES[reg];
              return (
                <button
                  key={reg}
                  onClick={() => {
                    setAutoSpin(false);
                    const cam = REGION_CAMERA[reg];
                    flyToCoords(cam.coords, cam.zoom, 0, 820);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                    unlocked
                      ? 'bg-[var(--sage)] text-white shadow-xs'
                      : 'border border-[var(--line-strong)] bg-[var(--bg-elevated)]/80 text-[var(--mute)] hover:text-[var(--ink)]'
                  }`}
                  title={`${reg} — ${unlocked ? 'Unlocked!' : 'Cook a dish from here to unlock'}`}
                >
                  <span>{meta.icon}</span>
                  <span>{meta.badge}</span>
                  {unlocked && <Check className="h-3 w-3 stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Surprise Banner if user spun the globe */}
      {surpriseDish && atlasMode === 'explore' && (
        <div className="animate-scale-in flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--saffron)]/50 bg-[var(--saffron-soft)] p-4 sm:p-5">
          <div className="flex items-center gap-4 min-w-0">
            <img
              src={surpriseDish.photo}
              alt={surpriseDish.title}
              className="h-14 w-20 shrink-0 rounded-2xl object-cover shadow-sm"
            />
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                <Sparkles className="h-3.5 w-3.5" />
                Globe Landed On · {surpriseDish.country} ({surpriseDish.region})
              </div>
              <h3 className="font-display truncate text-xl sm:text-2xl font-bold">{surpriseDish.title}</h3>
              <p className="truncate text-xs sm:text-sm text-[var(--ink-soft)]">{surpriseDish.summary}</p>
            </div>
          </div>
          <button
            onClick={() => onOpenRecipe(surpriseDish)}
            className="rounded-xl bg-[var(--ink)] px-5 py-2.5 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 transition cursor-pointer"
          >
            Cook This Dish →
          </button>
        </div>
      )}

      {/* Region Quick Fly-To Bar + Country Search */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="shrink-0 pl-1 pr-1 text-[11px] font-bold uppercase tracking-wider text-[var(--mute)]">
            Fly to:
          </span>
          {REGIONS.map((reg) => (
            <button
              key={reg}
              onClick={() => {
                setAutoSpin(false);
                const cam = REGION_CAMERA[reg];
                flyToCoords(cam.coords, cam.zoom, 0, 820);
              }}
              className="shrink-0 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--bg-soft)]/70 px-3 py-1.5 text-xs font-bold text-[var(--ink-soft)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
            >
              {reg}
            </button>
          ))}
        </div>

        <div className="relative lg:w-64 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mute)]" />
          <input
            type="text"
            value={countrySearch}
            onChange={(e) => setCountrySearch(e.target.value)}
            placeholder="Find a country on globe…"
            className="h-9 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)]/50 pl-8 pr-8 text-xs font-medium focus:border-[var(--accent)] focus:bg-[var(--bg-elevated)] focus:outline-none"
          />
          {countrySearch && (
            <button
              onClick={() => setCountrySearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
              aria-label="Clear country search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {filteredCountrySuggestions.length > 0 && (
            <div className="absolute right-0 top-11 z-30 w-full overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-elevated)] shadow-[var(--shadow-lg)]">
              {filteredCountrySuggestions.map((c) => {
                const cnt = recipesByCountry.get(c)?.length || 0;
                return (
                  <button
                    key={c}
                    onClick={() => {
                      focusCountry(c, 0, 1.85);
                      setCountrySearch('');
                    }}
                    className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold hover:bg-[var(--bg-soft)] transition cursor-pointer"
                  >
                    <span>{c}</span>
                    <span className="font-mono-num text-[11px] text-[var(--mute)]">
                      {cnt} {cnt === 1 ? 'dish' : 'dishes'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Split: 3D Interactive Globe Canvas + Country Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div
          ref={stageRef}
          className="lg:col-span-8 relative min-h-[470px] sm:min-h-[560px] overflow-hidden rounded-[2rem] border border-[var(--line)] bg-[var(--bg-elevated)] shadow-[var(--shadow-md)] select-none"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={() => {
              isDraggingRef.current = false;
              setHoveredCountry(null);
            }}
            onDoubleClick={() => handleZoomChange(0.45)}
            className={`block h-full w-full ${
              hoveredCountry
                ? 'cursor-pointer'
                : mode === 'globe'
                  ? 'cursor-grab active:cursor-grabbing'
                  : 'cursor-default'
            }`}
            aria-label="Interactive 360-degree 3D World Culinary Globe"
          />

          <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
            <div className="rounded-full border border-[var(--line)] bg-[var(--bg-elevated)]/88 px-3.5 py-1.5 text-[11px] font-bold text-[var(--ink-soft)] shadow-xs backdrop-blur-md">
              {atlasMode === 'passport'
                ? passportData.stampedCountries.size >= 2
                  ? 'Golden flight arcs link your stamped countries'
                  : 'Stamp 2+ countries to launch golden flight arcs!'
                : atlasMode === 'trail'
                  ? `Showing global spice trail for "${trailIngredient}"`
                  : mode === 'globe'
                    ? 'Drag 360° to rotate · Click any lit country'
                    : 'Click any lit country to view dishes'}
            </div>
          </div>

          {/* Bottom-Left Mode Legend */}
          <div className="pointer-events-none absolute bottom-4 left-4 hidden sm:flex items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--bg-elevated)]/88 px-3.5 py-1.5 text-[11px] font-semibold text-[var(--mute)] backdrop-blur-md">
            {atlasMode === 'passport' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2f8a57]" /> Stamped
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f2b83b]" /> Flight Arc
                </span>
              </>
            ) : atlasMode === 'trail' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e07a24]" /> Uses {trailIngredient}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#c43d22]" /> Selected
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e6a575]" /> 1 dish
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#db7d52]" /> 2–4
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#c95335]" /> 5+
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f2b83b]" /> Selected
                </span>
              </>
            )}
          </div>

          {/* Bottom-Right Globe Controls */}
          <div className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-elevated)]/92 p-1.5 shadow-md backdrop-blur-md">
            {mode === 'globe' && (
              <button
                onClick={() => setAutoSpin((s) => !s)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--ink)] hover:bg-[var(--bg-soft)] transition cursor-pointer"
                title={autoSpin ? 'Pause rotation' : 'Resume auto-rotation'}
                aria-label={autoSpin ? 'Pause rotation' : 'Resume auto-rotation'}
              >
                {autoSpin ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
            )}
            <button
              onClick={() => handleZoomChange(0.35)}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--ink)] hover:bg-[var(--bg-soft)] transition cursor-pointer"
              title="Zoom in"
              aria-label="Zoom in"
            >
              <Plus className="h-4 w-4" />
            </button>
            <span className="font-mono-num px-1 text-[11px] font-bold text-[var(--mute)]">
              {zoomLevel.toFixed(1)}×
            </span>
            <button
              onClick={() => handleZoomChange(-0.35)}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--ink)] hover:bg-[var(--bg-soft)] transition cursor-pointer"
              title="Zoom out"
              aria-label="Zoom out"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={handleResetView}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--ink)] hover:bg-[var(--bg-soft)] transition cursor-pointer"
              title="Reset globe view"
              aria-label="Reset globe view"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Hover Tooltip */}
          {hoveredCountry && tooltipPos && hoveredRecipes.length > 0 && (
            <div
              className="pointer-events-none absolute z-20 w-56 overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg-elevated)]/95 shadow-[var(--shadow-lg)] backdrop-blur-md"
              style={{
                left: Math.min(Math.max(12, tooltipPos.x + 16), (stageRef.current?.clientWidth || 600) - 240),
                top: Math.max(12, tooltipPos.y - 84),
              }}
            >
              <div className="flex items-center gap-2.5 p-2.5">
                <img
                  src={hoveredRecipes[0].photo}
                  alt={hoveredRecipes[0].title}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-[var(--ink)]">
                    {passportData.stampedCountries.has(hoveredCountry) ? `✓ ${hoveredCountry}` : hoveredCountry}
                  </div>
                  <div className="text-[11px] font-semibold text-[var(--accent)]">
                    {hoveredRecipes.length} {hoveredRecipes.length === 1 ? 'recipe' : 'recipes'}
                  </div>
                  <div className="truncate text-[10px] text-[var(--mute)]">
                    e.g. {hoveredRecipes[0].title}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Country Showcase Inspector */}
        <aside className="lg:col-span-4 flex flex-col justify-between rounded-[2rem] border border-[var(--line)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-sm)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                <Compass className="h-3.5 w-3.5" />
                {activeRecipes[0]?.region || 'World Cuisine'}
              </span>
              <span className="font-mono-num text-xs font-bold text-[var(--mute)]">
                {activeRecipes.length} {activeRecipes.length === 1 ? 'dish' : 'dishes'}
              </span>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-3xl font-bold leading-tight">{activeCountry}</h3>
                <p className="mt-1 text-xs text-[var(--mute)]">
                  {atlasMode === 'trail' && trailData.countries.has(activeCountry)
                    ? `Dishes featuring ${trailIngredient}`
                    : 'Click any dish below for scaled recipe, swaps & cook mode.'}
                </p>
              </div>
              {passportData.stampedCountries.has(activeCountry) && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--sage)] px-2.5 py-1 text-[11px] font-bold text-white">
                  <Check className="h-3 w-3 stroke-[3]" /> Stamped
                </span>
              )}
            </div>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {activeRecipes.map((rec) => {
                const cooked = cookedCounts[rec.id] || 0;
                return (
                  <div
                    key={rec.id}
                    className="group flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--bg-soft)]/50 p-2.5 hover:border-[var(--accent)]/60 hover:bg-[var(--bg-soft)] transition"
                  >
                    <button
                      onClick={() => onOpenRecipe(rec)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                    >
                      <img
                        src={rec.photo}
                        alt={rec.title}
                        className="h-14 w-16 shrink-0 rounded-xl object-cover shadow-xs"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-display truncate text-base font-bold group-hover:text-[var(--accent)] transition">
                          {rec.title}
                        </div>
                        <div className="mt-0.5 line-clamp-1 text-xs text-[var(--ink-soft)]">
                          {rec.summary}
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-mono-num text-[11px] text-[var(--mute)]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 text-[var(--accent)]" />
                            {formatTime(rec.timeMin)}
                          </span>
                          {cooked > 0 && (
                            <span className="text-[var(--sage)] font-bold">· ✓ Cooked {cooked}×</span>
                          )}
                        </div>
                      </div>
                    </button>

                    {atlasMode === 'passport' ? (
                      <button
                        onClick={() => onMarkCooked(rec.id)}
                        className="shrink-0 rounded-xl border border-[var(--sage)]/40 bg-[var(--sage-soft)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--sage)] hover:bg-[var(--sage)] hover:text-white transition cursor-pointer"
                        title="Stamp this dish in your passport"
                      >
                        + Stamp
                      </button>
                    ) : (
                      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--mute)] opacity-0 group-hover:opacity-100 transition" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2 border-t border-[var(--line)] pt-4">
            <button
              onClick={() => onSelectCountry(activeCountry)}
              className="w-full rounded-xl bg-[var(--ink)] py-2.5 text-xs font-bold text-[var(--bg-elevated)] hover:opacity-90 transition cursor-pointer"
            >
              Filter Catalog by {activeCountry} →
            </button>
            {activeRecipes[0] && (
              <button
                onClick={() => onSelectRegion(activeRecipes[0].region)}
                className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--bg-soft)] py-2 text-xs font-bold text-[var(--ink-soft)] hover:text-[var(--ink)] transition cursor-pointer"
              >
                Explore All {activeRecipes[0].region} Dishes
              </button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
};
