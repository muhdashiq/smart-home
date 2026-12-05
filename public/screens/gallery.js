import { screens } from './registry.js';
import { renderSample } from './sample.js';

const get = id => document.getElementById(id);
const root = get('sample').attachShadow({ mode: 'open' });
const groups = new Map(['TV', 'iPad', 'Companion', 'Reference'].map(group => [group, []]));
for (const screen of screens) {
  const group = { 1280: 'TV', 820: 'iPad', 390: 'Companion', 1440: 'Reference' }[screen.width];
  groups.get(group).push(screen);
}
const examples = new Map();
const byId = new Map(screens.map(screen => [screen.id, screen]));
let current;
let previousId;
let actualSize = false;
let navigation = 0;

function screenName(screen) {
  return screen.title.replace(/^(Display|iPad portrait|Companion) · /, '');
}

function renderIndex() {
  const query = get('search').value.trim().toLowerCase();
  const sections = [];
  for (const [group, items] of groups) {
    const matches = items.filter(item => (group + ' ' + item.title).toLowerCase().includes(query));
    if (!matches.length) continue;
    const section = document.createElement('section');
    const title = document.createElement('h2');
    title.textContent = group;
    const list = document.createElement('ul');
    for (const screen of matches) {
      const link = document.createElement('a');
      link.href = '?screen=' + screen.id;
      link.textContent = screenName(screen);
      const li = document.createElement('li');
      li.append(link);
      list.append(li);
    }
    section.append(title, list);
    sections.push(section);
  }
  get('groups').replaceChildren(...sections);
  get('empty').hidden = sections.length > 0;
}

function sizePreview() {
  if (!current) return;
  const viewport = get('viewport');
  const width = viewport.clientWidth - 2 * parseFloat(getComputedStyle(viewport).paddingLeft);
  const scale = actualSize ? 1 : Math.min(1, width / current.width);
  const frame = get('frame');
  frame.style.width = Math.max(0, current.width * scale) + 'px';
  frame.style.height = Math.max(current.height, get('sample').offsetHeight) * scale + 'px';
  get('sample').style.transform = 'scale(' + scale + ')';
}

async function openLocation(focus = true) {
  const serial = ++navigation;
  const id = new URL(location.href).searchParams.get('screen');
  previousId = current?.id || previousId;
  current = byId.get(id);
  get('index').hidden = Boolean(current);
  get('viewer').hidden = !current;
  document.title = (current ? screenName(current) : 'Screen previews') + ' · Home Display';
  if (!current) {
    root.replaceChildren();
    if (focus) (get('groups').querySelector('a[href="?screen=' + previousId + '"]') || get('search')).focus();
    return;
  }

  get('title').textContent = screenName(current);
  get('size').textContent = 'Sample data · ' + current.width + ' × ' + current.height;
  get('chooser').value = current.id;
  get('error').hidden = true;
  const viewport = get('viewport');
  viewport.scrollTop = viewport.scrollLeft = 0;
  root.replaceChildren();
  sizePreview();
  try {
    const definition = await import('./boards/' + (current.module || current.id) + '.js');
    if (serial !== navigation) return;
    const sample = examples.get(current.id) || new definition.default({ layout: current.layout || 'familyhub' });
    examples.set(current.id, sample);
    renderSample(root, definition, sample, current.width);
    if (focus) get('title').focus({ preventScroll: true });
  } catch (error) {
    if (serial !== navigation) return;
    get('error').textContent = 'This preview could not load. Reload to try again.';
    get('error').hidden = false;
    console.error(error);
  }
}

for (const [group, items] of groups) {
  const options = document.createElement('optgroup');
  options.label = group;
  for (const screen of items) options.append(new Option(screenName(screen), screen.id));
  get('chooser').append(options);
}
function go(url) {
  history.pushState({}, '', url);
  openLocation();
}
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const anchor = event.composedPath().find(node => node.tagName === 'A');
  if (!anchor) return;
  const url = new URL(anchor.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname) return;
  event.preventDefault();
  go(url);
});
get('chooser').addEventListener('change', event => go('?screen=' + event.target.value));
get('zoom').addEventListener('click', () => {
  actualSize = !actualSize;
  get('zoom').setAttribute('aria-pressed', String(actualSize));
  sizePreview();
});
get('search').addEventListener('input', renderIndex);
window.addEventListener('popstate', () => openLocation());
const sizing = new ResizeObserver(sizePreview);
sizing.observe(get('viewport'));
sizing.observe(get('sample'));
renderIndex();
openLocation(false);
