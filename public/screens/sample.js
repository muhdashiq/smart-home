// The handoff's interactive examples use local state and named values only.
export class Sample {
  constructor(props) {
    this.props = props;
    this.state = {};
  }

  setState(patch) {
    Object.assign(this.state, patch);
    this.render();
  }
}

const binding = /{{\s*([\w.]+)\s*}}/g;
const singleBinding = /^{{\s*([\w.]+)\s*}}$/;
const controls = 'a[href],button,input,select,textarea';

function lookup(scope, path) {
  if (path === 'true') return true;
  if (path === 'false') return false;
  return path.split('.').reduce((value, key) => value?.[key], scope);
}

function substitute(text, scope) {
  return text.replace(binding, (_, path) => lookup(scope, path) ?? '');
}

function children(parent, scope) {
  const result = document.createDocumentFragment();
  for (const node of parent.childNodes) {
    const expanded = expand(node, scope);
    if (expanded) result.append(expanded);
  }
  return result;
}

function expand(node, scope) {
  if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(substitute(node.data, scope));
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  if (node.localName === 'sc-for') {
    const path = singleBinding.exec(node.getAttribute('list'))[1];
    const result = document.createDocumentFragment();
    for (const item of lookup(scope, path)) {
      result.append(children(node, { ...scope, [node.getAttribute('as')]: item }));
    }
    return result;
  }
  if (node.localName === 'sc-if') {
    const path = singleBinding.exec(node.getAttribute('value'))[1];
    return lookup(scope, path) ? children(node, scope) : null;
  }

  const element = node.cloneNode(false);
  for (const { name, value } of node.attributes) {
    if (!value.includes('{{')) continue;
    if (name === 'data-action') {
      const action = lookup(scope, singleBinding.exec(value)[1]);
      element.removeAttribute(name);
      if (typeof action !== 'function') throw new Error('Missing sample action ' + value);
      element.addEventListener('click', action);
    } else if (name === 'disabled') {
      element.removeAttribute('disabled');
      element.toggleAttribute('disabled', Boolean(lookup(scope, singleBinding.exec(value)[1])));
    } else {
      element.setAttribute(name, substitute(value, scope));
    }
  }
  element.append(children(node, scope));
  return element;
}

export function renderSample(root, definition, sample, width) {
  const template = document.createElement('template');
  // markup is a local, reviewed module from the supplied canvas. Runtime values
  // are interpolated into individual text nodes and attributes above.
  template.innerHTML = definition.markup;
  const style = document.createElement('style');
  style.textContent = definition.css + `
    :focus-visible { outline: 3px solid #2458c6 !important; outline-offset: -3px }
    @media(prefers-reduced-motion: reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
    .sample-strip{ overflow-x:auto!important; scrollbar-width:thin }
    .sample-content{ overflow-y:auto; overscroll-behavior:contain; box-sizing:border-box }
  `;
  root.replaceChildren(style);
  function update() {
    const focused = [...root.querySelectorAll(controls)].indexOf(root.activeElement);
    const scrolls = [...root.querySelectorAll('.sample-content,.sample-strip')].map(el => [el.scrollLeft, el.scrollTop]);
    const fragment = children(template.content, sample.renderVals());
    root.querySelector('[data-sample]')?.remove();
    const panel = fragment.firstElementChild;
    panel.dataset.sample = '';
    root.append(fragment);
    if (width === 390) {
      for (const el of panel.querySelectorAll('div,nav')) {
        if (el.style.overflow === 'hidden' && el.style.display === 'flex' && el.scrollWidth > el.clientWidth) el.classList.add('sample-strip');
      }
      const content = panel.firstElementChild;
      if (content && !content.style.position && content.style.display === 'flex') {
        const footer = [...panel.children].find(el => el.style.position === 'absolute' && el.style.bottom);
        const height = footer ? footer.offsetTop : panel.clientHeight;
        if (content.scrollHeight > height) {
          content.classList.add('sample-content');
          content.style.maxHeight = height + 'px';
        }
      }
    }
    root.querySelectorAll('.sample-content,.sample-strip').forEach((el, index) => {
      if (scrolls[index]) el.scrollTo(...scrolls[index]);
    });
    if (focused >= 0) root.querySelectorAll(controls)[focused]?.focus({ preventScroll: true });
  }
  sample.render = update;
  update();
}
