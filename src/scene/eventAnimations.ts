import * as THREE from 'three';
import type { HistoricalEvent } from '../data/historyData';
import {
  EventAnimationKind,
  resolveEventAnimationKind,
} from '../utils/geopolitics';
import type { MiniatureMaterials } from './miniatures';

export interface AnimatedEventScene {
  kind: EventAnimationKind;
  group: THREE.Group;
  update: (elapsedSec: number) => void;
  dispose: () => void;
}

/** Soft circular glowing particle texture for explosions, fireworks, plumes & wakes */
function createGlowDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.38, 'rgba(255,238,195,0.85)');
  g.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Builds a detailed miniature swept-wing fighter/bomber aircraft */
function buildAircraft(
  scale: number,
  bodyMat: THREE.Material,
  wingMat: THREE.Material,
  glowMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const craft = new THREE.Group();
  const fuselageGeo = new THREE.CylinderGeometry(0.025, 0.042, 0.36, 8);
  fuselageGeo.rotateX(Math.PI / 2);
  const noseGeo = new THREE.ConeGeometry(0.025, 0.11, 8);
  noseGeo.rotateX(Math.PI / 2);
  const mainWingGeo = new THREE.BoxGeometry(0.42, 0.014, 0.1);
  const tailWingGeo = new THREE.BoxGeometry(0.16, 0.012, 0.055);
  const tailFinGeo = new THREE.BoxGeometry(0.014, 0.09, 0.075);
  const engineGeo = new THREE.SphereGeometry(0.026, 6, 6);
  disposables.push(fuselageGeo, noseGeo, mainWingGeo, tailWingGeo, tailFinGeo, engineGeo);

  const fuselage = new THREE.Mesh(fuselageGeo, bodyMat);
  const nose = new THREE.Mesh(noseGeo, bodyMat);
  nose.position.z = 0.23;
  const wings = new THREE.Mesh(mainWingGeo, wingMat);
  wings.position.set(0, 0, 0.02);
  const hTail = new THREE.Mesh(tailWingGeo, wingMat);
  hTail.position.set(0, 0.01, -0.15);
  const vTail = new THREE.Mesh(tailFinGeo, bodyMat);
  vTail.position.set(0, 0.048, -0.14);
  const engine = new THREE.Mesh(engineGeo, glowMat);
  engine.position.set(0, 0, -0.19);

  craft.add(fuselage, nose, wings, hTail, vTail, engine);
  craft.scale.setScalar(scale);
  return craft;
}

/** Builds a miniature armored battle tank (hull + treads + turret + barrel) */
function buildTank(
  hullMat: THREE.Material,
  accentMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
): { group: THREE.Group; turret: THREE.Group } {
  const tank = new THREE.Group();
  const hullGeo = new THREE.BoxGeometry(0.24, 0.075, 0.14);
  const treadGeo = new THREE.BoxGeometry(0.26, 0.055, 0.032);
  const turretGeo = new THREE.CylinderGeometry(0.058, 0.068, 0.055, 8);
  const barrelGeo = new THREE.CylinderGeometry(0.01, 0.013, 0.19, 6);
  barrelGeo.rotateZ(-Math.PI / 2);
  disposables.push(hullGeo, treadGeo, turretGeo, barrelGeo);

  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.05;
  const tL = new THREE.Mesh(treadGeo, accentMat);
  tL.position.set(0, 0.03, 0.075);
  const tR = new THREE.Mesh(treadGeo, accentMat);
  tR.position.set(0, 0.03, -0.075);

  const turret = new THREE.Group();
  turret.position.y = 0.11;
  const tHead = new THREE.Mesh(turretGeo, hullMat);
  const barrel = new THREE.Mesh(barrelGeo, accentMat);
  barrel.position.set(0.11, 0.006, 0);
  turret.add(tHead, barrel);

  tank.add(hull, tL, tR, turret);
  return { group: tank, turret };
}

/** Builds a multi-part warship (carrier / battleship with superstructure & bow) */
function buildWarship(
  hullMat: THREE.Material,
  deckMat: THREE.Material,
  bridgeMat: THREE.Material,
  isCarrier: boolean,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const ship = new THREE.Group();
  const hullGeo = new THREE.BoxGeometry(isCarrier ? 0.5 : 0.42, 0.06, isCarrier ? 0.14 : 0.1);
  const bowGeo = new THREE.ConeGeometry(isCarrier ? 0.07 : 0.05, 0.15, 4);
  bowGeo.rotateZ(-Math.PI / 2);
  bowGeo.rotateX(Math.PI / 4);
  const deckGeo = new THREE.BoxGeometry(isCarrier ? 0.48 : 0.3, 0.02, isCarrier ? 0.13 : 0.08);
  const bridgeGeo = new THREE.BoxGeometry(0.09, 0.11, isCarrier ? 0.04 : 0.07);
  disposables.push(hullGeo, bowGeo, deckGeo, bridgeGeo);

  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.04;
  const bow = new THREE.Mesh(bowGeo, hullMat);
  bow.position.set(isCarrier ? 0.32 : 0.28, 0.04, 0);
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = 0.075;
  const bridge = new THREE.Mesh(bridgeGeo, bridgeMat);
  bridge.position.set(isCarrier ? -0.04 : -0.02, 0.125, isCarrier ? 0.045 : 0);

  ship.add(hull, bow, deck, bridge);
  return ship;
}

/** Builds a miniature amphibious landing craft (Higgins boat + bow ramp + wake) */
function buildLandingCraft(
  hullMat: THREE.Material,
  wakeMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const boat = new THREE.Group();
  const hullGeo = new THREE.BoxGeometry(0.2, 0.055, 0.085);
  const rampGeo = new THREE.BoxGeometry(0.02, 0.068, 0.085);
  const wakeGeo = new THREE.PlaneGeometry(0.36, 0.15);
  wakeGeo.rotateX(-Math.PI / 2);
  disposables.push(hullGeo, rampGeo, wakeGeo);

  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.036;
  const ramp = new THREE.Mesh(rampGeo, hullMat);
  ramp.position.set(0.105, 0.042, 0);
  const wake = new THREE.Mesh(wakeGeo, wakeMat);
  wake.position.set(-0.21, 0.015, 0);
  boat.add(hull, ramp, wake);
  return boat;
}

/** Builds a miniature orbital satellite with twin solar panels */
function buildSatellite(
  bodyMat: THREE.Material,
  panelMat: THREE.Material,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const sat = new THREE.Group();
  const busGeo = new THREE.OctahedronGeometry(0.055, 0);
  const panelGeo = new THREE.BoxGeometry(0.3, 0.01, 0.08);
  disposables.push(busGeo, panelGeo);
  sat.add(new THREE.Mesh(busGeo, bodyMat));
  sat.add(new THREE.Mesh(panelGeo, panelMat));
  return sat;
}

/**
 * Creates a bespoke, vivid, continuously-animated 3D historical action diorama
 * specifically crafted for the active event's real historical nature.
 */
export function createBespokeEventAnimation(
  evt: HistoricalEvent,
  accentHex: string,
  mats: MiniatureMaterials,
): AnimatedEventScene {
  const kind = resolveEventAnimationKind(evt);
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared clean translucent ground ripple (flush, zero obstruction)
  const baseWaveGeo = new THREE.RingGeometry(0.24, 0.34, 40);
  baseWaveGeo.rotateX(-Math.PI / 2);
  const baseWaveMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const baseWave = new THREE.Mesh(baseWaveGeo, baseWaveMat);
  baseWave.position.y = 0.04;
  group.add(baseWave);
  disposables.push(baseWaveGeo, baseWaveMat);

  let updateSpecific = (_t: number) => {};

  // =========================================================================
  // 1. ATOMIC BOMB DROP + FLASH + SHOCKWAVE + RISING 3D MUSHROOM CLOUD
  // =========================================================================
  if (kind === 'atomic_bomb') {
    const engineGlow = new THREE.MeshBasicMaterial({ color: '#ffdf8c' });
    const bomber = buildAircraft(1.35, mats.ivoryMarble, mats.steelHull, engineGlow, disposables);
    group.add(bomber);

    // Falling atomic bomb ("Little Boy" silhouette with tail fins)
    const bombGroup = new THREE.Group();
    const bombBodyGeo = new THREE.CapsuleGeometry(0.035, 0.1, 6, 10);
    const bombFinGeo = new THREE.BoxGeometry(0.09, 0.05, 0.012);
    const bombMat = new THREE.MeshStandardMaterial({
      color: '#2b313a',
      metalness: 0.78,
      roughness: 0.28,
      emissive: '#ff6a2b',
      emissiveIntensity: 0.35,
    });
    const bBody = new THREE.Mesh(bombBodyGeo, bombMat);
    const bFin = new THREE.Mesh(bombFinGeo, mats.brass);
    bFin.position.y = 0.08;
    bombGroup.add(bBody, bFin);
    group.add(bombGroup);

    // Blinding detonation flash sphere
    const flashGeo = new THREE.SphereGeometry(0.32, 16, 14);
    const flashMat = new THREE.MeshBasicMaterial({
      color: '#fff9e6',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flashSphere = new THREE.Mesh(flashGeo, flashMat);
    flashSphere.position.y = 0.12;
    group.add(flashSphere);

    // Expanding ground blast shockwave ring
    const blastGeo = new THREE.RingGeometry(0.18, 0.38, 44);
    blastGeo.rotateX(-Math.PI / 2);
    const blastMat = new THREE.MeshBasicMaterial({
      color: '#ffdf9e',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const blastRing = new THREE.Mesh(blastGeo, blastMat);
    blastRing.position.y = 0.07;
    group.add(blastRing);

    // Volumetric 3D Mushroom Cloud (fiery base skirt + rising stem + glowing incandescent torus cap + crown dome)
    const cloudGroup = new THREE.Group();
    const stemGeo = new THREE.CylinderGeometry(0.11, 0.22, 1.0, 16);
    const stemMat = new THREE.MeshStandardMaterial({
      color: '#d97a4a',
      emissive: '#ff551a',
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0,
      roughness: 0.85,
    });
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = 0.5;

    const capTorusGeo = new THREE.TorusGeometry(0.36, 0.19, 14, 28);
    capTorusGeo.rotateX(Math.PI / 2);
    const capDomeGeo = new THREE.SphereGeometry(0.46, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const capMat = new THREE.MeshStandardMaterial({
      color: '#f2c79d',
      emissive: '#ff7722',
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0,
      roughness: 0.82,
    });
    const capTorus = new THREE.Mesh(capTorusGeo, capMat);
    capTorus.position.y = 0.98;
    const capDome = new THREE.Mesh(capDomeGeo, capMat);
    capDome.position.y = 0.98;

    const skirtGeo = new THREE.TorusGeometry(0.28, 0.08, 10, 24);
    skirtGeo.rotateX(Math.PI / 2);
    const skirt = new THREE.Mesh(skirtGeo, stemMat);
    skirt.position.y = 0.1;

    // Condensation Wilson collar ring mid-stem
    const collarGeo = new THREE.TorusGeometry(0.26, 0.032, 8, 28);
    collarGeo.rotateX(Math.PI / 2);
    const collarMat = new THREE.MeshBasicMaterial({
      color: '#fff4e0',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.y = 0.56;

    cloudGroup.add(stem, capTorus, capDome, skirt, collar);
    group.add(cloudGroup);

    disposables.push(
      engineGlow,
      bombBodyGeo,
      bombFinGeo,
      bombMat,
      flashGeo,
      flashMat,
      blastGeo,
      blastMat,
      stemGeo,
      stemMat,
      capTorusGeo,
      capDomeGeo,
      capMat,
      skirtGeo,
      collarGeo,
      collarMat,
    );

    // 4.8-second dramatic loop: bomber flyover -> bomb release & fall -> blinding flash & shockwave -> towering incandescent mushroom cloud
    updateSpecific = (t) => {
      const cycle = (t % 4.8) / 4.8;

      // Bomber flies steadily across sky from -X to +X, banking away sharply after drop
      const bx = -2.1 + cycle * 4.9;
      const bz = cycle > 0.18 ? Math.pow(cycle - 0.18, 1.7) * 1.7 : 0;
      bomber.position.set(bx, 1.9, bz);
      bomber.rotation.set(
        0,
        Math.PI / 2 - (cycle > 0.18 ? (cycle - 0.18) * 0.9 : 0),
        cycle > 0.18 ? 0.44 : 0,
      );
      bomber.visible = cycle < 0.86;

      if (cycle >= 0.08 && cycle < 0.24) {
        // Bomb falls cleanly along gravity parabola from bomber to ground zero
        const f = (cycle - 0.08) / 0.16;
        bombGroup.visible = true;
        bombGroup.position.set(-0.48 + f * 0.48, 1.85 - f * f * 1.76, 0);
        bombGroup.rotation.z = -0.35 + f * 0.35;
      } else {
        bombGroup.visible = false;
      }

      if (cycle >= 0.24) {
        const d = (cycle - 0.24) / 0.76; // 0..1 post-detonation (76% of loop!)
        // Blinding initial flash
        const flashP = Math.max(0, 1 - d / 0.16);
        flashSphere.scale.setScalar(0.75 + (1 - flashP) * 2.8);
        flashMat.opacity = flashP * 0.98;

        // Ground blast shockwave
        const blastP = Math.min(1, d / 0.38);
        blastRing.scale.setScalar(0.55 + (1 - Math.pow(1 - blastP, 2.4)) * 5.6);
        blastMat.opacity = (1 - blastP) * 0.94;

        // Rising billowing volumetric 3D mushroom cloud
        const rise = 1 - Math.pow(1 - Math.min(1, d / 0.56), 2.3);
        const fadeOut = d > 0.84 ? Math.max(0, (1 - d) / 0.16) : Math.min(1, d / 0.08);
        cloudGroup.visible = true;
        const heightScale = 0.35 + rise * 1.62;
        const widthScale = 0.56 + rise * 1.12;
        cloudGroup.scale.set(widthScale, heightScale, widthScale);
        cloudGroup.rotation.y = d * 0.52;
        stemMat.opacity = fadeOut * 0.92;
        capMat.opacity = fadeOut * 0.96;
        collarMat.opacity = fadeOut * 0.72 * (1 - d * 0.45);
        collar.scale.setScalar(0.85 + rise * 0.85);
      } else {
        flashMat.opacity = 0;
        blastMat.opacity = 0;
        cloudGroup.visible = false;
      }
    };
  }

  // =========================================================================
  // 2. AMPHIBIOUS BEACH LANDING (NORMANDY / INCHEON): 5 LANDING CRAFT + NAVAL SUPPORT + BEACHHEAD ARROWS
  // =========================================================================
  else if (kind === 'amphibious_landing') {
    const wakeMat = new THREE.MeshBasicMaterial({
      color: '#e8faff',
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const landingBoats: Array<{ mesh: THREE.Group; laneZ: number; offset: number }> = [];
    const laneZs = [-0.54, -0.27, 0.0, 0.27, 0.54];
    laneZs.forEach((lz, i) => {
      const boat = buildLandingCraft(mats.ivoryMarble, wakeMat, disposables);
      group.add(boat);
      landingBoats.push({ mesh: boat, laneZ: lz, offset: (i % 3) * 0.16 });
    });

    // 3 glowing beachhead advance assault chevrons pulsing onto the coast
    const chevronGeo = new THREE.ConeGeometry(0.12, 0.24, 3);
    chevronGeo.rotateZ(-Math.PI / 2);
    const chevronMat = new THREE.MeshBasicMaterial({
      color: '#f4c55b',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const chevrons: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const ch = new THREE.Mesh(chevronGeo, chevronMat);
      ch.position.set(0.32 + i * 0.28, 0.1, (i - 1) * 0.24);
      group.add(ch);
      chevrons.push(ch);
    }

    // Offshore support battleship
    const supportShip = buildWarship(
      mats.steelHull,
      mats.darkBronze,
      mats.ivoryMarble,
      false,
      disposables,
    );
    supportShip.position.set(-1.38, 0.06, 0.12);
    supportShip.rotation.y = 0.25;
    group.add(supportShip);

    // 2 curved naval bombardment arcs from offshore ship onto beachhead
    const shellCurves: THREE.CatmullRomCurve3[] = [];
    const shells: THREE.Mesh[] = [];
    const shellGeo = new THREE.SphereGeometry(0.056, 8, 8);
    const shellMat = new THREE.MeshBasicMaterial({ color: '#ffdf85' });
    const arcMat = new THREE.MeshBasicMaterial({
      color: '#ff7b52',
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 2; i++) {
      const s = new THREE.Vector3(-1.25, 0.16, i === 0 ? -0.05 : 0.25);
      const e = new THREE.Vector3(0.58, 0.08, i === 0 ? -0.3 : 0.32);
      const m = s.clone().lerp(e, 0.5);
      m.y = 1.02;
      const curve = new THREE.CatmullRomCurve3([s, m, e]);
      const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.018, 5, false);
      group.add(new THREE.Mesh(tubeGeo, arcMat));
      disposables.push(tubeGeo);
      const shell = new THREE.Mesh(shellGeo, shellMat);
      group.add(shell);
      shellCurves.push(curve);
      shells.push(shell);
    }

    // Air cover fighter swooping over the beachhead
    const glowMat = new THREE.MeshBasicMaterial({ color: '#ffe08a' });
    const plane = buildAircraft(1.05, mats.ivoryMarble, mats.brass, glowMat, disposables);
    group.add(plane);

    // Beachhead impact flashes
    const impactGeo = new THREE.RingGeometry(0.09, 0.24, 24);
    impactGeo.rotateX(-Math.PI / 2);
    const impactMat = new THREE.MeshBasicMaterial({
      color: '#ff8a4c',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const impactRing = new THREE.Mesh(impactGeo, impactMat);
    impactRing.position.set(0.58, 0.08, 0);
    group.add(impactRing);

    disposables.push(
      wakeMat,
      chevronGeo,
      chevronMat,
      shellGeo,
      shellMat,
      arcMat,
      glowMat,
      impactGeo,
      impactMat,
    );

    updateSpecific = (t) => {
      // Landing craft wave surging repeatedly from offshore (-1.15) onto beach (+0.48)
      for (const b of landingBoats) {
        const u = (t * 0.32 + b.offset) % 1;
        const x = -1.12 + u * 1.6;
        b.mesh.position.set(x, 0.05 + Math.sin(t * 5 + b.laneZ * 8) * 0.012, b.laneZ);
        const vis = u > 0.88 ? (1 - u) / 0.12 : Math.min(1, u / 0.08);
        b.mesh.scale.setScalar(0.85 + vis * 0.48);
      }

      // Beachhead assault chevrons pulsing forward
      chevrons.forEach((ch, idx) => {
        const u = (t * 0.6 + idx * 0.33) % 1;
        ch.position.x = 0.28 + u * 0.65;
        ch.scale.setScalar(0.8 + (1 - Math.abs(u - 0.5) * 2) * 0.35);
      });

      // Naval artillery shells arcing onto beach
      shells.forEach((s, i) => {
        const u = (t * 0.72 + i * 0.5) % 1;
        shellCurves[i].getPointAt(u, s.position);
      });

      const imp = (t * 1.44) % 1;
      impactRing.scale.setScalar(0.5 + imp * 2.2);
      impactMat.opacity = (1 - imp) * 0.85;

      // Overhead air cover sweep
      const a = t * 1.3;
      plane.position.set(Math.cos(a) * 0.95, 1.05, Math.sin(a) * 0.75);
      plane.rotation.set(0, -a, 0.34);
    };
  }

  // =========================================================================
  // 3. NAVAL BATTLE (MIDWAY / PEARL HARBOR / JUTLAND): OPPOSING FLEETS + SALVO FIRE + DIVE BOMBERS
  // =========================================================================
  else if (kind === 'naval_battle') {
    const fleetBlue = buildWarship(mats.steelHull, mats.brass, mats.ivoryMarble, true, disposables);
    const fleetRed = buildWarship(mats.darkBronze, mats.crimsonEnamel, mats.brass, true, disposables);
    const escortBlue = buildWarship(mats.steelHull, mats.darkBronze, mats.ivoryMarble, false, disposables);
    escortBlue.scale.setScalar(0.75);
    group.add(fleetBlue, fleetRed, escortBlue);

    // Opposing naval gunfire salvo arcs + water splashes
    const salvoCurves: THREE.CatmullRomCurve3[] = [];
    const shells: THREE.Mesh[] = [];
    const shellGeo = new THREE.SphereGeometry(0.052, 8, 8);
    const shellMat = new THREE.MeshBasicMaterial({ color: '#ffdf85' });
    const arcMat = new THREE.MeshBasicMaterial({
      color: '#ff6d4d',
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pairs: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(-0.78, 0.12, 0.25), new THREE.Vector3(0.76, 0.12, -0.22)],
      [new THREE.Vector3(0.76, 0.12, -0.22), new THREE.Vector3(-0.72, 0.12, 0.28)],
    ];
    for (const [s, e] of pairs) {
      const m = s.clone().lerp(e, 0.5);
      m.y = 0.86;
      const curve = new THREE.CatmullRomCurve3([s, m, e]);
      const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.015, 5, false);
      group.add(new THREE.Mesh(tubeGeo, arcMat));
      disposables.push(tubeGeo);
      const sh = new THREE.Mesh(shellGeo, shellMat);
      group.add(sh);
      salvoCurves.push(curve);
      shells.push(sh);
    }

    // 2 Dive bombers swooping in dramatic attack dive over the opposing carrier
    const glowMat = new THREE.MeshBasicMaterial({ color: '#ffe08a' });
    const bomber1 = buildAircraft(0.95, mats.ivoryMarble, mats.brass, glowMat, disposables);
    const bomber2 = buildAircraft(0.95, mats.crimsonEnamel, mats.brass, glowMat, disposables);
    group.add(bomber1, bomber2);

    // Sonar sweep fan on ocean surface
    const sonarGeo = new THREE.CircleGeometry(1.15, 28, 0, Math.PI * 0.25);
    sonarGeo.rotateX(-Math.PI / 2);
    const sonarMat = new THREE.MeshBasicMaterial({
      color: '#5ad8e6',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sonar = new THREE.Mesh(sonarGeo, sonarMat);
    sonar.position.y = 0.05;
    group.add(sonar);

    disposables.push(shellGeo, shellMat, arcMat, glowMat, sonarGeo, sonarMat);

    updateSpecific = (t) => {
      sonar.rotation.y = -t * 1.45;
      fleetBlue.position.set(-0.78 + Math.sin(t * 0.7) * 0.12, 0.05 + Math.sin(t * 3) * 0.012, 0.25);
      fleetBlue.rotation.y = -0.25 + Math.sin(t * 0.5) * 0.1;
      escortBlue.position.set(-1.05, 0.05, -0.18 + Math.cos(t * 0.6) * 0.08);
      fleetRed.position.set(0.76 - Math.sin(t * 0.7) * 0.12, 0.05 + Math.cos(t * 3) * 0.012, -0.22);
      fleetRed.rotation.y = Math.PI - 0.25;

      shells.forEach((sh, i) => {
        const u = (t * 0.8 + i * 0.5) % 1;
        salvoCurves[i].getPointAt(u, sh.position);
      });

      // Swooping dive-bombing ellipses
      const a1 = t * 1.6;
      bomber1.position.set(Math.cos(a1) * 0.95, 0.72 + Math.sin(a1 * 2) * 0.34, Math.sin(a1) * 0.72);
      bomber1.rotation.set(Math.cos(a1 * 2) * 0.32, -a1, 0.38);

      const a2 = t * 1.6 + Math.PI;
      bomber2.position.set(Math.cos(a2) * 0.85, 0.88 + Math.cos(a2 * 2) * 0.28, Math.sin(a2) * 0.65);
      bomber2.rotation.set(-Math.sin(a2 * 2) * 0.28, -a2, 0.35);
    };
  }

  // =========================================================================
  // 4. AIR BATTLE & AVIATION (BATTLE OF BRITAIN / LINDBERGH / HUMP / DRONES)
  // =========================================================================
  else if (kind === 'air_battle') {
    const glowMat = new THREE.MeshBasicMaterial({ color: '#ffdf8c' });
    const squadA = [
      buildAircraft(1.12, mats.ivoryMarble, mats.brass, glowMat, disposables),
      buildAircraft(1.0, mats.ivoryMarble, mats.brass, glowMat, disposables),
    ];
    const squadB = [
      buildAircraft(1.12, mats.crimsonEnamel, mats.darkBronze, glowMat, disposables),
      buildAircraft(1.0, mats.crimsonEnamel, mats.darkBronze, glowMat, disposables),
    ];
    group.add(...squadA, ...squadB);

    // Translucent figure-8 contrail flight ribbon
    const ribbonPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      ribbonPts.push(
        new THREE.Vector3(
          Math.sin(a) * 1.18,
          0.95 + Math.sin(a * 2) * 0.28,
          Math.sin(a * 2) * 0.56,
        ),
      );
    }
    const flightCurve = new THREE.CatmullRomCurve3(ribbonPts, true);
    const trailGeo = new THREE.TubeGeometry(flightCurve, 64, 0.012, 5, true);
    const trailMat = new THREE.MeshBasicMaterial({
      color: '#e8f4ff',
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.Mesh(trailGeo, trailMat));

    // Glowing tracer bolts zipping ahead of aircraft
    const tracerGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6);
    tracerGeo.rotateX(Math.PI / 2);
    const tracerMat = new THREE.MeshBasicMaterial({ color: '#ffe388' });
    const tracer = new THREE.Mesh(tracerGeo, tracerMat);
    group.add(tracer);

    disposables.push(glowMat, trailGeo, trailMat, tracerGeo, tracerMat);

    const _pNow = new THREE.Vector3();
    const _pNext = new THREE.Vector3();
    const allCraft = [
      { m: squadA[0], off: 0.0 },
      { m: squadA[1], off: 0.08 },
      { m: squadB[0], off: 0.5 },
      { m: squadB[1], off: 0.58 },
    ];

    updateSpecific = (t) => {
      for (const item of allCraft) {
        const u = (t * 0.26 + item.off) % 1;
        const uNext = (u + 0.02) % 1;
        flightCurve.getPointAt(u, _pNow);
        flightCurve.getPointAt(uNext, _pNext);
        item.m.position.copy(_pNow);
        item.m.lookAt(_pNext);
        item.m.rotateZ(0.32);
      }
      // Tracer pulse streaking in front of lead aircraft
      const tu = (t * 0.26 + 0.04 + ((t * 1.8) % 0.14)) % 1;
      const tuNext = (tu + 0.015) % 1;
      flightCurve.getPointAt(tu, _pNow);
      flightCurve.getPointAt(tuNext, _pNext);
      tracer.position.copy(_pNow);
      tracer.lookAt(_pNext);
    };
  }

  // =========================================================================
  // 5. LAND BATTLE (VERDUN / STALINGRAD / KURSK / KOREA / UKRAINE): ADVANCING TANKS + ARTILLERY ARCS
  // =========================================================================
  else if (kind === 'land_battle') {
    const tank1 = buildTank(mats.steelHull, mats.darkBronze, disposables);
    const tank2 = buildTank(mats.steelHull, mats.darkBronze, disposables);
    const tank3 = buildTank(mats.crimsonEnamel, mats.brass, disposables);
    tank1.group.scale.setScalar(1.05);
    tank2.group.scale.setScalar(0.95);
    tank3.group.scale.setScalar(1.05);
    group.add(tank1.group, tank2.group, tank3.group);

    // 2 Crossing artillery/missile arcs with bright flying shells
    const curves: THREE.CatmullRomCurve3[] = [];
    const shells: THREE.Mesh[] = [];
    const shellGeo = new THREE.SphereGeometry(0.055, 8, 8);
    const shellMat = new THREE.MeshBasicMaterial({ color: '#ffdf85' });
    const arcMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arcsDef: Array<[THREE.Vector3, THREE.Vector3]> = [
      [new THREE.Vector3(-1.05, 0.14, 0.35), new THREE.Vector3(0.42, 0.08, -0.15)],
      [new THREE.Vector3(0.95, 0.14, -0.35), new THREE.Vector3(-0.25, 0.08, 0.18)],
    ];
    for (const [s, e] of arcsDef) {
      const m = s.clone().lerp(e, 0.5);
      m.y = 0.92;
      const c = new THREE.CatmullRomCurve3([s, m, e]);
      const tg = new THREE.TubeGeometry(c, 22, 0.016, 5, false);
      group.add(new THREE.Mesh(tg, arcMat));
      disposables.push(tg);
      const sh = new THREE.Mesh(shellGeo, shellMat);
      group.add(sh);
      curves.push(c);
      shells.push(sh);
    }

    // Impact blast flash on frontline
    const burstGeo = new THREE.SphereGeometry(0.16, 10, 10);
    const burstMat = new THREE.MeshBasicMaterial({
      color: '#ff944d',
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burst = new THREE.Mesh(burstGeo, burstMat);
    burst.position.set(0.42, 0.12, -0.15);
    group.add(burst);

    // Overhead tactical scout aircraft
    const glowMat = new THREE.MeshBasicMaterial({ color: '#ffe08a' });
    const scout = buildAircraft(0.88, mats.ivoryMarble, mats.brass, glowMat, disposables);
    group.add(scout);

    disposables.push(shellGeo, shellMat, arcMat, burstGeo, burstMat, glowMat);

    updateSpecific = (t) => {
      // Tanks advancing steadily along frontline axes with gentle turret tracking
      const adv = (t * 0.22) % 1;
      tank1.group.position.set(-0.98 + adv * 0.72, 0.04, 0.32 - adv * 0.16);
      tank1.group.rotation.y = 0.22;
      tank1.turret.rotation.y = Math.sin(t * 1.4) * 0.35;

      tank2.group.position.set(-0.82 + ((adv + 0.4) % 1) * 0.65, 0.04, -0.22);
      tank2.turret.rotation.y = -0.2 + Math.cos(t * 1.1) * 0.25;

      tank3.group.position.set(0.92 - adv * 0.52, 0.04, -0.3 + adv * 0.14);
      tank3.group.rotation.y = Math.PI + 0.25;
      tank3.turret.rotation.y = Math.sin(t * 1.6) * 0.3;

      shells.forEach((sh, i) => {
        const u = (t * 0.85 + i * 0.5) % 1;
        curves[i].getPointAt(u, sh.position);
      });

      const bPulse = (t * 0.85) % 1;
      const bFlash = bPulse > 0.85 ? (1 - bPulse) / 0.15 : 0;
      burst.scale.setScalar(0.6 + (1 - bFlash) * 1.4);
      burstMat.opacity = bFlash * 0.92;

      const a = t * 1.35;
      scout.position.set(Math.cos(a) * 0.95, 1.05, Math.sin(a) * 0.75);
      scout.rotation.set(0, -a, 0.32);
    };
  }

  // =========================================================================
  // 6. SPACE LAUNCH & MOON LANDING (SPUTNIK / APOLLO 11 / SHENZHOU / CHANG'E / STARSHIP)
  // =========================================================================
  else if (kind === 'space_launch') {
    const isLunar = /登月|阿波罗|嫦娥|月球|apollo|change/i.test(`${evt.id} ${evt.title}`);

    // Luminous tilted orbital paths
    const orbit1Geo = new THREE.TorusGeometry(0.92, 0.016, 8, 48);
    const orbit2Geo = new THREE.TorusGeometry(1.22, 0.012, 8, 56);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const orbit1 = new THREE.Mesh(orbit1Geo, orbitMat);
    orbit1.position.y = 1.1;
    orbit1.rotation.set(Math.PI * 0.36, 0.25, 0.3);

    const orbit2 = new THREE.Mesh(orbit2Geo, orbitMat);
    orbit2.position.y = 1.18;
    orbit2.rotation.set(Math.PI * 0.62, -0.4, -0.32);

    const sat1 = buildSatellite(mats.brass, orbitMat, disposables);
    const sat2 = buildSatellite(mats.ivoryMarble, orbitMat, disposables);
    orbit1.add(sat1);
    orbit2.add(sat2);

    // Optional glowing miniature Moon sphere for Apollo 11 / Chang'e 6!
    let moonMesh: THREE.Mesh | null = null;
    if (isLunar) {
      const moonGeo = new THREE.SphereGeometry(0.24, 18, 14);
      const moonMat = new THREE.MeshStandardMaterial({
        color: '#e8e4d8',
        emissive: '#8795ad',
        emissiveIntensity: 0.35,
        roughness: 0.88,
      });
      moonMesh = new THREE.Mesh(moonGeo, moonMat);
      moonMesh.position.set(0.75, 1.85, -0.2);
      group.add(moonMesh);
      disposables.push(moonGeo, moonMat);
    }

    // Multi-stage launching rocket with bright fiery exhaust plume & smoke ring
    const rocketGroup = new THREE.Group();
    const s1Geo = new THREE.CylinderGeometry(0.044, 0.056, 0.36, 10);
    const noseGeo = new THREE.ConeGeometry(0.044, 0.14, 10);
    const finGeo = new THREE.BoxGeometry(0.16, 0.075, 0.015);
    const plumeGeo = new THREE.ConeGeometry(0.055, 0.32, 8);
    plumeGeo.rotateX(Math.PI);
    const plumeMat = new THREE.MeshBasicMaterial({
      color: '#ffbe4d',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rBody = new THREE.Mesh(s1Geo, mats.ivoryMarble);
    const rNose = new THREE.Mesh(noseGeo, mats.crimsonEnamel);
    rNose.position.y = 0.25;
    const rFin = new THREE.Mesh(finGeo, mats.brass);
    rFin.position.y = -0.14;
    const rPlume = new THREE.Mesh(plumeGeo, plumeMat);
    rPlume.position.y = -0.32;
    rocketGroup.add(rBody, rNose, rFin, rPlume);

    // Exhaust smoke torus on launch pad
    const smokeGeo = new THREE.TorusGeometry(0.2, 0.06, 8, 24);
    smokeGeo.rotateX(Math.PI / 2);
    const smokeMat = new THREE.MeshBasicMaterial({
      color: '#fff1d4',
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const smokeRing = new THREE.Mesh(smokeGeo, smokeMat);
    smokeRing.position.y = 0.08;

    group.add(orbit1, orbit2, rocketGroup, smokeRing);
    disposables.push(
      orbit1Geo,
      orbit2Geo,
      orbitMat,
      s1Geo,
      noseGeo,
      finGeo,
      plumeGeo,
      plumeMat,
      smokeGeo,
      smokeMat,
    );

    updateSpecific = (t) => {
      const a1 = t * 1.45;
      sat1.position.set(Math.cos(a1) * 0.92, Math.sin(a1) * 0.92, 0);
      sat1.rotation.z = a1;

      const a2 = -t * 1.05 + 1.8;
      sat2.position.set(Math.cos(a2) * 1.22, Math.sin(a2) * 1.22, 0);
      sat2.rotation.z = a2;

      if (moonMesh) {
        moonMesh.rotation.y = t * 0.45;
      }

      // Rocket ignition, vertical liftoff, and gravity-turn pitch toward Moon / orbit
      const cycle = (t * 0.36) % 1;
      const climb = Math.pow(cycle, 1.5);
      const alt = 0.22 + climb * 2.15;
      const driftX = climb * climb * (isLunar ? 0.72 : 0.42);
      rocketGroup.position.set(driftX, alt, isLunar ? -climb * 0.18 : 0);
      rocketGroup.rotation.z = -climb * 0.52;
      const fade = cycle > 0.84 ? Math.max(0, (1 - cycle) / 0.16) : Math.min(1, cycle / 0.1);
      rocketGroup.scale.setScalar(0.9 + fade * 0.22);
      rPlume.scale.set(1, 0.75 + Math.sin(t * 32) * 0.28, 1);
      plumeMat.opacity = fade * 0.95;

      const sm = Math.min(1, cycle / 0.32);
      smokeRing.scale.setScalar(0.6 + sm * 2.4);
      smokeMat.opacity = (1 - sm) * 0.72;
    };
  }

  // =========================================================================
  // 7. SCIENCE & AI TECH (DNA / RELATIVITY / CHIPS / INTERNET / GENERATIVE AI)
  // =========================================================================
  else if (kind === 'science_tech') {
    // Rotating 3D double-helix / quantum neural core with sparkling data orbs
    const helixGroup = new THREE.Group();
    helixGroup.position.y = 0.2;
    const nodeGeo = new THREE.SphereGeometry(0.055, 8, 8);
    const rungGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.56, 6);
    rungGeo.rotateZ(Math.PI / 2);
    const matA = new THREE.MeshBasicMaterial({ color: accentHex });
    const matB = new THREE.MeshBasicMaterial({ color: '#f5d278' });
    const rungMat = new THREE.MeshBasicMaterial({
      color: '#a8e2ff',
      transparent: true,
      opacity: 0.52,
    });
    disposables.push(nodeGeo, rungGeo, matA, matB, rungMat);

    for (let i = 0; i < 8; i++) {
      const y = i * 0.17;
      const angle = i * 0.65;
      const r = 0.28;
      const n1 = new THREE.Mesh(nodeGeo, matA);
      n1.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const n2 = new THREE.Mesh(nodeGeo, matB);
      n2.position.set(-Math.cos(angle) * r, y, -Math.sin(angle) * r);
      const rung = new THREE.Mesh(rungGeo, rungMat);
      rung.position.y = y;
      rung.rotation.y = -angle;
      helixGroup.add(n1, n2, rung);
    }

    const fieldGeo = new THREE.TorusGeometry(0.82, 0.014, 8, 44);
    const fieldMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const field1 = new THREE.Mesh(fieldGeo, fieldMat);
    field1.position.y = 0.85;
    const field2 = new THREE.Mesh(fieldGeo, fieldMat);
    field2.position.y = 0.85;
    group.add(helixGroup, field1, field2);
    disposables.push(fieldGeo, fieldMat);

    updateSpecific = (t) => {
      helixGroup.rotation.y = t * 1.15;
      helixGroup.position.y = 0.2 + Math.sin(t * 2.2) * 0.06;
      field1.rotation.set(Math.PI * 0.35, t * 0.9, 0.25);
      field2.rotation.set(Math.PI * 0.65, -t * 0.75, -0.35);
    };
  }

  // =========================================================================
  // 8. WALL FALL (BERLIN WALL 1989): CRUMBLING WALL SEGMENTS + GOLDEN FREEDOM RIBBONS
  // =========================================================================
  else if (kind === 'wall_fall') {
    const blockGeo = new THREE.BoxGeometry(0.18, 0.38, 0.08);
    const blockMat = new THREE.MeshStandardMaterial({
      color: '#9aa4b2',
      roughness: 0.8,
      metalness: 0.15,
    });
    const blocks: Array<{ m: THREE.Mesh; bx: number; delay: number }> = [];
    for (let i = 0; i < 6; i++) {
      const bx = -0.5 + i * 0.2;
      const m = new THREE.Mesh(blockGeo, blockMat);
      m.position.set(bx, 0.22, 0);
      group.add(m);
      blocks.push({ m, bx, delay: Math.abs(i - 2.5) * 0.08 });
    }

    const haloGeo = new THREE.TorusGeometry(0.85, 0.02, 8, 40);
    haloGeo.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#ffd97d',
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 0.18;
    group.add(halo);
    disposables.push(blockGeo, blockMat, haloGeo, haloMat);

    updateSpecific = (t) => {
      const cycle = (t % 4.6) / 4.6;
      for (const b of blocks) {
        const p = THREE.MathUtils.clamp((cycle - 0.18 - b.delay) / 0.32, 0, 1);
        const fall = p * p;
        b.m.rotation.x = fall * (Math.PI * 0.48);
        b.m.position.y = 0.22 - fall * 0.14;
        b.m.position.z = fall * (b.bx >= 0 ? 0.2 : -0.2);
      }
      halo.scale.setScalar(0.65 + cycle * 0.85);
      haloMat.opacity = Math.sin(cycle * Math.PI) * 0.82;
    };
  }

  // =========================================================================
  // 9. CANAL & GLOBAL TRADE (PANAMA / SUEZ / WTO / BRI / RCEP)
  // =========================================================================
  else if (kind === 'canal_trade') {
    const lane1Geo = new THREE.TorusGeometry(0.85, 0.016, 8, 48);
    lane1Geo.rotateX(Math.PI / 2);
    const lane2Geo = new THREE.TorusGeometry(1.16, 0.012, 8, 52);
    lane2Geo.rotateX(Math.PI / 2);
    const laneMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const l1 = new THREE.Mesh(lane1Geo, laneMat);
    l1.position.y = 0.14;
    const l2 = new THREE.Mesh(lane2Geo, laneMat);
    l2.position.y = 0.2;
    group.add(l1, l2);

    // 4 miniature cargo vessels/trains streaming along trade lanes
    const cargoHullGeo = new THREE.BoxGeometry(0.24, 0.05, 0.085);
    const containerGeo = new THREE.BoxGeometry(0.14, 0.045, 0.065);
    const vessels: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const v = new THREE.Group();
      const h = new THREE.Mesh(cargoHullGeo, mats.steelHull);
      const c = new THREE.Mesh(containerGeo, i % 2 === 0 ? mats.crimsonEnamel : mats.brass);
      c.position.y = 0.048;
      v.add(h, c);
      group.add(v);
      vessels.push(v);
    }

    // Translucent rising trade momentum bars
    const barGeo = new THREE.BoxGeometry(0.085, 1.0, 0.085);
    const barMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bars: THREE.Mesh[] = [];
    [-0.24, -0.08, 0.08, 0.24].forEach((bx) => {
      const b = new THREE.Mesh(barGeo, barMat);
      b.position.set(bx, 0.4, 0);
      group.add(b);
      bars.push(b);
    });

    disposables.push(lane1Geo, lane2Geo, laneMat, cargoHullGeo, containerGeo, barGeo, barMat);

    updateSpecific = (t) => {
      vessels.forEach((v, i) => {
        const inner = i < 2;
        const r = inner ? 0.85 : 1.16;
        const a = t * (inner ? 1.0 : -0.72) + (i % 2) * Math.PI;
        v.position.set(Math.cos(a) * r, inner ? 0.16 : 0.22, Math.sin(a) * r);
        v.rotation.y = -a + Math.PI / 2;
      });
      bars.forEach((b, i) => {
        const h = 0.32 + (i + 1) * 0.17 + Math.sin(t * 2.4 - i * 0.7) * 0.16;
        b.scale.y = h;
        b.position.y = 0.1 + h * 0.5;
      });
    };
  }

  // =========================================================================
  // 10. FINANCIAL CRISIS / MARKET SHOCK (1929 / 1973 OIL / 1997 / 2008 LEHMAN)
  // =========================================================================
  else if (kind === 'finance_crisis') {
    const barGeo = new THREE.BoxGeometry(0.11, 1.0, 0.11);
    const upMat = new THREE.MeshBasicMaterial({
      color: '#4CC997',
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const downMat = new THREE.MeshBasicMaterial({
      color: '#E05347',
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bars: Array<{ m: THREE.Mesh; baseH: number; drop: boolean }> = [];
    const specs = [
      [-0.42, 0.65, false],
      [-0.21, 0.95, false],
      [0.0, 1.25, true],
      [0.21, 0.42, true],
      [0.42, 0.28, true],
    ] as const;
    for (const [bx, bh, isDrop] of specs) {
      const m = new THREE.Mesh(barGeo, isDrop ? downMat : upMat);
      m.position.set(bx, bh * 0.5, 0);
      group.add(m);
      bars.push({ m, baseH: bh, drop: isDrop });
    }

    const shockGeo = new THREE.RingGeometry(0.42, 0.54, 40);
    shockGeo.rotateX(-Math.PI / 2);
    const shockMat = new THREE.MeshBasicMaterial({
      color: '#E05347',
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shock = new THREE.Mesh(shockGeo, shockMat);
    shock.position.y = 0.06;
    group.add(shock);
    disposables.push(barGeo, upMat, downMat, shockGeo, shockMat);

    updateSpecific = (t) => {
      const cyc = (t * 0.45) % 1;
      bars.forEach((b, i) => {
        const collapse = b.drop ? Math.max(0.16, 1 - cyc * 0.82) : 0.85 + Math.sin(t * 2 + i) * 0.15;
        const h = b.baseH * collapse;
        b.m.scale.y = h;
        b.m.position.y = 0.08 + h * 0.5;
      });
      shock.scale.setScalar(0.6 + cyc * 3.4);
      shockMat.opacity = (1 - cyc) * 0.75;
    };
  }

  // =========================================================================
  // 11. OLYMPICS, CULTURE & 2026 CHRISTMAS: BLOOMING 3D FIREWORKS + OLYMPIC RINGS / CHRISTMAS STAR
  // =========================================================================
  else if (kind === 'olympics_culture' || kind === 'christmas_finale') {
    const dotTex = createGlowDotTexture();
    disposables.push(dotTex);

    const isOlympics = /奥运|冬奥|olympic/i.test(`${evt.id} ${evt.title}`);
    const isXmas = kind === 'christmas_finale';

    const createFirework = (colorHex: string, phaseOffset: number, ox: number, oz: number) => {
      const count = 30;
      const dirs: Array<[number, number, number]> = [];
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        dirs.push([
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta),
        ]);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: colorHex,
        map: dotTex,
        size: 0.28,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      group.add(pts);
      disposables.push(geo, mat);
      return { geo, mat, dirs, phaseOffset, ox, oz };
    };

    const fw1 = createFirework('#ffd77a', 0.0, -0.28, 0.12);
    const fw2 = createFirework(isXmas ? '#fff2cc' : accentHex, 0.5, 0.32, -0.14);
    const fireworks = [fw1, fw2];

    const extraGroup = new THREE.Group();
    if (isOlympics) {
      // Glowing 5 Olympic Rings floating gracefully
      const ringGeo = new THREE.TorusGeometry(0.16, 0.022, 8, 24);
      disposables.push(ringGeo);
      const specs: Array<[number, number, string]> = [
        [-0.36, 0.72, '#3b9eff'],
        [0, 0.72, '#f0f0f0'],
        [0.36, 0.72, '#e84c45'],
        [-0.18, 0.56, '#f5c842'],
        [0.18, 0.56, '#4cc97a'],
      ];
      for (const [rx, ry, hex] of specs) {
        const m = new THREE.MeshBasicMaterial({ color: hex });
        disposables.push(m);
        const r = new THREE.Mesh(ringGeo, m);
        r.position.set(rx, ry, 0);
        extraGroup.add(r);
      }
    } else {
      // Radiant golden star / celestial celebration ring
      const starGeo = new THREE.OctahedronGeometry(0.2, 0);
      const starMat = new THREE.MeshBasicMaterial({
        color: '#ffe89c',
        transparent: true,
        opacity: 0.92,
      });
      const star = new THREE.Mesh(starGeo, starMat);
      star.position.y = 0.78;
      const haloGeo = new THREE.TorusGeometry(0.65, 0.016, 8, 36);
      haloGeo.rotateX(Math.PI / 2);
      const haloMat = new THREE.MeshBasicMaterial({
        color: '#f5d278',
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 0.35;
      extraGroup.add(star, halo);
      disposables.push(starGeo, starMat, haloGeo, haloMat);
    }
    group.add(extraGroup);

    updateSpecific = (t) => {
      extraGroup.rotation.y = t * 0.65;
      extraGroup.position.y = Math.sin(t * 2.1) * 0.06;

      for (const fw of fireworks) {
        const cycle = (t * 0.48 + fw.phaseOffset) % 1;
        const attr = fw.geo.getAttribute('position') as THREE.BufferAttribute;
        if (cycle < 0.24) {
          const u = cycle / 0.24;
          const y = 0.16 + u * 1.4;
          for (let i = 0; i < fw.dirs.length; i++) {
            attr.setXYZ(i, fw.ox, y, fw.oz);
          }
          fw.mat.opacity = 0.95;
        } else {
          const b = (cycle - 0.24) / 0.76;
          const spread = (1 - Math.pow(1 - b, 2.4)) * 1.18;
          const drop = b * b * 0.56;
          for (let i = 0; i < fw.dirs.length; i++) {
            const [dx, dy, dz] = fw.dirs[i];
            attr.setXYZ(i, fw.ox + dx * spread, 1.56 + dy * spread - drop, fw.oz + dz * spread);
          }
          fw.mat.opacity = Math.max(0, (1 - b) * 0.96);
        }
        attr.needsUpdate = true;
      }
    };
  }

  // =========================================================================
  // 12. PANDEMIC & NATURAL DISASTER: BIO-RADAR SWEEP + SEISMIC RIPPLES + CONTAINMENT DOME
  // =========================================================================
  else if (kind === 'pandemic_disaster') {
    const fanGeo = new THREE.CircleGeometry(1.18, 28, 0, Math.PI * 0.35);
    fanGeo.rotateX(-Math.PI / 2);
    const fanMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const fan = new THREE.Mesh(fanGeo, fanMat);
    fan.position.y = 0.06;

    const domeGeo = new THREE.SphereGeometry(0.76, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const domeMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.36,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.y = 0.05;

    const r2Geo = new THREE.RingGeometry(0.24, 0.34, 36);
    r2Geo.rotateX(-Math.PI / 2);
    const r2Mat = new THREE.MeshBasicMaterial({
      color: '#ffdd88',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const r2 = new THREE.Mesh(r2Geo, r2Mat);
    r2.position.y = 0.07;

    group.add(fan, dome, r2);
    disposables.push(fanGeo, fanMat, domeGeo, domeMat, r2Geo, r2Mat);

    updateSpecific = (t) => {
      fan.rotation.y = -t * 2.1;
      dome.rotation.y = t * 0.45;
      dome.scale.setScalar(0.92 + Math.sin(t * 2.8) * 0.14);

      const u = (t * 0.55 + 0.5) % 1;
      r2.scale.setScalar(0.6 + u * 3.8);
      r2Mat.opacity = (1 - u) * 0.68;
    };
  }

  // =========================================================================
  // 13. DIPLOMACY, TREATIES & SOVEREIGNTY: FLOATING HOLOGRAPHIC MERIDIAN GLOBE & ASTROLABE
  // =========================================================================
  else {
    const globeGeo = new THREE.SphereGeometry(0.46, 14, 10);
    const globeMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      wireframe: true,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const globe = new THREE.Mesh(globeGeo, globeMat);
    globe.position.y = 0.94;

    const ringAGeo = new THREE.TorusGeometry(0.7, 0.016, 8, 40);
    const ringBGeo = new THREE.TorusGeometry(0.88, 0.012, 8, 44);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#f5d278',
      transparent: true,
      opacity: 0.74,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringA = new THREE.Mesh(ringAGeo, ringMat);
    ringA.position.y = 0.94;
    const ringB = new THREE.Mesh(ringBGeo, ringMat);
    ringB.position.y = 0.94;

    const beamGeo = new THREE.CylinderGeometry(0.012, 0.048, 0.88, 8, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 0.46;

    group.add(globe, ringA, ringB, beam);
    disposables.push(globeGeo, globeMat, ringAGeo, ringBGeo, ringMat, beamGeo, beamMat);

    updateSpecific = (t) => {
      globe.rotation.y = t * 0.65;
      globe.position.y = 0.94 + Math.sin(t * 2.0) * 0.05;
      ringA.position.y = globe.position.y;
      ringB.position.y = globe.position.y;
      ringA.rotation.set(Math.PI * 0.35 + Math.sin(t * 0.8) * 0.2, t * 0.9, 0.2);
      ringB.rotation.set(Math.PI * 0.65, -t * 0.65, -0.35);
    };
  }

  return {
    kind,
    group,
    update: (elapsedSec: number) => {
      const ripple = (elapsedSec * 0.55) % 1;
      const ease = 1 - Math.pow(1 - ripple, 2.2);
      baseWave.scale.setScalar(0.75 + ease * 3.2);
      baseWaveMat.opacity = (1 - ripple) * 0.58;
      updateSpecific(elapsedSec);
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
