'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { GROUND_Z, NOISE, SUN, seeded } from './meadow-shared';

/**
 * The hillside the camera lies in: sky, rolling ground, grass and daisies, all
 * generated here — no textures, no downloads, so it is up before the model is.
 *
 * Frame: the ground is the XY plane and +Z is UP, away from the turf. The
 * camera lies at the origin with its screen facing +Z; the hills are toward +Y.
 * That way "looking straight down at the screen" is the ordinary front-on view,
 * and the LCD, buttons and orbiting all work as they do for an upright camera.
 * Units are the camera model's own (its body is 3.53 wide).
 */

/** The turf is level around the camera and rolls up into hills beyond it. */
function groundHeight(x: number, y: number) {
  const r = Math.hypot(x, y);
  const t = Math.min(1, Math.max(0, (r - 9) / 60));
  const away = t * t * (3 - 2 * t);
  const swell = 1.1 * Math.sin(x * 0.085 + 0.6) + 0.9 * Math.sin(y * 0.11 + x * 0.04);
  const bump = (cx: number, cy: number, sx: number, sy: number, h: number) =>
    h * Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
  const hills =
    bump(-42, 88, 48, 34, 15) + bump(58, 125, 60, 40, 21) + bump(-95, 185, 85, 45, 34) + bump(40, 250, 130, 50, 40);
  return away * (swell + hills);
}

/** Half-width of the patch round the camera that gets true cast shadows. */
const SHADE = 11;
const SHADE_PX = 2048;

/** Shared by turf and blades, so far grass melts into the ground it stands on. */
const FIELD = /* glsl */ `
  uniform vec2 uHalf;
  uniform vec3 uSun;
  // Broad drifts of cloud-shadow over the hills.
  float sunAt(vec2 p) { return mix(0.5, 1.0, smoothstep(0.3, 0.62, fbm(p * 0.022 + 5.2))); }
  vec3 turf(vec2 p) {
    vec3 c = mix(vec3(0.055, 0.1, 0.014), vec3(0.12, 0.165, 0.024), noise(p * 0.13 + 9.0));
    return mix(c, vec3(0.17, 0.155, 0.05), 0.5 * smoothstep(0.5, 0.85, fbm(p * 0.3)));
  }
  // Distance outside the camera's footprint; negative underneath it.
  float bodyDist(vec2 p) {
    vec2 q = abs(p) - uHalf;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  }
  vec3 haze(vec3 c, float d) { return mix(c, vec3(0.42, 0.55, 0.68), 0.6 * (1.0 - exp(-max(d - 40.0, 0.0) * 0.0035))); }
`;

/** Is this point in the sun? Reads the depth map drawn from the sun's side. */
const SHADOW = /* glsl */ `
  uniform sampler2D uShade;
  uniform mat4 uShadeMatrix;
  float sunlit(vec3 p) {
    vec3 q = (uShadeMatrix * vec4(p, 1.0)).xyz;
    vec2 e = abs(q.xy - 0.5);
    float edge = smoothstep(0.36, 0.48, max(e.x, e.y));
    if (edge >= 1.0) return 0.5;
    float s = 0.0;
    for (int x = 0; x < 3; x++) for (int y = 0; y < 3; y++) {
      vec2 o = (vec2(x, y) - 1.0) * 1.3 / ${SHADE_PX}.0;
      // Leaves let light through: shade deepens with distance behind the first one.
      s += exp(-max(q.z - texture2D(uShade, q.xy + o).r - 0.0008, 0.0) * 59.0 * 3.2);
    }
    return mix(s / 9.0, 0.5, edge);
  }
`;

function useMeadow(portrait: boolean, still: boolean) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHalf: { value: new THREE.Vector2(1.74, 1.0) },
      uSun: { value: SUN },
      uShade: { value: null as THREE.Texture | null },
      uShadeMatrix: { value: new THREE.Matrix4() },
    }),
    [],
  );
  useEffect(() => {
    // Held upright, the footprint turns with the body.
    uniforms.uHalf.value.set(portrait ? 1.0 : 1.74, portrait ? 1.74 : 1.0);
  }, [uniforms, portrait]);
  useFrame((_, dt) => {
    if (!still) uniforms.uTime.value += Math.min(dt, 0.05);
  });
  return uniforms;
}

type Uniforms = ReturnType<typeof useMeadow>;

/**
 * A shader material that shares the meadow's uniforms. Built by hand because
 * <shaderMaterial uniforms> copies them, which would cut every layer off from
 * the clock and the shadow map.
 */
function Shader(props: THREE.ShaderMaterialParameters) {
  const { uniforms, vertexShader, fragmentShader, side = THREE.FrontSide, depthWrite } = props;
  const material = useMemo(
    () => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side, depthWrite: depthWrite ?? true }),
    [uniforms, vertexShader, fragmentShader, side, depthWrite],
  );
  useEffect(() => () => material.dispose(), [material]);
  return <primitive object={material} attach="material" />;
}

function Sky({ uniforms }: { uniforms: Uniforms }) {
  return (
    <mesh frustumCulled={false} renderOrder={-1}>
      <sphereGeometry args={[480, 48, 32]} />
      <Shader
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          varying vec3 vDir;
          void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `}
        fragmentShader={/* glsl */ `
          uniform float uTime;
          varying vec3 vDir;
          ${NOISE}
          void main() {
            vec3 d = normalize(vDir);
            float h = max(d.z, 0.0);
            vec3 c = mix(vec3(0.52, 0.7, 0.9), vec3(0.04, 0.17, 0.56), pow(smoothstep(0.0, 0.55, h), 0.7));
            vec2 p = d.xy / (h + 0.16) * 1.1 + vec2(uTime * 0.006, 0.0);
            float n = fbm(p + 0.35 * fbm(p * 2.0));
            float cloud = smoothstep(0.47, 0.74, n) * smoothstep(0.01, 0.12, h);
            float lit = smoothstep(0.4, 0.8, fbm(p + vec2(0.1, 0.16)));
            c = mix(c, mix(vec3(0.98, 0.97, 0.94), vec3(0.72, 0.8, 0.88), lit * 0.7), cloud * 0.92);
            gl_FragColor = vec4(c * 1.25, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

function Ground({ uniforms }: { uniforms: Uniforms }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(640, 460, 220, 180);
    g.translate(0, 150, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, groundHeight(pos.getX(i), pos.getY(i)));
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <Shader
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          varying vec2 vP; varying vec3 vN; varying float vD;
          void main() {
            vP = position.xy; vN = normal;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vD = length(mv.xyz) * 0.01;
            gl_Position = projectionMatrix * mv;
          }
        `}
        fragmentShader={/* glsl */ `
          varying vec2 vP; varying vec3 vN; varying float vD;
          ${NOISE}
          ${FIELD}
          ${SHADOW}
          void main() {
            float r = length(vP);
            float sun = clamp(dot(normalize(vN), uSun), 0.0, 1.0);
            // Grass too far off to draw blade by blade: tufts stretched across the
            // line of sight, faded out as they shrink below a pixel.
            float tuft = fbm(vP * vec2(1.3, 0.8)) * 0.6 + fbm(vP * vec2(6.0, 2.4)) * 0.4;
            float detail = 1.0 - smoothstep(90.0, 320.0, vD);
            vec3 far = turf(vP) * mix(1.0, 0.45 + 1.15 * tuft, 0.35 + 0.65 * detail);
            far *= (0.4 + 2.5 * sun) * sunAt(vP);
            // Close by, this is only the soil and thatch between the blades.
            vec3 soil = mix(vec3(0.02, 0.017, 0.008), vec3(0.075, 0.06, 0.026), noise(vP * vec2(9.0, 7.0)));
            soil *= 0.35 + 1.3 * sunlit(vec3(vP, 0.0));
            vec3 c = mix(soil, far, smoothstep(9.0, 48.0, r));
            gl_FragColor = vec4(haze(c, vD), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

/** How far out blades are planted. Beyond it the ground's own colour carries on. */
const REACH = 95;
/** Even turf this far out, thinning beyond as (EVEN / r) ^ FALL. */
const EVEN = 6;
const FALL = 1.75;
/** Joints along a blade; enough for a smooth curve up close. */
const JOINTS = 5;

/** Blade number `u` (0–1, nearest first) → distance from the camera. */
function planting() {
  const steps = 600;
  const sums = [0];
  for (let i = 1; i <= steps; i++) {
    const r = ((i - 0.5) / steps) * REACH;
    sums.push(sums[i - 1] + r * Math.min(1, (EVEN / r) ** FALL));
  }
  const total = sums[steps];
  const inverse = (u: number) => {
    let lo = 0;
    let hi = steps;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (sums[mid] <= u * total) lo = mid;
      else hi = mid;
    }
    return ((lo + (u * total - sums[lo]) / (sums[hi] - sums[lo])) / steps) * REACH;
  };
  const within = (r: number) => sums[Math.min(steps, Math.ceil((r / REACH) * steps))] / total;
  return { inverse, within };
}

function grassGeometry(count: number) {
  const g = new THREE.InstancedBufferGeometry();
  // x is across the blade (−1…1), y is along it (0…1).
  const position: number[] = [];
  const index: number[] = [];
  for (let j = 0; j < JOINTS; j++) {
    const t = j / JOINTS;
    position.push(-1, t, 0, 1, t, 0);
    const a = j * 2;
    if (j < JOINTS - 1) index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    else index.push(a, a + 1, a + 2);
  }
  position.push(0, 1, 0);
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);

  const rand = seeded(350);
  const cell = (x: number, y: number, k: number) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const { inverse, within } = planting();
  const root = new Float32Array(count * 4); // x, y, z, colour seed
  const shape = new Float32Array(count * 4); // length, half-width, heading, droop
  const slope = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const r = inverse((i + rand()) / count);
    const a = rand() * Math.PI * 2;
    let x = r * Math.cos(a);
    let y = r * Math.sin(a);
    // Grass grows in tufts: each blade belongs to the nearest one, is drawn in
    // toward it, and shares its height and lie.
    const size = 0.62 + r * 0.02;
    const gx = Math.floor(x / size);
    const gy = Math.floor(y / size);
    let best = Infinity;
    let tx = 0;
    let ty = 0;
    let id = 0;
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const cx = (gx + ox + cell(gx + ox, gy + oy, 0)) * size;
        const cy = (gy + oy + cell(gx + ox, gy + oy, 1)) * size;
        const d = (cx - x) ** 2 + (cy - y) ** 2;
        if (d < best) {
          best = d;
          tx = cx;
          ty = cy;
          id = cell(gx + ox, gy + oy, 2);
        }
      }
    }
    const out = Math.atan2(y - ty, x - tx);
    const pull = 0.3 * Math.max(0, 1 - r / 26);
    x += (tx - x) * pull;
    y += (ty - y) * pull;
    // Blades splay out of their tuft, with a common lie and plenty of strays.
    const heading = rand() < 0.3 ? rand() * Math.PI * 2 : out + (rand() - 0.5) * 2 + (id - 0.5) * 1.6;
    const edge = Math.min(1, (REACH - r) / 40);
    const length = (0.75 + 0.75 * id) * (0.5 + 0.7 * rand()) * (0.35 + 0.65 * edge) * (rand() < 0.05 ? 1.35 : 1);
    const z = groundHeight(x, y);
    if (r > 12) slope.set([(groundHeight(x + 0.5, y) - z) * 2, (groundHeight(x, y + 0.5) - z) * 2], i * 2);
    root.set([x, y, z, rand()], i * 4);
    shape.set([length, (0.015 + 0.017 * rand()) * (1 + r * 0.05), heading, rand()], i * 4);
  }
  g.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root, 4));
  g.setAttribute('aSlope', new THREE.InstancedBufferAttribute(slope, 2));
  g.setAttribute('aShape', new THREE.InstancedBufferAttribute(shape, 4));
  g.instanceCount = count;
  return { geometry: g, within: (r: number) => Math.min(count, Math.ceil(count * within(r))) };
}

/** One blade: an arc that bows further over the nearer it gets to its tip. */
const BLADE = /* glsl */ `
  attribute vec4 aRoot; attribute vec4 aShape;
  uniform float uTime;
  void blade(out vec3 p, out vec3 n, out vec3 side) {
    float t = position.y;
    float bd = bodyDist(aRoot.xy);
    // Nothing grows through the camera.
    float len = aShape.x * smoothstep(0.0, 0.05, bd);
    vec2 dir = vec2(cos(aShape.z), sin(aShape.z));
    // Beside the body, blades are pushed aside rather than lying across the screen.
    vec2 o = normalize(max(abs(aRoot.xy) - uHalf, 0.0) * sign(aRoot.xy) + 1e-5);
    dir = normalize(dir - o * min(dot(dir, o), 0.0) * mix(1.1, 0.0, smoothstep(0.8, 1.7, bd)) + 1e-5);
    float gust = noise(aRoot.xy * 0.14 - vec2(uTime * 0.5, uTime * 0.18));
    float sway = (gust - 0.4) * 0.5 + 0.05 * sin(uTime * 2.0 + aRoot.w * 40.0);
    float a0 = 0.08 + 0.5 * fract(aShape.w * 7.3);
    float k = 0.35 + 1.75 * aShape.w * aShape.w + sway;
    k = abs(k) < 0.05 ? 0.05 : k;
    float a = a0 + k * t;
    p = aRoot.xyz;
    p.xy += dir * len * (cos(a0) - cos(a)) / k;
    p.z += len * (sin(a) - sin(a0)) / k;
    side = vec3(-dir.y, dir.x, 0.0);
    n = vec3(-dir * cos(a), sin(a));
    // Widest a third of the way up, drawn to a point.
    p += side * position.x * aShape.y * (0.7 + 0.9 * t) * (1.0 - t * t) * step(0.001, len);
  }
`;

/**
 * The turf. `close` once the visitor is standing over the camera: only the
 * blades that can still be seen are drawn (they're stored nearest first).
 */
function Grass({ uniforms, count, close }: { uniforms: Uniforms; count: number; close: boolean }) {
  const { geometry, within } = useMemo(() => grassGeometry(count), [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  // The sun's own view of the grass and the camera, for cast shadows.
  const shade = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(SHADE_PX, SHADE_PX, {
      depthTexture: new THREE.DepthTexture(SHADE_PX, SHADE_PX, THREE.UnsignedIntType),
    });
    const sun = new THREE.OrthographicCamera(-SHADE, SHADE, SHADE, -SHADE, 1, 60);
    sun.up.set(0, 0, 1);
    sun.position.copy(SUN).multiplyScalar(30);
    sun.lookAt(0, 0, 0);
    sun.updateMatrixWorld();
    const scene = new THREE.Scene();
    const blades = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms,
        vertexShader: `${NOISE}${FIELD}${BLADE}
          void main() { vec3 p, n, s; blade(p, n, s); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
        fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }',
      }),
    );
    blades.frustumCulled = false;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.75), new THREE.MeshBasicMaterial());
    body.position.z = -GROUND_Z - 0.02;
    scene.add(blades, body);
    const matrix = new THREE.Matrix4()
      .makeTranslation(0.5, 0.5, 0.5)
      .multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5))
      .multiply(sun.projectionMatrix)
      .multiply(sun.matrixWorldInverse);
    return { target, sun, scene, blades, body, matrix };
  }, [geometry, uniforms]);
  useEffect(
    () => () => {
      shade.target.depthTexture?.dispose();
      shade.target.dispose();
      (shade.blades.material as THREE.Material).dispose();
      shade.body.geometry.dispose();
    },
    [shade],
  );

  useFrame(({ gl }) => {
    uniforms.uShade.value = null;
    uniforms.uShadeMatrix.value.copy(shade.matrix);
    shade.body.scale.set(uniforms.uHalf.value.x * 2, uniforms.uHalf.value.y * 2, 1);
    geometry.instanceCount = within(SHADE + 2);
    const before = gl.getRenderTarget();
    gl.setRenderTarget(shade.target);
    gl.clear();
    gl.render(shade.scene, shade.sun);
    gl.setRenderTarget(before);
    geometry.instanceCount = close ? within(18) : count;
    uniforms.uShade.value = shade.target.depthTexture;
  });

  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <Shader
        side={THREE.DoubleSide}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          attribute vec2 aSlope;
          varying vec3 vFar; varying vec4 vTurf; // turf colour, and sun through the clouds
          varying vec3 vP; varying vec3 vN; varying vec3 vS; varying vec3 vEye; varying vec4 vB; varying float vD;
          ${NOISE}
          ${FIELD}
          ${BLADE}
          void main() {
            float sun = clamp(dot(normalize(vec3(-aSlope, 1.0)), uSun), 0.0, 1.0);
            // Broad colour is worked out per blade; doing it per pixel is far too slow.
            vTurf = vec4(turf(aRoot.xy), sunAt(aRoot.xy));
            vFar = vTurf.rgb * (0.4 + 2.5 * sun) * vTurf.a * (0.5 + 0.75 * position.y) * (0.75 + 0.5 * aRoot.w);
            blade(vP, vN, vS);
            vB = vec4(position.x, position.y, aRoot.w, vP.z - aRoot.z);
            vec4 mv = modelViewMatrix * vec4(vP, 1.0);
            vD = length(mv.xyz) * 0.01;
            // The eye in the meadow's own frame (its transform is a uniform scale).
            vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            gl_Position = projectionMatrix * mv;
          }
        `}
        fragmentShader={/* glsl */ `
          varying vec3 vFar; varying vec4 vTurf; // turf colour, and sun through the clouds
          varying vec3 vP; varying vec3 vN; varying vec3 vS; varying vec3 vEye; varying vec4 vB; varying float vD;
          ${NOISE}
          ${FIELD}
          ${SHADOW}
          void main() {
            float r = length(vP.xy);
            if (r > 50.0) {
              // On the far slopes a blade is a fleck of the hill's own colour.
              gl_FragColor = vec4(haze(vFar, vD), 1.0);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
              return;
            }
            float x = vB.x, t = vB.y, id = vB.z;
            vec3 v = normalize(vEye - vP);
            // Folded along the midrib, like a real leaf.
            vec3 n = normalize(normalize(vN) + normalize(vS) * x * 0.55);
            if (dot(n, v) < 0.0) n = -n;

            // Living green, varied blade to blade; some yellowing, some dead straw.
            vec3 leaf = vTurf.rgb * (0.7 + 0.75 * fract(id * 17.0));
            leaf = mix(leaf, leaf * vec3(0.72, 1.0, 1.25), fract(id * 5.0) * 0.5);
            leaf = mix(leaf, vec3(0.2, 0.19, 0.04), smoothstep(0.55, 1.0, t) * step(0.6, fract(id * 31.0)) * 0.6);
            float straw = step(0.94, id);
            leaf = mix(leaf, vec3(0.27, 0.215, 0.1) * (0.6 + 0.6 * fract(id * 90.0)), straw);
            // Pale at the sheath; fine parallel veins and a lighter midrib.
            leaf = mix(leaf, vec3(0.16, 0.17, 0.07), 0.4 * (1.0 - smoothstep(0.0, 0.25, t)));
            float near = 1.0 - smoothstep(6.0, 16.0, vD);
            leaf *= 1.0 + near * (0.13 * sin(x * 19.0) + 0.3 * exp(-x * x * 90.0));
            leaf *= 0.88 + 0.24 * noise(vec2(t * 14.0, id * 300.0));

            float lit = sunlit(vP + n * 0.012);
            lit *= mix(1.0, 0.25 + 0.75 * smoothstep(0.1, 0.8, vB.w), smoothstep(7.0, 10.0, r));
            lit *= vTurf.a;
            // Sky reaches the tips, hardly the roots.
            float open = mix(0.1, 1.0, smoothstep(0.0, 0.95, vB.w));
            open *= mix(0.55, 1.0, smoothstep(0.0, 0.5, bodyDist(vP.xy)));

            float nl = dot(n, uSun);
            vec3 sunC = vec3(2.3, 2.05, 1.6);
            vec3 c = leaf * vec3(0.75, 0.95, 1.2) * open * (0.7 + 0.3 * n.z);
            c += leaf * sunC * max(nl, 0.0) * lit;
            // Light coming through the leaf: yellower and more saturated.
            c += leaf * vec3(1.25, 1.2, 0.35) * sunC * max(-nl, 0.0) * 0.75 * lit * (1.0 - 0.6 * straw);
            // The waxy sheen.
            vec3 h = normalize(uSun + v);
            float gloss = pow(max(dot(n, h), 0.0), 38.0);
            float rim = 0.04 + 0.5 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
            c += vec3(1.0, 0.96, 0.88) * gloss * lit * 0.5 * (1.0 - straw * 0.7);
            c += vec3(0.5, 0.65, 0.85) * rim * open * 0.22;

            // Out on the hills, settle into the colour of the slope.
            c = mix(c, vFar, smoothstep(14.0, 50.0, r));
            gl_FragColor = vec4(haze(c, vD), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

function Daisies({ uniforms }: { uniforms: Uniforms }) {
  const geometry = useMemo(() => {
    const count = 170;
    const g = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry(1, 1);
    g.index = plane.index;
    g.setAttribute('position', plane.attributes.position);
    const rand = seeded(12);
    const at = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      // In loose clumps, thicker near the camera.
      const clump = seeded(900 + Math.floor(i / 6));
      const r = 3 + 50 * clump() ** 1.7;
      const a = clump() * Math.PI * 2;
      const x = r * Math.cos(a) + (rand() - 0.5) * (1 + r * 0.16);
      const y = r * Math.sin(a) + (rand() - 0.5) * (1 + r * 0.16);
      at.set([x, y, groundHeight(x, y) + 0.95 + 0.3 * rand(), 0.2 + 0.1 * rand()], i * 4);
    }
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
    g.instanceCount = count;
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <Shader
        side={THREE.DoubleSide}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          attribute vec4 aAt;
          uniform float uTime;
          varying vec2 vP; varying float vA;
          ${NOISE}
          ${FIELD}
          void main() {
            vP = position.xy * 2.0; vA = aAt.x * 9.0;
            float tilt = 0.5 * sin(aAt.y * 13.0);
            vec3 p = aAt.xyz + vec3(position.xy, position.x * tilt + position.y * 0.6) * aAt.w * step(0.3, bodyDist(aAt.xy));
            p.xy += vec2(0.1, 0.04) * (noise(aAt.xy * 0.16 - vec2(uTime * 0.55, uTime * 0.2)) - 0.35);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `}
        fragmentShader={/* glsl */ `
          varying vec2 vP; varying float vA;
          void main() {
            float r = length(vP), a = atan(vP.y, vP.x) + vA;
            if (r > 0.72 + 0.27 * abs(cos(a * 5.5))) discard;
            vec3 petal = mix(vec3(0.62, 0.66, 0.6), vec3(0.95), smoothstep(0.25, 0.8, r));
            // Petals are separate, creased and in soft shade toward the middle.
            petal *= 0.72 + 0.28 * abs(cos(a * 5.5));
            float dome = 0.6 + 0.5 * smoothstep(0.32, 0.0, r + 0.12 * sin(a));
            gl_FragColor = vec4(mix(vec3(0.95, 0.5, 0.02) * dome, petal * 1.25, step(0.3, r)), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  );
}

export function Meadow({ portrait, still, blades, close, children }: {
  portrait: boolean;
  still: boolean;
  blades: number;
  close: boolean;
  /** Anything else on the hillside, in the ground's frame. */
  children?: ReactNode;
}) {
  const uniforms = useMeadow(portrait, still);
  return (
    <group>
      <Sky uniforms={uniforms} />
      <group position={[0, 0, GROUND_Z]}>
        <Ground uniforms={uniforms} />
        <Grass uniforms={uniforms} count={blades} close={close} />
        <Daisies uniforms={uniforms} />
        {children}
      </group>
    </group>
  );
}
