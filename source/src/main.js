import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { StarView } from './star.js';
import { Carousel } from './carousel.js';
import { RingField } from './ring.js';
import { CARDS, CARD_W, CARD_H, drawCard, drawHero, PROJECTS, drawProject } from './art.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const TAU = Math.PI * 2;
const MAIL = 'mailto:hello@lumora.studio';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
const canGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
const staticMode = reduced || !canGL;
root.classList.add(staticMode ? 'is-static' : 'is-cinematic');
if (!canGL) root.classList.add('no-webgl');
const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

const fontsReady = (document.fonts && document.fonts.load)
  ? Promise.all(['700 40px Geist', '600 24px Geist', '500 24px Geist', '300 24px Geist'].map(f => document.fonts.load(f))).catch(() => { })
  : Promise.resolve();
const idle = fn => ('requestIdleCallback' in window) ? requestIdleCallback(fn, { timeout: 600 }) : setTimeout(fn, 60);
const isSmall = () => innerWidth < 700;

/* ---------------- smooth scroll ---------------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------------- state ---------------- */
const stage = $('#stage'), heroCard = $('#heroCard'), header = $('#siteHeader');
const S = { a0: 0, others: 0, fan: 0, spin: 0, user: 0, mix: 0, camY: 0, exit: 0 };
const vis = { hero: true, ring: false, cta: false };
let storyP = 0, storyST = null, carousel = null, heroStar = null, ctaStar = null, ring = null;
const M = { vw: innerWidth, vh: innerHeight, cw: 300, ch: 420, rad: 28 };
const watch = (el, key, margin = '0px') => new IntersectionObserver(es => { vis[key] = es[es.length - 1].isIntersecting; }, { rootMargin: margin }).observe(el);

/* ---------------- stars ---------------- */
gsap.set('#starHero', { xPercent: -50, yPercent: -50 });
if (canGL) {
  try {
    heroStar = new StarView($('#starHero'), { idle: !reduced });
    watch(stage, 'hero');
    const ctaEl = $('#starCta');
    const mk = () => { if (!ctaStar) ctaStar = new StarView(ctaEl, { idle: !reduced }); };
    new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on) mk(); vis.cta = on; }, { rootMargin: '30% 0px' }).observe($('#contact'));
  } catch (e) { root.classList.add('no-webgl'); }
}

/* ---------------- carousel textures ---------------- */
let texCanvases = null;
function makeTextures() {
  if (texCanvases) return texCanvases;
  const sc = isSmall() ? .75 : 1;
  texCanvases = { hero: drawHero(document.createElement('canvas'), sc), cards: CARDS.map((_, i) => drawCard(i, document.createElement('canvas'), sc)) };
  return texCanvases;
}
function buildCarousel() {
  if (carousel || !canGL || staticMode) return;
  try {
    const t = makeTextures(); carousel = new Carousel($('#gl'));
    carousel.build(t.hero, t.cards); measure();
  } catch (e) { console.warn('carousel failed', e); }
}
function measure() {
  M.vw = stage.clientWidth; M.vh = stage.clientHeight;
  const asp = CARD_W / CARD_H; let ch = Math.min(M.vh * .6, M.vw * .8 / asp); ch = Math.max(ch, 200);
  M.ch = ch; M.cw = ch * asp; M.rad = Math.round(Math.min(32, ch * .06));
  if (carousel) carousel.layout({ vw: M.vw, vh: M.vh, cardW: M.cw, cardH: M.ch, radius: M.rad });
}
measure();

/* ---------------- sr-only content for crawlers / assistive tech ---------------- */
stage.insertAdjacentHTML('beforeend', '<div class="sr-only"><h2>Showcase</h2><p>Design that sells. Speed without compromise. Motion that stops the scroll.</p><ul>' +
  CARDS.map(c => `<li><strong>${c.title}</strong> — ${c.desc}</li>`).join('') + '</ul></div>');

/* ---------------- STORY: hero card → portrait → 3D carousel ---------------- */
function buildStory() {
  const g = $('#giant'), ui = $('#showcaseUi'), starEl = $('#starHero');
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  // hero card: tilt in 3D while shrinking to a portrait card
  tl.fromTo(heroCard, { width: () => M.vw - 24, height: () => M.vh - 24, borderRadius: 28, rotateX: 0, rotateY: 0, rotateZ: 0 },
    { width: () => M.cw, height: () => M.ch, borderRadius: () => M.rad, duration: 2.8, ease: 'power2.inOut' }, 0)
    .to(heroCard, { rotateX: 16, rotateY: -20, rotateZ: -3, duration: 1.4, ease: 'power2.out' }, 0)
    .to(heroCard, { rotateX: 0, rotateY: 0, rotateZ: 0, duration: 1.4, ease: 'power2.inOut' }, 1.4)
    .to('#heroCopy', { yPercent: -16, opacity: 0, duration: 1.2, ease: 'power2.in' }, .1)
    .to('#heroFoot', { yPercent: 40, opacity: 0, duration: .9, ease: 'power2.in' }, 0)
    .to('#scrollHint', { opacity: 0, duration: .3 }, 0)
    .to(starEl, { scale: .45, opacity: 0, duration: 1.9, ease: 'power2.in' }, .5)
    // dark → light
    .to(stage, { backgroundColor: '#ece8fb', duration: 2.1 }, .9)
    .to(header, { '--nav-fg': '#12043a', duration: 1.2 }, 1.2)
    // WebGL card takes over from the DOM card
    .fromTo(S, { a0: 0 }, { a0: 1, duration: .25 }, 2.55)
    .to(heroCard, { opacity: 0, duration: .25, immediateRender: false }, 2.75)
    // card 1 becomes the fintech card, the other four fan out into a ring
    .fromTo(S, { mix: 0 }, { mix: 1, duration: 1, ease: 'power1.inOut' }, 2.9)
    .fromTo(S, { others: 0 }, { others: 1, duration: .8 }, 3.1)
    .fromTo(S, { fan: 0 }, { fan: 1, duration: 2, ease: 'power3.inOut' }, 3.1)
    .fromTo(S, { camY: 0 }, { camY: 1.3, duration: 2, ease: 'power2.inOut' }, 3.1)
    .fromTo(S, { spin: 0 }, { spin: TAU, duration: 4.4 }, 5)
    // giant typography behind the carousel slides horizontally
    .fromTo(g, { opacity: 0 }, { opacity: 1, duration: .8 }, 3)
    .fromTo('.g1', { xPercent: 6 }, { xPercent: -42, duration: 7 }, 3)
    .fromTo('.g2', { xPercent: -56 }, { xPercent: -2, duration: 7 }, 3)
    .fromTo('.g3', { xPercent: 4 }, { xPercent: -60, duration: 7 }, 3)
    .fromTo(ui, { autoAlpha: 0 }, { autoAlpha: 1, duration: .6 }, 3.9)
    // back to dark
    .to(ui, { autoAlpha: 0, duration: .4 }, 8.9)
    .to(g, { opacity: 0, duration: .6 }, 9.2)
    .fromTo(S, { exit: 0 }, { exit: 1, duration: .9, ease: 'power2.in' }, 9.1)
    .to(stage, { backgroundColor: '#07040f', duration: .9 }, 9.1)
    .to(header, { '--nav-fg': '#ffffff', duration: .7 }, 9.2);
  storyST = ScrollTrigger.create({
    animation: tl, trigger: '#top', start: 'top top', end: () => '+=' + Math.round(innerHeight * 8),
    pin: stage, pinSpacing: true, scrub: true, anticipatePin: 1, invalidateOnRefresh: true,
    onUpdate: self => { storyP = self.progress; }
  });
  ScrollTrigger.addEventListener('refreshInit', measure);

  // carousel controls
  const step = TAU / 5;
  $('#nextBtn').addEventListener('click', () => gsap.to(S, { user: '+=' + step, duration: .9, ease: 'power3.out', overwrite: 'auto' }));
  $('#prevBtn').addEventListener('click', () => gsap.to(S, { user: '-=' + step, duration: .9, ease: 'power3.out', overwrite: 'auto' }));
  const idx = $('#capIdx'), title = $('#capTitle'), desc = $('#capDesc'); let cur = -1;
  gsap.ticker.add(() => {
    if (S.fan < .9) return;
    const i = (((Math.round((S.spin + S.user) / step)) % 5) + 5) % 5;
    if (i !== cur) { cur = i; idx.textContent = '0' + (i + 1) + ' / 05'; title.textContent = CARDS[i].title; desc.textContent = CARDS[i].desc; }
  });
  window.addEventListener('pointermove', e => {
    if (!carousel || e.pointerType === 'touch') return;
    carousel.mouse.x = e.clientX / innerWidth * 2 - 1; carousel.mouse.y = e.clientY / innerHeight * 2 - 1;
  }, { passive: true });
  // warm up the carousel once the first frame has painted
  fontsReady.then(() => idle(() => { makeTextures(); idle(buildCarousel); }));
}

/* ---------------- STATIC showcase (reduced motion / no WebGL) ---------------- */
function buildStatic() {
  const grid = $('#staticGrid');
  new IntersectionObserver(es => { header.style.setProperty('--nav-fg', es[es.length - 1].isIntersecting ? '#12043a' : '#ffffff'); }, { rootMargin: '0px 0px -92% 0px' }).observe($('#showcase'));
  fontsReady.then(() => CARDS.forEach((c, i) => {
    const li = document.createElement('li'), cv = document.createElement('canvas');
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', c.title + ' — ' + c.desc);
    drawCard(i, cv, .55); li.appendChild(cv);
    li.insertAdjacentHTML('beforeend', `<p><strong>${c.title}</strong>${c.desc}</p>`); grid.appendChild(li);
  }));
}

/* ---------------- BEYOND ALL LIMITS ---------------- */
function buildBeyond() {
  const section = $('#beyond'), canvas = $('#ringCanvas');
  let pending = false;
  const make = () => {
    if (ring || pending || !canGL) return; pending = true;
    idle(() => { try { ring = new RingField(canvas, { count: isSmall() ? 6500 : 14000, animate: !reduced }); if (!staticMode) ring.intro = tlObj.intro; } catch (e) { console.warn(e); } });
  };
  const tlObj = { intro: staticMode ? 1 : 0 };
  new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (on) make(); vis.ring = on; }, { rootMargin: '60% 0px' }).observe(section);
  window.addEventListener('pointermove', e => {
    if (!ring || !vis.ring || reduced) return;
    const r = canvas.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) { ring.setPointer(0, 0, false); return; }
    ring.setPointer((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1), true);
  }, { passive: true });
  document.addEventListener('pointerleave', () => ring && ring.setPointer(0, 0, false));
  if (staticMode) return;
  const tb = gsap.timeline({ defaults: { ease: 'none' } });
  tb.fromTo('#bwA', { xPercent: -120 }, { xPercent: 0, duration: 1.3, ease: 'power3.out' }, 0)
    .fromTo('#bwB', { xPercent: 120 }, { xPercent: 0, duration: 1.3, ease: 'power3.out' }, 0)
    .fromTo(tlObj, { intro: 0 }, { intro: 1, duration: 1.5, ease: 'power2.out', onUpdate: () => { if (ring) ring.intro = tlObj.intro; } }, .1)
    .fromTo('#ringGlow', { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.5, ease: 'power2.out' }, .1)
    .to('#bwA', { xPercent: 5, duration: 2 }, 1.4)
    .to('#bwB', { xPercent: -5, duration: 2 }, 1.4)
    .to('#ringGlow', { scale: 1.12, duration: 2 }, 1.4);
  ScrollTrigger.create({ animation: tb, trigger: section, start: 'top top', end: () => '+=' + Math.round(innerHeight * 2), pin: true, scrub: true, anticipatePin: 1 });
}

/* ---------------- FEATURED PROJECTS ---------------- */
function buildProjects() {
  const wrap = $('#projects');
  PROJECTS.forEach((p, i) => {
    const el = document.createElement('article'); el.className = 'project'; el.dataset.i = i;
    el.innerHTML = `<div class="project-media">
      <canvas class="layer" data-depth=".4" aria-hidden="true"></canvas><canvas class="layer" data-depth="1" aria-hidden="true"></canvas><canvas class="layer" data-depth="1.9" aria-hidden="true"></canvas>
      <div class="p-scrim"></div>
      <div class="p-info"><div><span class="p-idx">0${i + 1} / 04</span><h3 class="p-title">${p.title}</h3></div>
      <div class="p-side"><p class="p-desc">${p.desc}</p><ul class="tags">${p.tags.map(t => `<li>${t}</li>`).join('')}</ul>
      <a class="p-link" href="${MAIL}?subject=${encodeURIComponent('A project like ' + p.title)}">Start a project like this <span aria-hidden="true">↗</span></a></div></div></div>`;
    wrap.appendChild(el);
  });
  const cat = () => isSmall() ? 'm' : 'd';
  const drawn = new Map();
  const paint = el => {
    const i = +el.dataset.i, c = cat(); if (drawn.get(el) === c) return; drawn.set(el, c);
    const m = isSmall();
    fontsReady.then(() => drawProject(i, $$('.layer', el), m ? 720 : 1280, m ? 900 : 800));
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) paint(e.target); }), { rootMargin: '120% 0px' });
  $$('.project').forEach(el => io.observe(el));
  let lastCat = cat();
  addEventListener('resize', () => { if (cat() !== lastCat) { lastCat = cat(); $$('.project').forEach(el => { const r = el.getBoundingClientRect(); if (r.bottom > -innerHeight && r.top < innerHeight * 2) paint(el); else drawn.delete(el); }); } });
  if (staticMode) return;
  $$('.project').forEach((el, i) => {
    const dir = i % 2 ? -1 : 1, media = $('.project-media', el), layers = $$('.layer', el);
    gsap.fromTo(el, { x: () => dir * innerWidth * (isSmall() ? .025 : .09) }, { x: () => -dir * innerWidth * (isSmall() ? .025 : .09), ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
    gsap.fromTo(media, { scale: .9, opacity: .4 }, { scale: 1, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 45%', scrub: true } });
    layers.forEach(l => { const d = +l.dataset.depth * 3; gsap.fromTo(l, { yPercent: -d }, { yPercent: d, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }); });
    if (finePointer) {
      const qs = layers.map(l => ({ x: gsap.quickTo(l, 'x', { duration: .8, ease: 'power3' }), y: gsap.quickTo(l, 'y', { duration: .8, ease: 'power3' }), d: +l.dataset.depth }));
      const rx = gsap.quickTo(media, 'rotationX', { duration: .8, ease: 'power3' }), ry = gsap.quickTo(media, 'rotationY', { duration: .8, ease: 'power3' });
      gsap.set(media, { transformPerspective: 1400 });
      media.addEventListener('pointermove', e => {
        const r = media.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        qs.forEach(q => { q.x(-nx * 28 * q.d); q.y(-ny * 20 * q.d); }); ry(nx * 4); rx(-ny * 4);
      });
      media.addEventListener('pointerleave', () => { qs.forEach(q => { q.x(0); q.y(0); }); ry(0); rx(0); });
    }
  });
}

/* ---------------- FINAL CTA + FOOTER ---------------- */
function buildCTA() {
  if (staticMode) return;
  gsap.fromTo('#ctaPanel', { clipPath: 'inset(14% 20% 14% 20% round 56px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top 92%', end: 'top top', scrub: true } });
  gsap.fromTo('#ctaContent', { scale: .84, opacity: .15 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top 85%', end: 'top 10%', scrub: true } });
  gsap.fromTo('#wordmark', { yPercent: 38 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ---------------- build ---------------- */
if (staticMode) buildStatic(); else buildStory();
buildBeyond(); buildProjects(); buildCTA();

/* ---------------- render loop ---------------- */
gsap.ticker.add((time, deltaMs) => {
  if (document.hidden) return;
  const dt = Math.min(.05, (deltaMs || 16) / 1000);
  if (heroStar && vis.hero && (staticMode || +gsap.getProperty('#starHero', 'opacity') > .02)) heroStar.render(dt);
  if (!staticMode) {
    const on = storyP * 10 > 2.35 && storyP < .9995;
    if (on && !carousel) buildCarousel();
    if (carousel) { carousel.canvas.style.visibility = on ? 'visible' : 'hidden'; if (on) carousel.render(S, time); }
  }
  if (ring && vis.ring) ring.render(dt);
  if (ctaStar && vis.cta) ctaStar.render(dt);
});

/* ---------------- navigation ---------------- */
function targetY(id) {
  if (id === 'top') return 0;
  if (id === 'showcase') return storyST ? storyST.start + (storyST.end - storyST.start) * .66 : $('#showcase').getBoundingClientRect().top + scrollY;
  const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + scrollY : 0;
}
function goTo(id) {
  const y = targetY(id);
  if (lenis) lenis.scrollTo(y, { duration: 1.8, easing: t => 1 - Math.pow(1 - t, 4) }); else window.scrollTo({ top: y, behavior: 'auto' });
}
const menu = $('#menu'), menuBtn = $('#menuBtn');
function setMenu(open) {
  menu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open));
  if (lenis) open ? lenis.stop() : lenis.start(); else document.body.style.overflow = open ? 'hidden' : '';
  if (open) $('a', menu).focus(); else if (document.activeElement && menu.contains(document.activeElement)) menuBtn.focus();
}
menuBtn.addEventListener('click', () => setMenu(menu.hidden));
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
document.addEventListener('click', e => {
  const a = e.target.closest('[data-go]'); if (!a) return;
  e.preventDefault(); const wasOpen = !menu.hidden; if (wasOpen) setMenu(false);
  const id = a.dataset.go; goTo(id); history.replaceState(null, '', '#' + id);
});
if (location.hash && location.hash.length > 1) addEventListener('load', () => setTimeout(() => goTo(location.hash.slice(1)), 400));

/* ---------------- resize / refresh ---------------- */
let lastW = innerWidth, rt;
addEventListener('resize', () => {
  clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== lastW) { lastW = innerWidth; measure(); ScrollTrigger.refresh(); } }, 200);
});
addEventListener('load', () => ScrollTrigger.refresh());
window.__lumora = { S, get storyP() { return storyP; }, storyST: () => storyST, goTo, M, ready: () => ({ carousel: !!(carousel && carousel.ready), ring: !!ring, hero: !!heroStar }) };
