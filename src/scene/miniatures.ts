import * as THREE from 'three';
import { MAP_DEPTH, MAP_WIDTH, OCEAN_Y } from '../utils/projection';

/**
 * Shared reusable materials for the museum sand-table cabinet & cartographic pins.
 */
export interface MiniatureMaterials {
  brass: THREE.MeshStandardMaterial;
  darkBronze: THREE.MeshStandardMaterial;
  crimsonEnamel: THREE.MeshStandardMaterial;
  ivoryMarble: THREE.MeshStandardMaterial;
  steelHull: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMiniatureMaterials(): MiniatureMaterials {
  const brass = new THREE.MeshStandardMaterial({
    color: '#d4a853',
    metalness: 0.86,
    roughness: 0.24,
  });
  const darkBronze = new THREE.MeshStandardMaterial({
    color: '#3c3127',
    metalness: 0.62,
    roughness: 0.48,
  });
  const crimsonEnamel = new THREE.MeshStandardMaterial({
    color: '#d13b32',
    metalness: 0.22,
    roughness: 0.32,
    emissive: '#5c1410',
    emissiveIntensity: 0.45,
  });
  const ivoryMarble = new THREE.MeshStandardMaterial({
    color: '#e6dfd2',
    metalness: 0.08,
    roughness: 0.65,
  });
  const steelHull = new THREE.MeshStandardMaterial({
    color: '#6b7a8c',
    metalness: 0.72,
    roughness: 0.34,
  });

  return {
    brass,
    darkBronze,
    crimsonEnamel,
    ivoryMarble,
    steelHull,
    dispose: () => {
      brass.dispose();
      darkBronze.dispose();
      crimsonEnamel.dispose();
      ivoryMarble.dispose();
      steelHull.dispose();
    },
  };
}

/**
 * Builds the architectural walnut-wood and brushed-brass 3D Sand-Table Cabinet
 * grounded solidly onto the gallery floor (12+ composite parts, zero Z-fighting).
 */
export function createSandTableCabinet(
  walnutMap: THREE.CanvasTexture,
  walnutBump: THREE.CanvasTexture,
  mats: MiniatureMaterials,
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  group.name = 'SandTableCabinet';
  const disposables: Array<{ dispose: () => void }> = [];

  const walnutMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: walnutMap,
    bumpMap: walnutBump,
    bumpScale: 0.04,
    roughness: 0.68,
    metalness: 0.08,
  });
  const slatePlinthMat = new THREE.MeshStandardMaterial({
    color: '#1b2029',
    roughness: 0.78,
    metalness: 0.22,
  });
  disposables.push(walnutMat, slatePlinthMat);

  const trimW = 0.22;
  const trimH = 0.56;
  const rimThick = 1.12;
  const rimHeight = 0.94;
  const innerSpanW = MAP_WIDTH + trimW * 2;
  const innerSpanD = MAP_DEPTH + trimW * 2;
  const outerW = innerSpanW + rimThick * 2;
  const outerD = innerSpanD + rimThick * 2;

  const nsTrimGeo = new THREE.BoxGeometry(innerSpanW, trimH, trimW);
  const ewTrimGeo = new THREE.BoxGeometry(trimW, trimH, MAP_DEPTH);
  disposables.push(nsTrimGeo, ewTrimGeo);

  const nTrim = new THREE.Mesh(nsTrimGeo, mats.brass);
  nTrim.position.set(0, 0.24, -(MAP_DEPTH / 2 + trimW / 2));
  const sTrim = new THREE.Mesh(nsTrimGeo, mats.brass);
  sTrim.position.set(0, 0.24, MAP_DEPTH / 2 + trimW / 2);
  const wTrim = new THREE.Mesh(ewTrimGeo, mats.brass);
  wTrim.position.set(-(MAP_WIDTH / 2 + trimW / 2), 0.24, 0);
  const eTrim = new THREE.Mesh(ewTrimGeo, mats.brass);
  eTrim.position.set(MAP_WIDTH / 2 + trimW / 2, 0.24, 0);
  group.add(nTrim, sTrim, wTrim, eTrim);

  const northSouthGeo = new THREE.BoxGeometry(outerW, rimHeight, rimThick);
  const eastWestGeo = new THREE.BoxGeometry(rimThick, rimHeight, innerSpanD);
  disposables.push(northSouthGeo, eastWestGeo);

  const northRail = new THREE.Mesh(northSouthGeo, walnutMat);
  northRail.position.set(0, 0.17, -(innerSpanD / 2 + rimThick / 2));
  northRail.receiveShadow = true;
  group.add(northRail);

  const southRail = new THREE.Mesh(northSouthGeo, walnutMat);
  southRail.position.set(0, 0.17, innerSpanD / 2 + rimThick / 2);
  southRail.receiveShadow = true;
  group.add(southRail);

  const westRail = new THREE.Mesh(eastWestGeo, walnutMat);
  westRail.position.set(-(innerSpanW / 2 + rimThick / 2), 0.17, 0);
  westRail.receiveShadow = true;
  group.add(westRail);

  const eastRail = new THREE.Mesh(eastWestGeo, walnutMat);
  eastRail.position.set(innerSpanW / 2 + rimThick / 2, 0.17, 0);
  eastRail.receiveShadow = true;
  group.add(eastRail);

  const cornerPlateGeo = new THREE.BoxGeometry(1.48, 1.02, 1.48);
  const rivetGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.08, 12);
  disposables.push(cornerPlateGeo, rivetGeo);

  const corners: Array<[number, number]> = [
    [-outerW / 2 + 0.68, -outerD / 2 + 0.68],
    [outerW / 2 - 0.68, -outerD / 2 + 0.68],
    [-outerW / 2 + 0.68, outerD / 2 - 0.68],
    [outerW / 2 - 0.68, outerD / 2 - 0.68],
  ];
  for (const [cx, cz] of corners) {
    const plate = new THREE.Mesh(cornerPlateGeo, mats.brass);
    plate.position.set(cx, 0.18, cz);
    group.add(plate);

    const rivet = new THREE.Mesh(rivetGeo, mats.darkBronze);
    rivet.position.set(cx, 0.72, cz);
    group.add(rivet);
  }

  const underDeckGeo = new THREE.BoxGeometry(outerW - 0.5, 0.85, outerD - 0.5);
  const underDeck = new THREE.Mesh(underDeckGeo, slatePlinthMat);
  underDeck.position.set(0, -0.75, 0);
  group.add(underDeck);

  const pedestalGeo = new THREE.BoxGeometry(outerW - 3.6, 1.25, outerD - 3.0);
  const pedestal = new THREE.Mesh(pedestalGeo, slatePlinthMat);
  pedestal.position.set(0, -1.72, 0);
  group.add(pedestal);

  const brassSkirtGeo = new THREE.BoxGeometry(outerW - 3.4, 0.14, outerD - 2.8);
  const brassSkirt = new THREE.Mesh(brassSkirtGeo, mats.brass);
  brassSkirt.position.set(0, -2.26, 0);
  group.add(brassSkirt);
  disposables.push(underDeckGeo, pedestalGeo, brassSkirtGeo);

  // Decorative 3D Brass Compass Rose Medallion placed cleanly in the open South Pacific
  const compassGroup = new THREE.Group();
  compassGroup.position.set(-MAP_WIDTH * 0.36, OCEAN_Y + 0.04, MAP_DEPTH * 0.31);

  const outerRingGeo = new THREE.TorusGeometry(0.95, 0.045, 10, 32);
  outerRingGeo.rotateX(Math.PI / 2);
  const innerRingGeo = new THREE.TorusGeometry(0.55, 0.025, 8, 24);
  innerRingGeo.rotateX(Math.PI / 2);
  const needleGeo = new THREE.ConeGeometry(0.14, 0.92, 4);
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.14, 16);
  disposables.push(outerRingGeo, innerRingGeo, needleGeo, hubGeo);

  compassGroup.add(new THREE.Mesh(outerRingGeo, mats.brass));
  compassGroup.add(new THREE.Mesh(innerRingGeo, mats.brass));
  compassGroup.add(new THREE.Mesh(hubGeo, mats.darkBronze));

  for (let i = 0; i < 4; i++) {
    const needle = new THREE.Mesh(
      needleGeo,
      i === 0 ? mats.crimsonEnamel : mats.brass,
    );
    const angle = (i * Math.PI) / 2;
    needle.rotation.z = -Math.PI / 2;
    needle.rotation.y = angle + Math.PI / 2;
    needle.position.set(Math.sin(angle) * 0.48, 0.06, -Math.cos(angle) * 0.48);
    compassGroup.add(needle);
  }
  group.add(compassGroup);

  return {
    group,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Sleek, unobtrusive flush cartographic waypoint pin for events on the map.
 * Keeps country silhouettes, borders, and relief completely unobstructed while remaining crisp & clickable.
 */
export function createMapWaypointPin(
  accentHex: string,
  isSelected: boolean,
  mats: MiniatureMaterials,
): { group: THREE.Group; hitProxy: THREE.Mesh; dispose: () => void } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const rimGeo = new THREE.TorusGeometry(isSelected ? 0.24 : 0.14, 0.02, 8, 24);
  rimGeo.rotateX(Math.PI / 2);
  const rimMesh = new THREE.Mesh(rimGeo, mats.brass);
  rimMesh.position.y = 0.04;
  group.add(rimMesh);

  const coreGeo = new THREE.CylinderGeometry(
    isSelected ? 0.14 : 0.085,
    isSelected ? 0.16 : 0.1,
    0.055,
    16,
  );
  const coreMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: isSelected ? 0.95 : 0.65,
    roughness: 0.25,
    metalness: 0.2,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.y = 0.045;
  group.add(coreMesh);

  // Subtle flat map halo ring
  const haloGeo = new THREE.RingGeometry(
    isSelected ? 0.28 : 0.16,
    isSelected ? 0.38 : 0.22,
    24,
  );
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: isSelected ? 0.72 : 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.position.y = 0.03;
  group.add(haloMesh);

  // Invisible generous hit proxy for effortless clicking
  const hitGeo = new THREE.SphereGeometry(0.45, 8, 8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(hitGeo, hitMat);
  hitProxy.position.y = 0.22;
  group.add(hitProxy);

  disposables.push(rimGeo, coreGeo, coreMat, haloGeo, haloMat, hitGeo, hitMat);

  return {
    group,
    hitProxy,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

