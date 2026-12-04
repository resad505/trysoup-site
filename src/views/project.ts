import { h } from '../dom';
import {
  childrenOf,
  parentProject,
  type Project,
  type SiteData,
} from '../data';
import {
  copyButton,
  linkList,
  paragraphs,
  projectImage,
  statusBadge,
} from '../ui';

export function renderProject(
  data: SiteData,
  project: Project | undefined,
): HTMLElement {
  const { company } = data;

  const header = h(
    'header',
    { class: 'site-header' },
    h('a', { class: 'skip-link', href: '#main' }, 'Skip to content'),
    h(
      'div',
      { class: 'site-header__inner' },
      h(
        'a',
        {
          class: company.name ? 'brand-link data-field' : 'brand-link',
          href: '#/',
          dir: company.name ? 'auto' : undefined,
        },
        company.name || 'Projects',
      ),
      h(
        'nav',
        { class: 'site-nav', 'aria-label': 'Primary' },
        h('a', { class: 'nav-link', href: '#/' }, 'All projects'),
        h('div', { id: 'theme-toggle-slot', class: 'header-actions' }),
      ),
    ),
  );

  const footer = company.name
    ? h(
        'footer',
        { class: 'site-footer' },
        h('p', { class: 'footer-brand data-field', dir: 'auto' }, company.name),
      )
    : null;

  if (!project) {
    const main = h(
      'main',
      { id: 'main', class: 'main-content project-not-found' },
      h('a', { class: 'back-link', href: '#/' }, '← All projects'),
      h('h1', { class: 'project-title', tabindex: '-1' }, 'Project not found'),
      h(
        'p',
        { class: 'not-found-text' },
        'The requested project does not exist or may have moved.',
      ),
      h('a', { class: 'btn-primary', href: '#/' }, 'All projects'),
    );
    return h('div', { class: 'page-shell' }, header, main, footer);
  }

  const parent = parentProject(data, project);
  const children = childrenOf(data, project.id);

  let installSection: HTMLElement | null = null;
  if (project.install) {
    const codeEl = h(
      'code',
      { dir: 'ltr', class: 'data-field' },
      project.install,
    );
    installSection = h(
      'section',
      { class: 'project-section', 'aria-labelledby': 'install-heading' },
      h('h2', { id: 'install-heading', class: 'section-heading' }, 'Install'),
      h(
        'div',
        { class: 'install-box' },
        h('pre', { class: 'install-pre' }, codeEl),
        copyButton(project.install, codeEl),
      ),
    );
  }

  const factRows: HTMLElement[] = [];
  if (project.category) {
    factRows.push(
      h(
        'div',
        { class: 'fact-row' },
        h('dt', null, 'Category'),
        h('dd', { class: 'data-field', dir: 'auto' }, project.category),
      ),
    );
  }
  if (project.tags && project.tags.length > 0) {
    factRows.push(
      h(
        'div',
        { class: 'fact-row' },
        h('dt', null, 'Tags'),
        h(
          'dd',
          null,
          h(
            'ul',
            { class: 'tag-list' },
            project.tags.map((tag) =>
              h('li', { class: 'tag-chip data-field', dir: 'auto' }, tag),
            ),
          ),
        ),
      ),
    );
  }
  if (project.license) {
    factRows.push(
      h(
        'div',
        { class: 'fact-row' },
        h('dt', null, 'License'),
        h('dd', { class: 'data-field', dir: 'auto' }, project.license),
      ),
    );
  }
  if (project.updated) {
    factRows.push(
      h(
        'div',
        { class: 'fact-row' },
        h('dt', null, 'Updated'),
        h('dd', { class: 'data-field', dir: 'auto' }, project.updated),
      ),
    );
  }
  if (parent) {
    factRows.push(
      h(
        'div',
        { class: 'fact-row' },
        h('dt', null, 'Part of'),
        h(
          'dd',
          null,
          parent.kind === 'resolved'
            ? h(
                'a',
                {
                  class: 'inline-link data-field',
                  href: `#/projects/${encodeURIComponent(parent.project.id)}`,
                  dir: 'auto',
                },
                parent.project.name,
              )
            : h(
                'span',
                { class: 'data-field', dir: 'auto' },
                `Part of: ${parent.id}`,
              ),
        ),
      ),
    );
  }
  if (children.length > 0) {
    factRows.push(
      h(
        'div',
        { class: 'fact-row' },
        h('dt', null, 'Includes'),
        h(
          'dd',
          null,
          h(
            'ul',
            { class: 'children-list' },
            children.map((child) =>
              h(
                'li',
                null,
                h(
                  'a',
                  {
                    class: 'inline-link data-field',
                    href: `#/projects/${encodeURIComponent(child.id)}`,
                    dir: 'auto',
                  },
                  child.name,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  const main = h(
    'main',
    { id: 'main', class: 'main-content project-detail' },
    h('a', { class: 'back-link', href: '#/' }, '← All projects'),
    h(
      'h1',
      { class: 'project-title data-field', tabindex: '-1', dir: 'auto' },
      project.name,
    ),
    h(
      'div',
      { class: 'project-status-row' },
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
    project.tagline
      ? h(
          'p',
          { class: 'project-tagline data-field', dir: 'auto' },
          project.tagline,
        )
      : null,
    projectImage(project.image, project.name, 'detail'),
    project.summary
      ? h(
          'p',
          { class: 'project-summary data-field', dir: 'auto' },
          project.summary,
        )
      : null,
    project.audience
      ? h(
          'section',
          { class: 'project-section', 'aria-labelledby': 'audience-heading' },
          h(
            'h2',
            { id: 'audience-heading', class: 'section-heading' },
            "Who it's for",
          ),
          h('p', { class: 'data-field', dir: 'auto' }, project.audience),
        )
      : null,
    project.highlights && project.highlights.length > 0
      ? h(
          'section',
          { class: 'project-section', 'aria-labelledby': 'highlights-heading' },
          h(
            'h2',
            { id: 'highlights-heading', class: 'section-heading' },
            'Highlights',
          ),
          h(
            'div',
            { class: 'highlights-grid' },
            project.highlights.map((item) =>
              h(
                'div',
                { class: 'highlight-card' },
                h(
                  'div',
                  { class: 'highlight-value data-field', dir: 'auto' },
                  item.value,
                ),
                item.label
                  ? h(
                      'div',
                      { class: 'highlight-label data-field', dir: 'auto' },
                      item.label,
                    )
                  : null,
              ),
            ),
          ),
        )
      : null,
    installSection,
    project.description && project.description.length > 0
      ? h(
          'section',
          {
            class: 'project-section',
            'aria-labelledby': 'description-heading',
          },
          h(
            'h2',
            { id: 'description-heading', class: 'section-heading' },
            'Details',
          ),
          h('div', { class: 'prose-block' }, paragraphs(project.description)),
        )
      : null,
    project.features && project.features.length > 0
      ? h(
          'section',
          { class: 'project-section', 'aria-labelledby': 'features-heading' },
          h(
            'h2',
            { id: 'features-heading', class: 'section-heading' },
            'Features',
          ),
          h(
            'div',
            { class: 'features-grid' },
            project.features.map((feat) =>
              h(
                'div',
                { class: 'feature-card' },
                feat.title
                  ? h(
                      'h3',
                      { class: 'feature-title data-field', dir: 'auto' },
                      feat.title,
                    )
                  : null,
                feat.text
                  ? h(
                      'p',
                      { class: 'feature-text data-field', dir: 'auto' },
                      feat.text,
                    )
                  : null,
              ),
            ),
          ),
        )
      : null,
    project.links && project.links.length > 0
      ? h(
          'section',
          { class: 'project-section', 'aria-labelledby': 'links-heading' },
          h('h2', { id: 'links-heading', class: 'section-heading' }, 'Links'),
          linkList(project.links),
        )
      : null,
    factRows.length > 0
      ? h(
          'section',
          { class: 'project-section', 'aria-labelledby': 'facts-heading' },
          h('h2', { id: 'facts-heading', class: 'section-heading' }, 'Facts'),
          h('dl', { class: 'facts-list' }, factRows),
        )
      : null,
  );

  return h('div', { class: 'page-shell' }, header, main, footer);
}
