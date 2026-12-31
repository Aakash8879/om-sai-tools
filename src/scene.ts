import * as THREE from 'three';
import {
  Bangle, BANGLE_RADIUS, createMaterials, FACETS, Flywheel, lapWheel, medallion, shadowMaterial, sparkleTexture, studioEnvironment, Tool, WHEEL,
} from './models';
import { blend, tipProfile } from './tool-spec';

export type Turnable = 'builder' | 'bangle' | 'custom' | 'posalux' | 'flywheel' | 'reshape' | 'badge';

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
  /** The last facet is cut and the finished bangle is on show. */
  onFinished(finished: boolean): void;
  /** The first tool is on screen; the other models follow in the background. */
  onFirstFrame(): void;
}
export interface SceneHandle {
  setBuilderProfile(profile: number[]): void;
  /** Turns one model by hand, in radians. */
  turn(model: Turnable, dx: number, dy: number): void;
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
  const lamps: THREE.PointLight[] = [];
  // Close lights put a soft falloff across flat steel, which an environment map alone cannot.
  for (const [x, y, z, power] of [[-3.2, 2.6, 3.2, 70], [3.6, -0.6, 3.4, 45], [0.5, 3.2, 2.2, 30]]) {
    const lamp = new THREE.PointLight(0xfff6ea, power);
    lamp.position.set(x, y, z);
    lamps.push(lamp);
    scene.add(lamp);
  }

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  camera.position.z = 14;
  const viewH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);

  let vw = 1;
  let vh = 1;
  const resize = () => {
    if (vw === el.canvas.clientWidth && vh === el.canvas.clientHeight) return; // only the address bar moved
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
    const mount = new THREE.Group(); // turns the finished bangle on show
    const seat = half.clone().setZ(0.32);
    mount.position.copy(seat);
    mount.add(bangle);
    const chipMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.035), mats.gold, CHIPS);
    chipMesh.frustumCulled = false;
    const chips = Array.from({ length: CHIPS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }));
    const contactPoint = new THREE.Vector3(Math.cos(CONTACT), Math.sin(CONTACT), 0).multiplyScalar(BANGLE_RADIUS).add(seat);
    const star = sparkleTexture();
    const sparkles = bangle.glints.map(({ point, normal }) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: star, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      }));
      sprite.position.copy(point);
      sprite.visible = false;
      bangle.add(sprite);
      return { sprite, normal };
    });
    rig.add(wheel, mount, chipMesh);
    return { rig, wheel, home: wheel.position.clone(), mount, seat, bangle, sparkles, chipMesh, chips, contactPoint };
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

  /** How far each model has been turned by hand: target, and the smoothed value drawn. */
  const hand = (x = 0, y = 0) => ({ x, y, sx: x, sy: y });
  const turns: Record<Turnable, ReturnType<typeof hand>> = {
    builder: hand(0.12, -0.55), bangle: hand(), custom: hand(), posalux: hand(), flywheel: hand(), reshape: hand(), badge: hand(),
  };
  let showTurn = 0;
  let lastFinished = false;

  const shadowMat = shadowMaterial();
  const shadowShape = new THREE.PlaneGeometry(1, 1);
  const shadows = new Map<string, THREE.Mesh>();
  /** A soft pool of shade under a model, so it sits in the section instead of floating. */
  const shade = (key: string, x: number, y: number, width: number) => {
    let mesh = shadows.get(key);
    if (!mesh) {
      mesh = new THREE.Mesh(shadowShape, shadowMat);
      scene.add(mesh);
      shadows.set(key, mesh);
    }
    mesh.visible = width > 0.01;
    const behind = 0.9;
    const k = (camera.position.z + behind) / camera.position.z; // cancel the shift from sitting further back
    mesh.position.set(x * k, y * k, -behind);
    mesh.scale.set(width, width * 0.17, 1);
  };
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
  const facing = new THREE.Vector3();
  /** Directions a facet must face to flash: one per studio light, so a few always sparkle as the bangle turns. */
  const glintDirections = [[-0.8, 0.35, 0.5], [-0.35, 0.65, 0.7], [-0.2, 0.05, 1], [0.35, 0.6, 0.7], [0.8, 0.3, 0.5]]
    .map(([x, y, z]) => new THREE.Vector3(x, y, z).normalize());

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
    for (const h of Object.values(turns)) {
      h.sx = ease(h.sx, h.x, 8);
      h.sy = ease(h.sy, h.y, 8);
    }
    for (const mesh of shadows.values()) mesh.visible = false;

    /* The studio drifts slowly around the models, so highlights travel across the metal */
    scene.environmentRotation.y = Math.sin(t * 0.35) * 0.14 - 0.1 + pointer.sx * 0.06;
    lamps[0].position.x = -3.2 + Math.sin(t * 0.6) * 1.2;

    /* Cutting rig */
    const cutSlot = slotOf(el.cutSlot);
    const cutPin = pinned(el.cut);
    if (cutting) cutting.rig.visible = cutSlot.visible;
    if (cutting && cutSlot.visible) {
      const { rig, wheel, home, mount, seat, bangle, sparkles, chipMesh, chips, contactPoint } = cutting;
      const show = smoothstep(cutPin, 0.76, 0.92); // the finale: wheel leaves, bangle takes the stage
      const fit = Math.min(cutSlot.w / 5.4, cutSlot.h / 5.5);
      rig.position.set(cutSlot.x, cutSlot.y, 0);
      rig.scale.setScalar(fit * lerp(1, 1.45, show));
      rig.rotation.set(0.3 + pointer.sy * 0.08, -0.5 + pointer.sx * 0.12, 0);
      const running = cutPin > 0.04 && cutPin < 0.74;
      if (running && !still) spin -= dt * 13;
      else spin = ease(spin, Math.round(spin / TAU) * TAU, 7);
      wheel.rotor.rotation.z = spin;
      cutAmount = ease(cutAmount, clamp((cutPin - 0.05) / 0.67, 0, 1), 7);
      const facets = Math.round(cutAmount * FACETS);
      bangle.setCut(facets / FACETS);
      bangle.rotation.z = CONTACT - cutAmount * TAU;
      if (facets !== lastFacets) on.onFacets((lastFacets = facets));

      wheel.visible = show < 1;
      wheel.position.set(home.x - show * 4.5, home.y + show * 4.5, home.z);
      mount.position.copy(seat).multiplyScalar(1 - show);
      showTurn = show > 0 ? showTurn + (still ? 0 : dt * 0.5) : 0;
      mount.rotation.set(show * (0.25 + turns.bangle.sx), show * (0.75 + showTurn + turns.bangle.sy), 0);
      const finished = show > 0.5 && facets === FACETS;
      if (finished !== lastFinished) on.onFinished((lastFinished = finished));
      if (show > 0) shade('bangle', cutSlot.x, cutSlot.y - fit * 2.45, fit * 4.2 * show);

      // Facets flash as they turn through the light, the way cut gold does.
      rig.updateMatrixWorld(true);
      for (const { sprite, normal } of sparkles) {
        let flash = 0;
        if (show > 0.3) {
          facing.copy(normal).transformDirection(bangle.matrixWorld);
          for (const light of glintDirections) flash = Math.max(flash, facing.dot(light));
          flash **= 90;
        }
        sprite.visible = flash > 0.03;
        sprite.material.opacity = Math.min(1, flash * 1.4) * show;
        sprite.scale.setScalar(0.25 + flash * 0.65);
      }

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
      shade('traveller', lerp(a.x, b.x, toAnatomy), lerp(a.y - heroScale * 1.4, b.y - partScale * 1.95, toAnatomy),
        lerp(heroScale * 2.1, partScale * 2, toAnatomy) * landed * (1 - toWheel));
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
      // The screw is hidden inside the shank until it slides out
      const shown = labelsOn && (part !== 'screw' || explode > 2.5);
      label.classList.toggle('on', shown);
      if (!shown) continue;
      pos.copy(traveller.anchor(part)).applyMatrix4(traveller.matrixWorld).project(camera);
      label.style.transform = `translate(${((pos.x + 1) / 2) * vw - box.left}px, ${((1 - pos.y) / 2) * vh - box.top}px)`;
    }

    /* Products */
    const place = <T extends THREE.Object3D>(key: Turnable, group: T | undefined, node: HTMLElement, spanW: number, spanH: number, draw: (s: Slot, scale: number, model: T) => void) => {
      if (!group) return;
      const s = slotOf(node);
      group.visible = s.visible;
      if (!s.visible) return;
      const k = Math.min(s.w / spanW, s.h / spanH);
      draw(s, k, group);
      shade(key, s.x, s.y - k * spanH * 0.49, k * spanW * 0.95);
    };
    place('custom', custom, el.products.custom, 2, 2.9, (s, k, custom) => {
      const at = (t * 0.45) % morph.length;
      const i = Math.floor(at);
      custom.setProfile(blend(morph[i], morph[(i + 1) % morph.length], smoothstep(at - i, 0.55, 1)));
      centre(custom, s, k, 0.25 + turns.custom.sx, -0.5 + s.travel * 1.6 + pointer.sx * 0.2 + turns.custom.sy, -0.2);
    });
    place('posalux', posalux, el.products.posalux, 4.4, 3.6, (s, k, posalux) => {
      posalux.position.set(s.x, s.y, 0);
      posalux.scale.setScalar(k);
      posalux.rotation.set(0.2 + turns.posalux.sx, s.travel * 0.9 + pointer.sx * 0.15 + turns.posalux.sy, 0);
    });
    place('flywheel', flywheel, el.products.flywheel, 4.2, 4.2, (s, k, flywheel) => {
      flywheel.position.set(s.x, s.y, 0);
      flywheel.scale.setScalar(k);
      flywheel.rotation.set(-0.3 + turns.flywheel.sx, 0.6 - s.travel * 0.7 + pointer.sx * 0.15 + turns.flywheel.sy, 0);
      flywheel.rotor.rotation.z = -t * 1.1 - s.travel * 3;
    });
    place('reshape', reshape?.group, el.products.reshape, 4.1, 3.6, (s, k, group) => {
      if (!reshape) return;
      const { lap, worn } = reshape;
      group.position.set(s.x, s.y, 0);
      group.scale.setScalar(k);
      group.rotation.set(0.42 + turns.reshape.sx * 0.5, pointer.sx * 0.15 + turns.reshape.sy, 0);
      lap.rotation.y = t * 9;
      // As it is lowered onto the wheel the worn edge is ground back to a clean point.
      const ground = still ? 1 : smoothstep(s.travel, -0.3, 0.15);
      worn.setProfile(blend(wornProfile, freshProfile, Math.round(ground * 40) / 40));
      worn.position.set(1.3, lerp(0.1, -0.64, smoothstep(s.travel, -0.75, -0.3)) + smoothstep(s.travel, 0.12, 0.45) * 0.7, 0.85);
    });

    /* Builder preview */
    place('builder', built, el.builder, 2, 3, (s, k, built) => {
      if (builderNow.some((v, i) => Math.abs(v - builderTarget[i]) > 0.001)) {
        const q = still ? 1 : 1 - Math.exp(-9 * dt);
        builderNow = blend(builderNow, builderTarget, q);
      } else builderNow = builderTarget;
      built.setProfile(builderNow);
      centre(built, s, k, turns.builder.sx, turns.builder.sy, 0);
    });

    place('badge', badge, el.contact, 3, 3, (s, k, badge) => {
      badge.position.set(s.x, s.y, 0);
      badge.scale.setScalar(k);
      badge.rotation.set(0.05 + pointer.sy * 0.2 + turns.badge.sx, Math.sin(t * 0.6) * 0.4 + s.travel * 1.6 + pointer.sx * 0.25 + turns.badge.sy, 0);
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
    turn: (model, dx, dy) => {
      const h = turns[model];
      h.y += dx;
      h.x = clamp(h.x + dy, -1.1, 1.1);
    },
  };
}
