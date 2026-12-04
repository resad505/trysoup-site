export type Child =
  | Node
  | string
  | number
  | boolean
  | null
  | undefined
  | Child[];

type AttrValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ((event: Event) => void);

export type Attrs = Record<string, AttrValue> | null | undefined;

function appendChild(parent: Node, child: Child): void {
  if (child === null || child === undefined || typeof child === 'boolean') {
    return;
  }
  if (Array.isArray(child)) {
    for (const item of child) {
      appendChild(parent, item);
    }
    return;
  }
  if (child instanceof Node) {
    parent.appendChild(child);
    return;
  }
  parent.appendChild(document.createTextNode(String(child)));
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Attrs,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);

  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) {
        continue;
      }
      if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), value);
        continue;
      }
      if (key === 'className' || key === 'class') {
        el.className = String(value);
        continue;
      }
      if (value === true) {
        el.setAttribute(key, '');
        continue;
      }
      el.setAttribute(key, String(value));
    }
  }

  for (const child of children) {
    appendChild(el, child);
  }

  return el;
}

export type SvgShape =
  | string
  | {
      tag?: 'path' | 'circle' | 'rect' | 'line' | 'polyline' | 'polygon';
      [attr: string]: string | number | undefined;
    };

const SVG_NS = 'http://www.w3.org/2000/svg';

export function svgIcon(
  viewBox: string,
  shapes: SvgShape[],
  attrs?: Record<string, string | number | undefined>,
): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', viewBox);
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value !== undefined) {
        svg.setAttribute(key, String(value));
      }
    }
  }

  for (const shape of shapes) {
    if (typeof shape === 'string') {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', shape);
      svg.appendChild(path);
    } else {
      const tag = shape.tag ?? 'path';
      const node = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(shape)) {
        if (k !== 'tag' && v !== undefined) {
          node.setAttribute(k, String(v));
        }
      }
      svg.appendChild(node);
    }
  }

  return svg;
}
