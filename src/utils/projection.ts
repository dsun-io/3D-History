export interface SandTableCoords {
  x: number;
  y: number;
  z: number;
}

/**
 * Physical dimensions of the world relief basin inside the 3D sand-table (in Three.js meters).
 * Centered at 20°E longitude so Europe, Africa, Russia, China, and the Americas remain completely unbroken,
 * with only the open mid-Pacific at the far left/right edges.
 */
export const MAP_WIDTH = 36;
export const MAP_DEPTH = 18;
export const CENTER_LON = 20;
export const OCEAN_Y = 0.0;
export const LAND_BASE_Y = 0.06;

/**
 * Wraps longitude relative to CENTER_LON into [-180, 180].
 */
export function normalizeLongitude(lon: number, centerLon = CENTER_LON): number {
  let shifted = lon - centerLon;
  while (shifted > 180) shifted -= 360;
  while (shifted < -180) shifted += 360;
  return shifted;
}

/**
 * Converts geographic (lat, lon) in degrees to 3D sand-table coordinates (x, y, z).
 * - x: west (-) to east (+), range [-MAP_WIDTH/2, +MAP_WIDTH/2]
 * - z: north (-) to south (+), range [-MAP_DEPTH/2, +MAP_DEPTH/2]
 * - y: elevation above ocean level
 */
export function latLonToSandTable(
  lat: number,
  lon: number,
  elevation = LAND_BASE_Y,
): SandTableCoords {
  const clampedLat = Math.max(-82, Math.min(84, lat));
  const shiftedLon = normalizeLongitude(lon);
  const x = (shiftedLon / 180) * (MAP_WIDTH / 2);
  // Slight Mercator-like gentle compression near poles while keeping Antarctic/Arctic clean
  const z = -(clampedLat / 90) * (MAP_DEPTH / 2);
  return { x, y: elevation, z };
}

/**
 * Computes a smooth parabolic 3D arc between two geographic points on the sand-table.
 */
export function buildArcPoints(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number,
  segments = 28,
  baseElevation = 0.32,
): SandTableCoords[] {
  const start = latLonToSandTable(fromLat, fromLon, baseElevation);
  const end = latLonToSandTable(toLat, toLon, baseElevation);
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const dist = Math.hypot(dx, dz);
  const peakHeight = Math.min(4.8, Math.max(0.85, dist * 0.22)) + baseElevation;

  const points: SandTableCoords[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = start.x + dx * t;
    const z = start.z + dz * t;
    const arch = 4 * t * (1 - t);
    const y = baseElevation + (peakHeight - baseElevation) * arch;
    points.push({ x, y, z });
  }
  return points;
}

/**
 * Computes approximate topographic base relief height for a country centroid (in meters)
 * so plateaus (Tibet/Himalayas, Andes, Rockies, Alps) rise slightly taller on the sand-table.
 */
export function computeTerrainRelief(lat: number, lon: number): number {
  let relief = 0.24;
  // Tibetan Plateau / Himalayas / Central Asia
  const dTibet = Math.hypot(lat - 33, lon - 90);
  if (dTibet < 18) {
    relief += (1 - dTibet / 18) * 0.34;
  }
  // Alps / Caucasus / Iranian Plateau
  const dEurasiaBelt = Math.hypot(lat - 42, lon - 26);
  if (dEurasiaBelt < 16) {
    relief += (1 - dEurasiaBelt / 16) * 0.16;
  }
  // Andes spine
  const dAndes = Math.hypot((lat + 18) * 0.5, lon + 70);
  if (dAndes < 14) {
    relief += (1 - dAndes / 14) * 0.24;
  }
  // Rockies
  const dRockies = Math.hypot(lat - 43, lon + 110);
  if (dRockies < 15) {
    relief += (1 - dRockies / 15) * 0.18;
  }
  return Number(relief.toFixed(3));
}
