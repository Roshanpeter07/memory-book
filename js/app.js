/* Memory Book — hash router, home page, and pluggable journey dispatcher. */
import { el, wireReveal, renderFooter, REDUCED } from './dom.js';
import { getRenderer } from './registry.js';
import './renderers/timeline-map.js';
import './renderers/trip.js';
import './renderers/gallery.js';

(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const appRoot = document.getElementById('app');
  const navBar = document.getElementById('topbar');
  const backLink = document.getElementById('back-home');
  const topTitle = document.getElementById('topbar-title');
  const progressBar = document.getElementById('progress-bar');

  let manifest = null;
  let currentCleanup = null;
  let routeToken = 0;

  fetch('data/journeys.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => {
      manifest = data;
      window.addEventListener('hashchange', onRoute);
      onRoute();
      wireProgress();
    })
    .catch(err => {
      console.error(err);
      appRoot.replaceChildren(el('p', {
        class: 'noscript',
        text: 'Could not load data/journeys.json. Run a local server (python3 -m http.server) or open via GitHub Pages.'
      }));
    });

  backLink.addEventListener('click', e => {
    e.preventDefault();
    location.hash = '#/';
  });

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '').trim();
    return raw || null;
  }

  async function onRoute() {
    if (!manifest) return;
    const token = ++routeToken;
    const id = parseHash();

    if (currentCleanup) {
      currentCleanup();
      currentCleanup = null;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (!id) {
      renderHome();
      return;
    }

    const entry = (manifest.journeys || []).find(j => j.id === id);
    if (!entry) {
      renderNotFound(id);
      return;
    }

    navBar.hidden = false;
    topTitle.textContent = entry.title;
    document.title = `${entry.title} — ${manifest.site.title}`;
    appRoot.replaceChildren(el('p', { class: 'loading', text: 'Opening memory book…' }));

    try {
      const res = await fetch(entry.dataFile);
      if (!res.ok) throw new Error(res.status);
      const journeyData = await res.json();
      if (token !== routeToken) return;

      let renderer = getRenderer(entry.type);
      if (entry.viewFile) {
        const mod = await import(`../${entry.viewFile}`);
        if (token !== routeToken) return;
        renderer = mod.default || mod.render || renderer;
      }

      if (!renderer) {
        appRoot.replaceChildren(el('p', {
          class: 'noscript',
          text: `No renderer found for journey "${entry.id}" (type: "${entry.type}").`
        }));
        return;
      }

      let styleLink = null;
      if (entry.styleFile) {
        styleLink = el('link', { rel: 'stylesheet', href: entry.styleFile });
        document.head.append(styleLink);
      }

      appRoot.replaceChildren();
      const cleanupView = renderer(appRoot, journeyData, entry) || null;
      currentCleanup = () => {
        cleanupView && cleanupView();
        styleLink && styleLink.remove();
      };
    } catch (err) {
      console.error(err);
      if (token !== routeToken) return;
      appRoot.replaceChildren(el('p', {
        class: 'noscript',
        text: `Could not load ${entry.dataFile}.`
      }));
    }
  }

  function renderHome() {
    const site = manifest.site || {};
    const journeys = manifest.journeys || [];

    navBar.hidden = true;
    document.title = site.title || 'Memory Book';

    const header = el('header', { class: 'home-head wrap' }, [
      el('p', { class: 'eyebrow', text: site.kicker || 'Our collection' }),
      el('h1', { class: 'home-head__title', text: site.title || 'Memory Book' }),
      site.tagline ? el('p', { class: 'section-lede', text: site.tagline }) : null
    ]);

    const grid = el('div', { class: 'journey-grid wrap' }, journeys.map(j => {
      const thumb = j.coverPhoto
        ? el('div', { class: 'journey-card__media' }, [
            el('img', { src: j.coverPhoto, alt: j.title, loading: 'lazy', decoding: 'async' })
          ])
        : null;

      const card = el('a', {
        class: 'journey-card reveal',
        href: `#/${j.id}`,
        style: j.accent ? `--card-accent:${j.accent}` : null
      }, [
        thumb,
        el('div', { class: 'journey-card__body' }, [
          el('div', { class: 'journey-card__top' }, [
            j.badge ? el('span', { class: 'journey-card__badge', text: j.badge }) : null,
            j.dateRange ? el('span', { class: 'journey-card__date', text: j.dateRange }) : null
          ]),
          el('h2', { class: 'journey-card__title', text: j.title }),
          j.tagline ? el('p', { class: 'journey-card__tagline', text: j.tagline }) : null,
          el('span', { class: 'journey-card__cta', text: 'Open memory →' })
        ])
      ]);
      return card;
    }));

    appRoot.replaceChildren(
      el('main', { class: 'home' }, [header, grid]),
      renderFooter(site.footerNote)
    );
    const unbindReveal = wireReveal(appRoot);
    currentCleanup = () => unbindReveal();
  }

  function renderNotFound(id) {
    navBar.hidden = false;
    topTitle.textContent = 'Not found';
    document.title = `Not found — ${manifest.site.title}`;
    appRoot.replaceChildren(
      el('main', { class: 'wrap home-notfound' }, [
        el('h1', { class: 'section-title', text: 'Memory not found' }),
        el('p', { class: 'section-lede', text: `There is no journey with id "${id}".` }),
        el('a', { class: 'cover__cue', href: '#/', text: '← Back to all memories' })
      ])
    );
  }

  function wireProgress() {
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - innerHeight;
      progressBar.style.width = `${h > 0 ? Math.min(100, (scrollY / h) * 100) : 0}%`;
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('hashchange', () => requestAnimationFrame(update));
    update();
  }
})();
