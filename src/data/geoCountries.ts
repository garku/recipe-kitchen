import { feature } from 'topojson-client';
import { geoCentroid } from 'd3-geo';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import countriesAtlas from 'world-atlas/countries-110m.json';
import type { RegionName } from '../types';

export interface CountryGeoProps {
  name: string;
  recipeCountry: string | null;
}

export type CountryFeature = Feature<Geometry, CountryGeoProps>;

// Map world-atlas Natural Earth names -> Recipe Kitchen country names
const ATLAS_TO_RECIPE: Record<string, string> = {
  'United States of America': 'USA',
  'South Korea': 'Korea',
  Czechia: 'Czech Republic',
};

// Accurate mainland/capital [lng, lat] overrides for wide, multi-territory, or tiny island nations
export const COUNTRY_PIN_OVERRIDES: Record<string, [number, number]> = {
  USA: [-98.5, 39.8],
  Canada: [-106.3, 56.1],
  Russia: [60.0, 58.0],
  France: [2.2, 46.6],
  Norway: [9.5, 61.5],
  Denmark: [9.5, 56.2],
  Netherlands: [5.3, 52.2],
  'United Kingdom': [-2.5, 54.0],
  Japan: [138.2, 36.2],
  Indonesia: [113.9, -2.5],
  Philippines: [122.0, 12.8],
  Malaysia: [101.9, 4.2],
  Singapore: [103.82, 1.35],
  Maldives: [73.22, 3.2],
  Fiji: [178.0, -17.8],
  'New Zealand': [172.5, -41.5],
  Australia: [134.5, -25.5],
  Chile: [-71.0, -33.5],
  'Trinidad and Tobago': [-61.2, 10.6],
  'Puerto Rico': [-66.5, 18.2],
  Jamaica: [-77.3, 18.1],
  Haiti: [-72.3, 19.0],
  'El Salvador': [-88.9, 13.8],
  Lebanon: [35.8, 33.9],
  Israel: [34.9, 31.4],
  Palestine: [35.2, 31.9],
  Kuwait: [47.5, 29.3],
  Taiwan: [121.0, 23.7],
  'Sri Lanka': [80.7, 7.8],
  Bhutan: [90.4, 27.5],
  Nepal: [84.1, 28.4],
  Cyprus: [33.4, 35.1],
  Iceland: [-19.0, 64.9],
  Samoa: [-172.1, -13.8],
};

// Camera center [lng, lat] & zoom scale multiplier for quick region fly-to
export const REGION_CAMERA: Record<RegionName, { coords: [number, number]; zoom: number }> = {
  Europe: { coords: [14, 50], zoom: 1.75 },
  'Middle East & Central Asia': { coords: [52, 32], zoom: 1.55 },
  Africa: { coords: [20, 4], zoom: 1.25 },
  'South Asia': { coords: [78, 22], zoom: 1.85 },
  'East Asia': { coords: [116, 35], zoom: 1.6 },
  'Southeast Asia': { coords: [108, 10], zoom: 1.7 },
  Oceania: { coords: [145, -25], zoom: 1.45 },
  'North America': { coords: [-98, 40], zoom: 1.3 },
  'Latin America & Caribbean': { coords: [-70, -10], zoom: 1.25 },
};

let cachedFeatures: CountryFeature[] | null = null;
let cachedCentroids: Record<string, [number, number]> | null = null;

export function getWorldCountryData(knownRecipeCountries: Set<string>): {
  features: CountryFeature[];
  centroids: Record<string, [number, number]>;
} {
  if (cachedFeatures && cachedCentroids) {
    return { features: cachedFeatures, centroids: cachedCentroids };
  }

  const topo = countriesAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name: string }>;
  }>;
  const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<
    Geometry,
    { name: string }
  >;

  const centroids: Record<string, [number, number]> = { ...COUNTRY_PIN_OVERRIDES };

  const features: CountryFeature[] = fc.features.map((f) => {
    const rawName = f.properties?.name || '';
    const mapped = ATLAS_TO_RECIPE[rawName] || rawName;
    const recipeCountry = knownRecipeCountries.has(mapped) ? mapped : null;

    if (recipeCountry && !centroids[recipeCountry]) {
      const c = geoCentroid(f as unknown as Feature);
      if (Number.isFinite(c[0]) && Number.isFinite(c[1])) {
        centroids[recipeCountry] = [c[0], c[1]];
      }
    }

    return {
      ...f,
      properties: {
        name: rawName,
        recipeCountry,
      },
    };
  });

  cachedFeatures = features;
  cachedCentroids = centroids;
  return { features, centroids };
}
