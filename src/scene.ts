import * as THREE from 'three';
import {
  Bangle, BANGLE_RADIUS, createMaterials, FACETS, Flywheel, lapWheel, medallion, studioEnvironment, Tool, WHEEL,
} from './models';
import { blend, tipProfile } from './tool-spec';

export interface SceneElements {
  canvas: HTMLCanvasElement;
  hero: HTMLElement;
  anatomy: HTMLElement;
  anatomySlot: HTMLElement;
  cut: HTMLElement;
  cutSlot: HTMLElement;
  products: { custom: HTMLElement; posalux: HTMLElement; flywheel: HTMLElement; reshape: HTMLElement };
  builder: HTMLElement;
  contact: HTMLElement;
  labels: Record<'tip' | 'braze' | 'shank' | 'screw', HTMLElement>;
}
export interface SceneCallbacks {
  onAnatomyStep(step: number): void;
  onFacets(count: number): void;
  /** The first tool is on screen; the other models follow in the background. */
  onFirstFrame(): void;
}
export interface SceneHandle {
  setBuilderProfile(profile: number[]): void;
  turnBuilder(dx: number, dy: number): void;
}

const TAU = Math.PI * 2;
const CONTACT = (130 / 180) * Math.PI; // where the tip meets the bangle, seen from the bangle
const CHIPS = 90;
const { clamp, smoothstep, lerp, damp } = THREE.MathUtils;

interface Slot { x: number; y: number; w: number; h: number; visible: boolean; travel: number }

export function createScene(el: SceneElements, on: SceneCallbacks): SceneHandle {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas: el.canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-3, 5, 6);
  scene.add(sun);
  // Close lights put a soft falloff across flat steel, which an environment map alone cannot.
  for (const [x, y, z, power] of [[-3.2, 2.6, 3.2, 70], [3.6, -0.6, 3.4, 45], [0.5, 3.2, 2.2, 30]]) {
    const lamp = new THREE.PointLight(0xfff6ea, power);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  camera.position.z = 14;
  const viewH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);

  let vw = 1;
  let vh = 1;
  const resize = () => {
    vw = el.canvas.clientWidth;
    vh = el.canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, vw < 700 ? 1.6 : 1.9));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);

  /** Page rectangle to world space, so every model stays attached to its place in the layout. */
  const slotOf = (node: HTMLElement): Slot => {
    const r = node.getBoundingClientRect();
    const u = viewH / vh;
    return {
      x: (r.left + r.width / 2 - vw / 2) * u,
      y: (vh / 2 - r.top - r.height / 2) * u,
      w: r.width * u,
      h: r.height * u,
      visible: r.bottom > -vh * 0.35 && r.top < vh * 1.35,
      travel: clamp((vh / 2 - r.top - r.height / 2) / vh, -1, 1),
    };
  };
  /** 0 when a pinned section arrives, 1 when it lets go. */
  const pinned = (node: HTMLElement) => {
    const r = node.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
  };
  /** 0 when a section's top enters at the bottom of the screen, 1 when it reaches the top. */
  const arriving = (node: HTMLElement) => clamp(1 - node.getBoundingClientRect().top / vh, 0, 1);

  /* ---- Models ---- */
  const mats = createMaterials();
  const heroProfile = tipProfile('v', 100);
  const traveller = new Tool(mats, heroProfile);

  scene.add(traveller);

  const buildCutting = () => {
    const rig = new THREE.Group();
    const wheel = new Flywheel(mats, heroProfile);
    const bangle = new Bangle(mats);
    const reach = WHEEL.tipRadius + BANGLE_RADIUS - 0.06;
    const half = new THREE.Vector3(-Math.cos(CONTACT), -Math.sin(CONTACT), 0).multiplyScalar(reach / 2);
    wheel.position.copy(half).negate();
    bangle.position.copy(half);
    bangle.position.z = 0.32;
    const chipMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.035), mats.gold, CHIPS);
    chipMesh.frustumCulled = false;
    const chips = Array.from({ length: CHIPS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }));
    const contactPoint = new THREE.Vector3(Math.cos(CONTACT), Math.sin(CONTACT), 0).multiplyScalar(BANGLE_RADIUS).add(bangle.position);
    rig.add(wheel, bangle, chipMesh);
    return { rig, wheel, bangle, chipMesh, chips, contactPoint };
  };
  const buildPosalux = () => {
    const group = new THREE.Group();
    [tipProfile('v', 130), tipProfile('radius'), tipProfile('v', 75)].forEach((profile, i) => {
      const t = new Tool(mats, profile);
      t.position.set((i - 1) * 1.35, 0.8 + (i === 1 ? 0.35 : 0), i === 1 ? 0.5 : 0);
      t.rotation.set(0, -0.35, (1 - i) * 0.16);
      group.add(t);
    });
    return group;
  };
  const buildReshape = () => {
    const group = new THREE.Group();
    const lap = lapWheel(mats);
    lap.position.y = -1.1;
    const worn = new Tool(mats);
    worn.scale.setScalar(0.85);
    worn.rotation.set(Math.PI, 0.5, 0);
    group.add(lap, worn);
    return { group, lap, worn };
  };

  let cutting: ReturnType<typeof buildCutting> | undefined;
  let custom: Tool | undefined;
  let posalux: THREE.Group | undefined;
  let flywheel: Flywheel | undefined;
  let reshape: ReturnType<typeof buildReshape> | undefined;
  let built: Tool | undefined;
  let badge: THREE.Group | undefined;

  /** Prepares a model's shaders off screen, so it never stutters when it first scrolls into view. */
  const enter = async (model: THREE.Object3D) => {
    await renderer.compileAsync(model, camera, scene);
    model.visible = false; // its section turns it on
    scene.add(model);
    await new Promise((done) => setTimeout(done)); // let the page breathe between models
  };
  const buildRest = async () => {
    const cut = buildCutting();
    await enter(cut.rig);
    cutting = cut;
    const c = new Tool(mats);
    await enter(c);
    custom = c;
    const p = buildPosalux();
    await enter(p);
    posalux = p;
    const f = new Flywheel(mats, tipProfile('v', 130));
    await enter(f);
    flywheel = f;
    const r = buildReshape();
    await enter(r.group);
    reshape = r;
    const t = new Tool(mats);
    await enter(t);
    built = t;
    // Only the emblem needs lettering, so only the emblem waits for the fonts.
    await Promise.allSettled([
      document.fonts.load("700 40px 'Anek Devanagari Subset'", 'ॐ'),
      document.fonts.load("700 40px 'Anek Latin Variable'", 'OM'),
    ]);
    const m = medallion(mats);
    await enter(m);
    badge = m;
    performance.mark('all-3d-ready');
  };

  /* ---- State ---- */
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / vw) * 2 - 1;
    pointer.y = (e.clientY / vh) * 2 - 1;
  }, { passive: true });

  const turn = { x: 0.12, y: -0.55, sx: 0.12, sy: -0.55 };
  let builderTarget = tipProfile('v', 90);
  let builderNow = builderTarget;
  let explode = 0;
  let cutAmount = 0;
  let spin = 0;
  let intro = calm.matches ? 1 : 0;
  let lastStep = -1;
  let lastFacets = -1;

  const pos = new THREE.Vector3();
  const rimPos = new THREE.Vector3();
  const rimScale = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const rimQuat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const offset = new THREE.Vector3();
  const dummy = new THREE.Object3D();

  /** Places a tool so that its middle, not its origin, sits on the slot. */
  const centre = (tool: THREE.Object3D, s: Slot, scale: number, rx: number, ry: number, rz: number) => {
    tool.rotation.set(rx, ry, rz);
    tool.scale.setScalar(scale);
    offset.set(0, 0.82 * scale, 0).applyEuler(tool.rotation);
    tool.position.set(s.x + offset.x, s.y + offset.y, 0);
  };

  const morph = [tipProfile('v', 90), tipProfile('radius'), tipProfile('flat'), tipProfile('concave'), tipProfile('v', 130)];
  const wornProfile = tipProfile('radius').map((y, i) => y * 0.72 + Math.sin(i * 1.9) * 0.018);
  const freshProfile = tipProfile('v', 100);

  const frame = (time: number, dt: number) => {
    const still = calm.matches;
    const ease = (from: number, to: number, speed: number) => (still ? to : damp(from, to, speed, dt));
    const t = still ? 0 : time;
    pointer.sx = ease(pointer.sx, still ? 0 : pointer.x, 4);
    pointer.sy = ease(pointer.sy, still ? 0 : pointer.y, 4);
    intro = Math.min(1, intro + dt / 1.2);
    const landed = 1 - (1 - intro) ** 4;

    /* Cutting rig */
    const cutSlot = slotOf(el.cutSlot);
    const cutPin = pinned(el.cut);
    if (cutting) cutting.rig.visible = cutSlot.visible;
    if (cutting && cutSlot.visible) {
      const { rig, wheel, bangle, chipMesh, chips, contactPoint } = cutting;
      const fit = Math.min(cutSlot.w / 5.4, cutSlot.h / 5.5);
      rig.position.set(cutSlot.x, cutSlot.y, 0);
      rig.scale.setScalar(fit);
      rig.rotation.set(0.3 + pointer.sy * 0.08, -0.5 + pointer.sx * 0.12, 0);
      const running = cutPin > 0.04 && cutPin < 0.97;
      if (running && !still) spin -= dt * 13;
      else spin = ease(spin, Math.round(spin / TAU) * TAU, 7);
      wheel.rotor.rotation.z = spin;
      cutAmount = ease(cutAmount, smoothstep(cutPin, 0.06, 0.94) === 1 ? 1 : clamp((cutPin - 0.06) / 0.88, 0, 1), 7);
      const facets = Math.round(cutAmount * FACETS);
      bangle.setCut(facets / FACETS);
      bangle.rotation.z = CONTACT - cutAmount * TAU;
      if (facets !== lastFacets) on.onFacets((lastFacets = facets));

      let spawn = running && !still ? 3 : 0;
      chips.forEach((c, i) => {
        if (c.life <= 0 && spawn > 0) {
          spawn--;
          c.life = 0.5 + Math.random() * 0.6;
          c.p.copy(contactPoint);
          c.v.set(-1.6 - Math.random() * 2.6, -0.6 + Math.random() * 2, (Math.random() - 0.3) * 2.4);
        }
        c.life -= dt;
        c.v.y -= dt * 7;
        c.p.addScaledVector(c.v, dt);
        dummy.position.copy(c.p);
        dummy.rotation.set(c.p.x * 9, c.p.y * 9, 0);
        dummy.scale.setScalar(c.life > 0 ? Math.min(1, c.life * 3) : 0);
        dummy.updateMatrix();
        chipMesh.setMatrixAt(i, dummy.matrix);
      });
      chipMesh.instanceMatrix.needsUpdate = true;
    }

    /* The travelling tool: hero, then taken apart, then bolted into the flywheel */
    const toAnatomy = smoothstep(arriving(el.anatomy), 0.1, 1);
    const toWheel = smoothstep(arriving(el.cut), 0.15, 0.98);
    traveller.visible = toWheel < 1;
    if (cutting) cutting.wheel.tool.visible = !traveller.visible;
    const pin = pinned(el.anatomy);
    explode = ease(explode, clamp(pin * 3.4, 0, 3) * (pin > 0.9 ? 1 - smoothstep(pin, 0.9, 1) : 1), 6);
    if (traveller.visible) {
      const a = slotOf(el.hero);
      const b = slotOf(el.anatomySlot);
      const heroScale = Math.min(a.h / 2.75, a.w / 2);
      const partScale = Math.min(b.h / 4.1, b.w / 2.6);
      const sway = Math.sin(t * 0.5) * 0.14;
      centre(traveller, {
        ...a, x: lerp(a.x, b.x, toAnatomy), y: lerp(a.y, b.y - explode * 0.12 * partScale, toAnatomy),
      }, lerp(heroScale, partScale, toAnatomy) * (0.7 + 0.3 * landed),
        lerp(0.2 + pointer.sy * 0.12, 0.2, toAnatomy),
        lerp(-0.62 + sway + pointer.sx * 0.3 + (1 - landed) * 4.5, -0.55 + pointer.sx * 0.15 + pin * 0.35, toAnatomy) + Math.sin(toAnatomy * Math.PI) * 1.2,
        lerp(-0.42, 0, toAnatomy));
      if (toWheel > 0 && cutting) {
        cutting.rig.updateMatrixWorld(true);
        cutting.wheel.slot.matrixWorld.decompose(rimPos, rimQuat, rimScale);
        pos.copy(traveller.position).lerp(rimPos, toWheel);
        pos.z += Math.sin(toWheel * Math.PI) * 1.2;
        quat.setFromEuler(euler.copy(traveller.rotation)).slerp(rimQuat, toWheel);
        traveller.position.copy(pos);
        traveller.quaternion.copy(quat);
        traveller.scale.setScalar(lerp(traveller.scale.x, rimScale.x, toWheel));
      }
      const loose = 1 - toWheel;
      traveller.explode(clamp(explode - 0, 0, 1) * loose, clamp(explode - 1, 0, 1) * loose, clamp(explode - 2, 0, 1) * loose);
    }
    const step = clamp(Math.floor(pin * 3.4), 0, 2);
    if (step !== lastStep) on.onAnatomyStep((lastStep = step));

    /* Labels follow their part */
    const labelsOn = toAnatomy > 0.97 && toWheel < 0.05;
    const box = el.anatomySlot.getBoundingClientRect();
    if (labelsOn) traveller.updateMatrixWorld(true);
    for (const part of ['tip', 'braze', 'shank', 'screw'] as const) {
      const label = el.labels[part];
      label.classList.toggle('on', labelsOn);
      if (!labelsOn) continue;
      pos.copy(traveller.anchor(part)).applyMatrix4(traveller.matrixWorld).project(camera);
      label.style.transform = `translate(${((pos.x + 1) / 2) * vw - box.left}px, ${((1 - pos.y) / 2) * vh - box.top}px)`;
    }

    /* Products */
    const place = <T extends THREE.Object3D>(group: T | undefined, node: HTMLElement, spanW: number, spanH: number, draw: (s: Slot, scale: number, model: T) => void) => {
      if (!group) return;
      const s = slotOf(node);
      group.visible = s.visible;
      if (s.visible) draw(s, Math.min(s.w / spanW, s.h / spanH), group);
    };
    place(custom, el.products.custom, 2, 2.9, (s, k, custom) => {
      const at = (t * 0.45) % morph.length;
      const i = Math.floor(at);
      custom.setProfile(blend(morph[i], morph[(i + 1) % morph.length], smoothstep(at - i, 0.55, 1)));
      centre(custom, s, k, 0.25, -0.5 + s.travel * 1.6 + pointer.sx * 0.2, -0.2);
    });
    place(posalux, el.products.posalux, 4.4, 3.6, (s, k, posalux) => {
      posalux.position.set(s.x, s.y, 0);
      posalux.scale.setScalar(k);
      posalux.rotation.set(0.2, s.travel * 0.9 + pointer.sx * 0.15, 0);
    });
    place(flywheel, el.products.flywheel, 4.2, 4.2, (s, k, flywheel) => {
      flywheel.position.set(s.x, s.y, 0);
      flywheel.scale.setScalar(k);
      flywheel.rotation.set(-0.3, 0.6 - s.travel * 0.7 + pointer.sx * 0.15, 0);
      flywheel.rotor.rotation.z = -t * 1.1 - s.travel * 3;
    });
    place(reshape?.group, el.products.reshape, 4.1, 3.6, (s, k, group) => {
      if (!reshape) return;
      const { lap, worn } = reshape;
      group.position.set(s.x, s.y, 0);
      group.scale.setScalar(k);
      group.rotation.set(0.42, pointer.sx * 0.15, 0);
      lap.rotation.y = t * 9;
      // As it is lowered onto the wheel the worn edge is ground back to a clean point.
      const ground = still ? 1 : smoothstep(s.travel, -0.3, 0.15);
      worn.setProfile(blend(wornProfile, freshProfile, Math.round(ground * 40) / 40));
      worn.position.set(1.3, lerp(0.1, -0.64, smoothstep(s.travel, -0.75, -0.3)) + smoothstep(s.travel, 0.12, 0.45) * 0.7, 0.85);
    });

    /* Builder preview */
    place(built, el.builder, 2, 3, (s, k, built) => {
      if (builderNow.some((v, i) => Math.abs(v - builderTarget[i]) > 0.001)) {
        const q = still ? 1 : 1 - Math.exp(-9 * dt);
        builderNow = blend(builderNow, builderTarget, q);
      } else builderNow = builderTarget;
      built.setProfile(builderNow);
      turn.sx = ease(turn.sx, turn.x, 8);
      turn.sy = ease(turn.sy, turn.y, 8);
      centre(built, s, k, turn.sx, turn.sy, 0);
    });

    place(badge, el.contact, 3, 3, (s, k, badge) => {
      badge.position.set(s.x, s.y, 0);
      badge.scale.setScalar(k);
      badge.rotation.set(0.05 + pointer.sy * 0.2, Math.sin(t * 0.6) * 0.4 + s.travel * 1.6 + pointer.sx * 0.25, 0);
    });

    renderer.render(scene, camera);
  };

  let started = false;
  let last = performance.now();
  const tick = (now: number) => {
    if (document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frame(now / 1000, dt);
    if (started) return;
    started = true;
    performance.mark('first-3d-ready');
    on.onFirstFrame();
    buildRest().catch((error: unknown) => console.error('Some 3D models could not be built', error));
  };
  // Let the graphics card prepare the first tool's materials together, without blocking the page.
  const begin = () => {
    last = performance.now();
    renderer.setAnimationLoop(tick);
  };
  renderer.compileAsync(scene, camera).then(begin, begin);

  return {
    setBuilderProfile: (p) => { builderTarget = p; },
    turnBuilder: (dx, dy) => {
      turn.y += dx;
      turn.x = clamp(turn.x + dy, -1.1, 1.1);
    },
  };
}
