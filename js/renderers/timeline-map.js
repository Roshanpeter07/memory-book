import { el, svg, dateParts, dateText, mediaItem, wireReveal, renderFooter, REDUCED } from '../dom.js';
import { registerJourney } from '../registry.js';

/* India outline as [lon, lat]. Stylised on purpose: it is a keepsake map, not a survey. */
const INDIA = [[74.3,34.8],[75.0,36.0],[76.2,36.9],[77.8,35.5],[78.9,34.3],[78.7,32.6],[79.5,31.1],[80.3,30.3],[81.0,30.1],[81.2,29.8],[80.1,28.8],[81.2,28.2],[82.5,27.6],[84.2,27.3],[86.0,26.6],[88.1,26.4],[88.3,27.5],[88.8,27.3],[89.6,26.8],[91.5,27.0],[92.7,27.9],[94.3,29.3],[96.0,29.4],[97.3,28.2],[97.0,27.2],[96.0,26.6],[95.0,25.3],[94.7,24.2],[94.2,23.0],[93.4,22.3],[93.0,23.2],[92.4,22.8],[91.9,23.6],[91.2,23.0],[91.6,24.0],[91.9,24.9],[90.7,25.1],[89.9,25.3],[89.8,25.8],[89.0,26.2],[88.4,26.1],[88.1,25.3],[88.5,24.4],[88.9,23.4],[89.0,22.1],[88.1,21.7],[87.1,21.4],[86.9,20.5],[86.2,19.9],[85.1,19.4],[84.2,18.6],[83.2,17.6],[82.3,16.6],[81.3,16.0],[80.5,15.4],[80.2,14.0],[80.3,13.0],[79.9,11.9],[79.8,10.6],[79.4,9.5],[78.9,9.2],[78.1,8.9],[77.5,8.1],[77.2,8.1],[76.6,9.0],[76.1,10.2],[75.4,11.8],[74.8,12.9],[74.4,14.3],[73.9,15.4],[73.4,16.6],[72.9,18.0],[72.8,19.2],[72.9,20.5],[72.7,21.2],[72.5,21.6],[72.6,22.3],[72.0,21.2],[71.0,20.8],[70.2,21.0],[69.0,22.3],[69.9,22.8],[68.5,23.4],[68.2,23.7],[69.5,24.3],[70.4,24.2],[71.2,24.5],[70.5,25.6],[70.0,26.6],[70.4,27.8],[71.9,27.9],[72.9,29.2],[74.0,30.5],[74.6,31.2],[74.4,32.3]];
const S = 20, LON0 = 67.5, LAT0 = 37.5, KX = 0.93;
const project = (lon, lat) => [(lon - LON0) * S * KX, (LAT0 - lat) * S];

function renderTimelineMap(container, data) {
  const members = data.members || [];
  const mById = Object.fromEntries(members.map(m => [m.id, m]));
  const events = (data.events || [])
    .map((e, i) => ({ ...e, _i: i }))
    .sort((a, b) => a.date.localeCompare(b.date) || a._i - b._i);
  const chapters = Object.fromEntries((data.chapters || []).map(c => [c.id, c]));
  const placeName = k => (data.places && data.places[k] ? data.places[k].name : k);
  const meta = data.meta || {};

  members.forEach(m => document.documentElement.style.setProperty(`--c-${m.id}`, m.color));

  /* Cover */
  const titleNodes = [document.createTextNode(meta.title || 'Journey')];
  if (meta.titleEm) {
    titleNodes.push(document.createTextNode(' '));
    titleNodes.push(el('em', { text: meta.titleEm }));
  }
  const cueBtn = el('a', { class: 'cover__cue', href: '#journey-crew' }, [
    document.createTextNode(meta.cue || 'Open the book'),
    document.createTextNode(' '),
    el('span', { 'aria-hidden': 'true', text: '↓' })
  ]);
  cueBtn.addEventListener('click', e => {
    e.preventDefault();
    const target = container.querySelector('#journey-crew') || container.querySelector('#journey-book');
    target && target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
  });

  const cover = el('header', { class: 'cover' }, [
    el('div', { class: 'cover__paper' }, [
      el('p', { class: 'cover__kicker', text: meta.kicker || 'A memory book' }),
      el('h1', { class: 'cover__title' }, titleNodes),
      el('p', { class: 'cover__tagline', text: meta.tagline || '' }),
      members.length
        ? el('ul', { class: 'cover__crew', 'aria-label': 'The people' },
            members.map(m => el('li', { text: m.initials, title: m.name, style: `--c:${m.color}` })))
        : null,
      meta.subtitle ? el('p', { class: 'cover__meta', text: meta.subtitle }) : null,
      cueBtn
    ])
  ]);

  /* Crew */
  let crewSection = null;
  if (members.length) {
    const grid = el('div', { class: 'crew__grid' });
    members.forEach(m => {
      const details = m.details || [
        m.mba && { label: 'B-school', main: m.mba.school, sub: `${m.mba.programme} · ${m.mba.years} · ${m.mba.specialisation}` },
        m.internship ? { label: 'Internship', main: m.internship.org, sub: m.internship.place ? placeName(m.internship.place) : m.internship.note } : (m.mba ? { label: 'Internship', main: 'None', sub: 'One-year programme' } : null),
        m.work && { label: 'Final placement', main: m.work.org, sub: placeName(m.work.place) }
      ].filter(Boolean);

      const dl = el('dl', {}, details.map(d =>
        el('div', {}, [
          el('dt', { text: d.label }),
          el('dd', { text: d.main }, d.sub ? [el('small', { text: d.sub })] : [])
        ])
      ));

      grid.append(el('article', { class: 'person reveal', style: `--c:${m.color}` }, [
        el('div', { class: 'person__top' }, [
          el('div', { class: 'avatar', text: m.initials, 'aria-hidden': 'true' }),
          el('div', {}, [
            el('h3', { class: 'person__name', text: m.name }),
            m.hometown ? el('p', { class: 'person__home', text: `From ${placeName(m.hometown)}` }) : null
          ])
        ]),
        dl
      ]));
    });

    crewSection = el('section', { class: 'crew', id: 'journey-crew', 'aria-labelledby': 'crew-title' }, [
      el('div', { class: 'wrap' }, [
        el('p', { class: 'eyebrow', text: meta.crewEyebrow || 'The crew' }),
        el('h2', { id: 'crew-title', class: 'section-title', text: meta.crewTitle || 'The people' }),
        meta.crewLede ? el('p', { class: 'section-lede', text: meta.crewLede }) : null,
        grid
      ])
    ]);
  }

  /* Map + Timeline */
  const stampBig = el('span', { class: 'stamp__big', text: '—' });
  const stampSmall = el('span', { class: 'stamp__small' });
  const stampEl = el('div', { class: 'stamp', 'aria-live': 'polite' }, [stampBig, stampSmall]);
  const chapterEl = el('p', { class: 'mapcard__chapter' });

  const defs = svg('defs');
  const filter = svg('filter', { id: 'paperShadow', x: '-10%', y: '-10%', width: '120%', height: '120%' });
  filter.append(svg('feDropShadow', { dx: '0', dy: '2', stdDeviation: '3', 'flood-color': '#3b2a14', 'flood-opacity': '.25' }));
  defs.append(filter);

  const gLand = svg('g');
  const gTrails = svg('g');
  const gPlaces = svg('g');
  const gPins = svg('g');
  const mapSvg = svg('svg', {
    class: 'map',
    viewBox: '0 0 580 630',
    role: 'img',
    'aria-label': 'Map showing where each person moved over time',
    preserveAspectRatio: 'xMidYMid meet'
  });
  mapSvg.append(defs, gLand, gTrails, gPlaces, gPins);

  const legendEl = el('ul', { class: 'legend', 'aria-label': 'Where everyone is right now' });
  const timelineEl = el('div', { class: 'timeline' });

  let currentChapter = null;
  events.forEach((ev, idx) => {
    if (ev.chapter && ev.chapter !== currentChapter && chapters[ev.chapter]) {
      currentChapter = ev.chapter;
      const c = chapters[currentChapter];
      timelineEl.append(el('div', { class: 'chapter reveal', 'data-chapter': c.id }, [
        el('span', { class: 'chapter__no', text: c.no, 'aria-hidden': 'true' }),
        el('p', { class: 'chapter__period', text: c.period }),
        el('h2', { class: 'chapter__title', text: c.title }),
        el('p', { class: 'chapter__note', text: c.note })
      ]));
    }
    timelineEl.append(buildEvent(ev, idx, mById));
  });

  const bookSection = el('section', { class: 'book', id: 'journey-book', 'aria-label': 'Timeline' }, [
    el('aside', { class: 'mapcol', 'aria-label': 'Map of our journey' }, [
      el('div', { class: 'mapcard' }, [
        el('div', { class: 'mapcard__head' }, [stampEl, chapterEl]),
        mapSvg,
        legendEl
      ])
    ]),
    timelineEl
  ]);

  /* Finale */
  let finaleSection = null;
  if (members.length) {
    const pathsEl = el('div', { class: 'paths' });
    members.forEach(m => {
      const steps = m.path || [
        m.hometown ? placeName(m.hometown) : null,
        'SSN, Chennai',
        m.mba ? m.mba.school : null,
        m.internship ? `${m.internship.org} (SIP)` : null,
        m.work ? `${m.work.org}, ${placeName(m.work.place)}` : null
      ].filter(Boolean);

      pathsEl.append(el('div', { class: 'path reveal', style: `--c:${m.color}` }, [
        el('div', { class: 'path__name' }, [
          el('span', { class: 'avatar', text: m.initials, 'aria-hidden': 'true' }),
          document.createTextNode(m.name)
        ]),
        el('ol', { class: 'path__steps' }, steps.map((s, i) =>
          el('li', { class: i === steps.length - 1 ? 'is-end' : '', text: s })
        ))
      ]));
    });

    finaleSection = el('section', { class: 'finale', 'aria-labelledby': 'finale-title' }, [
      el('div', { class: 'wrap' }, [
        meta.finaleEyebrow ? el('p', { class: 'eyebrow', text: meta.finaleEyebrow }) : null,
        el('h2', { id: 'finale-title', class: 'section-title', text: meta.finaleTitle || 'Where we are now' }),
        meta.finaleLede ? el('p', { class: 'section-lede', text: meta.finaleLede }) : null,
        pathsEl
      ])
    ]);
  }

  const mainEl = el('main', {}, [crewSection, bookSection, finaleSection]);
  container.append(cover, mainEl, renderFooter(meta.footerNote));

  /* Build SVG map */
  const mapCtrl = buildMap({ data, members, events, mapSvg, gLand, gTrails, gPlaces, gPins, legendEl });
  const unbindScroll = wireScroll({ events, chapters, map: mapCtrl, stampBig, stampSmall, chapterEl, meta, container });
  const unbindReveal = wireReveal(container);

  return () => {
    unbindScroll();
    unbindReveal();
    mapCtrl.destroy();
    members.forEach(m => document.documentElement.style.removeProperty(`--c-${m.id}`));
  };
}

function buildEvent(ev, idx, mById) {
  const quoteMember = ev.quote && Object.values(mById).find(m => m.name === ev.quote.who);
  const card = el('div', { class: 'card' }, [
    el('div', { class: 'card__date' }, [el('time', { datetime: ev.date, text: dateText(ev) })]),
    el('h3', { class: 'card__title', text: ev.title }),
    el('p', { class: 'card__text', text: ev.text }),
    ev.notice && el('p', { class: 'notice', text: ev.notice }),
    ev.chat && ev.chat.length ? el('div', { class: 'chat', role: 'group', 'aria-label': 'From the group chat' }, ev.chat.map(line => {
      const who = Object.values(mById).find(m => m.name === line.who);
      return el('p', { class: 'bubble', style: who ? `--c:${who.color}` : null }, [el('b', { text: line.who }), document.createTextNode(line.text)]);
    })) : null,
    ev.quote && el('blockquote', { class: 'quote', style: quoteMember ? `--c:${quoteMember.color}` : null }, [
      document.createTextNode(`“${ev.quote.text}”`),
      el('cite', { text: ev.quote.who })
    ]),
    ev.tags && ev.tags.length ? el('ul', { class: 'tags' }, ev.tags.map(t => {
      const m = mById[t.who];
      return el('li', { class: 'tag', style: m ? `--c:${m.color}` : null, text: m ? `${m.name} · ${t.label}` : t.label });
    })) : null,
    ev.media && ev.media.length ? el('div', { class: 'media' }, ev.media.map(mediaItem)) : null
  ]);
  return el('article', { class: 'event reveal', id: `ev-${ev.id}`, 'data-index': idx }, [card]);
}

function buildMap({ data, members, events, mapSvg, gLand, gTrails, gPlaces, gPins, legendEl }) {
  const pts = INDIA.map(([lo, la]) => project(lo, la).map(n => n.toFixed(1)).join(','));
  gLand.append(svg('polygon', { class: 'land', points: pts.join(' ') }));
  gLand.append(svg('polygon', { class: 'land-hatch', points: pts.join(' ') }));

  const place = {};
  Object.entries(data.places || {}).forEach(([key, p]) => {
    const [x, y] = project(p.lon, p.lat);
    const g = svg('g', { class: `place${p.approx ? ' is-approx' : ''}`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
    g.append(svg('circle', { class: 'place-dot', r: 3.5 }));
    const t = svg('text', { class: 'place-label', x: p.dx, y: p.dy, 'text-anchor': p.anchor });
    t.textContent = p.name;
    g.append(t);
    gPlaces.append(g);
    place[key] = { x, y, g };
  });

  const offset = {};
  members.forEach((m, i) => {
    const a = (i / members.length) * Math.PI * 2 - Math.PI / 2;
    offset[m.id] = [Math.cos(a) * 11, Math.sin(a) * 11];
  });
  const pos = (id, key) => { const p = place[key]; const o = offset[id]; return [p.x + o[0], p.y + o[1]]; };

  const pins = {};
  members.forEach(m => {
    const g = svg('g', { class: 'pin' });
    g.append(svg('circle', { r: 10, fill: m.color }));
    const t = svg('text'); t.textContent = m.initials; g.append(t);
    gPins.append(g);
    pins[m.id] = g;
  });

  const timelineMoves = [];
  const last = Object.fromEntries(members.map(m => [m.id, m.hometown]));
  const segments = [];
  const mById = id => members.find(m => m.id === id);

  events.forEach((ev, idx) => {
    Object.entries(ev.moves || {}).forEach(([id, to]) => {
      if (last[id] !== to && place[last[id]] && place[to]) {
        const [x1, y1] = pos(id, last[id]); const [x2, y2] = pos(id, to);
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
        const cx = (x1 + x2) / 2 - dy / len * len * 0.2, cy = (y1 + y2) / 2 + dx / len * len * 0.2;
        const path = svg('path', { class: 'trail', d: `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, stroke: mById(id).color, pathLength: 1 });
        gTrails.append(path);
        segments.push({ idx, path });
      }
      last[id] = to;
      timelineMoves.push({ idx, id, to });
    });
  });

  const legendItems = {};
  members.forEach(m => {
    const span = el('span');
    const li = el('li', { style: `--c:${m.color}` }, [el('i'), el('b', { text: m.name }), span]);
    legendEl.append(li);
    legendItems[m.id] = { li, span };
  });

  const shown = Object.fromEntries(members.map(m => [m.id, null]));
  const CX = 290, CY = 315;
  const msg = svg('text', { class: 'map-msg', x: CX, 'text-anchor': 'middle' });
  const finaleEvent = events.find(e => e.finaleMessage);
  (finaleEvent ? finaleEvent.finaleMessage : []).forEach((line, i) => {
    const t = svg('tspan', { x: CX, y: CY + (i ? 34 : -14) });
    t.textContent = line;
    msg.append(t);
  });
  mapSvg.append(msg);

  const seeds = members.map(() => ({
    r: 170 + Math.random() * 60,
    speed: (0.35 + Math.random() * 0.5) * (Math.random() < 0.5 ? -1 : 1),
    phase: Math.random() * Math.PI * 2,
    wob: Math.random() * Math.PI * 2
  }));
  const orbitPos = (i, t) => {
    const s = seeds[i], a = s.phase + t * s.speed, r = s.r + Math.sin(t * 0.9 + s.wob) * 14;
    return [CX + Math.cos(a) * r, CY + Math.sin(a) * r * 0.92];
  };
  const placePin = (m, x, y) => { pins[m.id].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
  let orbiting = false, raf = 0, timer = 0;

  function startOrbit() {
    if (orbiting) return;
    orbiting = true;
    mapSvg.classList.add('is-finale');
    members.forEach((m, i) => { const [x, y] = orbitPos(i, 0); placePin(m, x, y); });
    if (REDUCED) return;
    timer = setTimeout(() => {
      if (!orbiting) return;
      members.forEach(m => { pins[m.id].style.transition = 'none'; });
      const t0 = performance.now();
      const loop = now => {
        members.forEach((m, i) => { const [x, y] = orbitPos(i, (now - t0) / 1000); placePin(m, x, y); });
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }, 1300);
  }

  function stopOrbit() {
    if (!orbiting) return;
    orbiting = false;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    mapSvg.classList.remove('is-finale');
    members.forEach(m => { pins[m.id].style.transition = ''; });
  }

  function render(index, finale) {
    finale ? startOrbit() : stopOrbit();
    const where = Object.fromEntries(members.map(m => [m.id, m.hometown]));
    timelineMoves.forEach(mv => { if (mv.idx <= index) where[mv.id] = mv.to; });

    const active = new Set();
    members.forEach(m => {
      if (!place[where[m.id]]) return;
      const [x, y] = pos(m.id, where[m.id]);
      const pin = pins[m.id];
      if (!finale) pin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      if (shown[m.id] !== null && shown[m.id] !== where[m.id] && !REDUCED) {
        pin.classList.remove('is-moving');
        void pin.getBoundingClientRect();
        pin.classList.add('is-moving');
      }
      const it = legendItems[m.id];
      it.span.textContent = data.places[where[m.id]] ? data.places[where[m.id]].name : '';
      it.li.classList.toggle('is-new', shown[m.id] !== null && shown[m.id] !== where[m.id]);
      shown[m.id] = where[m.id];
      active.add(where[m.id]);
    });
    Object.entries(place).forEach(([k, p]) => p.g.classList.toggle('is-active', active.has(k)));
    segments.forEach(s => s.path.classList.toggle('is-drawn', s.idx <= index));
  }

  return { render, destroy: stopOrbit };
}

function wireScroll({ events, chapters, map, stampBig, stampSmall, chapterEl, meta, container }) {
  let current = -2;
  const eventEls = container.querySelectorAll('.event');

  const setIndex = idx => {
    if (idx === current) return;
    current = idx;
    map.render(idx, idx >= 0 && !!events[idx].finale);
    eventEls.forEach(n => n.classList.toggle('is-active', Number(n.dataset.index) === idx));
    if (idx < 0) {
      stampBig.textContent = meta.mapStartBig || 'Start';
      stampSmall.textContent = meta.mapStartSmall || '';
      chapterEl.textContent = meta.mapStartChapter || 'Beginning';
    } else {
      const p = dateParts(events[idx]);
      stampBig.textContent = p.big;
      stampSmall.textContent = p.small;
      chapterEl.textContent = chapters[events[idx].chapter] ? chapters[events[idx].chapter].title : '';
    }
  };
  setIndex(-1);

  const margin = innerWidth <= 860 ? '-52% 0px -40% 0px' : '-42% 0px -48% 0px';
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) setIndex(Number(e.target.dataset.index)); });
  }, { rootMargin: margin });
  eventEls.forEach(n => io.observe(n));

  const first = eventEls[0];
  let topIo = null;
  if (first) {
    topIo = new IntersectionObserver(([e]) => {
      if (e.boundingClientRect.top > innerHeight * 0.6) setIndex(-1);
    }, { threshold: [0, 0.01] });
    topIo.observe(first);
  }

  return () => {
    io.disconnect();
    topIo && topIo.disconnect();
  };
}

registerJourney('timeline-map', renderTimelineMap);
