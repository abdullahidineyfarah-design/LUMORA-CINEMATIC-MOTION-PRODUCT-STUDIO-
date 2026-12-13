import { WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, AdditiveBlending, Group, Vector3, Vector2, SRGBColorSpace } from 'three';

const VERT = `
uniform float uTime, uSize, uPx, uIntro, uMouseOn; uniform vec2 uMouse;
attribute vec4 aSeed; varying vec3 vCol; varying float vA;
void main(){
  vec3 p=position; float ang=atan(p.y,p.x); float rad=length(p.xy);
  float a2=ang+uTime*(.05+aSeed.x*.1)*(1.+aSeed.y);
  float wob=sin(a2*5.+uTime*.8+aSeed.z*6.283)*.05+sin(a2*11.-uTime*.5)*.025;
  rad=(rad+wob)*mix(.15,1.,uIntro);
  vec3 q=vec3(cos(a2)*rad, sin(a2)*rad, p.z+sin(uTime*.6+aSeed.w*6.283)*.05);
  vec2 dm=q.xy-uMouse; float d=length(dm); float f=exp(-d*d*2.6)*uMouseOn;
  q.xy+=normalize(dm+1e-4)*f*.5; q.z+=f*.6;
  vec4 mv=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*uPx*(.55+aSeed.x*1.5)*(5.6/-mv.z)*(1.+f*1.4);
  float t=clamp(aSeed.y*.5+(sin(a2*2.+uTime*.3)*.5+.5)*.5,0.,1.);
  vCol=mix(vec3(1.,.28,.82), vec3(.5,.22,1.), t)*(1.+f*.8);
  vA=(.55+aSeed.w*.45)*uIntro;
}`;
const FRAG = `
varying vec3 vCol; varying float vA;
void main(){ vec2 c=gl_PointCoord-.5; float d=length(c); float a=smoothstep(.5,0.,d); a*=a; gl_FragColor=vec4(vCol*1.6, a*vA);
  #include <colorspace_fragment>
}`;

function gauss(r) { return (r() + r() + r() + r() - 2) / 2; }

export class RingField {
  constructor(canvas, { count = 12000, animate = true, seed = 3 } = {}) {
    this.canvas = canvas; this.animate = animate; this.t = 0; this.intro = 1;
    const r = this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    r.setClearColor(0x000000, 0); r.outputColorSpace = SRGBColorSpace;
    this.camZ = 6.2; this.fov = 40;
    this.scene = new Scene(); this.camera = new PerspectiveCamera(this.fov, 1, 0.1, 40); this.camera.position.z = this.camZ;
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const pos = new Float32Array(count * 3), sd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2, inner = rnd() < .3;
      const R = inner ? 1.28 + gauss(rnd) * .2 : 1.6 + gauss(rnd) * .11;
      pos[i * 3] = Math.cos(a) * R; pos[i * 3 + 1] = Math.sin(a) * R; pos[i * 3 + 2] = gauss(rnd) * (inner ? .25 : .08);
      sd.set([rnd(), rnd(), rnd(), inner ? rnd() * .5 : .4 + rnd() * .6], i * 4);
    }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aSeed', new Float32BufferAttribute(sd, 4));
    this.mat = new ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uSize: { value: 3.4 }, uPx: { value: 1 }, uIntro: { value: 1 }, uMouse: { value: new Vector2(9, 9) }, uMouseOn: { value: 0 } }
    });
    this.points = new Points(g, this.mat); this.points.frustumCulled = false;
    this.group = new Group(); this.group.add(this.points); this.scene.add(this.group);
    this.m = { x: 0, y: 0, sx: 0, sy: 0, on: 0, son: 0 }; this.w = this.h = 0;
    this.resize();
    if ('ResizeObserver' in window) new ResizeObserver(() => this.resize()).observe(canvas);
  }
  setPointer(nx, ny, on) { this.m.x = nx; this.m.y = ny; this.m.on = on ? 1 : 0; }
  resize() {
    const w = this.canvas.clientWidth || 300, h = this.canvas.clientHeight || 300;
    if (w === this.w && h === this.h) return; this.w = w; this.h = h;
    const dpr = Math.min(devicePixelRatio || 1, 2); this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.mat.uniforms.uPx.value = dpr;
    const pxPerUnit = h / (2 * this.camZ * Math.tan(this.fov * Math.PI / 360));
    this.baseScale = Math.min(w, h) * (w < 700 ? .4 : .36) / (1.6 * pxPerUnit);
    this.worldPerNdcY = this.camZ * Math.tan(this.fov * Math.PI / 360);
  }
  render(dt) {
    if (this.animate) this.t += dt;
    const m = this.m, u = this.mat.uniforms;
    m.sx += (m.x - m.sx) * Math.min(1, dt * 3); m.sy += (m.y - m.sy) * Math.min(1, dt * 3); m.son += (m.on - m.son) * Math.min(1, dt * 4);
    this.group.rotation.x = m.sy * -.45 + .25; this.group.rotation.y = m.sx * .55;
    this.group.scale.setScalar(this.baseScale * (.6 + .4 * this.intro));
    this.group.updateMatrixWorld(true);
    const wy = m.sy * this.worldPerNdcY, wx = m.sx * this.worldPerNdcY * this.camera.aspect;
    const v = new Vector3(wx, wy, 0); this.points.worldToLocal(v);
    u.uMouse.value.set(v.x, v.y); u.uMouseOn.value = m.son; u.uTime.value = this.t; u.uIntro.value = this.intro;
    this.renderer.render(this.scene, this.camera);
  }
}
