import {
  ACESFilmicToneMapping, BackSide, BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, WebGLRenderer,
} from "three";

/** Where the pair is and how it sits, in CSS pixels of the viewport. */
export interface Pose {
  /** middle of the pair */
  x: number;
  y: number;
  /** from the middle to each brace */
  gap: number;
  /** half the height of a brace, and how much it is stretched upwards */
  size: number;
  tall: number;
  /** 0: side by side. 1: one above, one below */
  roll: number;
  /** turn of each brace around its own stem, in radians */
  spin: number;
  /** 1: the pair floats as one object. 0: each brace sways on its own, framing something */
  rest: number;
}

export interface BracketFrame {
  /** viewport size in px */
  W: number;
  H: number;
  /** seconds, 0 when motion is reduced */
  t: number;
  opacity: number;
  pose: Pose;
  /** pointer, -1 to 1 */
  mx: number;
  my: number;
}

type Point = [number, number];

const FOV = 28;
const smooth = (v: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function bezier(a: Point, b: Point, c: Point, d: Point, steps: number, skipFirst = false): Point[] {
  const out: Point[] = [];
  for (let i = skipFirst ? 1 : 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const at = (k: 0 | 1) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
    out.push([at(0), at(1)]);
  }
  return out;
}

/** One "{" as two mirrored strokes: round where they start, full in the stem, drawn out to a point. */
function braceGeometry(): BufferGeometry {
  const line: Point[] = [
    ...bezier([0.42, 0.98], [0.2, 0.98], [0.1, 0.92], [0.1, 0.68], 34),
    ...Array.from({ length: 10 }, (_, i): Point => [0.1, 0.68 - (0.32 * (i + 1)) / 10]),
    ...bezier([0.1, 0.36], [0.1, 0.13], [0.03, 0], [-0.24, 0], 40, true),
  ];
  const n = line.length, ring = 48;
  const length = [0];
  for (let i = 1; i < n; i++) length.push(length[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));

  const position: number[] = [], normal: number[] = [], index: number[] = [];
  [1, -1].forEach((flip, half) => {
    for (let i = 0; i < n; i++) {
      const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      const u = length[i] / length[n - 1];
      const cap = 1 - Math.min(1, u / 0.05); // 1 at the very end of the stroke, 0 once the rounded end is done
      const round = Math.sqrt(Math.max(0, 1 - cap * cap));
      const r = 0.105 * round * (0.78 + 0.22 * smooth(u, 0, 0.3)) * (1 - 0.93 * smooth(u, 0.6, 1));
      for (let j = 0; j < ring; j++) {
        const co = Math.cos((j / ring) * Math.PI * 2), si = Math.sin((j / ring) * Math.PI * 2);
        position.push(line[i][0] + nx * r * co - 0.1, (line[i][1] + ny * r * co) * flip, r * 0.92 * si);
        normal.push(nx * co * round - ny * cap, (ny * co * round + nx * cap) * flip, si * round);
      }
      if (i === n - 1) continue;
      for (let j = 0; j < ring; j++) {
        const p = (half * n + i) * ring + j, q = (half * n + i) * ring + ((j + 1) % ring);
        // the mirrored half needs the opposite winding to keep facing outwards
        if (half) index.push(p, p + ring, q, q, p + ring, q + ring);
        else index.push(p, q, p + ring, q, q + ring, p + ring);
      }
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setIndex(index);
  return geometry;
}

/** A small photo studio made of light panels, seen only as reflections in the metal. */
function studio(): Scene {
  const scene = new Scene();
  scene.add(new Mesh(new BoxGeometry(80, 80, 80), new MeshBasicMaterial({ color: 0x060607, side: BackSide })));
  const panel = (w: number, h: number, color: string, power: number, at: [number, number, number]) => {
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
    mesh.position.set(...at);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  panel(30, 30, "#ffffff", 3.4, [0, 26, 6]);
  panel(5, 34, "#fff0dc", 6, [-27, 0, 6]);
  panel(7, 34, "#cfdcff", 3.4, [27, -2, -2]);
  panel(46, 3, "#ffffff", 7, [0, 9, 28]);
  panel(46, 7, "#ffffff", 0.55, [0, -1, 28]);
  panel(46, 2.2, "#ffffff", 6, [0, -13, 28]);
  panel(30, 12, "#b8c4ff", 1, [0, -27, 2]);
  panel(40, 8, "#ffffff", 0.8, [0, 4, -30]);
  return scene;
}

function disposeMeshes(scene: Scene) {
  scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    (o.material as MeshBasicMaterial).dispose();
  });
}

/** Throws when WebGL is unavailable; the page works without the brackets. */
export function createBrackets(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 10, 30000);
  const pmrem = new PMREMGenerator(renderer), lights = studio();
  const reflections = pmrem.fromScene(lights, 0.025);
  scene.environment = reflections.texture;
  pmrem.dispose();
  disposeMeshes(lights);

  const geometry = braceGeometry();
  const copper = new MeshStandardMaterial({ color: 0xe09468, metalness: 1, roughness: 0.16, envMapIntensity: 1.35 });
  const pair = new Group(), left = new Mesh(geometry, copper), right = new Mesh(geometry, copper);
  pair.add(left, right);
  scene.add(pair);

  let width = 0, height = 0;

  return {
    render(f: BracketFrame) {
      const { W, H, t, mx, my, pose: p } = f;
      if (W !== width || H !== height) {
        width = W;
        height = H;
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        // at this distance one world unit is one CSS pixel
        camera.position.set(0, 0, H / 2 / Math.tan((FOV * Math.PI) / 360));
        camera.updateProjectionMatrix();
      }

      canvas.style.opacity = f.opacity.toFixed(3);
      if (f.opacity < 0.004) return;

      const hold = 1 - p.rest;
      pair.position.set(p.x - W / 2, H / 2 - p.y + Math.sin(t * 0.8) * p.size * 0.02 * p.rest, 0);
      pair.rotation.set(
        (Math.sin(t * 0.31) * 0.07 + my * 0.24) * p.rest,
        (Math.sin(t * 0.45) * 0.42 + mx * 0.4) * p.rest,
        Math.sin(t * 0.27) * 0.03 * p.rest - (p.roll * Math.PI) / 2,
      );
      left.scale.set(p.size, p.size * p.tall, p.size);
      right.scale.copy(left.scale);
      left.position.x = -p.gap;
      right.position.x = p.gap;
      left.rotation.y = p.spin + (Math.sin(t * 0.6) * 0.16 + mx * 0.25) * hold;
      right.rotation.y = Math.PI - p.spin + (Math.sin(t * 0.6 + 1.3) * 0.16 + mx * 0.25) * hold;
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      copper.dispose();
      reflections.dispose();
      renderer.dispose();
    },
  };
}
