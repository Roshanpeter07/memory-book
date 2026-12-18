import { el, dateText, mediaItem, wireReveal, renderFooter, REDUCED } from '../dom.js';
import { registerJourney } from '../registry.js';

/* Trip renderer: cover -> optional crew -> chapter/day-by-day timeline (no map required). */
function renderTrip(container, data) {
  const meta = data.meta || {};
  const members = data.members || [];
  const mById = Object.fromEntries(members.map(m => [m.id, m]));
  const chapters = Object.fromEntries((data.chapters || []).map(c => [c.id, c]));
  const events = (data.events || [])
    .map((e, i) => ({ ...e, _i: i }))
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || a._i - b._i);

  members.forEach(m => m.color && document.documentElement.style.setProperty(`--c-${m.id}`, m.color));

  const titleNodes = [document.createTextNode(meta.title || 'Trip')];
  if (meta.titleEm) {
    titleNodes.push(document.createTextNode(' '));
    titleNodes.push(el('em', { text: meta.titleEm }));
  }

  const cueBtn = el('a', { class: 'cover__cue', href: '#trip-timeline' }, [
    document.createTextNode(meta.cue || 'Start scrolling'),
    document.createTextNode(' '),
    el('span', { 'aria-hidden': 'true', text: '↓' })
  ]);
  cueBtn.addEventListener('click', e => {
    e.preventDefault();
    const target = container.querySelector('#trip-timeline');
    target && target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
  });

  const cover = el('header', { class: 'cover' }, [
    el('div', { class: 'cover__paper' }, [
      el('p', { class: 'cover__kicker', text: meta.kicker || 'A trip memory' }),
      el('h1', { class: 'cover__title' }, titleNodes),
      el('p', { class: 'cover__tagline', text: meta.tagline || '' }),
      members.length
        ? el('ul', { class: 'cover__crew', 'aria-label': 'Travellers' },
            members.map(m => el('li', { text: m.initials, title: m.name, style: `--c:${m.color}` })))
        : null,
      meta.subtitle ? el('p', { class: 'cover__meta', text: meta.subtitle }) : null,
      cueBtn
    ])
  ]);

  const timelineEl = el('div', { class: 'timeline timeline--solo', id: 'trip-timeline' });
  let currentChapter = null;
  events.forEach((ev, idx) => {
    if (ev.chapter && ev.chapter !== currentChapter && chapters[ev.chapter]) {
      currentChapter = ev.chapter;
      const c = chapters[currentChapter];
      timelineEl.append(el('div', { class: 'chapter reveal' }, [
        c.no ? el('span', { class: 'chapter__no', text: c.no, 'aria-hidden': 'true' }) : null,
        c.period ? el('p', { class: 'chapter__period', text: c.period }) : null,
        el('h2', { class: 'chapter__title', text: c.title }),
        c.note ? el('p', { class: 'chapter__note', text: c.note }) : null
      ]));
    }
    timelineEl.append(el('article', { class: 'event reveal is-active', 'data-index': idx }, [
      el('div', { class: 'card' }, [
        ev.date || ev.label ? el('div', { class: 'card__date' }, [el('time', { datetime: ev.date || '', text: dateText(ev) })]) : null,
        el('h3', { class: 'card__title', text: ev.title }),
        ev.text ? el('p', { class: 'card__text', text: ev.text }) : null,
        ev.quote ? el('blockquote', { class: 'quote' }, [
          document.createTextNode(`“${ev.quote.text}”`),
          ev.quote.who ? el('cite', { text: ev.quote.who }) : null
        ]) : null,
        ev.tags && ev.tags.length ? el('ul', { class: 'tags' }, ev.tags.map(t => {
          const m = mById[t.who];
          return el('li', { class: 'tag', style: m ? `--c:${m.color}` : null, text: m ? `${m.name} · ${t.label}` : t.label });
        })) : null,
        ev.media && ev.media.length ? el('div', { class: 'media' }, ev.media.map(mediaItem)) : null
      ])
    ]));
  });

  const mainEl = el('main', {}, [
    el('section', { class: 'wrap trip-wrap' }, [timelineEl])
  ]);

  container.append(cover, mainEl, renderFooter(meta.footerNote));
  const unbindReveal = wireReveal(container);

  return () => {
    unbindReveal();
    members.forEach(m => m.color && document.documentElement.style.removeProperty(`--c-${m.id}`));
  };
}

registerJourney('trip', renderTrip);
