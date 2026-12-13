import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, Float32BufferAttribute, MeshPhysicalMaterial, Mesh, Group,
  PMREMGenerator, Color, SphereGeometry, ShaderMaterial, BackSide, DoubleSide, PlaneGeometry, MeshBasicMaterial,
  DirectionalLight, ACESFilmicToneMapping, SRGBColorSpace
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let sharedGeo;
// Inflated "pillow" four-point star: polar grid over a pinched superellipse outline, mirrored front/back.
export function starGeometry() {
  if (sharedGeo) return sharedGeo;
  const NT = 192, NS = 40, A = 0.72, T = 0.34, pos = [], idx = [];
  const rOf = th => Math.pow(Math.pow(Math.abs(Math.cos(th)), A) + Math.pow(Math.abs(Math.sin(th)), A), -1 / A);
  for (let side = 0; side < 2; side++) {
    const sg = side ? -1 : 1;
    for (let j = 0; j <= NS; j++) {
      const u = j / NS, s = 1 - Math.pow(1 - u, 1.0);
      for (let i = 0; i < NT; i++) {
        const th = i / NT * Math.PI * 2, r = rOf(th) * s;
        const z = sg * T * Math.pow(Math.max(0, 1 - s * s), 0.5) * (0.55 + 0.45 * (1 - Math.pow(rOf(th), 1)) * 0 + 0.45 * Math.pow(1 - s, 0.35));
        pos.push(Math.cos(th) * r, Math.sin(th) * r, z);
      }
    }
  }
  const ring = NT, layer = (NS + 1) * NT;
  for (let side = 0; side < 2; side++) {
    for (let j = 0; j < NS; j++) for (let i = 0; i < NT; i++) {
      const a = side * layer + j * ring + i, b = side * layer + j * ring + (i + 1) % NT, c = a + ring, d = b + ring;
      if (side) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
  }
  let g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g = mergeVertices(g, 1e-4); g.computeVertexNormals();
  return (sharedGeo = g);
}

function makeEnv(renderer) {
  const pm = new PMREMGenerator(renderer), sc = new Scene();
  sc.add(new Mesh(new SphereGeometry(50, 32, 16), new ShaderMaterial({
    side: BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; void main(){ float y=vP.y*.5+.5; vec3 bot=vec3(.16,.03,.42); vec3 mid=vec3(.015,.008,.05); vec3 top=vec3(.5,.32,.95); vec3 c=mix(bot,mid,smoothstep(0.,.42,y)); c=mix(c,top,smoothstep(.62,1.,y)); gl_FragColor=vec4(c,1.); }'
  })));
  const panel = (w, h, pos, col, k) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(col).multiplyScalar(k), side: DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); sc.add(m);
  };
  panel(34, 7, [0, 22, 10], 0xffffff, 7);
  panel(4, 30, [-26, 2, 8], 0xc8ff2e, 6);
  panel(4, 30, [26, 0, -4], 0xff4fd8, 4.5);
  panel(20, 3, [0, -15, 18], 0x9d6bff, 3.5);
  panel(10, 10, [0, 6, -32], 0xffffff, 3);
  panel(8, 20, [18, 8, 22], 0xffffff, 3.2);
  const rt = pm.fromScene(sc, 0.02); pm.dispose();
  return rt.texture;
}

export class StarView {
  constructor(canvas, { idle = true, touch = false } = {}) {
    this.canvas = canvas; this.idle = idle; this.visible = false;
    const r = this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = SRGBColorSpace;
    r.setClearColor(0x000000, 0);
    this.scene = new Scene(); this.camera = new PerspectiveCamera(28, 1, 0.1, 50); this.camera.position.set(0, 0, 7.2);
    this.scene.environment = makeEnv(r);
    const mat = new MeshPhysicalMaterial({ color: 0xf6f3ff, metalness: 1, roughness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.04, envMapIntensity: 1.5 });
    this.mesh = new Mesh(starGeometry(), mat);
    this.group = new Group(); this.group.add(this.mesh); this.scene.add(this.group);
    const l1 = new DirectionalLight(0xc8ff2e, 2.4); l1.position.set(-3, 1.5, 3); this.scene.add(l1);
    const l2 = new DirectionalLight(0xb57bff, 2.2); l2.position.set(3, -1, 4); this.scene.add(l2);
    this.rot = { x: 0.12, y: -0.5 }; this.vel = { x: 0, y: 0 }; this.dragging = false; this.t = 0; this.last = null;
    this.keys = 0;
    this._bind(touch);
    this.resize();
    if ('ResizeObserver' in window) new ResizeObserver(() => this.resize()).observe(canvas);
  }
  _bind(touch) {
    const c = this.canvas;
    c.addEventListener('pointerdown', e => {
      this.dragging = true; this.last = { x: e.clientX, y: e.clientY, t: performance.now() };
      c.setPointerCapture(e.pointerId); c.classList.add('is-grabbing'); this.vel.x = this.vel.y = 0; this.hit = true;
    });
    c.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      const dx = e.clientX - this.last.x, dy = e.clientY - this.last.y, now = performance.now(), dt = Math.max(1, now - this.last.t);
      const mouse = e.pointerType === 'mouse';
      this.rot.y += dx * 0.012; if (mouse) this.rot.x += dy * 0.009;
      this.vel.y = dx * 0.012 / dt * 1000 * 0.6 + this.vel.y * 0.4; this.vel.x = mouse ? dy * 0.009 / dt * 1000 * 0.6 + this.vel.x * 0.4 : 0;
      this.last = { x: e.clientX, y: e.clientY, t: now };
    });
    const end = e => { this.dragging = false; c.classList.remove('is-grabbing'); try { c.releasePointerCapture(e.pointerId); } catch (_) {} };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('keydown', e => {
      const k = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
      if (!k) return; e.preventDefault(); this.vel.x += k[0] * 4; this.vel.y += k[1] * 5;
    });
  }
  resize() {
    const w = this.canvas.clientWidth || 300, h = this.canvas.clientHeight || 300;
    if (w === this._w && h === this._h) return; this._w = w; this._h = h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.needs = true;
  }
  render(dt) {
    this.t += dt;
    if (!this.dragging) {
      this.rot.y += this.vel.y * dt; this.rot.x += this.vel.x * dt;
      const d = Math.exp(-dt * 2.6); this.vel.y *= d; this.vel.x *= d;
      if (this.idle) this.rot.y += dt * 0.32;
      this.rot.x += (0.12 - this.rot.x) * Math.min(1, dt * 1.4);
    }
    this.rot.x = Math.max(-1.1, Math.min(1.1, this.rot.x));
    this.group.rotation.set(this.rot.x, this.rot.y, 0);
    this.group.position.y = this.idle ? Math.sin(this.t * 0.9) * 0.06 : 0;
    this.renderer.render(this.scene, this.camera);
  }
}
