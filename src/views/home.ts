import { h, svgIcon } from '../dom';
import {
  groupProjects,
  parentProject,
  safeMailto,
  type Project,
  type SiteData,
} from '../data';
import { linkList, paragraphs, projectImage, skipLink, statusBadge } from '../ui';
import { attachHomeFilters } from '../extras/filters';

function scrollToEl(el: HTMLElement | null): void {
  if (!el) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}

export function renderProjectCard(data: SiteData, project: Project): HTMLElement {
  const thumb = projectImage(project.image, project.name, 'card');
  const parent = parentProject(data, project);

  const metaParts: HTMLElement[] = [];
  if (project.category) {
    metaParts.push(
      h('span', { class: 'meta-item data-field', dir: 'auto' }, project.category),
    );
  }
  if (parent) {
    if (parent.kind === 'resolved') {
      metaParts.push(
        h(
          'span',
          { class: 'meta-item' },
          'Part of ',
          h('span', { class: 'data-field', dir: 'auto' }, parent.project.name),
        ),
      );
    } else {
      metaParts.push(
        h(
          'span',
          { class: 'meta-item' },
          'Part of: ',
          h('span', { class: 'data-field', dir: 'auto' }, parent.id),
        ),
      );
    }
  }

  return h(
    'a',
    {
      class: project.featured ? 'project-card project-card--featured' : 'project-card',
      href: `#/projects/${encodeURIComponent(project.id)}`,
    },
    h(
      'div',
      { class: 'project-card__header' },
      thumb,
      h(
        'div',
        { class: 'project-card__heading' },
        h(
          'h3',
          { class: 'project-card__title data-field', dir: 'auto' },
          project.name,
        ),
        h(
          'div',
          { class: 'project-card__badges' },
          statusBadge(project.status),
          project.status_note
            ? h(
                'span',
                { class: 'status-note data-field', dir: 'auto' },
                project.status_note,
              )
            : null,
          project.featured
            ? h('span', { class: 'featured-badge' }, 'Featured')
            : null,
        ),
      ),
    ),
    project.tagline
      ? h(
          'p',
          { class: 'project-card__tagline data-field', dir: 'auto' },
          project.tagline,
        )
      : null,
    project.summary
      ? h(
          'p',
          { class: 'project-card__summary data-field', dir: 'auto' },
          project.summary,
        )
      : null,
    project.audience
      ? h(
          'p',
          { class: 'project-card__audience' },
          h('span', { class: 'label-prefix' }, 'For: '),
          h('span', { class: 'data-field', dir: 'auto' }, project.audience),
        )
      : null,
    metaParts.length > 0
      ? h('div', { class: 'project-card__meta' }, metaParts)
      : null,
    h(
      'div',
      { class: 'project-card__footer' },
      h('span', { class: 'card-cta' }, 'Details →'),
    ),
  );
}

export function renderProjectGroups(
  data: SiteData,
  projects: Project[],
): HTMLElement[] {
  const groups = groupProjects(projects);
  return groups.map((group) => {
    const headingText =
      group.meta.hint && group.meta.rank !== 3
        ? `${group.meta.label} — ${group.meta.hint}`
        : group.meta.label;

    return h(
      'section',
      {
        class: 'status-group',
        'data-status-group': group.meta.key,
      },
      h(
        'h2',
        {
          class:
            group.meta.rank === 3
              ? 'status-group__heading data-field'
              : 'status-group__heading',
          dir: group.meta.rank === 3 ? 'auto' : undefined,
        },
        headingText,
      ),
      h(
        'div',
        { class: 'project-grid' },
        group.projects.map((p) => renderProjectCard(data, p)),
      ),
    );
  });
}

export function renderHome(data: SiteData): HTMLElement {
  const { company, projects } = data;
  const groups = groupProjects(projects);
  // The first paragraph is the hero lead, so About shows only the rest.
  const aboutRest = company.about?.slice(1) ?? [];
  const hasAbout = aboutRest.length > 0;
  const hasContact = Boolean(
    company.contactEmail || (company.links && company.links.length > 0),
  );

  const controlsEl = h('div', {
    id: 'projects-controls',
    class: 'projects-controls',
  });
  const groupsEl = h(
    'div',
    { id: 'projects-groups', class: 'projects-groups' },
    projects.length > 0
      ? renderProjectGroups(data, projects)
      : h('p', { class: 'empty-notice' }, 'No projects available.'),
  );

  const projectsSection = h(
    'section',
    {
      id: 'projects-section',
      class: 'projects-section',
      'aria-label': 'Projects',
    },
    controlsEl,
    groupsEl,
  );

  let contactSection: HTMLElement | null = null;
  if (hasContact) {
    const emailSafe = safeMailto(company.contactEmail);
    const emailNode = company.contactEmail
      ? emailSafe
        ? h(
            'p',
            { class: 'contact-email' },
            h(
              'a',
              { href: emailSafe.href, class: 'link-chip' },
              svgIcon('0 0 16 16', [
                { tag: 'rect', x: 2, y: 3.5, width: 12, height: 9, rx: 1.5 },
                'M2.5 4.5L8 8.8L13.5 4.5',
              ]),
              h(
                'span',
                { class: 'link-chip__label data-field', dir: 'auto' },
                company.contactEmail,
              ),
            ),
          )
        : h(
            'p',
            { class: 'contact-email' },
            h(
              'span',
              { class: 'link-chip link-chip--static' },
              svgIcon('0 0 16 16', [
                { tag: 'rect', x: 2, y: 3.5, width: 12, height: 9, rx: 1.5 },
                'M2.5 4.5L8 8.8L13.5 4.5',
              ]),
              h(
                'span',
                { class: 'link-chip__label data-field', dir: 'auto' },
                company.contactEmail,
              ),
            ),
          )
      : null;

    contactSection = h(
      'section',
      {
        id: 'contact-section',
        class: 'bottom-section',
        'aria-labelledby': 'contact-heading',
      },
      h('h2', { id: 'contact-heading', class: 'section-heading' }, 'Contact'),
      emailNode,
      company.links ? linkList(company.links, 'link-list') : null,
    );
  }

  const aboutSection = hasAbout
    ? h(
        'section',
        {
          id: 'about-section',
          class: 'bottom-section',
          'aria-labelledby': 'about-heading',
        },
        h('h2', { id: 'about-heading', class: 'section-heading' }, 'About'),
        h('div', { class: 'prose-block' }, paragraphs(aboutRest)),
      )
    : null;

  const header = h(
    'header',
    { class: 'site-header' },
    skipLink(),
    h(
      'div',
      { class: 'site-header__inner' },
      company.name
        ? h('span', { class: 'brand-name data-field', dir: 'auto' }, company.name)
        : h('span', { class: 'brand-name' }, 'Projects'),
      h(
        'nav',
        { class: 'site-nav', 'aria-label': 'Primary' },
        h(
          'button',
          {
            type: 'button',
            class: 'nav-btn',
            onClick: () => scrollToEl(projectsSection),
          },
          'Projects',
        ),
        contactSection
          ? h(
              'button',
              {
                type: 'button',
                class: 'nav-btn',
                onClick: () => scrollToEl(contactSection),
              },
              'Contact',
            )
          : null,
        h('div', { id: 'theme-toggle-slot', class: 'header-actions' }),
      ),
    ),
  );

  const heroTitleText = company.tagline ?? (company.name || 'Projects');
  const heroTitleIsData = Boolean(company.tagline || company.name);

  const heroStatusButtons: HTMLButtonElement[] = [];
  const statusSummaryRow =
    groups.length > 0
      ? h(
          'div',
          { class: 'hero-status-row', 'aria-label': 'Project status summary' },
          groups.map((g) => {
            const label =
              g.meta.rank === 3 ? g.meta.label : g.meta.label.toLowerCase();
            const btn = h(
              'button',
              {
                type: 'button',
                class: `hero-status-pill hero-status-pill--${g.meta.tone}`,
                'data-status-key': g.meta.key,
                'aria-pressed': 'false',
              },
              h('span', { class: 'hero-status-dot', 'aria-hidden': 'true' }),
              h(
                'span',
                {
                  class: g.meta.rank === 3 ? 'data-field' : undefined,
                  dir: g.meta.rank === 3 ? 'auto' : undefined,
                },
                `${g.projects.length} ${label}`,
              ),
            ) as HTMLButtonElement;
            heroStatusButtons.push(btn);
            return btn;
          }),
        )
      : null;

  const hero = h(
    'section',
    { class: 'hero', 'aria-labelledby': 'hero-title' },
    company.name && company.tagline
      ? h('p', { class: 'hero-eyebrow data-field', dir: 'auto' }, company.name)
      : null,
    h(
      'h1',
      {
        id: 'hero-title',
        class: heroTitleIsData ? 'hero-title data-field' : 'hero-title',
        tabindex: '-1',
        dir: heroTitleIsData ? 'auto' : undefined,
      },
      heroTitleText,
    ),
    company.about && company.about.length > 0
      ? h(
          'p',
          { class: 'hero-lead data-field', dir: 'auto' },
          company.about[0],
        )
      : null,
    h(
      'div',
      { class: 'hero-actions' },
      h(
        'button',
        {
          type: 'button',
          class: 'btn-primary',
          onClick: () => scrollToEl(projectsSection),
        },
        'See all projects',
      ),
    ),
    statusSummaryRow,
  );

  const main = h(
    'main',
    { id: 'main', class: 'main-content', tabindex: '-1' },
    hero,
    projectsSection,
    aboutSection,
    contactSection,
  );

  const footer = company.name
    ? h(
        'footer',
        { class: 'site-footer' },
        h('p', { class: 'footer-brand data-field', dir: 'auto' }, company.name),
      )
    : null;

  attachHomeFilters({
    data,
    controlsContainer: controlsEl,
    groupsContainer: groupsEl,
    projectsSection,
    heroStatusButtons,
  });

  return h('div', { class: 'page-shell' }, header, main, footer);
}
