import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  LinearSRGBColorSpace,
  LineLoop,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import type { Rgb, ScenePalette } from './palette';
import {
  cameraPoseAt,
  headTheta,
  pathPoint,
  PATH_END,
  R_EARTH,
  R_PARKING,
  R_STATION,
  stationTheta,
} from './trajectory';

export interface SceneOptions {
  /** Horizontal position of the scene's centre, as a fraction of the canvas width. */
  centerX: number;
  /** Upper bound for the device pixel ratio. */
  maxDpr: number;
  /** false: no damping or render loop; every progress change renders one frame. */
  animate: boolean;
  /** Called once if the GPU context is lost; the scene stops rendering. */
  onContextLost?: () => void;
}

export interface JourneySceneHandle {
  setProgress(p: number): void;
  /** Pauses (false) or resumes (true) rendering, e.g. off-screen or hidden tab. */
  setActive(active: boolean): void;
  resize(): void;
  dispose(): void;
}

/** Seconds for the displayed progress to close ~63% of the gap to the scroll. */
const DAMPING_S = 0.3;
/** Radius (scene units) that must always fit horizontally: the station ring plus margin. */
const FIT_RADIUS = 2.35;
const FOV = 30;
/** On-screen tilt of the whole view, CSS-style: negative leans it counter-clockwise (left). */
const SCREEN_ROLL_DEG = -20;
const TRAIL_POINTS = 3200;
const STAR_COUNT = 2600;
/** Share of stars drawn larger and brighter, so the field has depth. */
const BRIGHT_STAR_SHARE = 0.08;

const vec3 = (rgb: Rgb) => new Vector3(rgb[0], rgb[1], rgb[2]);

// ── Shaders ────────────────────────────────────────────────────────────────
// Colours are the palette's sRGB values, written out unconverted (the
// renderer's output colour space is set to match), so tokens render exactly.

const SOFT_POINT_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float a = vAlpha * smoothstep(1.0, 0.35, r);
    if (a < 0.003) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

const STARS_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  uniform float uDpr;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    gl_PointSize = aSize * uDpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TRAIL_VERT = /* glsl */ `
  attribute float aTheta;
  uniform float uHead;
  uniform float uTail;
  uniform float uFaint;
  uniform float uDpr;
  varying float vAlpha;
  void main() {
    float d = uHead - aTheta;
    // Ahead of the craft: nothing. Behind it: a bright tapered tail fading
    // into a faint record of the path already flown.
    float flown = step(0.0, d);
    float tail = exp(-max(d, 0.0) / uTail);
    vAlpha = flown * (uFaint + (1.0 - uFaint) * tail);
    gl_PointSize = flown * mix(1.6, 4.6, exp(-max(d, 0.0) / (uTail * 0.45))) * uDpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RING_VERT = /* glsl */ `
  varying float vDepth;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const RING_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform vec2 uDepthRange;
  varying float vDepth;
  void main() {
    // The far side of each ring recedes: subtle depth without fog.
    float far = smoothstep(uDepthRange.x, uDepthRange.y, vDepth);
    gl_FragColor = vec4(uColor, uOpacity * mix(1.0, 0.35, far));
  }
`;

const EARTH_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const EARTH_FRAG = /* glsl */ `
  uniform vec3 uHull;
  uniform vec3 uAtmosphere;
  uniform vec3 uNebula;
  uniform vec3 uSolar;
  uniform vec3 uLight; // view space
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 n = normalize(vNormal);
    float lit = max(dot(n, normalize(uLight)), 0.0);
    float rim = pow(1.0 - max(dot(n, normalize(vView)), 0.0), 2.2);
    vec3 col = uHull;
    // Day side: violet at the terminator brightening to indigo-blue.
    col += mix(uNebula, uAtmosphere, smoothstep(0.0, 0.8, lit)) * (0.08 + 0.42 * lit);
    // Night side keeps a violet ember.
    col += uNebula * 0.12 * (1.0 - lit);
    // Warm sunrise crescent where the limb meets the light, echoing the hero eclipse.
    col += uSolar * rim * smoothstep(-0.25, 0.6, dot(n, normalize(uLight))) * 0.55;
    col += uSolar * pow(lit, 12.0) * 0.16;
    col += mix(uNebula, uAtmosphere, 0.5) * rim * 0.85;
    gl_FragColor = vec4(col, 1.0);
  }
`;

const GLOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GLOW_FRAG = /* glsl */ `
  uniform vec3 uAtmosphere;
  uniform vec3 uNebula;
  uniform float uEdge; // Earth's radius as a fraction of the quad's half-size
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float halo = exp(-max(d - uEdge, 0.0) * 4.2) * smoothstep(1.0, uEdge, d);
    vec3 col = mix(uAtmosphere, uNebula, smoothstep(uEdge, 0.8, d));
    gl_FragColor = vec4(col * halo * 0.62, 1.0);
  }
`;

const MARKER_VERT = /* glsl */ `
  uniform float uSize;
  uniform float uDpr;
  void main() {
    gl_PointSize = uSize * uDpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MARKER_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(0.2, 0.08, r);
    float halo = exp(-r * 3.2) * smoothstep(1.0, 0.5, r) * 0.7;
    float a = (core + halo) * uOpacity;
    if (a < 0.003) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.35) * a, a);
  }
`;

// ── Geometry helpers ───────────────────────────────────────────────────────

function loopGeometry(radiusAt: (angle: number) => number, segments = 256): BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i < segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    const r = radiusAt(angle);
    positions.push(r * Math.cos(angle), 0, r * Math.sin(angle));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  return geometry;
}

/** Deterministic pseudo-random sequence, so the starfield is the same every visit. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/**
 * Builds the journey scene on `canvas`. Returns null when WebGL is
 * unavailable, so the caller can show the SVG diagram instead.
 */
export function createJourneyScene(
  canvas: HTMLCanvasElement,
  palette: ScenePalette,
  options: SceneOptions,
): JourneySceneHandle | null {
  // Ask for the context ourselves: without WebGL2 we fall back quietly instead
  // of letting the renderer throw and log.
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!context) return null;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: false });
  } catch {
    return null;
  }
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setClearColor(new Color().setRGB(...palette.void, LinearSRGBColorSpace), 1);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200);
  const disposables: Array<BufferGeometry | Material> = [];
  const track = <T extends BufferGeometry | Material>(item: T): T => {
    disposables.push(item);
    return item;
  };
  let dpr = 1;

  // Stars: a shell far behind everything, mostly faint with a few bright ones.
  const random = seeded(7);
  const starPositions: number[] = [];
  const starSizes: number[] = [];
  const starAlphas: number[] = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    const u = random() * 2 - 1;
    const phi = random() * Math.PI * 2;
    const radius = 40 + random() * 30;
    const s = Math.sqrt(1 - u * u);
    starPositions.push(radius * s * Math.cos(phi), radius * u, radius * s * Math.sin(phi));
    const bright = random() < BRIGHT_STAR_SHARE;
    starSizes.push(bright ? 2.2 + random() * 1.4 : 0.8 + random() * random() * 1.6);
    starAlphas.push(bright ? 0.65 + random() * 0.3 : 0.15 + random() * 0.4);
  }
  const starGeometry = track(new BufferGeometry());
  starGeometry.setAttribute('position', new Float32BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('aSize', new Float32BufferAttribute(starSizes, 1));
  starGeometry.setAttribute('aAlpha', new Float32BufferAttribute(starAlphas, 1));
  const dprUniform = { value: 1 };
  const starMaterial = track(
    new ShaderMaterial({
      uniforms: { uColor: { value: vec3(palette.ivory) }, uDpr: dprUniform },
      vertexShader: STARS_VERT,
      fragmentShader: SOFT_POINT_FRAG,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(new Points(starGeometry, starMaterial));

  // Earth and its halo.
  const lightWorld = new Vector3(0.55, 0.45, 0.7).normalize();
  const lightUniform = { value: new Vector3() };
  const earthMaterial = track(
    new ShaderMaterial({
      uniforms: {
        uHull: { value: vec3(palette.hull) },
        uAtmosphere: { value: vec3(palette.atmosphere) },
        uNebula: { value: vec3(palette.nebula) },
        uSolar: { value: vec3(palette.solar) },
        uLight: lightUniform,
      },
      vertexShader: EARTH_VERT,
      fragmentShader: EARTH_FRAG,
    }),
  );
  scene.add(new Mesh(track(new SphereGeometry(R_EARTH, 64, 40)), earthMaterial));

  const GLOW_HALF = 2.4;
  const glow = new Mesh(
    track(new PlaneGeometry(GLOW_HALF * 2, GLOW_HALF * 2)),
    track(
      new ShaderMaterial({
        uniforms: {
          uAtmosphere: { value: vec3(palette.atmosphere) },
          uNebula: { value: vec3(palette.nebula) },
          uEdge: { value: R_EARTH / GLOW_HALF },
        },
        vertexShader: GLOW_VERT,
        fragmentShader: GLOW_FRAG,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    ),
  );
  scene.add(glow);

  // Rings: three in the mission plane, two faint tilted ones further out.
  const depthRangeUniform = { value: new Vector2(0, 1) };
  const addRing = (geometry: BufferGeometry, color: Rgb, opacity: number, parent: Scene | Group = scene) => {
    const material = track(
      new ShaderMaterial({
        uniforms: {
          uColor: { value: vec3(color) },
          uOpacity: { value: opacity },
          uDepthRange: depthRangeUniform,
        },
        vertexShader: RING_VERT,
        fragmentShader: RING_FRAG,
        transparent: true,
        depthWrite: false,
      }),
    );
    parent.add(new LineLoop(track(geometry), material));
  };
  const transferA = (R_PARKING + R_STATION) / 2;
  const transferE = (R_STATION - R_PARKING) / (R_STATION + R_PARKING);
  addRing(loopGeometry(() => R_PARKING), palette.atmosphere, 0.4);
  addRing(
    loopGeometry((angle) => (transferA * (1 - transferE ** 2)) / (1 + transferE * Math.cos(angle - Math.PI / 2))),
    palette.atmosphere,
    0.34,
  );
  addRing(loopGeometry(() => R_STATION), palette.solar, 1);

  const outerA = new Group();
  outerA.rotation.set(0.1, 0, 0.16);
  addRing(loopGeometry((angle) => 2.5 + 0.12 * Math.cos(2 * angle)), palette.atmosphere, 0.18, outerA);
  const outerB = new Group();
  outerB.rotation.set(-0.12, 0.4, -0.08);
  addRing(loopGeometry(() => 2.95), palette.solar, 0.12, outerB);
  scene.add(outerA, outerB);

  // The flown trajectory: dense soft points, so the tail can taper in width.
  const trailPositions: number[] = [];
  const trailThetas: number[] = [];
  for (let i = 0; i < TRAIL_POINTS; i += 1) {
    const theta = (i / (TRAIL_POINTS - 1)) * PATH_END;
    trailPositions.push(...pathPoint(theta));
    trailThetas.push(theta);
  }
  const trailGeometry = track(new BufferGeometry());
  trailGeometry.setAttribute('position', new Float32BufferAttribute(trailPositions, 3));
  trailGeometry.setAttribute('aTheta', new Float32BufferAttribute(trailThetas, 1));
  const headUniform = { value: 0 };
  const trailMaterial = track(
    new ShaderMaterial({
      uniforms: {
        uColor: { value: vec3(palette.ivory) },
        uHead: headUniform,
        uTail: { value: 1.7 },
        uFaint: { value: 0.3 },
        uDpr: dprUniform,
      },
      vertexShader: TRAIL_VERT,
      fragmentShader: SOFT_POINT_FRAG,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(new Points(trailGeometry, trailMaterial));

  // Markers: the craft (ivory) and the station (solar).
  const marker = (color: Rgb, size: number) => {
    const geometry = track(new BufferGeometry());
    geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0], 3));
    const opacity = { value: 1 };
    const material = track(
      new ShaderMaterial({
        uniforms: {
          uColor: { value: vec3(color) },
          uSize: { value: size },
          uOpacity: opacity,
          uDpr: dprUniform,
        },
        vertexShader: MARKER_VERT,
        fragmentShader: MARKER_FRAG,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    const points = new Points(geometry, material);
    scene.add(points);
    return { points, opacity };
  };
  const craft = marker(palette.ivory, 30);
  const station = marker(palette.solarBright, 38);

  // ── State, framing and the render loop ───────────────────────────────────
  let target = 0;
  let shown = 0;
  let active = true;
  let raf = 0;
  let last = 0;
  let lost = false;
  const lookAt = new Vector3();

  const frame = () => {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const aspect = width / height;
    const pose = cameraPoseAt(shown);
    // Keep the station ring in view on narrow canvases and off-centre framing.
    const usable = 2 * Math.min(options.centerX, 1 - options.centerX);
    const tanHalf = Math.tan(((FOV / 2) * Math.PI) / 180);
    const distance = Math.max(pose.distance, FIT_RADIUS / (tanHalf * aspect * usable));

    lookAt.set(pose.targetX, 0, pose.targetZ);
    camera.position.set(
      lookAt.x + distance * Math.cos(pose.elevation) * Math.sin(pose.azimuth),
      distance * Math.sin(pose.elevation),
      lookAt.z + distance * Math.cos(pose.elevation) * Math.cos(pose.azimuth),
    );
    camera.lookAt(lookAt);
    // Roll about the view axis; a negative angle turns the image counter-clockwise.
    camera.rotateZ((SCREEN_ROLL_DEG * Math.PI) / 180);
    camera.updateMatrixWorld();

    glow.quaternion.copy(camera.quaternion);
    lightUniform.value.copy(lightWorld).transformDirection(camera.matrixWorldInverse);
    depthRangeUniform.value.set(distance - 2.2, distance + 2.2);

    const head = headTheta(shown);
    headUniform.value = head;
    craft.points.position.set(...pathPoint(head));
    // The craft marker rests on the pad before launch and splashes down at the end.
    craft.opacity.value = shown > 0.985 ? Math.max(0, (1 - shown) / 0.015) : 1;
    const stationAngle = stationTheta(shown);
    station.points.position.set(R_STATION * Math.cos(stationAngle), 0, R_STATION * Math.sin(stationAngle));

    renderer.render(scene, camera);
  };

  const tick = (now: number) => {
    raf = 0;
    if (!active || lost) return;
    // Capped so a stalled tab does not jump, but loose enough for slow GPUs to settle.
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    shown += (target - shown) * (1 - Math.exp(-dt / DAMPING_S));
    const settled = Math.abs(target - shown) < 0.0004;
    if (settled) shown = target;
    frame();
    if (!settled) raf = requestAnimationFrame(tick);
    else last = 0;
  };

  const wake = () => {
    if (!options.animate) {
      shown = target;
      if (active && !lost) frame();
      return;
    }
    if (!raf && active && !lost) raf = requestAnimationFrame(tick);
  };

  const onContextLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
    options.onContextLost?.();
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  const handle: JourneySceneHandle = {
    setProgress(p) {
      target = Math.min(1, Math.max(0, p));
      wake();
    },
    setActive(next) {
      if (next === active) return;
      active = next;
      if (!active) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      } else {
        frame();
        wake();
      }
    },
    resize() {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, options.maxDpr);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Shift the projection so the scene's centre sits at centerX.
      camera.setViewOffset(width, height, (0.5 - options.centerX) * width, 0, width, height);
      camera.updateProjectionMatrix();
      dprUniform.value = dpr;
      if (active && !lost) frame();
    },
    dispose() {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      for (const item of disposables) item.dispose();
      renderer.dispose();
    },
  };

  return handle;
}
