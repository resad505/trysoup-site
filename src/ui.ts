import { h, svgIcon } from './dom';
import {
  type Link,
  type ResolvedImage,
  safeUrl,
  statusMeta,
  type StatusTone,
} from './data';

function statusIcon(tone: StatusTone): SVGSVGElement {
  switch (tone) {
    case 'released':
      return svgIcon('0 0 16 16', [
        { tag: 'circle', cx: 8, cy: 8, r: 6 },
        'M5.5 8.2L7.2 9.9L10.8 6.3',
      ]);
    case 'beta':
      return svgIcon('0 0 16 16', [
        { tag: 'circle', cx: 8, cy: 8, r: 6 },
        { tag: 'circle', cx: 8, cy: 8, r: 2, fill: 'currentColor', stroke: 'none' },
      ]);
    case 'in_development':
      return svgIcon('0 0 16 16', [
        { tag: 'circle', cx: 8, cy: 8, r: 6 },
        'M8 4.8V8L10.4 9.4',
      ]);
    case 'archived':
      return svgIcon('0 0 16 16', [
        { tag: 'rect', x: 2.5, y: 3.5, width: 11, height: 3, rx: 1 },
        'M3.5 6.5V12.5H12.5V6.5',
        'M6.5 9.2H9.5',
      ]);
    case 'unknown':
    default:
      return svgIcon('0 0 16 16', [
        { tag: 'circle', cx: 8, cy: 8, r: 3.5, fill: 'currentColor', stroke: 'none' },
      ]);
  }
}

export function statusBadge(status: string): HTMLElement {
  const meta = statusMeta(status);
  return h(
    'span',
    { class: `status-badge status-badge--${meta.tone}` },
    statusIcon(meta.tone),
    h('span', { class: 'status-badge__label data-field', dir: 'auto' }, meta.label),
  );
}

const KNOWN_LINK_KINDS = new Set([
  'site',
  'docs',
  'github',
  'download',
  'paper',
  'video',
  'community',
  'social',
]);

export function linkIcon(kind?: string): SVGSVGElement | undefined {
  if (!kind || !KNOWN_LINK_KINDS.has(kind)) return undefined;
  switch (kind) {
    case 'site':
      return svgIcon('0 0 16 16', [
        { tag: 'circle', cx: 8, cy: 8, r: 6 },
        'M2 8H14',
        'M8 2C9.7 4 10.5 6 10.5 8C10.5 10 9.7 12 8 14',
        'M8 2C6.3 4 5.5 6 5.5 8C5.5 10 6.3 12 8 14',
      ]);
    case 'docs':
      return svgIcon('0 0 16 16', [
        'M3 3.5H7C7.6 3.5 8 3.9 8 4.5V13C8 12.4 7.6 12 7 12H3V3.5Z',
        'M13 3.5H9C8.4 3.5 8 3.9 8 4.5V13C8 12.4 8.4 12 9 12H13V3.5Z',
      ]);
    case 'github':
      return svgIcon('0 0 16 16', [
        'M6 12.5C3.5 13.2 3.5 11.2 2.5 10.8',
        'M10 14V11.8C10 11 9.8 10.5 9.3 10.2C11.5 9.9 13.5 9.1 13.5 6.2C13.5 5.3 13.2 4.5 12.6 3.9C12.8 3.3 12.7 2.5 12.4 2C12.4 2 11.7 1.8 10 2.9C8.7 2.6 7.3 2.6 6 2.9C4.3 1.8 3.6 2 3.6 2C3.3 2.5 3.2 3.3 3.4 3.9C2.8 4.5 2.5 5.3 2.5 6.2C2.5 9.1 4.5 9.9 6.7 10.2C6.2 10.5 6 11 6 11.8V14',
      ]);
    case 'download':
      return svgIcon('0 0 16 16', [
        'M8 2.5V10.2',
        'M5 7.6L8 10.6L11 7.6',
        'M3 12.5H13',
      ]);
    case 'paper':
      return svgIcon('0 0 16 16', [
        'M4 2.5H9.5L12.5 5.5V13.5H4V2.5Z',
        'M9.5 2.5V5.5H12.5',
        'M6 8.5H10.5',
        'M6 11H10.5',
      ]);
    case 'video':
      return svgIcon('0 0 16 16', [
        { tag: 'rect', x: 2, y: 3.5, width: 12, height: 9, rx: 2 },
        { tag: 'polygon', points: '6.5,5.8 10.8,8 6.5,10.2', fill: 'currentColor', stroke: 'none' },
      ]);
    case 'community':
      return svgIcon('0 0 16 16', [
        'M3 4C3 3.4 3.4 3 4 3H12C12.6 3 13 3.4 13 4V10C13 10.6 12.6 11 12 11H6.5L3.5 13.5V11H4C3.4 11 3 10.6 3 10V4Z',
      ]);
    case 'social':
      return svgIcon('0 0 16 16', [
        { tag: 'circle', cx: 12, cy: 3.5, r: 1.5 },
        { tag: 'circle', cx: 4, cy: 8, r: 1.5 },
        { tag: 'circle', cx: 12, cy: 12.5, r: 1.5 },
        'M5.4 7.2L10.6 4.3',
        'M5.4 8.8L10.6 11.7',
      ]);
    default:
      return undefined;
  }
}

export function linkList(links: Link[], className = 'link-list'): HTMLElement {
  return h(
    'ul',
    { class: className },
    links.map((link) => {
      const safe = safeUrl(link.url);
      const icon = linkIcon(link.kind);
      const labelNode = h(
        'span',
        { class: 'link-chip__label data-field', dir: 'auto' },
        link.label,
      );

      if (safe) {
        const attrs: Record<string, string> = {
          href: safe.href,
          class: 'link-chip',
        };
        if (safe.external) {
          attrs.target = '_blank';
          attrs.rel = 'noopener noreferrer';
        }
        return h('li', null, h('a', attrs, icon, labelNode));
      }

      return h(
        'li',
        null,
        h('span', { class: 'link-chip link-chip--static' }, icon, labelNode),
      );
    }),
  );
}

export function paragraphs(
  lines: string[],
  className = 'prose-paragraph',
): HTMLParagraphElement[] {
  return lines.map((line) =>
    h('p', { class: `${className} data-field`, dir: 'auto' }, line),
  );
}

export function copyButton(
  textToCopy: string,
  codeEl?: HTMLElement,
): HTMLElement {
  const statusEl = h('span', {
    class: 'copy-status',
    'aria-live': 'polite',
  });
  let resetTimer: number | undefined;

  const showCopied = (message: string) => {
    statusEl.textContent = message;
    if (resetTimer !== undefined) {
      window.clearTimeout(resetTimer);
    }
    resetTimer = window.setTimeout(() => {
      statusEl.textContent = '';
      resetTimer = undefined;
    }, 2000);
  };

  const selectFallback = (): boolean => {
    if (codeEl) {
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(codeEl);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  };

  const btn = h(
    'button',
    {
      type: 'button',
      class: 'copy-btn',
      onClick: async () => {
        let copied = false;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try {
            await navigator.clipboard.writeText(textToCopy);
            copied = true;
          } catch {
            copied = selectFallback();
          }
        } else {
          copied = selectFallback();
        }
        showCopied(copied ? 'Copied' : 'Selected');
      },
    },
    svgIcon('0 0 16 16', [
      { tag: 'rect', x: 5.5, y: 5.5, width: 8, height: 8, rx: 1.5 },
      'M3.5 10.5H3C2.4 10.5 2 10.1 2 9.5V3C2 2.4 2.4 2 3 2H9.5C10.1 2 10.5 2.4 10.5 3V3.5',
    ]),
    h('span', null, 'Copy'),
  );

  return h('div', { class: 'copy-control' }, btn, statusEl);
}

export function projectImage(
  image: ResolvedImage | undefined,
  altText: string,
  variant: 'card' | 'detail',
): HTMLElement | undefined {
  if (!image) return undefined;

  if (!image.sameOrigin) {
    if (variant === 'card') return undefined;
    const safe = safeUrl(image.url);
    if (!safe) return undefined;
    return h(
      'p',
      { class: 'project-image-external' },
      h(
        'a',
        {
          href: safe.href,
          target: '_blank',
          rel: 'noopener noreferrer',
          class: 'link-chip',
        },
        linkIcon('site'),
        h('span', null, 'Open image'),
      ),
    );
  }

  const img = h('img', {
    src: image.url,
    alt: variant === 'card' ? '' : altText,
    loading: variant === 'card' ? 'lazy' : 'eager',
    decoding: 'async',
  });

  const figure = h(
    'figure',
    { class: variant === 'card' ? 'card-thumb' : 'project-figure' },
    img,
  );

  img.addEventListener('error', () => {
    figure.remove();
  });

  return figure;
}

export function skipLink(): HTMLElement {
  return h(
    'a',
    {
      class: 'skip-link',
      href: '#main',
      onClick: (e: Event) => {
        e.preventDefault();
        const main = document.getElementById('main');
        if (main instanceof HTMLElement) {
          main.focus();
        }
      },
    },
    'Skip to content',
  );
}
