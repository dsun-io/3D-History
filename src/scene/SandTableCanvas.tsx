import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraPresetId,
  HistoricalArc,
  HistoricalEra,
  HistoricalEvent,
} from '../data/historyData';
import {
  getCameraPreset,
  getCountryVisualState,
  getDomainMeta,
} from '../utils/geopolitics';
import {
  LAND_BASE_Y,
  MAP_DEPTH,
  MAP_WIDTH,
  OCEAN_Y,
  buildArcPoints,
  computeTerrainRelief,
  latLonToSandTable,
} from '../utils/projection';
import { createSandTableTextures } from './textures';
import { CountryMeshEntry, buildWorldLandmasses } from './worldGeometry';
import {
  createMapWaypointPin,
  createMiniatureMaterials,
  createSandTableCabinet,
} from './miniatures';
import {
  AnimatedEventScene,
  createBespokeEventAnimation,
} from './eventAnimations';

export interface HoverInfo {
  title: string;
  subtitle: string;
  x: number;
  y: number;
  kind: 'event' | 'country';
}

export interface SandTableCanvasProps {
  year: number;
  era: HistoricalEra;
  eraEvents: HistoricalEvent[];
  floatingLabelEvents: HistoricalEvent[];
  selectedEvent: HistoricalEvent | null;
  cameraPreset: CameraPresetId;
  cameraRequestNonce: number;
  focusTargetCoords: [number, number] | null;
  burstNonce: number;
  showBlocs: boolean;
  showArcs: boolean;
  showChinaLinks: boolean;
  showLabels: boolean;
  isPlaying: boolean;
  cinematicFollow: boolean;
  onSelectEvent: (event: HistoricalEvent) => void;
  onHoverChange: (hover: HoverInfo | null) => void;
  onUserCameraControl: () => void;
}

interface ActiveArcPulse {
  curve: THREE.CatmullRomCurve3;
  orb: THREE.Mesh;
  speed: number;
  phase: number;
}

interface ActiveSceneState {
  diorama: AnimatedEventScene;
  elapsed: number;
}

const COUNTRY_NAME_ZH: Record<string, string> = {
  '156': '中国',
  '158': '中国台湾',
  '840': '美国',
  '643': '俄罗斯 / 苏联核心',
  '276': '德国',
  '250': '法国',
  '826': '英国',
  '392': '日本',
  '356': '印度',
  '380': '意大利',
  '792': '土耳其 / 奥斯曼',
  '616': '波兰',
  '804': '乌克兰',
  '040': '奥地利',
  '348': '匈牙利',
  '408': '朝鲜',
  '410': '韩国',
  '704': '越南',
  '360': '印度尼西亚',
  '036': '澳大利亚',
  '124': '加拿大',
  '076': '巴西',
  '032': '阿根廷',
  '710': '南非',
  '818': '埃及',
  '682': '沙特阿拉伯',
  '364': '伊朗',
  '368': '伊拉克',
  '376': '以色列',
  '724': '西班牙',
  '752': '瑞典',
  '246': '芬兰',
  '578': '挪威',
  '398': '哈萨克斯坦',
  '484': '墨西哥',
  '192': '古巴',
  '586': '巴基斯坦',
  '458': '马来西亚',
  '764': '泰国',
};

// Scratch reusable vectors outside render loop (zero per-frame allocations)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _pulsePos = new THREE.Vector3();
const _panForward = new THREE.Vector3();
const _panRight = new THREE.Vector3();
const _projVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getEventElevation(evt: HistoricalEvent): number {
  const relief = computeTerrainRelief(evt.coords[0], evt.coords[1]);
  if (evt.miniature === 'naval') return OCEAN_Y + 0.04;
  return LAND_BASE_Y + relief + (evt.miniature === 'china_spire' ? 0.24 : 0.08);
}

export default function SandTableCanvas(props: SandTableCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [webglError, setWebglError] = useState<string | null>(null);

  const propsRef = useRef(props);
  propsRef.current = props;

  // Imperative bridge so React prop updates push into the single mounted WebGL scene
  const sceneApiRef = useRef<{
    syncEraAndLayers: () => void;
    triggerBurstForEvent: (evt: HistoricalEvent) => void;
    flyToPreset: (presetId: CameraPresetId) => void;
    flyToLatLon: (lat: number, lon: number, closeUp: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('当前浏览器环境暂不支持 WebGL 3D 沙盘渲染。');
      return;
    }

    let viewportW = container.clientWidth || window.innerWidth;
    let viewportH = container.clientHeight || window.innerHeight;

    renderer.setSize(viewportW, viewportH);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0d1117');
    scene.fog = new THREE.FogExp2('#0d1117', 0.0105);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, viewportW / viewportH, 0.2, 160);
    const initialPreset = getCameraPreset(propsRef.current.cameraPreset);
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 6.2;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = 0.12;
    controls.panSpeed = 0.85;
    controls.rotateSpeed = 0.72;
    controls.update();

    // Balanced 3-point museum gallery lighting
    const hemiLight = new THREE.HemisphereLight('#7fa4cc', '#181e28', 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff0d4', 1.85);
    keyLight.position.set(16, 28, 18);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 6;
      keyLight.shadow.camera.far = 70;
      keyLight.shadow.camera.left = -24;
      keyLight.shadow.camera.right = 24;
      keyLight.shadow.camera.top = 16;
      keyLight.shadow.camera.bottom = -16;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#d4a853', 0.62);
    rimLight.position.set(-22, 14, -18);
    scene.add(rimLight);

    // Procedural Textures & Shared Materials
    const textures = createSandTableTextures(renderer.capabilities.getMaxAnisotropy());
    const miniatureMats = createMiniatureMaterials();

    // Gallery Hall Floor & Grounding Contact Shadow
    const floorGeo = new THREE.PlaneGeometry(130, 130);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.floorMap,
      roughness: 0.88,
      metalness: 0.08,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -2.35;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const shadowPlaneGeo = new THREE.PlaneGeometry(MAP_WIDTH + 6.5, MAP_DEPTH + 6.5);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      color: '#04060a',
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    contactShadow.position.y = -2.32;
    scene.add(contactShadow);

    // Walnut & Brushed-Brass Sand-Table Cabinet
    const cabinet = createSandTableCabinet(
      textures.walnutMap,
      textures.walnutBump,
      miniatureMats,
    );
    scene.add(cabinet.group);

    // Deep Ocean Bathymetry Basin
    const oceanGeo = new THREE.PlaneGeometry(MAP_WIDTH, MAP_DEPTH, 1, 1);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: textures.oceanMap,
      bumpMap: textures.oceanBump,
      bumpScale: 0.022,
      roughness: 0.44,
      metalness: 0.16,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = OCEAN_Y;
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // Natural Earth 3D Extruded Countries & Engraved Borders
    const world = buildWorldLandmasses(textures.landBump, !isSoftwareGl);
    scene.add(world.group);

    // Dynamic Layer Groups
    const dynamicMarkersGroup = new THREE.Group();
    dynamicMarkersGroup.name = 'EventMiniatures';
    scene.add(dynamicMarkersGroup);

    const dynamicArcsGroup = new THREE.Group();
    dynamicArcsGroup.name = 'HistoricalArcs';
    scene.add(dynamicArcsGroup);

    const dynamicBurstGroup = new THREE.Group();
    dynamicBurstGroup.name = 'EventBurstVfx';
    scene.add(dynamicBurstGroup);

    // Christmas 2026 Winter Starlight Particles (soft circular radial glow texture)
    const starCanvas = document.createElement('canvas');
    starCanvas.width = 64;
    starCanvas.height = 64;
    const sctx = starCanvas.getContext('2d')!;
    const sGrad = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    sGrad.addColorStop(0, 'rgba(255, 250, 232, 1)');
    sGrad.addColorStop(0.35, 'rgba(245, 224, 170, 0.72)');
    sGrad.addColorStop(1, 'rgba(245, 224, 170, 0)');
    sctx.fillStyle = sGrad;
    sctx.fillRect(0, 0, 64, 64);
    const starTexture = new THREE.CanvasTexture(starCanvas);
    starTexture.colorSpace = THREE.SRGBColorSpace;

    const snowCount = 240;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * (MAP_WIDTH - 1.5);
      snowPositions[i * 3 + 1] = 0.8 + Math.random() * 6.5;
      snowPositions[i * 3 + 2] = -Math.random() * (MAP_DEPTH * 0.48);
      snowSpeeds[i] = 0.35 + Math.random() * 0.45;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      color: '#fff4d6',
      map: starTexture,
      size: 0.34,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    snowPoints.visible = false;
    scene.add(snowPoints);

    // Track dynamic disposables, hit proxies, pulses, and active 3D burst VFX
    let markerDisposables: Array<{ dispose: () => void }> = [];
    let arcDisposables: Array<{ dispose: () => void }> = [];
    let eventHitProxies: THREE.Object3D[] = [];
    let activePulses: ActiveArcPulse[] = [];
    let activeScene: ActiveSceneState | null = null;
    const pulseSphereGeo = new THREE.SphereGeometry(0.11, 10, 10);

    // Smooth camera transition state
    let cameraFlying = false;
    _camGoalPos.copy(camera.position);
    _camGoalTarget.copy(controls.target);

    const onControlStart = () => {
      cameraFlying = false;
      propsRef.current.onUserCameraControl();
    };
    controls.addEventListener('start', onControlStart);

    // Keyboard pan support (WASD / Arrow keys)
    const pressedKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code,
        )
      ) {
        pressedKeys.add(e.code);
        cameraFlying = false;
        propsRef.current.onUserCameraControl();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function clearGroup(
      grp: THREE.Group,
      disposablesList: Array<{ dispose: () => void }>,
    ) {
      while (grp.children.length > 0) {
        grp.remove(grp.children[0]);
      }
      for (const d of disposablesList) {
        d.dispose();
      }
      disposablesList.length = 0;
    }

    function clearActiveBurst() {
      if (activeScene) {
        dynamicBurstGroup.remove(activeScene.diorama.group);
        activeScene.diorama.dispose();
        activeScene = null;
      }
    }

    function triggerBurstForEvent(evt: HistoricalEvent) {
      clearActiveBurst();
      const domainMeta = getDomainMeta(evt.domain);
      const accentHex =
        evt.miniature === 'china_spire' ? '#f4cf6a' : domainMeta.color;
      const diorama = createBespokeEventAnimation(evt, accentHex, miniatureMats);
      const elev = getEventElevation(evt);
      const pos = latLonToSandTable(evt.coords[0], evt.coords[1], elev);
      diorama.group.position.set(pos.x, pos.y, pos.z);
      // Start atomic bomb right before ground impact so user sees falling bomb -> flash -> towering 3D mushroom cloud immediately
      const startTime = diorama.kind === 'atomic_bomb' ? 1.05 : 0.45;
      diorama.update(startTime);
      dynamicBurstGroup.add(diorama.group);
      activeScene = {
        diorama,
        elapsed: startTime,
      };
    }

    function addArcToScene(arc: HistoricalArc, emphasized: boolean) {
      const pts = buildArcPoints(
        arc.from[0],
        arc.from[1],
        arc.to[0],
        arc.to[1],
        28,
        LAND_BASE_Y + 0.34,
      ).map((p) => new THREE.Vector3(p.x, p.y, p.z));

      const curve = new THREE.CatmullRomCurve3(pts);
      const radius = emphasized ? 0.068 : 0.044;
      const tubeGeo = new THREE.TubeGeometry(curve, 32, radius, 6, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: arc.color,
        emissive: arc.color,
        emissiveIntensity: emphasized ? 0.58 : 0.3,
        roughness: 0.35,
        metalness: 0.25,
        transparent: true,
        opacity: emphasized ? 0.94 : 0.72,
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      dynamicArcsGroup.add(tubeMesh);
      arcDisposables.push(tubeGeo, tubeMat);

      const orbMat = new THREE.MeshBasicMaterial({
        color: '#fff4d4',
      });
      const orb = new THREE.Mesh(pulseSphereGeo, orbMat);
      orb.position.copy(pts[0]);
      dynamicArcsGroup.add(orb);
      arcDisposables.push(orbMat);

      activePulses.push({
        curve,
        orb,
        speed: arc.kind === 'china_link' ? 0.28 : 0.22,
        phase: Math.random(),
      });
    }

    function syncEraAndLayers() {
      const {
        era,
        eraEvents,
        selectedEvent,
        showBlocs,
        showArcs,
        showChinaLinks,
        year,
      } = propsRef.current;

      // 1. Update country bloc color & relief elevation
      for (const c of world.countries) {
        const visual = getCountryVisualState(
          c.isoId,
          era.id,
          showBlocs,
          showChinaLinks,
        );
        c.targetColor.set(visual.colorHex);
        c.targetScaleY = c.baseReliefHeight + visual.elevationBoost;
        c.mesh.userData.blocName = visual.blocName;
      }

      // 2. Rebuild event miniatures for the active era (filtered by active domains)
      clearGroup(dynamicMarkersGroup, markerDisposables);
      eventHitProxies = [];

      const eventsToRender = [...eraEvents];
      if (selectedEvent && !eventsToRender.some((e) => e.id === selectedEvent.id)) {
        eventsToRender.push(selectedEvent);
      }

      for (const evt of eventsToRender) {
        const isSelected = selectedEvent?.id === evt.id;
        const domainMeta = getDomainMeta(evt.domain);
        const accentHex =
          evt.miniature === 'china_spire' ? '#f0c45c' : domainMeta.color;
        const pin = createMapWaypointPin(accentHex, isSelected, miniatureMats);
        const elev = getEventElevation(evt);
        const pos = latLonToSandTable(evt.coords[0], evt.coords[1], elev);
        pin.group.position.set(pos.x, pos.y, pos.z);
        pin.hitProxy.userData = { kind: 'event', event: evt };
        dynamicMarkersGroup.add(pin.group);
        eventHitProxies.push(pin.hitProxy);
        markerDisposables.push({ dispose: pin.dispose });
      }

      // 3. Subtle brass focal aura ring at China's era focal city
      if (showChinaLinks) {
        const focalPos = latLonToSandTable(
          era.chinaFocalCoords[0],
          era.chinaFocalCoords[1],
          LAND_BASE_Y +
            computeTerrainRelief(era.chinaFocalCoords[0], era.chinaFocalCoords[1]) +
            0.29,
        );
        const haloGeo = new THREE.RingGeometry(0.42, 0.56, 32);
        haloGeo.rotateX(-Math.PI / 2);
        const haloMat = new THREE.MeshBasicMaterial({
          color: '#f0c45c',
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.position.set(focalPos.x, focalPos.y, focalPos.z);
        dynamicMarkersGroup.add(halo);
        markerDisposables.push(haloGeo, haloMat);
      }

      // 4. Rebuild 3D parabolic campaign & China-World Nexus arcs
      clearGroup(dynamicArcsGroup, arcDisposables);
      activePulses = [];

      if (showArcs) {
        for (const arc of era.ambientArcs) {
          if (arc.kind === 'china_link' && !showChinaLinks) continue;
          addArcToScene(arc, false);
        }
        for (const evt of eventsToRender) {
          if (evt.arcs) {
            for (const arc of evt.arcs) {
              addArcToScene(arc, selectedEvent?.id === evt.id);
            }
          }
        }
      }

      if (showChinaLinks) {
        const nexusTargets = selectedEvent ? [selectedEvent] : eventsToRender.slice(0, 2);
        for (const evt of nexusTargets) {
          if (!evt.chinaAnchorCoords) continue;
          const dist = Math.hypot(
            evt.coords[0] - evt.chinaAnchorCoords[0],
            evt.coords[1] - evt.chinaAnchorCoords[1],
          );
          if (dist < 4) continue;
          addArcToScene(
            {
              id: `nexus-${evt.id}`,
              label: `${evt.title} ↔ ${evt.chinaAnchorName ?? '中国'}`,
              from: evt.chinaAnchorCoords,
              to: evt.coords,
              kind: 'china_link',
              color: '#f2c864',
            },
            selectedEvent?.id === evt.id,
          );
        }
      }

      // 5. Christmas 2026 winter starlight particles
      const isChristmas2026 = year >= 2026.2;
      snowPoints.visible = isChristmas2026;
      snowMat.opacity = isChristmas2026 ? 0.76 : 0.0;
    }

    function flyToPreset(presetId: CameraPresetId) {
      const preset = getCameraPreset(presetId);
      _camGoalPos.set(...preset.position);
      _camGoalTarget.set(...preset.target);
      cameraFlying = true;
    }

    function flyToLatLon(lat: number, lon: number, closeUp: boolean) {
      const targetPt = latLonToSandTable(lat, lon, 0.35);
      _camGoalTarget.set(targetPt.x, 0.35, targetPt.z);
      const yHeight = closeUp ? 8.8 : 11.2;
      const zOffset = closeUp ? 8.6 : 11.2;
      const xOffset = closeUp ? 1.8 : 1.2;
      _camGoalPos.set(
        THREE.MathUtils.clamp(targetPt.x + xOffset, -19.5, 19.5),
        yHeight,
        THREE.MathUtils.clamp(targetPt.z + zOffset, -3.5, 21.5),
      );
      cameraFlying = true;
    }

    sceneApiRef.current = {
      syncEraAndLayers,
      triggerBurstForEvent,
      flyToPreset,
      flyToLatLon,
    };

    // Initial sync (snap country colors immediately on first paint)
    syncEraAndLayers();
    for (const c of world.countries) {
      c.currentColor.copy(c.targetColor);
      c.material.color.copy(c.targetColor);
      c.currentScaleY = c.targetScaleY;
      c.mesh.scale.y = c.targetScaleY;
    }
    if (propsRef.current.selectedEvent) {
      triggerBurstForEvent(propsRef.current.selectedEvent);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for Hover Tooltip & Click Selection
    const raycaster = new THREE.Raycaster();
    let lastHoverCheck = 0;
    let lastHoverKey = '';
    let pointerDownPos = { x: 0, y: 0 };

    const updateMouseNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dragDist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y,
      );
      if (dragDist > 6) return;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(eventHitProxies, false);
      if (hits.length > 0) {
        const evt = hits[0].object.userData.event as HistoricalEvent | undefined;
        if (evt) {
          propsRef.current.onSelectEvent(evt);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 65) return;
      lastHoverCheck = now;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);

      const markerHits = raycaster.intersectObjects(eventHitProxies, false);
      if (markerHits.length > 0) {
        const evt = markerHits[0].object.userData.event as HistoricalEvent;
        renderer.domElement.style.cursor = 'pointer';
        const key = `evt:${evt.id}:${Math.round(e.clientX / 12)}:${Math.round(e.clientY / 12)}`;
        if (key !== lastHoverKey) {
          lastHoverKey = key;
          propsRef.current.onHoverChange({
            title: evt.title,
            subtitle: `${evt.dateLabel} · ${evt.theater}`,
            x: e.clientX,
            y: e.clientY,
            kind: 'event',
          });
        }
        return;
      }

      const countryHits = raycaster.intersectObjects(world.countryPickables, false);
      if (countryHits.length > 0) {
        const ud = countryHits[0].object.userData;
        renderer.domElement.style.cursor = 'grab';
        const zhName = COUNTRY_NAME_ZH[ud.isoId] ?? ud.nameEn;
        const key = `cty:${ud.isoId}:${Math.round(e.clientX / 18)}:${Math.round(e.clientY / 18)}`;
        if (key !== lastHoverKey) {
          lastHoverKey = key;
          propsRef.current.onHoverChange({
            title: zhName,
            subtitle: ud.blocName ?? '',
            x: e.clientX,
            y: e.clientY,
            kind: 'country',
          });
        }
        return;
      }

      renderer.domElement.style.cursor = 'grab';
      if (lastHoverKey !== '') {
        lastHoverKey = '';
        propsRef.current.onHoverChange(null);
      }
    };

    const onPointerLeave = () => {
      lastHoverKey = '';
      propsRef.current.onHoverChange(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D 渲染上下文已暂停，正在等待恢复…');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      viewportW = container.clientWidth || window.innerWidth;
      viewportH = container.clientHeight || window.innerHeight;
      camera.aspect = viewportW / viewportH;
      camera.updateProjectionMatrix();
      renderer.setSize(viewportW, viewportH);
    };
    window.addEventListener('resize', onResize);

    // Project 3D world positions directly to floating Chinese HTML labels (zero React setState in loop!)
    function updateFloatingLabels() {
      const { floatingLabelEvents, selectedEvent, showLabels } = propsRef.current;
      if (!showLabels) {
        for (const el of labelRefs.current.values()) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        }
        return;
      }

      // Safe viewport zone to keep labels clear of top masthead and bottom subtitle/dock
      const topSafe = viewportW < 640 ? 112 : 126;
      const bottomSafe = viewportH - (viewportW < 640 ? 250 : 285);
      const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

      // Main focused event always projects first so it wins overlap checks
      for (let i = 0; i < floatingLabelEvents.length; i++) {
        const evt = floatingLabelEvents[i];
        const el = labelRefs.current.get(evt.id);
        if (!el) continue;

        const isMain = selectedEvent?.id === evt.id;
        const elev = getEventElevation(evt) + (isMain ? 1.56 : 0.34);
        const worldPt = latLonToSandTable(evt.coords[0], evt.coords[1], elev);
        _projVec.set(worldPt.x, worldPt.y, worldPt.z).project(camera);

        // Behind camera or outside NDC frustum
        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = (_projVec.x * 0.5 + 0.5) * viewportW;
        const sy = (-_projVec.y * 0.5 + 0.5) * viewportH;

        const boxW = isMain ? 220 : 128;
        const boxH = isMain ? 56 : 30;
        const halfW = boxW * 0.5;

        // Keep labels inside visible map area
        const marginX = isMain ? 118 : 74;
        if (
          sx < marginX ||
          sx > viewportW - marginX ||
          sy < topSafe ||
          sy > bottomSafe
        ) {
          // For main label, softly clamp within safe frame if it's near the edge while visible in frustum
          if (isMain && _projVec.x > -1.05 && _projVec.x < 1.05 && _projVec.y > -1.05 && _projVec.y < 1.05) {
            const clampedX = THREE.MathUtils.clamp(sx, marginX, viewportW - marginX);
            const clampedY = THREE.MathUtils.clamp(sy, topSafe, bottomSafe);
            el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
            placedBoxes.push({
              x1: clampedX - halfW - 6,
              y1: clampedY - boxH - 6,
              x2: clampedX + halfW + 6,
              y2: clampedY + 6,
            });
          } else {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          }
          continue;
        }

        const box = {
          x1: sx - halfW - 8,
          y1: sy - boxH - 8,
          x2: sx + halfW + 8,
          y2: sy + 8,
        };

        const overlaps =
          !isMain &&
          placedBoxes.some(
            (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2),
          );

        if (overlaps) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        placedBoxes.push(box);
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }
    }

    // Animation Loop with Mandatory Software-WebGL afterDraw() Pacing
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function updateCountries(dt: number) {
      const colorAlpha = 1 - Math.exp(-5.5 * dt);
      const scaleAlpha = 1 - Math.exp(-6.0 * dt);
      for (let i = 0; i < world.countries.length; i++) {
        const c: CountryMeshEntry = world.countries[i];
        c.currentColor.lerp(c.targetColor, colorAlpha);
        c.material.color.copy(c.currentColor);
        if (Math.abs(c.currentScaleY - c.targetScaleY) > 0.001) {
          c.currentScaleY = THREE.MathUtils.lerp(
            c.currentScaleY,
            c.targetScaleY,
            scaleAlpha,
          );
          c.mesh.scale.y = c.currentScaleY;
        }
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.max(0, (now - lastTime) / 1000);
      const dt = Math.min(0.1, rawDt);
      const sceneDt = Math.min(0.45, rawDt);
      lastTime = now;

      updateCountries(dt);

      // Keyboard pan
      if (pressedKeys.size > 0) {
        const panSpeed = 9.0 * dt;
        camera.getWorldDirection(_panForward);
        _panForward.y = 0;
        _panForward.normalize();
        _panRight.crossVectors(_panForward, camera.up).normalize();

        let dx = 0;
        let dz = 0;
        if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) {
          dx += _panForward.x * panSpeed;
          dz += _panForward.z * panSpeed;
        }
        if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) {
          dx -= _panForward.x * panSpeed;
          dz -= _panForward.z * panSpeed;
        }
        if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) {
          dx += _panRight.x * panSpeed;
          dz += _panRight.z * panSpeed;
        }
        if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) {
          dx -= _panRight.x * panSpeed;
          dz -= _panRight.z * panSpeed;
        }
        controls.target.x = THREE.MathUtils.clamp(controls.target.x + dx, -17, 17);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z + dz, -9, 9);
        camera.position.x = THREE.MathUtils.clamp(camera.position.x + dx, -26, 26);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z + dz, -16, 26);
      }

      // Smooth scripted camera cruise
      if (cameraFlying) {
        const k = isSoftwareGl ? 9.5 : 4.8;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, k, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, k, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, k, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, k, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, k, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, k, dt);

        if (
          camera.position.distanceTo(_camGoalPos) < 0.08 &&
          controls.target.distanceTo(_camGoalTarget) < 0.06
        ) {
          camera.position.copy(_camGoalPos);
          controls.target.copy(_camGoalTarget);
          cameraFlying = false;
        }
      } else if (
        !isSoftwareGl &&
        propsRef.current.isPlaying &&
        propsRef.current.cinematicFollow
      ) {
        // Gentle documentary orbital drift around the focused miniature during dwell
        const offsetX = camera.position.x - controls.target.x;
        const offsetZ = camera.position.z - controls.target.z;
        const angle = dt * 0.09;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        camera.position.x = controls.target.x + offsetX * cosA - offsetZ * sinA;
        camera.position.z = controls.target.z + offsetX * sinA + offsetZ * cosA;
      }

      // Continuously animate the vivid 3D event action scene (aircraft, rockets, satellites, fireworks, radar)
      if (activeScene) {
        activeScene.elapsed += sceneDt;
        activeScene.diorama.update(activeScene.elapsed);
      }

      // Advance arc pulse orbs
      for (let i = 0; i < activePulses.length; i++) {
        const p = activePulses[i];
        p.phase = (p.phase + dt * p.speed) % 1;
        p.curve.getPointAt(p.phase, _pulsePos);
        p.orb.position.copy(_pulsePos);
      }

      // Gentle 2026 Christmas winter starlight drift
      if (snowPoints.visible) {
        const posAttr = snowGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < snowCount; i++) {
          let y = posAttr.getY(i) - snowSpeeds[i] * dt;
          if (y < 0.6) y = 7.0;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
      }

      controls.update();
      camera.updateMatrixWorld();
      renderer.render(scene, camera);

      // Update 3D-projected floating Chinese labels directly via DOM transforms
      updateFloatingLabels();

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      sceneApiRef.current = null;

      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      clearActiveBurst();
      clearGroup(dynamicMarkersGroup, markerDisposables);
      clearGroup(dynamicArcsGroup, arcDisposables);
      pulseSphereGeo.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      starTexture.dispose();
      world.dispose();
      cabinet.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      oceanGeo.dispose();
      oceanMat.dispose();
      miniatureMats.dispose();
      textures.dispose();
      envTarget.dispose();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Push era/layer/selection/filter updates without remounting WebGL
  useEffect(() => {
    sceneApiRef.current?.syncEraAndLayers();
  }, [
    props.era.id,
    props.eraEvents,
    props.selectedEvent?.id,
    props.showBlocs,
    props.showArcs,
    props.showChinaLinks,
    props.year >= 2026.2,
  ]);

  // Trigger 3D Event Burst VFX when selected event or burstNonce updates
  useEffect(() => {
    if (!props.selectedEvent) return;
    sceneApiRef.current?.triggerBurstForEvent(props.selectedEvent);
  }, [props.selectedEvent?.id, props.burstNonce]);

  // Camera preset flight
  useEffect(() => {
    if (props.cameraRequestNonce === 0) return;
    sceneApiRef.current?.flyToPreset(props.cameraPreset);
  }, [props.cameraPreset, props.cameraRequestNonce]);

  // Fly to focused event coordinates when user selects or during cinematic documentary playback
  useEffect(() => {
    if (!props.focusTargetCoords) return;
    sceneApiRef.current?.flyToLatLon(
      props.focusTargetCoords[0],
      props.focusTargetCoords[1],
      props.cinematicFollow || props.isPlaying,
    );
  }, [props.focusTargetCoords, props.burstNonce]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0d1117]">
      <div
        ref={mountRef}
        data-testid="sandtable-webgl-mount"
        className="w-full h-full"
        aria-label="1914至2026年全球历史地缘3D沙盘视口"
      />

      {/* Live 3D-Projected Floating Chinese Labels Layer (Zero 60Hz setState; GPU-composited transforms) */}
      <div
        className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
        aria-label="沙盘实时3D中文字标"
        data-testid="floating-3d-labels"
      >
        {props.floatingLabelEvents.map((evt) => {
          const isMain = props.selectedEvent?.id === evt.id;
          const domainMeta = getDomainMeta(evt.domain);
          const yr = Math.floor(evt.year);
          return (
            <button
              key={evt.id}
              type="button"
              ref={(node) => {
                if (node) {
                  labelRefs.current.set(evt.id, node);
                } else {
                  labelRefs.current.delete(evt.id);
                }
              }}
              onClick={() => props.onSelectEvent(evt)}
              data-testid={isMain ? 'floating-label-main' : 'floating-label-peer'}
              style={{
                opacity: 0,
                position: 'absolute',
                left: 0,
                top: 0,
                willChange: 'transform, opacity',
              }}
              className="group pointer-events-auto flex flex-col items-center text-left focus-visible:outline-2 focus-visible:outline-[#e5be6d]"
            >
              {isMain ? (
                <>
                  <div
                    className="border bg-[#10151e]/94 px-2.5 py-1.5 shadow-xl transition-colors group-hover:bg-[#171f2c]"
                    style={{ borderColor: `${domainMeta.color}bb` }}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] leading-none whitespace-nowrap">
                      <span
                        className="inline-block h-1.5 w-1.5 shrink-0"
                        style={{ backgroundColor: domainMeta.color }}
                        aria-hidden="true"
                      />
                      <span className="font-mono-tabular font-semibold text-[#e5be6d]">
                        #{evt.seq} · {yr}
                      </span>
                      <span className="text-[#8e9aad]">·</span>
                      <span style={{ color: domainMeta.color }}>{domainMeta.shortLabel}</span>
                    </div>
                    <div className="mt-1 font-display text-xs font-bold tracking-wide text-[#f5f0e6] whitespace-nowrap">
                      {evt.shortTitle}
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className="h-4 w-px"
                    style={{ backgroundColor: `${domainMeta.color}cc` }}
                  />
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: domainMeta.color }}
                  />
                </>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 border border-[#d4a853]/30 bg-[#10151e]/88 px-2 py-0.5 text-[11px] text-[#dce2eb] shadow-md transition-colors group-hover:border-[#e5be6d] group-hover:text-[#ffffff] whitespace-nowrap">
                    <span
                      className="inline-block h-1.5 w-1.5 shrink-0"
                      style={{ backgroundColor: domainMeta.color }}
                      aria-hidden="true"
                    />
                    <span className="font-mono-tabular text-[10px] text-[#e5be6d]">
                      {yr}
                    </span>
                    <span>{evt.shortTitle}</span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="h-2 w-px bg-[#d4a853]/45"
                  />
                </>
              )}
            </button>
          );
        })}
      </div>

      {webglError && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center bg-[#0d1117]/95 p-6 text-center"
        >
          <div className="max-w-md border border-[#d4a853]/30 bg-[#141922] p-6">
            <h2 className="font-display text-xl text-[#f2ede2]">3D 沙盘渲染提示</h2>
            <p className="mt-2 text-sm text-[#a9b2c0]">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
