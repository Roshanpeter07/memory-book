/* Pluggable registry for journey types. */
const renderers = new Map();

export function registerJourney(type, renderFn) {
  renderers.set(type, renderFn);
}

export function getRenderer(type) {
  return renderers.get(type);
}
