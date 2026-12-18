import { el, dateText, mediaItem, wireReveal, renderFooter, REDUCED } from '../dom.js';
import { registerJourney } from '../registry.js';

/* Photo-first gallery/scrapbook renderer for picture memories without a map or timeline. */
function renderGallery(container, data) {
  const meta = data.meta || {};
  const members = data.members || [];
  const items = data.photos || data.events || [];

  const titleNodes = [document.createTextNode(meta.title || 'Memories')];
  if (meta.titleEm) {
    titleNodes.push(document.createTextNode(' '));
    titleNodes.push(el('em', { text: meta.titleEm }));
  }

  const cueBtn = el('a', { class: 'cover__cue', href: '#gallery-grid' }, [
    document.createTextNode(meta.cue || 'View photos'),
    document.createTextNode(' '),
    el('span', { 'aria-hidden': 'true', text: '↓' })
  ]);
  cueBtn.addEventListener('click', e => {
    e.preventDefault();
    const target = container.querySelector('#gallery-grid');
    target && target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
  });

  const cover = el('header', { class: 'cover' }, [
    el('div', { class: 'cover__paper' }, [
      el('p', { class: 'cover__kicker', text: meta.kicker || 'Photo album' }),
      el('h1', { class: 'cover__title' }, titleNodes),
      el('p', { class: 'cover__tagline', text: meta.tagline || '' }),
      members.length
        ? el('ul', { class: 'cover__crew', 'aria-label': 'People' },
            members.map(m => el('li', { text: m.initials, title: m.name, style: `--c:${m.color}` })))
        : null,
      meta.subtitle ? el('p', { class: 'cover__meta', text: meta.subtitle }) : null,
      cueBtn
    ])
  ]);

  const grid = el('div', { class: 'gallery-grid', id: 'gallery-grid' });
  items.forEach(item => {
    const mediaList = item.media || (item.src ? [item] : []);
    mediaList.forEach(m => {
      const fig = mediaItem(m);
      if (item.date || item.label || item.title) {
        fig.prepend(el('div', { class: 'gallery-card__meta' }, [
          item.title ? el('strong', { text: item.title }) : null,
          (item.date || item.label) ? el('span', { text: dateText(item) }) : null
        ]));
      }
      fig.classList.add('reveal');
      grid.append(fig);
    });
  });

  const mainEl = el('main', {}, [
    el('section', { class: 'wrap gallery-wrap' }, [grid])
  ]);

  container.append(cover, mainEl, renderFooter(meta.footerNote));
  const unbindReveal = wireReveal(container);
  return () => unbindReveal();
}

registerJourney('gallery', renderGallery);
