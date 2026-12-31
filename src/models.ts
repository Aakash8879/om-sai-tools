import * as THREE from 'three';
import { SHANK_INDEX, SHANK_VERTICES } from './generated/shank';
import { DEPTH, HALF_WIDTH, NOTCH_Z, SAMPLES, SHOULDER_DROP, tipProfile } from './tool-spec';

/* ---------- Textures drawn in code, so nothing has to be downloaded ---------- */

type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function canvasTexture(w: number, h: number, draw: (c: Pen) => void, srgb = false) {
  const canvas = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx: Pen | null = canvas.getContext('2d') as Pen | null;
  if (!ctx) throw new Error('2D canvas is unavailable');
  draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Fine grinding marks. */
const brushed = () =>
  canvasTexture(512, 512, (c) => {
    c.fillStyle = '#8c8c8c';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const v = Math.random() * 255;
      c.strokeStyle = `rgba(${v},${v},${v},.13)`;
      c.lineWidth = Math.random() * 1.6;
      const y = Math.random() * 512;
      const x = Math.random() * 512;
      const length = 60 + Math.random() * 260;
      for (const wrap of [0, -512]) { // repeat across the edge so the texture tiles
        c.beginPath();
        c.moveTo(x + wrap, y);
        c.lineTo(x + wrap + length, y);
        c.stroke();
      }
    }
  });

/** Sintered diamond grain. */
const grain = () =>
  canvasTexture(256, 256, (c) => {
    c.fillStyle = '#555';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const v = Math.random() * 255;
      c.fillStyle = `rgba(${v},${v},${v},.5)`;
      const s = 1 + Math.random() * 2.5;
      c.fillRect(Math.random() * 256, Math.random() * 256, s, s);
    }
  });

/* ---------- Studio lighting: a small scene baked into an environment map ---------- */

export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x5e5855);
  const panel = (color: number, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(0xffffff, 7, 9, 4, 0, 8, 2); // overhead softbox
  panel(0xffffff, 5, 3, 10, -8, 1, 3); // left strip
  panel(0xfff1dc, 4, 2, 10, 8, 0, 3); // right strip
  panel(0xffffff, 2.4, 9, 3.4, 0, 3.4, 9); // front fill, above the camera
  panel(0xffffff, 1.7, 4, 3, -4, -2, 9);
  panel(0xffb23d, 1.6, 12, 5, 0, -8, 1); // warm bounce from the floor
  panel(0x1d1416, 1, 1.1, 9, -3.4, 0, 7); // dark flags give metal its edges
  panel(0x1d1416, 1, 1.6, 9, 4.6, 0, 6);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0.025).texture;
  pmrem.dispose();
  return map;
}

/* ---------- Materials ---------- */

export function createMaterials() {
  const marks = brushed();
  const steel = new THREE.MeshStandardMaterial({
    color: 0xc9c7c3, metalness: 1, roughness: 0.5, roughnessMap: marks, bumpMap: marks, bumpScale: 0.6,
  });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc04a, metalness: 1, roughness: 0.2 });
  return {
    /** Diamond maker's mark, as stamped on the real shank. */
    mark: new THREE.MeshStandardMaterial({
      color: 0x2a2220, metalness: 0.6, roughness: 0.7, transparent: true, polygonOffset: true, polygonOffsetFactor: -2,
      alphaMap: canvasTexture(128, 128, (c) => {
        c.fillStyle = '#000';
        c.fillRect(0, 0, 128, 128);
        c.strokeStyle = '#fff';
        c.lineWidth = 7;
        for (const r of [54, 24]) {
          c.beginPath();
          c.moveTo(64, 64 - r);
          c.lineTo(64 + r * 0.7, 64);
          c.lineTo(64, 64 + r);
          c.lineTo(64 - r * 0.7, 64);
          c.closePath();
          c.stroke();
        }
      }),
    }),
    steel,
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x8d8784, metalness: 1, roughness: 0.42, roughnessMap: marks }),
    brass: new THREE.MeshStandardMaterial({ color: 0xe9a93a, metalness: 1, roughness: 0.28 }),
    diamond: new THREE.MeshPhysicalMaterial({
      color: 0x3a3a42, metalness: 0.8, roughness: 0.42, roughnessMap: grain(), clearcoat: 1, clearcoatRoughness: 0.06,
    }),
    gold,
    cutGold: new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 1, roughness: 0.16, emissive: 0x7a4a08, emissiveIntensity: 0.55, flatShading: true }),
  };
}
export type Materials = ReturnType<typeof createMaterials>;

/* ---------- The tool: steel shank, braze, diamond tip ---------- */

const words = <T>(base64: string, View: new (buffer: ArrayBuffer) => T): T =>
  new View(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer);

let shankCache: THREE.BufferGeometry | undefined;

/** The carved shank is prepared by scripts/build-shank.ts; here it only needs unpacking. */
function shankGeometry(): THREE.BufferGeometry {
  if (shankCache) return shankCache;
  const packed = words(SHANK_VERTICES, Int16Array);
  const count = packed.length / 8;
  const read = (offset: number, size: number, unit: number) =>
    new THREE.Float32BufferAttribute(
      Float32Array.from({ length: count * size }, (_, i) => packed[Math.floor(i / size) * 8 + offset + (i % size)] / unit), size,
    );
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', read(0, 3, 8192));
  g.setAttribute('normal', read(3, 3, 32767));
  g.setAttribute('uv', read(6, 2, 8192));
  g.setIndex(new THREE.BufferAttribute(words(SHANK_INDEX, Uint16Array), 1));
  shankCache = g;
  return g;
}

function tipGeometry(profile: readonly number[]): THREE.BufferGeometry {
  const w = HALF_WIDTH - 0.004;
  const base = -SHOULDER_DROP + 0.055;
  const s = new THREE.Shape();
  s.moveTo(-w, base);
  profile.forEach((y, i) => s.lineTo(((i / (SAMPLES - 1)) * 2 - 1) * w, y));
  s.lineTo(w, base);
  s.closePath();
  const back = NOTCH_Z + 0.05;
  const g = new THREE.ExtrudeGeometry(s, {
    depth: DEPTH / 2 - back - 0.008, bevelSize: 0.008, bevelOffset: -0.008, bevelThickness: 0.008, bevelSegments: 1,
  });
  g.translate(0, 0, back);
  return g;
}

export class Tool extends THREE.Group {
  private readonly shank: THREE.Mesh;
  private readonly braze = new THREE.Group();
  private readonly tip: THREE.Mesh;
  private readonly screw: THREE.Group;
  private current: readonly number[] = [];

  constructor(m: Materials, profile: readonly number[] = tipProfile('v', 100)) {
    super();
    this.shank = new THREE.Mesh(shankGeometry(), m.steel);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.055, DEPTH / 2 - NOTCH_Z), m.brass);
    seat.position.set(0, -SHOULDER_DROP + 0.0275, (DEPTH / 2 + NOTCH_Z) / 2);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.44, 0.05), m.brass);
    wall.position.set(0, -0.24, NOTCH_Z + 0.025);
    this.braze.add(seat, wall);

    this.tip = new THREE.Mesh(new THREE.BufferGeometry(), m.diamond);

    this.screw = new THREE.Group();
    const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.34, 20), m.darkSteel);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.06, 0.05, 6), m.steel);
    head.position.y = 0.19;
    this.screw.add(thread, head);
    this.screw.rotation.z = -Math.PI / 2;

    // Diamond maker's mark, as stamped on the real shank.
    const mark = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.34),
      m.mark,
    );
    mark.position.set(0, -0.92, DEPTH / 2 + 0.002);

    this.add(this.shank, this.braze, this.tip, this.screw, mark);
    this.setProfile(profile);
    this.explode(0, 0, 0);
  }

  setProfile(profile: readonly number[]) {
    if (profile.length === this.current.length && profile.every((v, i) => v === this.current[i])) return;
    this.current = profile;
    this.tip.geometry.dispose();
    this.tip.geometry = tipGeometry(profile);
  }

  /** Each argument runs 0 (assembled) to 1 (pulled fully apart). */
  explode(tip: number, braze: number, screw: number) {
    this.tip.position.set(0, tip * 0.95, tip * 0.25);
    this.braze.position.set(0, braze * 0.42, braze * 0.12);
    this.screw.position.set(0.3 + screw * 0.75, -0.95, -0.02);
  }

  /** Anchor points for the page's labels, in the tool's own space. */
  anchor(part: 'tip' | 'braze' | 'shank' | 'screw'): THREE.Vector3 {
    switch (part) {
      case 'tip': return this.tip.position.clone().add(new THREE.Vector3(-0.3, 0, 0.4));
      case 'braze': return this.braze.position.clone().add(new THREE.Vector3(0.45, -0.45, 0.35));
      case 'shank': return new THREE.Vector3(-0.42, -1.3, 0.4);
      case 'screw': return this.screw.position.clone().add(new THREE.Vector3(0.2, 0, 0));
    }
  }
}

/* ---------- Flywheel ---------- */

export const WHEEL = { radius: 1.65, tipRadius: 2.02, toolScale: 0.42 };

export class Flywheel extends THREE.Group {
  readonly rotor = new THREE.Group();
  /** Where the tool sits; the travelling tool flies to this transform. */
  readonly slot = new THREE.Object3D();
  readonly tool: Tool;

  constructor(m: Materials, profile?: readonly number[]) {
    super();
    const r = WHEEL.radius;
    const pts = [
      [0, 0.2], [0.42, 0.2], [0.45, 0.14], [0.5, 0.06], [1.05, 0.06], [1.1, 0.14], [1.18, 0.17], [r - 0.05, 0.17],
      [r, 0.12], [r, -0.12], [r - 0.05, -0.17], [0, -0.17],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const disc = new THREE.Mesh(new THREE.LatheGeometry(pts, 128), m.darkSteel);
    disc.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 6), m.steel);
    hub.rotation.x = Math.PI / 2;
    this.rotor.add(disc, hub);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 6), m.brass);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0.08);
      this.rotor.add(bolt);
    }
    this.slot.position.set(0, WHEEL.tipRadius - 0.5 * WHEEL.toolScale, 0.32);
    this.slot.scale.setScalar(WHEEL.toolScale);
    this.tool = new Tool(m, profile);
    this.slot.add(this.tool);
    this.rotor.add(this.slot);
    this.add(this.rotor);
  }
}

/* ---------- Gold bangle: a smooth and a faceted skin, each clipped by angle ---------- */

export const BANGLE_RADIUS = 1.35;
export const FACETS = 72;

function band(around: number, across: number, faceted: boolean): THREE.BufferGeometry {
  const half = 0.52;
  const pos: number[] = [];
  const idx: number[] = [];
  const rows = across + 1;
  const ring = (radius: (i: number, j: number, v: number) => number, flip: boolean) => {
    const start = pos.length / 3;
    for (let i = 0; i <= around; i++) {
      const a = ((i % around) / around) * Math.PI * 2;
      for (let j = 0; j < rows; j++) {
        const v = (j / across) * 2 - 1;
        const r = radius(i % around, j, v);
        pos.push(Math.cos(a) * r, Math.sin(a) * r, v * half);
      }
    }
    for (let i = 0; i < around; i++) {
      for (let j = 0; j < across; j++) {
        const a = start + i * rows + j;
        const b = a + rows;
        const quad = (i + j) % 2 ? [a, b, a + 1, b, b + 1, a + 1] : [a, b, b + 1, a, b + 1, a + 1];
        idx.push(...(flip ? quad.reverse() : quad));
      }
    }
  };
  ring((i, j, v) => BANGLE_RADIUS - 0.07 * v * v - (faceted && j > 0 && j < across && (i + j) % 2 ? 0.06 : 0), false);
  ring((_i, _j, v) => BANGLE_RADIUS - 0.14 + 0.07 * v * v, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export class Bangle extends THREE.Group {
  private readonly progress = { value: 0 };
  /** A spread of facets that can flash when they catch the light. */
  readonly glints: Array<{ point: THREE.Vector3; normal: THREE.Vector3 }> = [];

  constructor(m: Materials) {
    super();
    const clip = (source: THREE.MeshStandardMaterial, keepCut: boolean) => {
      const mat = source.clone();
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uCut = this.progress;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vRing;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRing = position.xy;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vRing;\nuniform float uCut;')
          .replace(
            '#include <clipping_planes_fragment>',
            `float turn = fract(atan(vRing.y, vRing.x) / 6.28318530718 + 1.0);
             if (turn ${keepCut ? '>=' : '<'} uCut) discard;
             #include <clipping_planes_fragment>`,
          );
      };
      mat.customProgramCacheKey = () => `bangle-${keepCut}`;
      return mat;
    };
    const cut = band(FACETS, 6, true);
    const outer = FACETS * 6 * 2; // the first triangles are the outer, faceted skin
    const at = (i: number) => new THREE.Vector3().fromBufferAttribute(cut.attributes.position, cut.index?.getX(i) ?? i);
    for (let f = 5; f < outer; f += 17) {
      const triangle = new THREE.Triangle(at(f * 3), at(f * 3 + 1), at(f * 3 + 2));
      const normal = triangle.getNormal(new THREE.Vector3());
      this.glints.push({ point: triangle.getMidpoint(new THREE.Vector3()).addScaledVector(normal, 0.03), normal });
    }
    this.add(
      new THREE.Mesh(cut, clip(m.cutGold, true)),
      new THREE.Mesh(band(240, 12, false), clip(m.gold, false)),
    );
  }

  setCut(p: number) {
    this.progress.value = p >= 1 ? 1.01 : p;
  }
}

/* ---------- Soft shadow and sparkle, both drawn once and shared ---------- */

export function shadowMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, toneMapped: false, opacity: 0.42,
    map: canvasTexture(256, 256, (c) => {
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 126);
      g.addColorStop(0, 'rgba(18,5,8,1)');
      g.addColorStop(0.45, 'rgba(18,5,8,.5)');
      g.addColorStop(1, 'rgba(18,5,8,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    }, true),
  });
}

export const sparkleTexture = (): THREE.Texture =>
  canvasTexture(128, 128, (c) => {
    c.translate(64, 64);
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 30);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.25, 'rgba(255,236,190,.55)');
    glow.addColorStop(1, 'rgba(255,220,150,0)');
    c.fillStyle = glow;
    c.fillRect(-64, -64, 128, 128);
    c.fillStyle = '#fff';
    for (const [long, wide] of [[62, 2.6], [2.6, 62]]) {
      c.beginPath();
      c.moveTo(0, -long);
      c.quadraticCurveTo(0, 0, wide, 0);
      c.quadraticCurveTo(0, 0, 0, long);
      c.quadraticCurveTo(0, 0, -wide, 0);
      c.quadraticCurveTo(0, 0, 0, -long);
      c.fill();
    }
  }, true);

/* ---------- Polishing wheel, from the shop's workshop photo ---------- */

export function lapWheel(m: Materials): THREE.Group {
  const g = new THREE.Group();
  const ring = (inner: number, outer: number, material: THREE.Material, y: number) => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 96), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    g.add(mesh);
  };
  const rust = new THREE.MeshStandardMaterial({ color: 0x9a5236, metalness: 0.5, roughness: 0.6 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.86, 0.16, 96), m.darkSteel);
  plate.position.y = -0.09;
  g.add(plate);
  ring(1.35, 1.88, m.steel, 0.001);
  ring(0.7, 1.35, rust, 0.002);
  ring(0.4, 0.7, m.darkSteel, 0.003);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.5, 6), m.darkSteel);
  spindle.position.y = 0.2;
  g.add(spindle);
  return g;
}

/* ---------- Medallion, after the shop's emblem ---------- */

export function medallion(m: Materials): THREE.Group {
  const size = 1024;
  const paint = (ground: string, metal: string, soft: number) => (c: Pen) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, size, size);
    c.filter = soft ? `blur(${soft}px)` : 'none';
    c.strokeStyle = c.fillStyle = metal;
    c.translate(size / 2, size / 2);
    c.lineWidth = 16;
    for (const r of [450, 290]) {
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = "700 400px 'Anek Devanagari Subset', 'Nirmala UI', sans-serif";
    const box = c.measureText('ॐ');
    c.fillText('ॐ', 0, (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2);
    const arc = (text: string, px: number, step: number, top: boolean) => {
      c.font = `700 ${px}px 'Anek Latin Variable', sans-serif`;
      [...text].forEach((ch, i) => {
        c.save();
        const a = (i - (text.length - 1) / 2) * step;
        c.rotate(top ? a : -a);
        c.fillText(ch, 0, top ? -366 : 372);
        c.restore();
      });
    };
    arc('OM SAI TOOLS', 96, 0.2, true);
    arc('PRECISION DIAMOND CUTTING', 56, 0.108, false);
  };
  const height = canvasTexture(size, size, paint('#000', '#fff', 2));
  const g = new THREE.Group();
  const r = 0.28;
  const h = 1.3;
  const s = new THREE.Shape();
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h).quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r).quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h).quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r).quadraticCurveTo(-h, -h, -h + r, -h);
  const slab = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }),
    m.darkSteel,
  );
  slab.position.z = -0.25;
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(1.24, 96),
    new THREE.MeshStandardMaterial({
      map: canvasTexture(size, size, paint('#4a3a35', '#f0b45c', 0), true),
      metalness: 1, roughness: 0.32, bumpMap: height, bumpScale: 9,
    }),
  );
  face.position.z = 0.012;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.045, 12, 128), m.brass);
  g.add(slab, face, rim);
  for (const x of [-1.12, 1.12]) {
    for (const y of [-1.12, 1.12]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.1, 6), m.brass);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(x, y, 0.04);
      g.add(bolt);
    }
  }
  return g;
}

/* ---------- Product groups, shared by the page and its still pictures ---------- */

export const posaluxSet = (mats: Materials) => {
  const group = new THREE.Group();
  [tipProfile('v', 130), tipProfile('radius'), tipProfile('v', 75)].forEach((profile, i) => {
    const t = new Tool(mats, profile);
    t.position.set((i - 1) * 1.35, 0.8 + (i === 1 ? 0.35 : 0), i === 1 ? 0.5 : 0);
    t.rotation.set(0, -0.35, (1 - i) * 0.16);
    group.add(t);
  });
  return group;
};

export const reshapeSet = (mats: Materials) => {
  const group = new THREE.Group();
  const lap = lapWheel(mats);
  lap.position.y = -1.1;
  const worn = new Tool(mats);
  worn.scale.setScalar(0.85);
  worn.rotation.set(Math.PI, 0.5, 0);
  group.add(lap, worn);
  return { group, lap, worn };
};
