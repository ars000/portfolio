import { Modal, Offcanvas } from 'bootstrap';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Swiper from 'swiper';
import { Manipulation, Navigation } from 'swiper/modules';
import { worksData } from './works-data.js';
import { petProjectsData } from './pet-projects-data.js';

import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'swiper/css';
import 'swiper/css/navigation';
import '../scss/styles.scss';

gsap.registerPlugin(ScrollTrigger);

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const worksById = new Map(worksData.map((work) => [work.id, work]));

function onReady(cb) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', cb, { once: true });
  } else {
    cb();
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/\n/g, ' ');
}

function descriptionToHtml(text) {
  if (!text) return '';
  return text
    .split(/\n\n+/)
    .filter(Boolean)
    .map((part) => `<p>${escapeHtml(part.trim())}</p>`)
    .join('');
}

function initLoader() {
  const loader = document.querySelector('.loader-wrap');
  if (!loader) return;
  let hidden = false;

  const hide = () => {
    if (hidden) return;
    hidden = true;
    loader.setAttribute('aria-hidden', 'true');
    if (prefersReducedMotion) {
      loader.style.display = 'none';
      return;
    }
    gsap.to(loader, {
      opacity: 0,
      duration: 0.45,
      onComplete: () => {
        loader.style.display = 'none';
      },
    });
  };

  onReady(() => {
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1200))]).then(hide);
  });
  setTimeout(hide, 1600);
}

function initHeader() {
  const onScroll = () => document.body.classList.toggle('scrolled', window.scrollY > 60);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const offcanvas = document.querySelector('#offcanvas');
  if (!offcanvas) return;
  const instance = Offcanvas.getOrCreateInstance(offcanvas);
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      if (offcanvas.classList.contains('show')) instance.hide();
    });
  });
}

/** Подсветка активного пункта меню при скролле (с учётом GSAP pin) */
function initNavSpy() {
  const links = gsap.utils.toArray('#navbar .nav-link[href^="#"]');
  if (!links.length) return;

  const sections = links
    .map((link) => {
      const href = link.getAttribute('href') || '';
      const id = href.slice(1);
      const el = document.getElementById(id);
      return el ? { id, el, link } : null;
    })
    .filter(Boolean);

  let currentId = null;

  const setActive = (id) => {
    if (currentId === id) return;
    currentId = id;
    sections.forEach(({ id: sectionId, link }) => {
      const match = Boolean(id) && sectionId === id;
      link.classList.toggle('active', match);
      if (match) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  };

  const sync = () => {
    const hero = document.querySelector('#hero');
    if (hero) {
      const heroBottom = hero.getBoundingClientRect().bottom;
      if (heroBottom > window.innerHeight * 0.55) {
        setActive(null);
        return;
      }
    }

    const marker = window.innerHeight * 0.35;
    let activeId = null;

    sections.forEach(({ id, el }) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= marker && rect.bottom > marker) {
        activeId = id;
      }
    });

    setActive(activeId);
  };

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: sync,
    onRefresh: sync,
  });

  sync();
}

/** Hero: pin + aperture clip-path open + media counter-zoom */
function initHeroTransition() {
  const hero = document.querySelector('#hero');
  const aperture = document.querySelector('#hero-aperture');
  const media = document.querySelector('#hero-media');
  if (!hero || !aperture || !media) return;

  if (prefersReducedMotion) {
    gsap.set(aperture, { clipPath: 'inset(0% 0%)' });
    gsap.set(media, { scale: 1 });
    return;
  }

  // На мобильном (портрет) 16:9 картинка почти не двигается — усиливаем эффект
  const isMobile = window.matchMedia('(max-width: 767.98px)').matches;
  const scaleFrom = 1.25;
  const startClip = isMobile ? 'inset(30% 14%)' : 'inset(38% 32%)';

  gsap
    .timeline({
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: '+=140%',
        scrub: 0.65,
        pin: true,
        anticipatePin: 1,
      },
    })
    .fromTo(
      aperture,
      { clipPath: startClip },
      { clipPath: 'inset(0% 0%)', ease: 'none' },
      0,
    )
    .fromTo(media, { scale: scaleFrom }, { scale: 1, ease: 'none' }, 0)
    .to('.hero__hint', { opacity: 0, ease: 'none' }, 0);
}

/**
 * Заголовок chapter «перелетает» в заголовок body.
 *
 * Состояние НЕ хранится: на каждый кадр скролла всё считается из положения body
 * (getBoundingClientRect). Поэтому pin (works), refresh и прыжки по якорю
 * не могут оставить заголовок «залипшим» в скрытом состоянии.
 *
 * Возвращает update(force) либо null, если в секции нет заголовков для handoff.
 */
function createTitleHandoff(merge, inner, body) {
  const bodyHeading = merge.querySelector('[data-merge-heading]');
  const chapterTitle = inner.querySelector('.lab-title');
  const bodyTitle = bodyHeading?.querySelector('.lab-title');
  if (!bodyHeading || !chapterTitle || !bodyTitle) return null;

  // Kicker/lead не переносятся: в chapter они просто гаснут, в body их нет
  const chapterMeta = [...inner.querySelectorAll('.lab-kicker, .lab-lead')];

  const fly = document.createElement('p');
  fly.className = 'lab-title section-merge__title-fly';
  fly.textContent = chapterTitle.textContent;
  fly.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fly);
  gsap.set(fly, { xPercent: -50, yPercent: -50, left: 0, top: 0, autoAlpha: 0 });

  const clamp01 = gsap.utils.clamp(0, 1);
  let lastP = -1;

  return (force = false) => {
    const vh = window.innerHeight || 1;
    // Окно перелёта: верх body идёт от 72% до 20% высоты экрана
    const p = clamp01(gsap.utils.mapRange(vh * 0.72, vh * 0.2, 0, 1, body.getBoundingClientRect().top));

    // Вне окна состояние статично — пересчитывать каждый кадр не нужно
    if (!force && p === lastP && (p === 0 || p === 1)) return;
    lastP = p;

    if (p <= 0) {
      gsap.set(fly, { autoAlpha: 0 });
      gsap.set(chapterTitle, { autoAlpha: 1 });
      gsap.set(chapterMeta, { autoAlpha: 1 });
      gsap.set(bodyTitle, { autoAlpha: 0 });
      return;
    }

    if (p >= 1) {
      gsap.set(fly, { autoAlpha: 0 });
      gsap.set(chapterTitle, { autoAlpha: 0 });
      gsap.set(chapterMeta, { autoAlpha: 0 });
      gsap.set(bodyTitle, { autoAlpha: 1 });
      return;
    }

    // Прозрачность не влияет на layout — chapterTitle можно мерить и скрытым
    const from = chapterTitle.getBoundingClientRect();
    const to = bodyTitle.getBoundingClientRect();
    if (!from.width || !from.height) return;

    const eased = gsap.parseEase('power2.inOut')(p);
    const scale = gsap.utils.clamp(0.5, 1, (to.height || from.height * 0.7) / from.height);

    gsap.set(chapterTitle, { autoAlpha: 0 });
    gsap.set(chapterMeta, { autoAlpha: 1 - clamp01(p / 0.3) });
    gsap.set(fly, {
      autoAlpha: 1 - clamp01((p - 0.82) / 0.18),
      left: gsap.utils.interpolate(from.left + from.width / 2, to.left + to.width / 2, eased),
      top: gsap.utils.interpolate(from.top + from.height / 2, to.top + to.height / 2, eased),
      width: from.width,
      scale: gsap.utils.interpolate(1, scale, eased),
      force3D: true,
    });
    gsap.set(bodyTitle, { autoAlpha: clamp01((p - 0.68) / 0.22) });
  };
}

/**
 * Merged chapters: scroll + pointer parallax by data-depth.
 * Вызывается по группам секций в порядке их следования в DOM
 * (триггеры с pin должны создаваться сверху вниз).
 */
function initMergedChapters(selector = '[data-merge]') {
  const merges = gsap.utils.toArray(selector);
  if (!merges.length || prefersReducedMotion) return;

  const handoffs = [];

  merges.forEach((merge) => {
    const chapter = merge.querySelector('.section-merge__chapter');
    const inner = merge.querySelector('.section-merge__chapter-inner');
    const visual = merge.querySelector('.section-merge__visual');
    const layers = gsap.utils.toArray(merge.querySelectorAll('[data-depth]'));
    const body = merge.querySelector('.section-merge__body');
    if (!chapter || !inner || !body) return;

    const handoff = createTitleHandoff(merge, inner, body);
    if (handoff) handoffs.push(handoff);

    if (visual) {
      gsap.fromTo(
        visual,
        { y: 0 },
        {
          y: -44,
          ease: 'none',
          scrollTrigger: {
            trigger: body,
            start: 'top bottom',
            end: 'top top',
            scrub: true,
          },
        },
      );
    }

    const state = layers.map((el) => ({
      el,
      depth: Number(el.getAttribute('data-depth')) || 0.2,
      scrollY: 0,
      pointerX: 0,
      pointerY: 0,
    }));

    const renderLayers = () => {
      state.forEach((item) => {
        gsap.set(item.el, {
          x: item.pointerX,
          y: item.scrollY + item.pointerY,
          force3D: true,
        });
      });
    };

    ScrollTrigger.create({
      trigger: chapter,
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => {
        state.forEach((item) => {
          item.scrollY = gsap.utils.mapRange(0, 1, item.depth * 90, -item.depth * 110, self.progress);
        });
        renderLayers();
      },
    });

    const onMove = (event) => {
      const rect = chapter.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      state.forEach((item) => {
        item.pointerX = nx * item.depth * 58;
        item.pointerY = ny * item.depth * 40;
      });
      renderLayers();
    };

    chapter.addEventListener('pointermove', onMove, { passive: true });
    chapter.addEventListener(
      'pointerleave',
      () => {
        gsap.to(state, {
          pointerX: 0,
          pointerY: 0,
          duration: 0.55,
          ease: 'power3.out',
          onUpdate: renderLayers,
        });
      },
      { passive: true },
    );
  });

  if (!handoffs.length) return;

  // Синхронно в scroll-событии: перелёт и body едут в одном кадре, без рассинхрона.
  const runHandoffs = (force = false) => handoffs.forEach((update) => update(force));
  window.addEventListener('scroll', () => runHandoffs(), { passive: true });
  window.addEventListener('resize', () => runHandoffs(true));
  // pin (works) меняет высоту страницы при refresh — пересчитываем без флагов
  ScrollTrigger.addEventListener('refresh', () => runHandoffs(true));
  runHandoffs(true);
}

/** About / skills content reveal on enter */
function initSectionReveals() {
  if (prefersReducedMotion) return;

  gsap.utils.toArray('.about__copy p, .skills__item, .pet-project').forEach((el, i) => {
    gsap.from(el, {
      y: 36,
      opacity: 0,
      duration: 0.7,
      delay: (i % 6) * 0.05,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 88%',
        toggleActions: 'play none none reverse',
      },
    });
  });
}

/** Process: pinned stack with clip-path wipe between levels */
function initProcessPin() {
  const pin = document.querySelector('#process-pin');
  const levels = gsap.utils.toArray('.process__level');
  if (!pin || levels.length < 2) return;

  if (prefersReducedMotion) {
    levels.forEach((level) => {
      level.style.position = 'relative';
      level.style.clipPath = 'none';
      level.style.minHeight = '40vh';
    });
    return;
  }

  const isDesktop = window.matchMedia('(min-width: 992px)').matches;
  const motion = isDesktop ? 1.55 : 1;

  levels.forEach((level, i) => {
    gsap.set(level, {
      zIndex: i + 1,
      clipPath: i === 0 ? 'inset(0% 0% 0% 0%)' : 'inset(100% 0% 0% 0%)',
    });
  });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => `+=${levels.length * 100}%`,
      scrub: 0.7,
      pin: true,
      anticipatePin: 0,
    },
  });

  levels.forEach((level, i) => {
    if (i === 0) return;
    tl.to(
      level,
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        ease: 'none',
        duration: 1,
      },
      i - 1,
    );
  });

  const decorTl = gsap.timeline({
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => `+=${levels.length * 100}%`,
      scrub: 0.7,
    },
  });

  decorTl
    .fromTo('.process__orb--a', { x: -104 * motion, y: 52 * motion }, { x: 78 * motion, y: -156 * motion, ease: 'none' }, 0)
    .fromTo('.process__orb--b', { x: 52 * motion, y: -39 * motion }, { x: -117 * motion, y: 104 * motion, ease: 'none' }, 0)
    .fromTo('.process__orb--c', { x: -26 * motion, y: 78 * motion }, { x: 65 * motion, y: -52 * motion, ease: 'none' }, 0)
    .fromTo('.process__orb--d', { x: 30 * motion, y: -50 * motion }, { x: -70 * motion, y: 90 * motion, ease: 'none' }, 0)
    .fromTo('.process__line--h', { scaleX: 0.35, x: -52 * motion }, { scaleX: 1.15, x: 52 * motion, ease: 'none' }, 0)
    .fromTo('.process__line--h2', { scaleX: 0.3, x: 40 * motion }, { scaleX: 1.05, x: -55 * motion, ease: 'none' }, 0)
    .fromTo('.process__line--v', { scaleY: 0.4, y: 39 * motion }, { scaleY: 1.1, y: -65 * motion, ease: 'none' }, 0)
    .fromTo('.process__ring--a', { rotate: 0, scale: 0.85 }, { rotate: 182 * motion, scale: 1.2, ease: 'none' }, 0)
    .fromTo('.process__ring--b', { rotate: 0, scale: 1.1 }, { rotate: -260 * motion, scale: 0.85, ease: 'none' }, 0)
    .fromTo('.process__plus:not(.process__plus--b)', { rotate: 0, x: 26 * motion }, { rotate: 117 * motion, x: -39 * motion, ease: 'none' }, 0)
    .fromTo('.process__plus--b', { rotate: 0, y: -20 * motion }, { rotate: -130 * motion, y: 45 * motion, ease: 'none' }, 0)
    .fromTo('.process__dash--a', { x: -78 * motion, opacity: 0.25 }, { x: 104 * motion, opacity: 0.7, ease: 'none' }, 0)
    .fromTo('.process__dash--b', { x: 65 * motion, opacity: 0.2 }, { x: -91 * motion, opacity: 0.65, ease: 'none' }, 0)
    .fromTo('.process__dash--c', { x: -40 * motion, opacity: 0.2 }, { x: 85 * motion, opacity: 0.6, ease: 'none' }, 0)
    .fromTo('.process__grid-dot--1', { y: 0 }, { y: -91 * motion, ease: 'none' }, 0)
    .fromTo('.process__grid-dot--2', { y: 0 }, { y: 72 * motion, ease: 'none' }, 0)
    .fromTo('.process__grid-dot--3', { x: 0 }, { x: 59 * motion, ease: 'none' }, 0)
    .fromTo('.process__grid-dot--4', { x: 0 }, { x: -72 * motion, ease: 'none' }, 0)
    .fromTo('.process__grid-dot--5', { y: 0, x: 0 }, { y: -60 * motion, x: 40 * motion, ease: 'none' }, 0);
}

/** Сколько работ показывать сразу (в порядке works-data.js); остальные — по кнопке «Показать все» */
const INITIAL_WORKS_COUNT = 8;

/** Горизонтальный твин ленты работ (нужен, чтобы после «Показать все» не было дёрганья) */
let worksTween = null;

function workCardHtml({ id, title, href = '', images }, index) {
  const cover = images[0] || '';
  return `
        <a class="work-card" href="${escapeAttr(href || '#')}" data-work-id="${escapeAttr(id)}">
          <div class="work-card__media">
            <img class="work-card__img" src="${escapeAttr(cover)}" alt="${escapeAttr(title)}" loading="lazy" decoding="async">
          </div>
          <div class="work-card__meta">
            <h3 class="work-card__title">${escapeHtml(title)}</h3>
            <span class="work-card__tag">КАДР ${String(index + 1).padStart(2, '0')}</span>
          </div>
        </a>`;
}

/** Works: pin + horizontal scrub track */
function renderWorks() {
  const wrap = document.querySelector('#works-wrap');
  if (!wrap) return;

  // Порядок строго как в works-data.js: первые N сразу, остальные — по кнопке
  const featured = worksData.slice(0, INITIAL_WORKS_COUNT);
  const rest = worksData.slice(INITIAL_WORKS_COUNT);

  wrap.innerHTML = featured.map((work, i) => workCardHtml(work, i)).join('');
  if (!rest.length) return;

  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'work-more';
  more.innerHTML = `
    <span class="work-more__title">Показать все работы</span>
    <span class="work-more__count">ещё ${rest.length}</span>`;
  wrap.appendChild(more);

  let expanded = false;

  const expand = () => {
    more.remove();
    wrap.insertAdjacentHTML(
      'beforeend',
      rest.map((work, i) => workCardHtml(work, featured.length + i)).join(''),
    );
    const added = [...wrap.querySelectorAll('.work-card')].slice(featured.length);
    if (!prefersReducedMotion) gsap.set(added, { opacity: 0 });

    // Лента стала длиннее: пересчитываем конец pin (позиция скролла сохраняется 1:1 с x).
    // Пока карточки невидимы, перестройка pin не заметна.
    ScrollTrigger.refresh();

    // Scrub-твин после refresh ещё может держать старый progress и «доезжать» до него —
    // отсюда дёргание. Ставим актуальный progress сразу и подменяем цель scrub-твина.
    // Твин НЕ убиваем: ScrollTrigger переиспользует его при следующем скролле.
    const st = worksTween?.scrollTrigger;
    if (st && worksTween) {
      const p = st.progress;
      const scrubTween = st.getTween?.();
      if (scrubTween) {
        scrubTween.vars.totalProgress = p;
        scrubTween.invalidate().progress(1);
      }
      worksTween.progress(p);
    }

    if (!prefersReducedMotion) {
      // Только opacity: transform на карточках не трогаем, чтобы лента не «ехала»
      gsap.to(added, {
        opacity: 1,
        duration: 0.7,
        stagger: 0.06,
        ease: 'power1.out',
        clearProps: 'opacity',
      });
    }
  };

  more.addEventListener('click', () => {
    if (expanded) return;
    expanded = true;
    if (prefersReducedMotion) {
      expand();
      return;
    }
    // Сначала плавно гасим кнопку, потом перестраиваем ленту
    gsap.to(more, { opacity: 0, duration: 0.25, ease: 'power1.out', onComplete: expand });
  });
}

function alignWorksTrackWithTitle() {
  const intro = document.querySelector('.works__intro');
  const track = document.querySelector('#works-wrap');
  if (!intro || !track) return;

  const left = Math.round(intro.getBoundingClientRect().left);
  track.style.setProperty('--works-pad-left', `${Math.max(0, left)}px`);
}

function initWorksHorizontal() {
  const pin = document.querySelector('#works-pin');
  const track = document.querySelector('#works-wrap');
  if (!pin || !track) return;

  alignWorksTrackWithTitle();
  window.addEventListener('resize', alignWorksTrackWithTitle);

  if (prefersReducedMotion) return;

  const getScroll = () => Math.max(0, track.scrollWidth - window.innerWidth + 64);

  worksTween = gsap.to(track, {
    x: () => -getScroll(),
    ease: 'none',
    scrollTrigger: {
      trigger: pin,
      // После перелёта заголовка: не перехватывать скролл раньше времени
      start: 'top top',
      end: () => `+=${getScroll()}`,
      scrub: 0.6,
      pin: true,
      anticipatePin: 0,
      invalidateOnRefresh: true,
      onRefresh: alignWorksTrackWithTitle,
    },
  });
}

function renderPetProjects() {
  const wrap = document.querySelector('#pet-projects-wrap');
  if (!wrap) return;

  wrap.innerHTML = [...petProjectsData]
    .reverse()
    .map(({ title, description, image, href, repo, technologies }) => {
      const tech = (technologies || [])
        .map((name) => `<li class="pet-project__tech-item">${escapeHtml(name)}</li>`)
        .join('');
      const img = `<img class="pet-project__img" src="${escapeAttr(image)}" alt="${escapeAttr(title)}" loading="lazy" width="800" height="594">`;
      const thumb = href
        ? `<a class="pet-project__thumb" href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">${img}</a>`
        : `<div class="pet-project__thumb">${img}</div>`;
      const open = href
        ? `<a class="link pet-project__link" href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">Открыть</a>`
        : '';

      return `
        <div class="col-lg-4 col-md-6">
          <article class="pet-project">
            ${thumb}
            <div class="pet-project__body">
              <h3 class="pet-project__title">${escapeHtml(title)}</h3>
              <p class="pet-project__desc">${escapeHtml(description)}</p>
              <ul class="pet-project__tech">${tech}</ul>
              <div class="pet-project__links">
                ${open}
                <a class="link pet-project__link" href="${escapeAttr(repo)}" target="_blank" rel="noopener noreferrer">Код</a>
              </div>
            </div>
          </article>
        </div>`;
    })
    .join('');
}

function initWorksModal() {
  const wrap = document.querySelector('#works-wrap');
  const projectImgs = document.querySelector('#project-imgs');
  const modalEl = document.querySelector('#myModal');
  const modalTitle = document.querySelector('#modalLabel');
  const projectDesc = document.querySelector('#project-description');
  const projectLink = document.querySelector('#project-link');
  if (!wrap || !projectImgs || !modalEl) return;

  const modal = Modal.getOrCreateInstance(modalEl);
  const swiper = new Swiper(projectImgs, {
    modules: [Navigation, Manipulation],
    observer: true,
    observeParents: true,
    navigation: {
      nextEl: '#project-imgs .swiper-button-next',
      prevEl: '#project-imgs .swiper-button-prev',
    },
  });

  modalEl.addEventListener('shown.bs.modal', () => swiper.update());

  wrap.addEventListener('click', (e) => {
    const card = e.target.closest('.work-card');
    if (!card) return;
    e.preventDefault();
    const work = worksById.get(card.dataset.workId);
    if (!work) return;

    const images = (work.images || []).filter(Boolean);
    swiper.removeAllSlides();
    swiper.appendSlide(
      images.map(
        (src) =>
          `<div class="swiper-slide"><img src="${escapeAttr(src)}" alt="${escapeAttr(work.title)}" loading="lazy"></div>`,
      ),
    );
    swiper.slideTo(0, 0);
    swiper.update();

    if (modalTitle) modalTitle.textContent = work.title;
    if (projectDesc) projectDesc.innerHTML = descriptionToHtml(work.description || '');
    if (projectLink) {
      if (work.href) {
        projectLink.hidden = false;
        projectLink.textContent = work.href;
        projectLink.setAttribute('href', work.href);
      } else {
        projectLink.hidden = true;
        projectLink.removeAttribute('href');
      }
    }
    modal.show();
  });
}

initLoader();
initHeader();
renderWorks();
renderPetProjects();
initWorksModal();

onReady(() => {
  // Порядок = порядок секций в DOM: hero → works → pet-projects → about → skills → process
  initHeroTransition();
  initMergedChapters('#works [data-merge]');
  initWorksHorizontal();
  initMergedChapters('#about [data-merge], #skills [data-merge]');
  initSectionReveals();
  initProcessPin();
  initNavSpy();
  ScrollTrigger.refresh();
  alignWorksTrackWithTitle();
});

window.addEventListener('load', () => ScrollTrigger.refresh());
