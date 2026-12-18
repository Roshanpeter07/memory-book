/* MBA Panrom — memory book
   Loads data/data.json, renders the crew, timeline and finale,
   and drives the sticky map as the reader scrolls. No dependencies. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* India outline as [lon, lat]. Stylised on purpose: it is a keepsake map, not a survey. */
  const INDIA = [[74.3,34.8],[75.0,36.0],[76.2,36.9],[77.8,35.5],[78.9,34.3],[78.7,32.6],[79.5,31.1],[80.3,30.3],[81.0,30.1],[81.2,29.8],[80.1,28.8],[81.2,28.2],[82.5,27.6],[84.2,27.3],[86.0,26.6],[88.1,26.4],[88.3,27.5],[88.8,27.3],[89.6,26.8],[91.5,27.0],[92.7,27.9],[94.3,29.3],[96.0,29.4],[97.3,28.2],[97.0,27.2],[96.0,26.6],[95.0,25.3],[94.7,24.2],[94.2,23.0],[93.4,22.3],[93.0,23.2],[92.4,22.8],[91.9,23.6],[91.2,23.0],[91.6,24.0],[91.9,24.9],[90.7,25.1],[89.9,25.3],[89.8,25.8],[89.0,26.2],[88.4,26.1],[88.1,25.3],[88.5,24.4],[88.9,23.4],[89.0,22.1],[88.1,21.7],[87.1,21.4],[86.9,20.5],[86.2,19.9],[85.1,19.4],[84.2,18.6],[83.2,17.6],[82.3,16.6],[81.3,16.0],[80.5,15.4],[80.2,14.0],[80.3,13.0],[79.9,11.9],[79.8,10.6],[79.4,9.5],[78.9,9.2],[78.1,8.9],[77.5,8.1],[77.2,8.1],[76.6,9.0],[76.1,10.2],[75.4,11.8],[74.8,12.9],[74.4,14.3],[73.9,15.4],[73.4,16.6],[72.9,18.0],[72.8,19.2],[72.9,20.5],[72.7,21.2],[72.5,21.6],[72.6,22.3],[72.0,21.2],[71.0,20.8],[70.2,21.0],[69.0,22.3],[69.9,22.8],[68.5,23.4],[68.2,23.7],[69.5,24.3],[70.4,24.2],[71.2,24.5],[70.5,25.6],[70.0,26.6],[70.4,27.8],[71.9,27.9],[72.9,29.2],[74.0,30.5],[74.6,31.2],[74.4,32.3]];

  const S = 20, LON0 = 67.5, LAT0 = 37.5, KX = 0.93;
  const project = (lon, lat) => [(lon - LON0) * S * KX, (LAT0 - lat) * S];

  /* ---------- tiny DOM helpers (textContent only: data is never parsed as HTML) ---------- */
  const el = (tag, props = {}, kids = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'style') n.setAttribute('style', v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    [].concat(kids).forEach(c => c && n.append(c));
    return n;
  };
  const svg = (tag, attrs = {}) => {
    const n = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const $ = id => document.getElementById(id);

  /* ---------- date stamp labels ---------- */
  function dateParts(ev) {
    if (ev.label) return { big: ev.label[0], small: ev.label[1] };
    const [y, m, d] = ev.date.split('-').map(Number);
    switch (ev.precision) {
      case 'year':  return { big: String(y), small: '' };
      case 'month': return { big: MONTHS[m - 1], small: String(y) };
      default:      return { big: String(d), small: `${MONTHS[m - 1]} ${y}` };
    }
  }
  const dateText = ev => { const p = dateParts(ev); return `${p.big} ${p.small}`.trim(); };

  /* ---------- boot ---------- */
  fetch('data/data.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch(err => {
      console.error(err);
      document.querySelector('main').prepend(el('p', {
        class: 'noscript',
        text: 'Could not load data/data.json. If you opened index.html straight from a folder, run a local server (python3 -m http.server) or use the GitHub Pages link.'
      }));
    });

  function init(data) {
    const members = data.members;
    const mById = Object.fromEntries(members.map(m => [m.id, m]));
    const events = data.events
      .map((e, i) => ({ ...e, _i: i }))
      .sort((a, b) => a.date.localeCompare(b.date) || a._i - b._i);
    const chapters = Object.fromEntries(data.chapters.map(c => [c.id, c]));
    const placeName = k => data.places[k].name;

    members.forEach(m => document.documentElement.style.setProperty(`--c-${m.id}`, m.color));

    renderCover(data, members);
    renderCrew(members, placeName);
    renderTimeline(events, chapters, mById);
    renderFinale(members, placeName);
    const map = buildMap(data, members, events);
    wireScroll(events, chapters, map);
    wireReveal();
    wireProgress();
  }

  /* ---------- cover + crew ---------- */
  function renderCover(data, members) {
    $('tagline').textContent = data.meta.tagline;
    const ul = $('cover-crew');
    members.forEach(m => ul.append(el('li', { text: m.initials, title: m.name, style: `--c:${m.color}` })));
  }

  function renderCrew(members, placeName) {
    const grid = $('crew-grid');
    members.forEach(m => {
      const dl = el('dl', {}, [
        field('B-school', `${m.mba.school}`, `${m.mba.programme} · ${m.mba.years} · ${m.mba.specialisation}`),
        m.internship ? field('Internship', m.internship.org, m.internship.place ? placeName(m.internship.place) : m.internship.note) : field('Internship', 'None', 'One-year programme'),
        field('Final placement', m.work.org, placeName(m.work.place))
      ]);
      grid.append(el('article', { class: 'person reveal', style: `--c:${m.color}` }, [
        el('div', { class: 'person__top' }, [
          el('div', { class: 'avatar', text: m.initials, 'aria-hidden': 'true' }),
          el('div', {}, [el('h3', { class: 'person__name', text: m.name }), el('p', { class: 'person__home', text: `From ${placeName(m.hometown)}` })])
        ]),
        dl
      ]));
    });
    function field(label, main, sub) {
      return el('div', {}, [el('dt', { text: label }), el('dd', { text: main }, sub ? [el('small', { text: sub })] : [])]);
    }
  }

  /* ---------- timeline ---------- */
  function renderTimeline(events, chapters, mById) {
    const root = $('timeline');
    let current = null;
    events.forEach((ev, idx) => {
      if (ev.chapter !== current) {
        current = ev.chapter;
        const c = chapters[current];
        root.append(el('div', { class: 'chapter reveal', 'data-chapter': c.id }, [
          el('span', { class: 'chapter__no', text: c.no, 'aria-hidden': 'true' }),
          el('p', { class: 'chapter__period', text: c.period }),
          el('h2', { class: 'chapter__title', text: c.title }),
          el('p', { class: 'chapter__note', text: c.note })
        ]));
      }
      root.append(buildEvent(ev, idx, mById));
    });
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

  function mediaItem(m) {
    const media = m.type === 'video'
      ? el('video', { src: m.src, poster: m.poster, controls: true, preload: 'none', playsinline: true })
      : el('img', { src: m.src, alt: m.caption || 'Memory photo', loading: 'lazy', decoding: 'async' });
    const fig = el('figure', { class: 'polaroid' }, [media, m.caption && el('figcaption', { text: m.caption })]);
    media.addEventListener('error', () => fig.remove());   // a missing file never shows a broken image
    return fig;
  }

  /* ---------- finale ---------- */
  function renderFinale(members, placeName) {
    const root = $('paths');
    members.forEach(m => {
      const steps = [placeName(m.hometown), 'SSN, Chennai', m.mba.school];
      if (m.internship) steps.push(`${m.internship.org} (SIP)`);
      steps.push(`${m.work.org}, ${placeName(m.work.place)}`);
      root.append(el('div', { class: 'path reveal', style: `--c:${m.color}` }, [
        el('div', { class: 'path__name' }, [el('span', { class: 'avatar', text: m.initials, 'aria-hidden': 'true' }), document.createTextNode(m.name)]),
        el('ol', { class: 'path__steps' }, steps.map((s, i) => el('li', { class: i === steps.length - 1 ? 'is-end' : '', text: s })))
      ]));
    });
  }

  /* ---------- map ---------- */
  function buildMap(data, members, events) {
    const land = $('map-land');
    const pts = INDIA.map(([lo, la]) => project(lo, la).map(n => n.toFixed(1)).join(','));
    land.append(svg('polygon', { class: 'land', points: pts.join(' ') }));
    land.append(svg('polygon', { class: 'land-hatch', points: pts.join(' ') }));

    const place = {};
    Object.entries(data.places).forEach(([key, p]) => {
      const [x, y] = project(p.lon, p.lat);
      const g = svg('g', { class: `place${p.approx ? ' is-approx' : ''}`, transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
      g.append(svg('circle', { class: 'place-dot', r: 3.5 }));
      const t = svg('text', { class: 'place-label', x: p.dx, y: p.dy, 'text-anchor': p.anchor });
      t.textContent = p.name;
      g.append(t);
      $('map-places').append(g);
      place[key] = { x, y, g };
    });

    /* Pins sit on a small ring so friends in the same city don't stack. */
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
      $('map-pins').append(g);
      pins[m.id] = g;
    });

    /* Pre-build every trail segment once; scrolling only toggles which are drawn. */
    const timelineMoves = [];
    const last = Object.fromEntries(members.map(m => [m.id, m.hometown]));
    const segments = [];
    events.forEach((ev, idx) => {
      Object.entries(ev.moves || {}).forEach(([id, to]) => {
        if (last[id] !== to) {
          const [x1, y1] = pos(id, last[id]); const [x2, y2] = pos(id, to);
          const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
          const cx = (x1 + x2) / 2 - dy / len * len * 0.2, cy = (y1 + y2) / 2 + dx / len * len * 0.2;
          const path = svg('path', { class: 'trail', d: `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, stroke: mById(id).color, pathLength: 1 });
          $('map-trails').append(path);
          segments.push({ idx, path });
        }
        last[id] = to;
        timelineMoves.push({ idx, id, to });
      });
    });
    function mById(id) { return members.find(m => m.id === id); }

    const legend = $('legend');
    const legendItems = {};
    members.forEach(m => {
      const span = el('span');
      const li = el('li', { style: `--c:${m.color}` }, [el('i'), el('b', { text: m.name }), span]);
      legend.append(li); legendItems[m.id] = { li, span };
    });

    let shown = Object.fromEntries(members.map(m => [m.id, null]));

    /* Finale: pins drift on random circles around a message in the middle of the map. */
    const mapSvg = $('map');
    const CX = 290, CY = 315;
    const msg = svg('text', { class: 'map-msg', x: CX, 'text-anchor': 'middle' });
    const finaleEvent = events.find(e => e.finaleMessage);
    (finaleEvent ? finaleEvent.finaleMessage : []).forEach((line, i) => {
      const t = svg('tspan', { x: CX, y: CY + (i ? 34 : -14) }); t.textContent = line; msg.append(t);
    });
    mapSvg.append(msg);
    const seeds = members.map(() => ({
      r: 170 + Math.random() * 60, speed: (0.35 + Math.random() * 0.5) * (Math.random() < 0.5 ? -1 : 1),
      phase: Math.random() * Math.PI * 2, wob: Math.random() * Math.PI * 2
    }));
    const orbitPos = (i, t) => {
      const s = seeds[i], a = s.phase + t * s.speed, r = s.r + Math.sin(t * 0.9 + s.wob) * 14;
      return [CX + Math.cos(a) * r, CY + Math.sin(a) * r * 0.92];
    };
    const place_ = (m, x, y) => { pins[m.id].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
    let orbiting = false, raf = 0, timer = 0;

    function startOrbit() {
      if (orbiting) return;
      orbiting = true; mapSvg.classList.add('is-finale');
      members.forEach((m, i) => { const [x, y] = orbitPos(i, 0); place_(m, x, y); });
      if (REDUCED) return;
      timer = setTimeout(() => {
        if (!orbiting) return;
        members.forEach(m => { pins[m.id].style.transition = 'none'; });
        const t0 = performance.now();
        const loop = now => {
          members.forEach((m, i) => { const [x, y] = orbitPos(i, (now - t0) / 1000); place_(m, x, y); });
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      }, 1300);
    }
    function stopOrbit() {
      if (!orbiting) return;
      orbiting = false; clearTimeout(timer); cancelAnimationFrame(raf);
      mapSvg.classList.remove('is-finale');
      members.forEach(m => { pins[m.id].style.transition = ''; });
    }

    function render(index, finale) {
      finale ? startOrbit() : stopOrbit();
      const where = Object.fromEntries(members.map(m => [m.id, m.hometown]));
      timelineMoves.forEach(mv => { if (mv.idx <= index) where[mv.id] = mv.to; });

      const active = new Set();
      members.forEach(m => {
        const [x, y] = pos(m.id, where[m.id]);
        const pin = pins[m.id];
        if (!finale) pin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        if (shown[m.id] !== null && shown[m.id] !== where[m.id] && !REDUCED) {
          pin.classList.remove('is-moving'); void pin.getBoundingClientRect(); pin.classList.add('is-moving');
        }
        const it = legendItems[m.id];
        it.span.textContent = place[where[m.id]] ? data.places[where[m.id]].name : '';
        it.li.classList.toggle('is-new', shown[m.id] !== null && shown[m.id] !== where[m.id]);
        shown[m.id] = where[m.id];
        active.add(where[m.id]);
      });
      Object.entries(place).forEach(([k, p]) => p.g.classList.toggle('is-active', active.has(k)));
      segments.forEach(s => s.path.classList.toggle('is-drawn', s.idx <= index));
    }
    return { render };
  }

  /* ---------- scroll-driven state ---------- */
  function wireScroll(events, chapters, map) {
    const stamp = $('map-date');
    const chapterEl = $('map-chapter');
    let current = -2;

    const setIndex = idx => {
      if (idx === current) return;
      current = idx;
      map.render(idx, idx >= 0 && !!events[idx].finale);
      document.querySelectorAll('.event').forEach(n => n.classList.toggle('is-active', Number(n.dataset.index) === idx));
      if (idx < 0) {
        stamp.querySelector('.stamp__big').textContent = '2017';
        stamp.querySelector('.stamp__small').textContent = '';
        chapterEl.textContent = 'Where we started';
      } else {
        const p = dateParts(events[idx]);
        stamp.querySelector('.stamp__big').textContent = p.big;
        stamp.querySelector('.stamp__small').textContent = p.small;
        chapterEl.textContent = chapters[events[idx].chapter].title;
      }
    };
    setIndex(-1);

    /* An event is "current" when it crosses the middle band of the viewport. */
    const margin = innerWidth <= 860 ? '-52% 0px -40% 0px' : '-42% 0px -48% 0px';
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) setIndex(Number(e.target.dataset.index)); });
    }, { rootMargin: margin });
    document.querySelectorAll('.event').forEach(n => io.observe(n));

    /* Above the first event, fall back to the starting map. */
    const first = document.querySelector('.event');
    const top = new IntersectionObserver(([e]) => {
      if (e.boundingClientRect.top > innerHeight * 0.6) setIndex(-1);
    }, { threshold: [0, 0.01] });
    first && top.observe(first);

    /* Past the last event (finale), keep the last state. */
  }

  function wireReveal() {
    const items = document.querySelectorAll('.reveal');
    if (REDUCED || !('IntersectionObserver' in window)) { items.forEach(n => n.classList.add('in')); return; }
    const io = new IntersectionObserver((entries, o) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(n => io.observe(n));
  }

  function wireProgress() {
    const bar = $('progress-bar');
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = `${h > 0 ? Math.min(100, (scrollY / h) * 100) : 0}%`;
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  }
})();
