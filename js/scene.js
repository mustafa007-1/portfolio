/*
 * The 3D layer behind the page (three.js).
 * Every object is tied to an empty <div data-thing="..."> in index.html: it takes that div's place and size,
 * so the page layout decides where the objects go. World units are 100 CSS pixels at z = 0.
 */
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const SUN = 0xf5b335;
const CREAM = 0xf6f1e4;
const DARK = 0x23261f;
const CLAY = 0xd8431c;
const FAR = 22; // distance from the camera to z = 0
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ease = (x) => 1 - (1 - clamp(x, 0, 1)) ** 4;

// Tone mapping washes bright colours out, so the paint is deeper than the page's own marigold.
const GOLD = 0xf09a08;
const paint = (color, extra) => new THREE.MeshStandardMaterial({ color: color === SUN ? GOLD : color, roughness: 0.32, metalness: 0.08, ...extra });
const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
};
function rounded(w, h, r) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2).lineTo(w / 2 - r, -h / 2).absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0)
    .lineTo(w / 2, h / 2 - r).absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2)
    .lineTo(-w / 2 + r, h / 2).absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI)
    .lineTo(-w / 2, -h / 2 + r).absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function slab(shape, depth, bevel = 0.05) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  return g;
}
function drawn(w, h, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(canvas.getContext('2d'));
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- The objects, each about 2 units wide ----------

const things = {
  /** PakkaPata: a map pin. */
  pin() {
    const g = new THREE.Group();
    const profile = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 0.64;
      profile.push(new THREE.Vector2(Math.sin(a) * 0.78, 0.45 + Math.cos(a) * 0.78));
    }
    profile.push(new THREE.Vector2(0.06, -1.18), new THREE.Vector2(0, -1.22));
    g.add(mesh(new THREE.LatheGeometry(profile, 48), paint(SUN, { side: THREE.DoubleSide })));
    const eye = mesh(new THREE.CylinderGeometry(0.33, 0.33, 1.62, 40), paint(CREAM), 0, 0.45, 0);
    eye.rotation.x = Math.PI / 2;
    g.add(eye);
    return g;
  },
  /** Hivewreck: a game controller. */
  pad() {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(-0.55, 0.5).bezierCurveTo(-1.05, 0.58, -1.15, 0.1, -1.24, -0.42).bezierCurveTo(-1.3, -0.86, -0.86, -0.92, -0.62, -0.42)
      .bezierCurveTo(-0.5, -0.2, 0.5, -0.2, 0.62, -0.42).bezierCurveTo(0.86, -0.92, 1.3, -0.86, 1.24, -0.42)
      .bezierCurveTo(1.15, 0.1, 1.05, 0.58, 0.55, 0.5).lineTo(-0.55, 0.5);
    g.add(new THREE.Mesh(slab(s, 0.3, 0.1), paint(CREAM)));
    const dark = paint(DARK);
    g.add(mesh(new THREE.BoxGeometry(0.42, 0.14, 0.1), dark, -0.68, 0.16, 0.28), mesh(new THREE.BoxGeometry(0.14, 0.42, 0.1), dark, -0.68, 0.16, 0.28));
    const dot = new THREE.CylinderGeometry(0.09, 0.09, 0.12, 24).rotateX(Math.PI / 2);
    for (const [x, y, c] of [[0.68, 0.32, SUN], [0.68, 0, CLAY], [0.52, 0.16, DARK], [0.84, 0.16, DARK]]) g.add(mesh(dot, paint(c), x, y, 0.28));
    for (const x of [-0.27, 0.27]) {
      g.add(mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.2, 24).rotateX(Math.PI / 2), dark, x, -0.08, 0.3), mesh(new THREE.SphereGeometry(0.15, 28, 16).scale(1, 1, 0.5), dark, x, -0.08, 0.42));
    }
    return g;
  },
  /** Tracker: a phone with a reminder on it. */
  phone() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(slab(rounded(1.24, 2.4, 0.22), 0.12, 0.05), paint(0x3b4034, { metalness: 0.6, roughness: 0.25 })));
    const screen = drawn(496, 960, (c) => {
      c.fillStyle = '#f6f1e4'; c.fillRect(0, 0, 496, 960);
      c.fillStyle = '#23261f'; c.font = '700 64px "Mona Sans", sans-serif'; c.fillText('Today', 48, 150);
      [['Dawai', '5:00 pm', '#f5b335'], ['Class', '7:00 pm', '#d9d5c4'], ['Kiraya', 'Rs 25,000', '#d9d5c4']].forEach(([a, b, color], i) => {
        c.fillStyle = color; c.beginPath(); c.roundRect(36, 210 + i * 190, 424, 160, 30); c.fill();
        c.fillStyle = '#23261f'; c.font = '700 48px "Mona Sans", sans-serif'; c.fillText(a, 70, 280 + i * 190);
        c.font = '500 40px "Mona Sans", sans-serif'; c.fillText(b, 70, 338 + i * 190);
      });
    });
    const shape = new THREE.ShapeGeometry(rounded(1.14, 2.3, 0.18), 16);
    const uv = shape.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.14 + 0.5, uv.getY(i) / 2.3 + 0.5);
    g.add(mesh(shape, new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }), 0, 0, 0.116));
    return g;
  },
  /** RoadScan and SarakNama: a traffic cone. */
  cone() {
    const g = new THREE.Group();
    const orange = paint(CLAY);
    const ring = (y0, y1, m, grow = 0) => {
      const at = (y) => 0.7 - (y + 1) * 0.295 + grow;
      return mesh(new THREE.CylinderGeometry(at(y1), at(y0), y1 - y0, 48, 1), m, 0, (y0 + y1) / 2, 0);
    };
    g.add(ring(-0.95, 1.1, orange), ring(-0.45, -0.05, paint(CREAM), 0.012), ring(0.3, 0.6, paint(CREAM), 0.012));
    const base = new THREE.Mesh(slab(rounded(1.8, 1.8, 0.25), 0.1, 0.05), orange);
    base.rotation.x = Math.PI / 2;
    base.position.y = -1.02;
    g.add(base);
    return g;
  },
  /** VELOQ: a browser window. */
  browser() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(slab(rounded(2.7, 1.9, 0.14), 0.12, 0.05), paint(CREAM)));
    g.add(mesh(slab(rounded(2.5, 1.3, 0.06), 0.04, 0.02), paint(DARK), 0, -0.2, 0.12));
    [CLAY, SUN, 0x8a9a62].forEach((c, i) => g.add(mesh(new THREE.SphereGeometry(0.075, 24, 16), paint(c), -1.15 + i * 0.22, 0.72, 0.12)));
    g.add(mesh(slab(rounded(1.1, 0.24, 0.05), 0.08, 0.03), paint(SUN), -0.5, 0.12, 0.24));
    for (const [y, w] of [[-0.24, 0.9], [-0.44, 0.7]]) g.add(mesh(slab(rounded(w, 0.09, 0.04), 0.04, 0.02), paint(0xc3c2b0), -0.6 + (w - 0.9) / 2, y, 0.2));
    g.add(mesh(slab(rounded(0.78, 0.92, 0.08), 0.1, 0.03), paint(CLAY), 0.72, -0.2, 0.3));
    return g;
  },
  /** About: a graduation cap. */
  cap() {
    const g = new THREE.Group();
    const cloth = paint(0x4a503f, { roughness: 0.6 });
    const board = new THREE.Mesh(slab(rounded(1.9, 1.9, 0.05), 0.07, 0.03), cloth);
    board.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
    board.position.y = 0.36;
    g.add(board, mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.55, 48), cloth, 0, 0.02, 0));
    const gold = paint(SUN);
    g.add(mesh(new THREE.SphereGeometry(0.09, 24, 16), gold, 0, 0.44, 0));
    const cord = new THREE.CatmullRomCurve3([[0, 0.45, 0], [0.5, 0.46, 0.42], [0.86, 0.38, 0.74], [0.9, -0.1, 0.78]].map((p) => new THREE.Vector3(...p)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(cord, 40, 0.028, 10), gold), mesh(new THREE.ConeGeometry(0.11, 0.42, 24), gold, 0.9, -0.28, 0.78));
    return g;
  },
  /** Contact, and the parser: a speech bubble. */
  bubble() {
    const g = new THREE.Group();
    const s = rounded(2.3, 1.45, 0.4);
    g.add(new THREE.Mesh(slab(s, 0.3, 0.09), paint(SUN)));
    const tail = new THREE.Shape();
    tail.moveTo(-0.75, -0.6).lineTo(-0.15, -0.6).lineTo(-0.85, -1.2).lineTo(-0.75, -0.6);
    g.add(new THREE.Mesh(slab(tail, 0.3, 0.09), paint(SUN)));
    const word = drawn(1024, 512, (c) => {
      c.fillStyle = '#23261f'; c.font = '800 230px "Mona Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Salam', 512, 266, 900);
    });
    g.add(mesh(new THREE.PlaneGeometry(2.1, 1.05), new THREE.MeshBasicMaterial({ map: word, transparent: true, toneMapped: false }), 0, 0, 0.245));
    return g;
  },
};

/** The portrait: a coin with a glowing rim, a halo behind it and two rings around it. Radius 1. */
function portrait(photo) {
  const g = new THREE.Group();
  const coin = new THREE.Group();
  photo.colorSpace = THREE.SRGBColorSpace;
  photo.anisotropy = 8;
  coin.add(mesh(new THREE.CircleGeometry(0.985, 128), new THREE.MeshBasicMaterial({ map: photo, toneMapped: false }), 0, 0, 0.05));
  const rim = new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0xe08a00, emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.4 });
  coin.add(mesh(new THREE.TorusGeometry(1, 0.028, 20, 160), rim, 0, 0, 0.04));
  coin.add(mesh(new THREE.CylinderGeometry(1, 1, 0.1, 128).rotateX(Math.PI / 2), paint(0x8f6413, { metalness: 0.5 }), 0, 0, -0.01));
  g.add(coin);

  const light = drawn(512, 512, (c) => {
    const f = c.createRadialGradient(256, 256, 0, 256, 256, 256);
    for (const [at, a] of [[0, 0.95], [0.5, 0.8], [0.6, 0.42], [0.75, 0.15], [1, 0]]) f.addColorStop(at, `rgba(245,160,40,${a})`);
    c.fillStyle = f; c.fillRect(0, 0, 512, 512);
  });
  const halo = mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: light, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 0, 0, -0.6);
  g.add(halo);

  const orbits = [[1.24, 1.16, -0.3, 0.6], [1.36, 1.24, 0.36, -0.42]].map(([radius, tilt, lean, speed]) => {
    const o = new THREE.Group();
    o.rotation.set(-tilt, 0, 0);
    const holder = new THREE.Group();
    holder.rotation.z = lean;
    holder.add(o);
    o.add(new THREE.Mesh(new THREE.TorusGeometry(radius, 0.006, 10, 200), new THREE.MeshBasicMaterial({ color: SUN, transparent: true, opacity: 0.75, toneMapped: false })));
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffdf9a, toneMapped: false }));
    o.add(bead);
    g.add(holder);
    return { bead, radius, speed };
  });
  return { group: g, coin, halo, orbits };
}

/** The texture: a grid on a far wall, lit where the portrait and the pointer are. */
function wall() {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { sun: { value: new THREE.Color(SUN) }, lamp: { value: new THREE.Vector2() }, hand: { value: new THREE.Vector2(99, 99) }, scroll: { value: 0 }, power: { value: 1 } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 p; uniform vec3 sun; uniform vec2 lamp, hand; uniform float scroll, power;
      float lines(vec2 q, float width){ vec2 d = abs(fract(q) - 0.5); vec2 w = fwidth(q); vec2 l = smoothstep(0.5 - w * width, vec2(0.5), d); return max(l.x, l.y); }
      void main(){
        vec2 q = (p + vec2(0.0, -scroll)) / 0.58;
        float g = lines(q, 1.3);
        float near = exp(-dot(p - lamp, p - lamp) / 42.0) * power;
        float touch = exp(-dot(p - hand, p - hand) / 9.0);
        vec3 c = mix(vec3(0.62, 0.62, 0.54), sun, clamp(near * 1.2 + touch, 0.0, 1.0));
        float a = g * (0.055 + 0.23 * near + 0.28 * touch) + 0.10 * near + 0.05 * touch;
        gl_FragColor = vec4(c, a);
      }`,
  });
  return mesh(new THREE.PlaneGeometry(90, 60), material, 0, 0, -7);
}

/** Dust in the light, and faint scraps of what I type all day. */
function dust(count) {
  const at = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) at.set([(Math.random() - 0.5) * 34, (Math.random() - 0.5) * 26, -6 + Math.random() * 14], i * 3);
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3));
  const round = drawn(64, 64, (c) => {
    const f = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, '#fff'); f.addColorStop(0.35, 'rgba(255,255,255,.7)'); f.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = f; c.fillRect(0, 0, 64, 64);
  });
  return new THREE.Points(g, new THREE.PointsMaterial({ map: round, color: 0xffc65c, size: 0.12, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
}
const SCRAPS = ['kal shaam 5 baje', 'model.predict(frame)', 'dhai hazar', 'void Update()', '@Composable', 'import torch', 'git push', 'parson subah'];
function scraps() {
  const g = new THREE.Group();
  SCRAPS.forEach((text, i) => {
    const map = drawn(1024, 128, (c) => { c.fillStyle = '#f6f1e4'; c.font = '600 72px "Mona Sans", sans-serif'; c.textBaseline = 'middle'; c.fillText(text, 8, 64); });
    const m = mesh(new THREE.PlaneGeometry(5.6, 0.7), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.055, depthWrite: false }), -11 + ((i * 7.3) % 22), 7 - i * 2.05, -4 - (i % 3));
    m.userData.home = m.position.clone();
    g.add(m);
  });
  return g;
}

// ---------- Running it ----------

export async function start(canvas, { still }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  const key = new THREE.DirectionalLight(0xffe2ae, 2.6);
  key.position.set(-6, 9, 10);
  const edge = new THREE.DirectionalLight(SUN, 2.2);
  edge.position.set(8, -2, -6);
  scene.add(key, edge);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

  const [photo] = await Promise.all([new THREE.TextureLoader().loadAsync(canvas.dataset.photo), document.fonts.load('700 40px "Mona Sans"')]);
  const face = portrait(photo);
  const grid = wall();
  const small = innerWidth < 700;
  const specks = dust(small ? 130 : 280);
  const words = scraps();
  scene.add(face.group, grid, specks, words);

  const placed = [...document.querySelectorAll('[data-thing]')].map((el, i) => {
    const kind = el.dataset.thing;
    const object = kind === 'portrait' ? face.group : things[kind]();
    if (kind !== 'portrait') scene.add(object);
    return { el, kind, object, z: Number(el.dataset.z ?? 0), turn: Number(el.dataset.turn ?? 0), seed: i * 1.7, hero: Boolean(el.closest('.hero')) };
  });
  const chips = [...document.querySelectorAll('.chip')];

  let W = 0;
  let H = 0;
  let ratio = Math.min(devicePixelRatio, small ? 1.75 : 2);
  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = (2 * Math.atan(H / 200 / FAR) * 180) / Math.PI; // 1 unit = 100 px at z = 0
    camera.updateProjectionMatrix();
  }

  const aim = { x: 0, y: 0 };
  const eye = { x: 0, y: 0 };
  const hand = new THREE.Vector2(99, 99);
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    aim.x = (e.clientX / W) * 2 - 1;
    aim.y = 1 - (e.clientY / H) * 2;
    const k = (FAR + 7) / FAR / 100;
    hand.set((e.clientX - W / 2) * k, (H / 2 - e.clientY) * k);
    grid.material.uniforms.hand.value.copy(hand);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { aim.x = aim.y = 0; grid.material.uniforms.hand.value.set(99, 99); });

  const born = performance.now();
  function frame(now) {
    const t = still ? 3 : now / 1000;
    const age = still ? 9 : (now - born) / 1000;
    eye.x += (aim.x - eye.x) * 0.06;
    eye.y += (aim.y - eye.y) * 0.06;
    camera.position.set(eye.x * 1.1, eye.y * 0.7, FAR);
    camera.lookAt(0, 0, 0);
    const y = scrollY / 100;

    for (const p of placed) {
      const r = p.el.getBoundingClientRect();
      const shown = r.width > 0 && r.bottom > -300 && r.top < H + 300;
      p.object.visible = shown;
      if (!shown) continue;
      const k = (FAR - p.z) / FAR / 100;
      const x = (r.left + r.width / 2 - W / 2) * k;
      const up = (H / 2 - r.top - r.height / 2) * k;
      const away = clamp((H / 2 - r.top - r.height / 2) / H, -1, 1); // 0 when it is in the middle of the screen
      if (p.kind === 'portrait') {
        const size = (r.width / 200) * (0.6 + 0.4 * ease(age / 1.1));
        p.object.position.set(x, up, 0);
        p.object.scale.setScalar(size);
        const spin = (1 - ease(age / 1.9)) * Math.PI * -2;
        face.coin.rotation.set(-eye.y * 0.28 + Math.sin(t * 0.7) * 0.03, spin + eye.x * 0.42 + Math.sin(t * 0.55) * 0.09 + clamp(scrollY / H, 0, 1) * 0.9, 0);
        face.halo.material.opacity = ease((age - 0.5) / 1.4) * (0.72 + 0.1 * Math.sin(t * 1.3));
        for (const o of face.orbits) {
          const a = t * o.speed;
          o.bead.position.set(Math.cos(a) * o.radius, Math.sin(a) * o.radius, 0);
        }
        const lamp = (FAR + 7) / FAR;
        grid.material.uniforms.lamp.value.set(x * lamp, up * lamp);
      } else {
        const out = p.hero ? ease((age - 0.7 - p.seed * 0.06) / 1.2) : 1;
        const home = placed[0].object.position;
        const bob = Math.sin(t * 0.9 + p.seed * 2) * 0.12;
        p.object.position.set(p.hero ? home.x + (x - home.x) * out : x, p.hero ? home.y + (up - home.y) * out + bob : up + bob, p.z);
        p.object.scale.setScalar(Math.max(0.001, (r.width / 200) * ((FAR - p.z) / FAR) * out));
        p.object.rotation.set(Math.sin(t * 0.6 + p.seed) * 0.14 - eye.y * 0.35 + away * 0.5 + 0.12, p.turn + Math.sin(t * 0.45 + p.seed) * 0.3 + eye.x * 0.5 - away * (p.hero ? 0.5 : 1.3), Math.sin(t * 0.5 + p.seed * 3) * 0.08);
      }
    }
    grid.material.uniforms.scroll.value = y * 0.55;
    grid.material.uniforms.power.value = placed[0].object.visible ? ease((age - 0.4) / 1.6) : 0;
    specks.rotation.y = t * 0.012;
    specks.position.y = (y * 0.75) % 13;
    for (const m of words.children) {
      const h = m.userData.home;
      m.position.set(h.x + Math.sin(t * 0.12 + h.y) * 0.8, ((((h.y + y * 0.6 + 9) % 18) + 18) % 18) - 9, h.z);
    }
    chips.forEach((chip, i) => {
      const depth = 14 + i * 9;
      const pop = still ? 1 : ease((age - 1.2 - i * 0.18) / 0.8);
      chip.style.opacity = pop;
      chip.style.transform = `translate3d(${-eye.x * depth}px, ${eye.y * depth + Math.sin(t * 1.1 + i * 2) * 6 + (1 - pop) * 24}px, 0)`;
    });
    renderer.render(scene, camera);
  }

  resize();
  frame(performance.now());
  document.documentElement.classList.add('three');

  if (still) {
    // Less motion: the same picture, redrawn only when the page moves.
    let due = 0;
    const redraw = () => { cancelAnimationFrame(due); due = requestAnimationFrame(frame); };
    addEventListener('scroll', redraw, { passive: true });
    addEventListener('resize', () => { resize(); redraw(); });
    return;
  }
  let slow = 0;
  let last = 0;
  renderer.setAnimationLoop((now) => {
    // A device that can't keep up gets fewer pixels.
    if (last && now - last > 34 && now - last < 300) slow += 1; else slow = Math.max(0, slow - 0.25);
    if (slow > 45 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); slow = 0; resize(); }
    last = now;
    frame(now);
  });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { last = 0; });
}
