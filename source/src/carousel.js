import { WebGLRenderer, Scene, PerspectiveCamera, PlaneGeometry, Mesh, ShaderMaterial, CanvasTexture, SRGBColorSpace, Group, DoubleSide } from 'three';

const TAU = Math.PI * 2;
const VERT = `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*mv; }`;
const FRAG = `
uniform sampler2D uMap; uniform sampler2D uMapB; uniform float uMix, uAlpha, uRadius, uAspect, uSheen;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
float sdRound(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  vec2 p=(vUv-.5)*vec2(uAspect,1.);
  float d=sdRound(p, vec2(uAspect*.5,.5), uRadius);
  float aa=max(fwidth(d),1e-4);
  float mask=1.-smoothstep(-aa,aa,d);
  if(mask<.01) discard;
  vec3 col=mix(texture2D(uMap,vUv).rgb, texture2D(uMapB,vUv).rgb, uMix);
  if(!gl_FrontFacing){
    col=mix(vec3(.05,.015,.16), vec3(.2,.08,.5), smoothstep(0.,1.,vUv.y));
    col+=vec3(.78,1.,.18)*smoothstep(.012,.0,abs(abs(p.x)-.0))*.0;
  }
  float s=exp(-pow((vUv.x*.8+vUv.y*.35-uSheen)*4.2,2.));
  col+=s*.1;
  float rim=smoothstep(-.012,-.003,d)*mask;
  col=mix(col,vec3(1.),rim*.22);
  gl_FragColor=vec4(col, mask*uAlpha);
  #include <colorspace_fragment>
}`;

export class Carousel {
  constructor(canvas) {
    this.canvas = canvas; this.fov = 35; this.camZ = 8;
    const r = this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setClearColor(0x000000, 0); r.outputColorSpace = SRGBColorSpace;
    this.scene = new Scene(); this.camera = new PerspectiveCamera(this.fov, 1, 0.1, 60);
    this.group = new Group(); this.scene.add(this.group);
    this.geo = new PlaneGeometry(1, 1); this.cards = [];
    this.m = { upp: 0.01, cw: 1, ch: 1, R: 2 };
    this.mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    this.ready = false;
  }
  tex(canvas) {
    const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
  }
  build(heroCanvas, cardCanvases) {
    const heroT = this.tex(heroCanvas), tx = cardCanvases.map(c => this.tex(c));
    this.cards = tx.map((t, i) => {
      const mat = new ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: DoubleSide,
        uniforms: { uMap: { value: i === 0 ? heroT : t }, uMapB: { value: t }, uMix: { value: i === 0 ? 0 : 1 }, uAlpha: { value: 0 }, uRadius: { value: .04 }, uAspect: { value: .711 }, uSheen: { value: .5 } }
      });
      const m = new Mesh(this.geo, mat); m.visible = false; this.group.add(m); return m;
    });
    this.ready = true; this.layout(this._lay || { vw: innerWidth, vh: innerHeight, cardW: 300, cardH: 420, radius: 28 });
  }
  layout(l) {
    this._lay = l; const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(l.vw, l.vh, false);
    this.camera.aspect = l.vw / l.vh; this.camera.updateProjectionMatrix();
    const H = 2 * this.camZ * Math.tan(this.fov * Math.PI / 360), upp = H / l.vh;
    this.m = { upp, cw: l.cardW * upp, ch: l.cardH * upp, R: l.cardW * upp * 1.14 };
    this.group.position.z = -this.m.R;
    if (this.ready) this.cards.forEach(c => { c.material.uniforms.uAspect.value = l.cardW / l.cardH; c.material.uniforms.uRadius.value = l.radius / l.cardH; });
  }
  render(S, time) {
    if (!this.ready) return;
    const { cw, ch, R } = this.m, mo = this.mouse;
    mo.sx += (mo.x - mo.sx) * .06; mo.sy += (mo.y - mo.sy) * .06;
    const spin = S.spin + S.user, fan = S.fan;
    this.cards.forEach((c, i) => {
      const a = fan * (i * TAU / 5 - spin);
      c.position.set(Math.sin(a) * R, 0, Math.cos(a) * R - (i && fan < 1 ? (1 - fan) * 0.05 * i : 0));
      c.rotation.y = a;
      const k = (i ? .92 + .08 * S.others : 1) * (1 - .4 * S.exit);
      c.scale.set(cw * k, ch * k, 1);
      const u = c.material.uniforms;
      u.uAlpha.value = (i ? S.others : S.a0) * (1 - S.exit);
      u.uMix.value = i ? 1 : S.mix; u.uSheen.value = .5 + .5 * Math.sin(a + time * .25);
      c.visible = u.uAlpha.value > .004;
    });
    this.group.rotation.y = mo.sx * .12 * fan; this.group.position.y = S.exit * .9;
    this.camera.position.set(mo.sx * .5 * fan, S.camY - mo.sy * .25 * fan, this.camZ);
    this.camera.lookAt(0, 0, 0);
    this.renderer.render(this.scene, this.camera);
  }
}
