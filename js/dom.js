/* Shared DOM, SVG, date, media, and reveal helpers (textContent only). */
export const SVG_NS = 'http://www.w3.org/2000/svg';
export const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const el = (tag, props = {}, kids = []) => {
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

export const svg = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

export function dateParts(ev) {
  if (ev.label) return { big: ev.label[0], small: ev.label[1] };
  if (!ev.date) return { big: '—', small: '' };
  const [y, m, d] = ev.date.split('-').map(Number);
  switch (ev.precision) {
    case 'year':  return { big: String(y), small: '' };
    case 'month': return { big: MONTHS[m - 1], small: String(y) };
    default:      return { big: String(d), small: `${MONTHS[m - 1]} ${y}` };
  }
}

export const dateText = ev => {
  const p = dateParts(ev);
  return `${p.big} ${p.small}`.trim();
};

export function mediaItem(m) {
  const media = m.type === 'video'
    ? el('video', { src: m.src, poster: m.poster, controls: true, preload: 'none', playsinline: true })
    : el('img', { src: m.src, alt: m.caption || 'Memory photo', loading: 'lazy', decoding: 'async' });
  const fig = el('figure', { class: 'polaroid' }, [media, m.caption && el('figcaption', { text: m.caption })]);
  media.addEventListener('error', () => fig.remove());
  return fig;
}

export function wireReveal(root = document) {
  const items = root.querySelectorAll('.reveal');
  if (REDUCED || !('IntersectionObserver' in window)) {
    items.forEach(n => n.classList.add('in'));
    return () => {};
  }
  const io = new IntersectionObserver((entries, o) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        o.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(n => io.observe(n));
  return () => io.disconnect();
}

export function renderFooter(note) {
  const topBtn = el('a', { href: '#top-anchor', text: 'Back to the top ↑' });
  topBtn.addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
  });
  return el('footer', { class: 'footer' }, [
    el('p', { text: note || 'Made with love and memories worth keeping.' }),
    topBtn
  ]);
}
