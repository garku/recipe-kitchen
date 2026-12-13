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
  'Bosnia and Herz.': 'Bosnia and Herzegovina',
  'Central African Rep.': 'Central African Republic',
  'Dem. Rep. Congo': 'Democratic Republic of the Congo',
  'Dominican Rep.': 'Dominican Republic',
  'Eq. Guinea': 'Equatorial Guinea',
  Macedonia: 'North Macedonia',
  'S. Sudan': 'South Sudan',
  eSwatini: 'Eswatini',
  'Solomon Is.': 'Solomon Islands',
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
  Andorra: [1.5, 42.5],
  Monaco: [7.4, 43.7],
  'San Marino': [12.45, 43.94],
  Liechtenstein: [9.55, 47.16],
  Malta: [14.4, 35.9],
  Bahrain: [50.55, 26.07],
  Qatar: [51.2, 25.35],
  Brunei: [114.7, 4.53],
  'Timor-Leste': [125.7, -8.87],
  'Antigua and Barbuda': [-61.8, 17.07],
  Bahamas: [-77.4, 25.03],
  Barbados: [-59.54, 13.19],
  Dominica: [-61.37, 15.41],
  Grenada: [-61.67, 12.12],
  'Saint Kitts and Nevis': [-62.78, 17.36],
  'Saint Lucia': [-60.98, 13.91],
  'Saint Vincent and the Grenadines': [-61.2, 13.25],
  Kiribati: [-157.4, 1.87],
  'Marshall Islands': [171.2, 7.13],
  Micronesia: [158.2, 6.92],
  Nauru: [166.93, -0.52],
  Palau: [134.58, 7.51],
  'Solomon Islands': [160.15, -9.65],
  Tonga: [-175.2, -21.18],
  Tuvalu: [179.2, -8.52],
  Vanuatu: [166.96, -15.38],
  'Cabo Verde': [-23.6, 15.1],
  Comoros: [43.33, -11.65],
  Mauritius: [57.55, -20.35],
  'São Tomé and Príncipe': [6.61, 0.18],
  Seychelles: [55.49, -4.68],
  Djibouti: [42.59, 11.82],
  Gambia: [-15.3, 13.44],
  'Equatorial Guinea': [10.27, 1.65],
  Eswatini: [31.47, -26.52],
  Lesotho: [28.23, -29.61],
  Rwanda: [29.87, -1.94],
  Burundi: [29.92, -3.37],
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
