import './styles.css';
import { h } from './dom';
import { normalize, type SiteData } from './data';
import { renderHome } from './views/home';
import { renderProject } from './views/project';
import { mountThemeToggle } from './extras/theme';

type Route =
  | { kind: 'home' }
  | { kind: 'project'; id: string }
  | { kind: 'not-found' };

function parseRoute(hash: string): Route {
  if (!hash || !hash.startsWith('#/') || hash === '#/') {
    return { kind: 'home' };
  }
  if (hash.startsWith('#/projects/')) {
    const rawId = hash.slice('#/projects/'.length);
    if (!rawId) return { kind: 'not-found' };
    try {
      const id = decodeURIComponent(rawId);
      return id ? { kind: 'project', id } : { kind: 'not-found' };
    } catch {
      return { kind: 'not-found' };
    }
  }
  return { kind: 'not-found' };
}

function setMetaDescription(content: string): void {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'description';
    document.head.appendChild(meta);
  }
  meta.content = content;
}

function renderError(app: HTMLElement): void {
  document.title = 'Unable to load';
  setMetaDescription('Site content could not be loaded.');
  const panel = h(
    'main',
    { id: 'main', class: 'main-content error-view', tabindex: '-1' },
    h('h1', { class: 'error-title', tabindex: '-1' }, 'Unable to load site data'),
    h(
      'p',
      { class: 'error-message' },
      'The project catalog could not be loaded right now. Please check your connection and try again.',
    ),
    h(
      'button',
      {
        type: 'button',
        class: 'btn-primary',
        onClick: () => location.reload(),
      },
      'Retry',
    ),
  );
  app.replaceChildren(h('div', { class: 'page-shell' }, panel));
}

function renderRoute(
  app: HTMLElement,
  data: SiteData,
  fromHashChange: boolean,
): void {
  const route = parseRoute(location.hash);

  if (route.kind === 'home') {
    app.replaceChildren(renderHome(data));
    document.title = data.company.name || 'Projects';
    setMetaDescription(
      data.company.tagline ??
        data.company.about?.[0] ??
        data.company.name ??
        'Project catalog',
    );
  } else {
    const project =
      route.kind === 'project' ? data.byId.get(route.id) : undefined;
    app.replaceChildren(renderProject(data, project));
    if (project) {
      document.title = data.company.name
        ? `${project.name} — ${data.company.name}`
        : project.name;
      setMetaDescription(
        project.summary ??
          project.tagline ??
          data.company.tagline ??
          project.name,
      );
    } else {
      document.title = data.company.name
        ? `Project not found — ${data.company.name}`
        : 'Project not found';
      setMetaDescription('Requested project was not found.');
    }
  }

  mountThemeToggle(app.querySelector('#theme-toggle-slot'));

  if (fromHashChange) {
    window.scrollTo(0, 0);
    const h1 = app.querySelector('h1');
    if (h1 instanceof HTMLElement) {
      h1.focus({ preventScroll: true });
    }
  }
}

async function boot(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) return;

  try {
    const res = await fetch('./site.json');
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const raw: unknown = await res.json();
    const data = normalize(raw);

    renderRoute(app, data, false);

    window.addEventListener('hashchange', () => {
      const hash = location.hash;
      if (hash && hash !== '#' && !hash.startsWith('#/')) {
        return;
      }
      try {
        renderRoute(app, data, true);
      } catch {
        renderError(app);
      }
    });
  } catch {
    renderError(app);
  }
}

void boot();
