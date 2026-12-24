'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { NOISE, SUN, seeded } from './meadow-shared';
import type { Descent } from './useDescent';

/**
 * What's in the air on the way in: soap bubbles on the breeze and a butterfly
 * crossing the view. Same frame as the meadow: ground is XY, +Z is up, and the
 * opening view is from about y = −43, looking toward +Y.
 */

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ───────────────────────── Soap bubbles ───────────────────────── */

function Bubbles({ count, descent }: { count: number; descent: RefObject<Descent> }) {
  const geometry = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const ball = new THREE.SphereGeometry(1, 40, 28);
    g.index = ball.index;
    g.setAttribute('position', ball.attributes.position);
    const rand = seeded(77);
    const start = new Float32Array(count * 4); // x, y, phase of its life, seed
    const kind = new Float32Array(count * 2); // radius, life in seconds
    for (let i = 0; i < count; i++) {
      // Mostly small, a handful large.
      const radius = 0.1 + 0.85 * rand() ** 3;
      start.set([-34 + 60 * rand(), -35 + 47 * rand(), rand(), rand()], i * 4);
      // Big ones hang in the air; small ones hurry.
      kind.set([radius, 20 + 16 * rand() + radius * 8], i * 2);
    }
    g.setAttribute('aStart', new THREE.InstancedBufferAttribute(start, 4));
    g.setAttribute('aKind', new THREE.InstancedBufferAttribute(kind, 2));
    g.instanceCount = count;
    return g;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uShow: { value: 1 }, uSun: { value: SUN } },
        vertexShader: /* glsl */ `
          attribute vec4 aStart; attribute vec2 aKind;
          uniform float uTime, uShow;
          varying vec3 vN, vP, vEye; varying float vSeed, vFade;
          void main() {
            float age = fract(aStart.z + uTime / aKind.y);
            float secs = age * aKind.y, s = aStart.w * 6.283;
            vec3 c = vec3(aStart.xy, 0.8 + 11.0 * fract(aStart.w * 7.7));
            // Carried on the breeze, rising a little, wandering as they go.
            c += vec3(0.62, 0.1, 0.16) * secs;
            c += vec3(sin(uTime * 0.5 + s), cos(uTime * 0.37 + s * 2.0), 0.7 * sin(uTime * 0.6 + s * 3.0)) * 0.55;
            // The skin wobbles, large bubbles more than small.
            vec3 p = position;
            float w = 0.045 * smoothstep(0.1, 0.8, aKind.x);
            p *= 1.0 + w * (sin(p.x * 2.6 + uTime * 2.1 + s) + sin(p.y * 2.2 - uTime * 1.7) * sin(p.z * 2.4 + uTime * 1.3 + s));
            float size = aKind.x * smoothstep(0.0, 0.05, age) * uShow;
            vN = position; vSeed = aStart.w;
            vP = c + p * size;
            vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            // Gone before it can fill the lens.
            vFade = (1.0 - smoothstep(0.94, 1.0, age)) * uShow * smoothstep(2.5, 6.0, distance(vEye, c));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec3 uSun;
          varying vec3 vN, vP, vEye; varying float vSeed, vFade;
          ${NOISE}
          // What the bubble sees: bright sky over dark turf.
          vec3 world(vec3 d) {
            vec3 sky = mix(vec3(0.85, 0.95, 1.05), vec3(0.14, 0.34, 0.8), smoothstep(0.0, 0.7, d.z));
            sky = mix(sky, vec3(1.25), 0.7 * smoothstep(0.5, 0.75, fbm(d.xy / (abs(d.z) + 0.3) * 1.3 + 2.0)));
            return mix(vec3(0.09, 0.16, 0.03), sky, smoothstep(-0.06, 0.05, d.z));
          }
          void main() {
            vec3 n = normalize(vN), v = normalize(vEye - vP);
            float c = clamp(dot(n, v), 0.0, 1.0);
            float fres = 0.03 + 0.97 * pow(1.0 - c, 3.2);
            // Front skin mirrors the scene; the back skin mirrors it upside down.
            vec3 r = reflect(-v, n);
            vec3 back = reflect(-v, -normalize(n - 2.0 * dot(n, v) * v));
            vec3 mirror = world(r) + 0.45 * world(vec3(back.xy, -back.z));

            // Interference: a film draining downward, stirred into swirls. Each
            // wavelength cancels at a different thickness, which makes the bands.
            vec2 q = vec2(atan(n.y, n.x) * 0.8, n.z * 1.6) + vSeed * 20.0;
            float swirl = fbm(q + fbm(q * 1.7 + uTime * 0.06) * 1.6);
            float film = mix(720.0, 250.0, n.z * 0.5 + 0.5) + 420.0 * (swirl - 0.45);
            float path = 2.0 * 1.33 * film * sqrt(1.0 - (1.0 - c * c) / 1.77);
            vec3 band = pow(sin(3.14159 * path / vec3(650.0, 540.0, 450.0)), vec3(2.0));
            band = mix(vec3(dot(band, vec3(0.333))), band, 0.62);

            vec3 col = mirror * band * (fres * 1.15 + 0.035) + band * 0.02;
            // The sun, once on the near skin and once, smaller, on the far one.
            col += vec3(1.0, 0.97, 0.9) * (3.0 * pow(max(dot(r, uSun), 0.0), 900.0) + 0.25 * pow(max(dot(r, uSun), 0.0), 60.0));
            col += vec3(1.0, 0.97, 0.9) * 1.6 * pow(max(dot(vec3(back.xy, -back.z), uSun), 0.0), 500.0);
            float a = clamp(fres * 0.55, 0.0, 0.75);
            gl_FragColor = vec4(max(col, 0.0), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor = vec4(gl_FragColor.rgb * mix(0.35, 1.0, smoothstep(0.0, 0.5, max(fres, col.g))), a) * vFade;
          }
        `,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, dt) => {
    material.uniforms.uTime.value += Math.min(dt, 0.05);
    // They thin out on the way down, so none is left hanging over the screen.
    material.uniforms.uShow.value = 1 - smooth(0.6, 0.85, descent.current.at);
  });

  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}

/* ───────────────────────── Butterfly ───────────────────────── */

type Pen = Pick<THREE.Shape, 'moveTo' | 'bezierCurveTo'>;

/** Right-hand wings: x out from the body, y toward the head. */
const WINGS = {
  fore: (p: Pen) => {
    p.moveTo(0, 0.02);
    p.bezierCurveTo(0.2, 0.42, 0.62, 0.86, 1.02, 0.9);
    p.bezierCurveTo(1.14, 0.9, 1.08, 0.68, 0.98, 0.5);
    p.bezierCurveTo(0.93, 0.32, 0.9, 0.16, 0.8, 0.08);
    p.bezierCurveTo(0.5, -0.02, 0.2, -0.06, 0, 0.02);
  },
  hind: (p: Pen) => {
    p.moveTo(0, 0.04);
    p.bezierCurveTo(0.3, 0.14, 0.62, 0.14, 0.78, -0.04);
    p.bezierCurveTo(0.88, -0.24, 0.8, -0.5, 0.62, -0.64);
    p.bezierCurveTo(0.46, -0.76, 0.28, -0.72, 0.2, -0.56);
    p.bezierCurveTo(0.1, -0.36, 0.04, -0.16, 0, 0.04);
  },
};
type Wing = keyof typeof WINGS;

/** Texture space covers x 0…1.2 and y −0.9…1.1 of the wing. */
const TEX = { w: 1.2, h: 2, y0: -0.9 };
/** Tips of the veins, fanning from the root. */
const VEINS: Record<Wing, [number, number][]> = {
  fore: [[1.0, 0.86], [1.05, 0.72], [1.0, 0.56], [0.94, 0.4], [0.9, 0.25], [0.8, 0.1]],
  hind: [[0.76, 0.0], [0.83, -0.18], [0.79, -0.36], [0.68, -0.54], [0.5, -0.68], [0.3, -0.68]],
};

function paintWing(wing: Wing) {
  const px = 512;
  const canvas = document.createElement('canvas');
  canvas.width = px * TEX.w;
  canvas.height = px * TEX.h;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(px, 0, 0, -px, 0, px * (TEX.h + TEX.y0));
  const outline = new Path2D();
  WINGS[wing](outline as unknown as Pen);

  const base = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1.25);
  base.addColorStop(0, '#6d3208');
  base.addColorStop(0.22, '#c65a0c');
  base.addColorStop(0.6, '#ee8415');
  base.addColorStop(1, '#f3a02c');
  ctx.fillStyle = base;
  ctx.fillRect(-1, -2, 4, 4);

  ctx.clip(outline);
  // Fine scales, running out from the root.
  const rand = seeded(5);
  for (let i = 0; i < 5000; i++) {
    const a = rand() * Math.PI - Math.PI / 2;
    const r = 0.1 + rand() * 1.2;
    ctx.strokeStyle = rand() < 0.5 ? 'rgb(70 25 0 / 0.13)' : 'rgb(255 215 130 / 0.13)';
    ctx.lineWidth = 0.004;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a) * (r + 0.05), Math.sin(a) * (r + 0.05));
    ctx.stroke();
  }
  const ink = '#160c07';
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  VEINS[wing].forEach(([x, y], i) => {
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(x * 0.45, y * (wing === 'fore' ? 0.62 : 0.3) + (i % 2) * 0.02, x, y);
    ctx.stroke();
  });
  // The dark margin (half of the stroke falls outside the wing), with its spots.
  ctx.lineWidth = wing === 'fore' ? 0.2 : 0.17;
  ctx.stroke(outline);
  if (wing === 'fore') {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(1.02, 0.84, 0.34, 0.2, 0.6, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#fbf3e4';
  const dot = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  };
  VEINS[wing].forEach(([x, y], i) => {
    const next = VEINS[wing][i + 1];
    if (!next) return;
    dot(((x + next[0]) / 2) * 0.965, ((y + next[1]) / 2) * 0.965, 0.017);
    dot(x * 0.955, y * 0.955, 0.013);
  });
  if (wing === 'fore') [[0.82, 0.74, 0.035], [0.88, 0.64, 0.03], [0.9, 0.79, 0.022]].forEach(([x, y, r]) => dot(x, y, r));

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

function wingMesh(wing: Wing) {
  const shape = new THREE.Shape();
  WINGS[wing](shape);
  const geometry = new THREE.ShapeGeometry(shape, 24);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / TEX.w, (pos.getY(i) - TEX.y0) / TEX.h);
  const map = paintWing(wing);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uMap: { value: map }, uSun: { value: SUN }, uField: { value: new THREE.Matrix4() }, uFlex: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform mat4 uField; uniform float uFlex;
      varying vec2 vUv; varying vec3 vN, vP, vEye;
      void main() {
        vUv = uv;
        // Wings are soft: the tips trail behind the stroke.
        vec3 p = position;
        p.z += uFlex * p.x * p.x;
        mat4 m = uField * modelMatrix;
        vN = mat3(m) * normalize(vec3(-2.0 * uFlex * p.x, 0.12 * sin(p.y * 9.0), 1.0));
        vP = (m * vec4(p, 1.0)).xyz;
        vEye = (uField * vec4(cameraPosition, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform vec3 uSun;
      varying vec2 vUv; varying vec3 vN, vP, vEye;
      void main() {
        vec3 c = texture2D(uMap, vUv).rgb;
        vec3 n = normalize(vN), v = normalize(vEye - vP);
        bool under = dot(n, v) < 0.0;
        if (under) n = -n;
        // Seen from beneath, the pattern is paler and duller.
        if (under) c = mix(c, vec3(0.55, 0.36, 0.18), 0.25);
        float nl = dot(n, uSun);
        vec3 light = vec3(0.55, 0.66, 0.8) * (0.75 + 0.25 * n.z);
        light += vec3(2.5, 2.25, 1.8) * max(nl, 0.0);
        light += vec3(2.4, 1.7, 0.8) * max(-nl, 0.0) * 0.75; // sun through the membrane
        c *= light;
        c += vec3(0.9, 0.85, 0.75) * 0.12 * pow(max(dot(n, normalize(uSun + v)), 0.0), 18.0);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  return { geometry, material, map };
}

/** One crossing of the view, then a rest out of sight before the next. */
const CROSS_S = 11;
const REST_S = 5;
const FIRST_S = 1.4;

/** Where it is, `u` of the way across; `way` is the direction, ±1. */
function flightPath(u: number, way: number, lap: number, out: THREE.Vector3) {
  const t = u * CROSS_S;
  const s = lap * 2.1;
  return out.set(
    way * (-15 + 30 * u) + 0.9 * Math.sin(t * 1.15 + s),
    -27 + 9 * u + 1.6 * Math.sin(t * 0.8 + s),
    // Level with the hills: low in the sky, dipping toward the grass midway.
    8.3 - 2.0 * Math.sin(u * Math.PI) + 0.55 * Math.sin(t * 1.9 + s) + 0.3 * Math.sin(t * 3.7),
  );
}

function Butterfly({ descent }: { descent: RefObject<Descent> }) {
  const fly = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const clock = useRef(-FIRST_S);
  const beat = useRef(0);
  const now = useMemo(() => new THREE.Vector3(), []);
  const soon = useMemo(() => new THREE.Vector3(), []);

  const wings = useMemo(() => ({ fore: wingMesh('fore'), hind: wingMesh('hind') }), []);
  useEffect(
    () => () =>
      Object.values(wings).forEach((w) => {
        w.geometry.dispose();
        w.material.dispose();
        w.map.dispose();
      }),
    [wings],
  );
  const feelers = useMemo(
    () =>
      [-1, 1].map(
        (s) =>
          new THREE.TubeGeometry(
            new THREE.QuadraticBezierCurve3(
              new THREE.Vector3(0.02 * s, 0.33, 0.03),
              new THREE.Vector3(0.07 * s, 0.52, 0.14),
              new THREE.Vector3(0.2 * s, 0.7, 0.15),
            ),
            12,
            0.007,
            5,
          ),
      ),
    [],
  );

  useFrame((_, delta) => {
    const g = fly.current;
    if (!g || !right.current || !left.current) return;
    const dt = Math.min(delta, 0.05);
    clock.current += dt;
    const lap = Math.floor(Math.max(0, clock.current) / (CROSS_S + REST_S));
    const u = (clock.current - lap * (CROSS_S + REST_S)) / CROSS_S;
    g.visible = u > 0 && u < 1 && descent.current.at < 0.75;
    if (!g.visible) return;

    const way = lap % 2 ? -1 : 1;
    flightPath(u, way, lap, now);
    flightPath(u + 0.012, way, lap, soon);

    // Flurries of beats with short glides between, wings held in a shallow V.
    const glide = smooth(0.55, 0.9, Math.sin(clock.current * 1.7 + lap));
    beat.current += dt * 2 * Math.PI * (5.2 - 2.4 * glide);
    const stroke = Math.sin(beat.current);
    const lift = (0.3 + 0.95 * stroke) * (1 - glide) + (0.42 + 0.08 * stroke) * glide;
    right.current.rotation.y = -lift;
    left.current.rotation.y = lift;
    const flex = -0.2 * Math.cos(beat.current) * (1 - glide);
    wings.fore.material.uniforms.uFlex.value = flex;
    wings.hind.material.uniforms.uFlex.value = flex * 1.3;

    g.position.copy(now);
    // Each downstroke hops the body up.
    g.position.z -= 0.13 * stroke * (1 - glide);
    const turn = Math.atan2(-(soon.x - now.x), soon.y - now.y);
    const climb = Math.atan2(soon.z - now.z, Math.hypot(soon.x - now.x, soon.y - now.y));
    // Banked a little toward the viewer, so the wings show rather than their edge.
    g.rotation.set(0.25 + climb * 0.5, way * (0.42 + 0.14 * Math.sin(clock.current * 1.3)), turn, 'ZXY');

    // The wing shaders light in the meadow's frame.
    if (g.parent) {
      wings.fore.material.uniforms.uField.value.copy(g.parent.matrixWorld).invert();
      wings.hind.material.uniforms.uField.value.copy(wings.fore.material.uniforms.uField.value);
    }
  });

  const pair = (
    <>
      <mesh geometry={wings.hind.geometry} material={wings.hind.material} position={[0.03, -0.02, 0.01]} />
      <mesh geometry={wings.fore.geometry} material={wings.fore.material} position={[0.03, 0.06, 0.025]} />
    </>
  );
  const dark = <meshBasicMaterial color="#1c120b" />;
  return (
    <group ref={fly} visible={false} scale={1.15}>
      <group ref={right}>{pair}</group>
      <group ref={left}>
        <group scale={[-1, 1, 1]}>{pair}</group>
      </group>
      {/* Abdomen, thorax, head. */}
      <mesh position={[0, -0.24, -0.01]} scale={[0.048, 0.27, 0.048]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color="#2e1d11" />
      </mesh>
      <mesh position={[0, 0.1, 0]} scale={[0.07, 0.17, 0.07]}>
        <sphereGeometry args={[1, 16, 12]} />
        {dark}
      </mesh>
      <mesh position={[0, 0.29, 0.01]} scale={0.052}>
        <sphereGeometry args={[1, 16, 12]} />
        {dark}
      </mesh>
      {feelers.map((f, i) => (
        <mesh key={i} geometry={f}>
          {dark}
        </mesh>
      ))}
    </group>
  );
}

export function Airborne({ descent, bubbles }: { descent: RefObject<Descent>; bubbles: number }) {
  return (
    <>
      <Butterfly descent={descent} />
      <Bubbles count={bubbles} descent={descent} />
    </>
  );
}
