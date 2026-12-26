import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import {
  LAND_BASE_Y,
  MAP_WIDTH,
  computeTerrainRelief,
  latLonToSandTable,
} from '../utils/projection';

export interface CountryMeshEntry {
  isoId: string;
  nameEn: string;
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  baseReliefHeight: number;
  currentColor: THREE.Color;
  targetColor: THREE.Color;
  currentScaleY: number;
  targetScaleY: number;
  centroid: THREE.Vector3;
}

export interface WorldLandmassResult {
  group: THREE.Group;
  countries: CountryMeshEntry[];
  countryPickables: THREE.Object3D[];
  dispose: () => void;
}

interface GeoFeature {
  type: 'Feature';
  id?: string | number;
  properties?: { name?: string };
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  } | null;
}

/**
 * Checks whether a geographic ring crosses the projection seam (dx > 40% of map width)
 * so antimeridian-wrapping fragments never streak horizontally across the sand-table.
 */
function projectAndValidateRing(ring: number[][]): THREE.Vector2[] | null {
  if (!ring || ring.length < 4) return null;
  const pts: THREE.Vector2[] = [];
  let prevX: number | null = null;
  for (let i = 0; i < ring.length; i++) {
    const [lon, lat] = ring[i];
    if (lat < -62) return null; // Exclude Antarctica polar distortion strips
    const p = latLonToSandTable(lat, lon, 0);
    if (prevX !== null && Math.abs(p.x - prevX) > MAP_WIDTH * 0.42) {
      return null; // Ring crosses projection seam — skip wrapping shard cleanly
    }
    prevX = p.x;
    // Shape2D lies in XY, then we rotateX(-PI/2) so shape +Y maps to -Z (North!).
    // Therefore shapeY = -p.z so that after rotateX(-PI/2), worldZ = -shapeY = p.z.
    pts.push(new THREE.Vector2(p.x, -p.z));
  }
  if (pts.length < 3) return null;
  // Filter tiny sub-pixel micro-islands to keep geometry clean & fast
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area2 += a.x * b.y - b.x * a.y;
  }
  if (Math.abs(area2) * 0.5 < 0.0028) return null;
  return pts;
}

/**
 * Builds 3D extruded country relief meshes + crisp engraved border lines from Natural Earth TopoJSON.
 */
export function buildWorldLandmasses(
  landBump: THREE.CanvasTexture,
  castShadow: boolean,
): WorldLandmassResult {
  const topology = countriesAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const geo = feature(topology, topology.objects.countries) as unknown as {
    type: 'FeatureCollection';
    features: GeoFeature[];
  };

  const group = new THREE.Group();
  group.name = 'WorldLandmasses';
  const countries: CountryMeshEntry[] = [];
  const countryPickables: THREE.Object3D[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const sharedBorderMat = new THREE.LineBasicMaterial({
    color: '#e5be6d',
    transparent: true,
    opacity: 0.28,
  });
  const chinaBorderMat = new THREE.LineBasicMaterial({
    color: '#fae09b',
    transparent: true,
    opacity: 0.78,
  });
  disposables.push(sharedBorderMat, chinaBorderMat);

  for (const feat of geo.features) {
    if (!feat.geometry) continue;
    const rawId = feat.id !== undefined ? String(feat.id).padStart(3, '0') : '';
    if (!rawId || rawId === '010') continue; // Skip Antarctica

    const polygons: number[][][][] =
      feat.geometry.type === 'Polygon'
        ? [feat.geometry.coordinates as number[][][]]
        : (feat.geometry.coordinates as number[][][][]);

    const shapes: THREE.Shape[] = [];
    let sumLat = 0;
    let sumLon = 0;
    let ptCount = 0;

    for (const poly of polygons) {
      const outer = projectAndValidateRing(poly[0]);
      if (!outer) continue;
      const shape = new THREE.Shape(outer);

      // Accumulate rough centroid from outer ring
      for (const [lon, lat] of poly[0]) {
        sumLon += lon;
        sumLat += lat;
        ptCount++;
      }

      // Add interior holes (e.g., South Africa -> Lesotho)
      for (let h = 1; h < poly.length; h++) {
        const holePts = projectAndValidateRing(poly[h]);
        if (holePts) {
          shape.holes.push(new THREE.Path(holePts));
        }
      }
      shapes.push(shape);
    }

    if (shapes.length === 0) continue;

    const avgLat = ptCount > 0 ? sumLat / ptCount : 0;
    const avgLon = ptCount > 0 ? sumLon / ptCount : 0;
    const baseReliefHeight = computeTerrainRelief(avgLat, avgLon);

    // Extrude with unit depth = 1.0, then scale Y dynamically for smooth era elevation shifts
    const extrudeGeo = new THREE.ExtrudeGeometry(shapes, {
      depth: 1.0,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.025,
      bevelSegments: 1,
      curveSegments: 1,
    });
    extrudeGeo.rotateX(-Math.PI / 2);
    extrudeGeo.computeVertexNormals();
    disposables.push(extrudeGeo);

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5a646e'),
      roughness: 0.72,
      metalness: 0.12,
      bumpMap: landBump,
      bumpScale: 0.03,
    });
    disposables.push(material);

    const mesh = new THREE.Mesh(extrudeGeo, material);
    mesh.position.y = LAND_BASE_Y;
    mesh.scale.y = baseReliefHeight;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.userData = {
      kind: 'country',
      isoId: rawId,
      nameEn: feat.properties?.name ?? rawId,
    };

    // Attach top border lines directly in mesh local space (y = 1.065) so they track scale.y cleanly
    const localBorderPositions: number[] = [];
    for (const shape of shapes) {
      const pts = shape.getPoints(1);
      for (let i = 0; i < pts.length - 1; i++) {
        localBorderPositions.push(pts[i].x, 1.065, -pts[i].y);
        localBorderPositions.push(pts[i + 1].x, 1.065, -pts[i + 1].y);
      }
    }
    if (localBorderPositions.length > 0) {
      const cBorderGeo = new THREE.BufferGeometry();
      cBorderGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(localBorderPositions, 3),
      );
      const isChinaMain = rawId === '156' || rawId === '158';
      const cBorderLine = new THREE.LineSegments(
        cBorderGeo,
        isChinaMain ? chinaBorderMat : sharedBorderMat,
      );
      cBorderLine.renderOrder = 2;
      mesh.add(cBorderLine);
      disposables.push(cBorderGeo);
    }

    group.add(mesh);
    countryPickables.push(mesh);

    const centroidPos = latLonToSandTable(avgLat, avgLon, LAND_BASE_Y + baseReliefHeight);
    countries.push({
      isoId: rawId,
      nameEn: feat.properties?.name ?? rawId,
      mesh,
      material,
      baseReliefHeight,
      currentColor: new THREE.Color('#5a646e'),
      targetColor: new THREE.Color('#5a646e'),
      currentScaleY: baseReliefHeight,
      targetScaleY: baseReliefHeight,
      centroid: new THREE.Vector3(centroidPos.x, centroidPos.y, centroidPos.z),
    });
  }

  return {
    group,
    countries,
    countryPickables,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
