/* Changes only what differs. What is already on the screen stays the same element, so nothing blinks: pictures are not
   loaded again, a field keeps its cursor and a list keeps its place. The app uses it for its screens and for the pages
   it shows inside them. */

/** Two elements with the same name are the same thing. Without a name, the same kind in the same order is enough. */
const name = (e: Element): string => {
  const d = (e as HTMLElement).dataset;
  return e.id || d?.key || d?.mo || d?.s || d?.a || '';
};
const alike = (a: Node, b: Node): boolean =>
  a.nodeType === b.nodeType &&
  (a.nodeType !== 1 ||
    (a.nodeName === b.nodeName &&
      name(a as Element) === name(b as Element) &&
      (a as Element).classList[0] === (b as Element).classList[0]));

/** What a field should hold. Read first, because afterwards its text has moved to the element on the screen. */
const wanted = (b: Element): string => (b instanceof HTMLSelectElement ? b.value : (b.textContent ?? ''));
const field = (a: Element, b: Element, v: string): void => {
  if (a instanceof HTMLInputElement) {
    if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.hasAttribute('checked');
    else {
      const t = a.type === 'file' ? '' : (b.getAttribute('value') ?? '');
      if (a.value !== t) a.value = t;
    }
  } else if (a instanceof HTMLTextAreaElement) {
    if (a.value !== v) a.value = v;
  } else if (a instanceof HTMLSelectElement) {
    a.value = v;
  }
};

const one = (a: Node, b: Node): void => {
  if (a.nodeType !== 1) {
    if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
    return;
  }
  const x = a as HTMLElement;
  const y = b as HTMLElement;
  /* what a part of the app fills in by itself is left alone */
  const held = y.dataset?.hold !== undefined;
  for (const t of y.attributes) if (x.getAttribute(t.name) !== t.value) x.setAttribute(t.name, t.value);
  if (held) return;
  for (const t of [...x.attributes])
    if (!y.hasAttribute(t.name) && !(t.name === 'open' && x.nodeName === 'DETAILS'))
      x.removeAttribute(t.name);
  const v = /^(TEXTAREA|SELECT)$/.test(x.nodeName) ? wanted(y) : '';
  inside(x, y);
  field(x, y, v);
};

/** The same for what is inside two elements. */
export const inside = (a: Node, b: Node): void => {
  let at = a.firstChild;
  const next = [...b.childNodes];
  next.forEach((n, i) => {
    let m = at;
    while (m && !alike(m, n)) m = m.nextSibling;
    if (!m) {
      a.insertBefore(n, at);
      return;
    }
    /* what stood in between and is not coming back goes first, so the rest does not have to move */
    while (at && at !== m && !next.slice(i).some((r) => alike(at!, r))) {
      const gone: ChildNode = at;
      at = at.nextSibling;
      if ((gone as HTMLElement).dataset?.keep === undefined) gone.remove();
    }
    if (m === at) at = at.nextSibling;
    else a.insertBefore(m, at);
    one(m, n);
  });
  while (at) {
    const gone: ChildNode = at;
    at = at.nextSibling;
    if ((gone as HTMLElement).dataset?.keep === undefined) gone.remove();
  }
};

/** Makes `box` hold this HTML, keeping every element that is still right. */
export const patch = (box: Element | ShadowRoot, html: string): void => {
  const t = document.createElement('template');
  t.innerHTML = html;
  inside(box, t.content);
};
