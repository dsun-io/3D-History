import * as THREE from 'three';

export interface SandTableTextures {
  oceanMap: THREE.CanvasTexture;
  oceanBump: THREE.CanvasTexture;
  walnutMap: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  landBump: THREE.CanvasTexture;
  floorMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates deterministic pseudo-random noise for procedural textures (zero external assets).
 */
function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Creates all procedural PBR CanvasTextures for the 3D museum sand-table.
 */
export function createSandTableTextures(maxAnisotropy: number): SandTableTextures {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Ocean Bathymetry Albedo + Cartographic Graticule
  const oceanCanvas = document.createElement('canvas');
  oceanCanvas.width = 2048;
  oceanCanvas.height = 1024;
  const octx = oceanCanvas.getContext('2d')!;

  const oceanGrad = octx.createRadialGradient(1024, 480, 120, 1024, 512, 1180);
  oceanGrad.addColorStop(0, '#18324b');
  oceanGrad.addColorStop(0.55, '#12263a');
  oceanGrad.addColorStop(1, '#0b1826');
  octx.fillStyle = oceanGrad;
  octx.fillRect(0, 0, 2048, 1024);

  // Subtle bathymetric depth contour bands
  octx.strokeStyle = 'rgba(116, 175, 219, 0.065)';
  octx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    octx.beginPath();
    const yBase = 80 + i * 38;
    for (let x = 0; x <= 2048; x += 32) {
      const wave =
        Math.sin(x * 0.006 + i * 0.8) * 18 + Math.cos(x * 0.015 - i * 0.4) * 9;
      if (x === 0) octx.moveTo(x, yBase + wave);
      else octx.lineTo(x, yBase + wave);
    }
    octx.stroke();
  }

  // Cartographic meridian & parallel graticules (every 15 degrees)
  octx.strokeStyle = 'rgba(212, 168, 83, 0.14)';
  octx.lineWidth = 1;
  for (let i = 1; i < 24; i++) {
    const x = (i / 24) * 2048;
    octx.beginPath();
    octx.moveTo(x, 0);
    octx.lineTo(x, 1024);
    octx.stroke();
  }
  for (let j = 1; j < 12; j++) {
    const y = (j / 12) * 1024;
    octx.beginPath();
    octx.moveTo(0, y);
    octx.lineTo(2048, y);
    octx.stroke();
  }

  // Equator & Tropics prominent hairline brass rules
  octx.strokeStyle = 'rgba(229, 190, 109, 0.34)';
  octx.lineWidth = 1.8;
  octx.beginPath();
  octx.moveTo(0, 512);
  octx.lineTo(2048, 512);
  octx.stroke();

  octx.setLineDash([8, 8]);
  octx.strokeStyle = 'rgba(229, 190, 109, 0.22)';
  octx.lineWidth = 1.2;
  for (const lat of [23.4, -23.4, 66.5, -66.5]) {
    const y = ((90 - lat) / 180) * 1024;
    octx.beginPath();
    octx.moveTo(0, y);
    octx.lineTo(2048, y);
    octx.stroke();
  }
  octx.setLineDash([]);

  // Vintage rhumb lines radiating subtly from Indian & Atlantic ocean centers
  const rhumbCenters = [
    [1340, 620],
    [650, 560],
  ];
  octx.strokeStyle = 'rgba(212, 168, 83, 0.08)';
  octx.lineWidth = 1;
  for (const [cx, cy] of rhumbCenters) {
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      octx.beginPath();
      octx.moveTo(cx, cy);
      octx.lineTo(cx + Math.cos(ang) * 420, cy + Math.sin(ang) * 420);
      octx.stroke();
    }
    octx.beginPath();
    octx.arc(cx, cy, 42, 0, Math.PI * 2);
    octx.stroke();
  }

  const oceanMap = new THREE.CanvasTexture(oceanCanvas);
  oceanMap.colorSpace = THREE.SRGBColorSpace;
  oceanMap.anisotropy = aniso;

  // 2. Ocean Subtle Wave/Paper Bump Map (Linear)
  const oceanBumpCanvas = document.createElement('canvas');
  oceanBumpCanvas.width = 512;
  oceanBumpCanvas.height = 256;
  const obctx = oceanBumpCanvas.getContext('2d')!;
  obctx.fillStyle = '#808080';
  obctx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 512; x += 4) {
      const v =
        128 +
        Math.sin(x * 0.09 + y * 0.05) * 14 +
        (hash2d(x, y) - 0.5) * 16;
      const c = Math.max(0, Math.min(255, Math.floor(v)));
      obctx.fillStyle = `rgb(${c},${c},${c})`;
      obctx.fillRect(x, y, 4, 2);
    }
  }
  const oceanBump = new THREE.CanvasTexture(oceanBumpCanvas);
  oceanBump.wrapS = THREE.RepeatWrapping;
  oceanBump.wrapT = THREE.RepeatWrapping;
  oceanBump.repeat.set(6, 3);

  // 3. Dark Walnut Wood Grain Albedo & Bump (for Sand-Table Cabinet Frame)
  const walnutCanvas = document.createElement('canvas');
  walnutCanvas.width = 512;
  walnutCanvas.height = 512;
  const wctx = walnutCanvas.getContext('2d')!;
  wctx.fillStyle = '#281d16';
  wctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const band =
      Math.sin(y * 0.07) * 10 +
      Math.sin(y * 0.23 + 1.4) * 5 +
      (hash2d(13, y) - 0.5) * 8;
    const r = Math.max(22, Math.min(68, Math.floor(42 + band * 0.8)));
    const g = Math.max(15, Math.min(50, Math.floor(30 + band * 0.55)));
    const b = Math.max(10, Math.min(38, Math.floor(22 + band * 0.4)));
    wctx.fillStyle = `rgb(${r},${g},${b})`;
    wctx.fillRect(0, y, 512, 1);
  }
  const walnutMap = new THREE.CanvasTexture(walnutCanvas);
  walnutMap.colorSpace = THREE.SRGBColorSpace;
  walnutMap.wrapS = THREE.RepeatWrapping;
  walnutMap.wrapT = THREE.RepeatWrapping;
  walnutMap.repeat.set(3, 1);
  walnutMap.anisotropy = aniso;

  const walnutBumpCanvas = document.createElement('canvas');
  walnutBumpCanvas.width = 512;
  walnutBumpCanvas.height = 512;
  const wbctx = walnutBumpCanvas.getContext('2d')!;
  for (let y = 0; y < 512; y++) {
    const v = Math.floor(128 + Math.sin(y * 0.14) * 28 + (hash2d(7, y) - 0.5) * 20);
    wbctx.fillStyle = `rgb(${v},${v},${v})`;
    wbctx.fillRect(0, y, 512, 1);
  }
  const walnutBump = new THREE.CanvasTexture(walnutBumpCanvas);
  walnutBump.wrapS = THREE.RepeatWrapping;
  walnutBump.wrapT = THREE.RepeatWrapping;
  walnutBump.repeat.set(3, 1);

  // 4. Sculpted Plaster / Topographic Relief Grain Bump Map for Countries
  const landBumpCanvas = document.createElement('canvas');
  landBumpCanvas.width = 256;
  landBumpCanvas.height = 256;
  const lbctx = landBumpCanvas.getContext('2d')!;
  lbctx.fillStyle = '#808080';
  lbctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const grain = 128 + (hash2d(x * 0.7, y * 0.7) - 0.5) * 34;
      const ridge = Math.sin(x * 0.12 + Math.cos(y * 0.08) * 2) * 14;
      const v = Math.max(40, Math.min(220, Math.floor(grain + ridge)));
      lbctx.fillStyle = `rgb(${v},${v},${v})`;
      lbctx.fillRect(x, y, 2, 2);
    }
  }
  const landBump = new THREE.CanvasTexture(landBumpCanvas);
  landBump.wrapS = THREE.RepeatWrapping;
  landBump.wrapT = THREE.RepeatWrapping;
  landBump.repeat.set(0.35, 0.35);

  // 5. Gallery Hall Slate Floor Map (grounds the sand-table in a real museum room)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fctx = floorCanvas.getContext('2d')!;
  const floorGrad = fctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  floorGrad.addColorStop(0, '#181e28');
  floorGrad.addColorStop(0.65, '#11161e');
  floorGrad.addColorStop(1, '#0c1016');
  fctx.fillStyle = floorGrad;
  fctx.fillRect(0, 0, 512, 512);
  fctx.strokeStyle = 'rgba(212, 168, 83, 0.045)';
  fctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 64) {
    fctx.beginPath();
    fctx.moveTo(i, 0);
    fctx.lineTo(i, 512);
    fctx.stroke();
    fctx.beginPath();
    fctx.moveTo(0, i);
    fctx.lineTo(512, i);
    fctx.stroke();
  }
  const floorMap = new THREE.CanvasTexture(floorCanvas);
  floorMap.colorSpace = THREE.SRGBColorSpace;
  floorMap.anisotropy = aniso;

  return {
    oceanMap,
    oceanBump,
    walnutMap,
    walnutBump,
    landBump,
    floorMap,
    dispose: () => {
      oceanMap.dispose();
      oceanBump.dispose();
      walnutMap.dispose();
      walnutBump.dispose();
      landBump.dispose();
      floorMap.dispose();
    },
  };
}
