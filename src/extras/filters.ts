import { h, svgIcon } from '../dom';
import { groupProjects, type Project, type SiteData } from '../data';
import { renderProjectGroups } from '../views/home';

export type HomeFilterOptions = {
  data: SiteData;
  controlsContainer: HTMLElement;
  groupsContainer: HTMLElement;
  projectsSection: HTMLElement;
  heroStatusButtons?: HTMLButtonElement[];
};

function matchesQuery(project: Project, query: string): boolean {
  if (!query) return true;
  if (project.name.toLowerCase().includes(query)) return true;
  if (project.tagline && project.tagline.toLowerCase().includes(query)) return true;
  if (project.summary && project.summary.toLowerCase().includes(query)) return true;
  if (project.category && project.category.toLowerCase().includes(query)) return true;
  if (project.tags && project.tags.some((tag) => tag.toLowerCase().includes(query))) {
    return true;
  }
  return false;
}

function formatResultCount(visible: number, total: number): string {
  const unit = total === 1 ? 'project' : 'projects';
  return `Showing ${visible} of ${total} ${unit}`;
}

function scrollToProjects(section: HTMLElement): void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}

export function attachHomeFilters(options: HomeFilterOptions): void {
  const {
    data,
    controlsContainer,
    groupsContainer,
    projectsSection,
    heroStatusButtons = [],
  } = options;
  const { projects } = data;

  if (projects.length === 0) {
    controlsContainer.replaceChildren();
    return;
  }

  let searchQuery = '';
  let activeStatus = 'all';
  let activeCategory = 'all';

  const searchInput = h('input', {
    id: 'project-search',
    type: 'search',
    class: 'filter-search__input',
    placeholder: 'Search projects…',
    autocomplete: 'off',
    dir: 'auto',
  }) as HTMLInputElement;

  const searchWrap = h(
    'div',
    { class: 'filter-search' },
    h('label', { class: 'sr-only', for: 'project-search' }, 'Search projects'),
    svgIcon('0 0 16 16', [
      { tag: 'circle', cx: 7, cy: 7, r: 4.5 },
      'M10.5 10.5L14 14',
    ], { class: 'filter-search__icon' }),
    searchInput,
  );

  const statusGroups = groupProjects(projects);
  const statusButtons: HTMLButtonElement[] = [];

  const allStatusBtn = h(
    'button',
    {
      type: 'button',
      class: 'filter-chip',
      'data-filter-status': 'all',
      'aria-pressed': 'true',
    },
    'All',
  ) as HTMLButtonElement;
  statusButtons.push(allStatusBtn);

  for (const group of statusGroups) {
    const isUnknown = group.meta.rank === 3;
    const btn = h(
      'button',
      {
        type: 'button',
        class: isUnknown ? 'filter-chip data-field' : 'filter-chip',
        'data-filter-status': group.meta.key,
        'aria-pressed': 'false',
        dir: isUnknown ? 'auto' : undefined,
      },
      group.meta.label,
    ) as HTMLButtonElement;
    statusButtons.push(btn);
  }

  const statusRow = h(
    'div',
    {
      class: 'filter-chips',
      role: 'group',
      'aria-label': 'Filter by status',
    },
    statusButtons,
  );

  const categorySet = new Set<string>();
  for (const project of projects) {
    if (project.category) {
      categorySet.add(project.category);
    }
  }
  const categories = Array.from(categorySet).sort((a, b) => a.localeCompare(b));
  const categoryButtons: HTMLButtonElement[] = [];
  let categoryRow: HTMLElement | null = null;

  if (categories.length >= 2) {
    const allCatBtn = h(
      'button',
      {
        type: 'button',
        class: 'filter-chip filter-chip--category',
        'data-filter-category': 'all',
        'aria-pressed': 'true',
      },
      'All categories',
    ) as HTMLButtonElement;
    categoryButtons.push(allCatBtn);

    for (const cat of categories) {
      const btn = h(
        'button',
        {
          type: 'button',
          class: 'filter-chip filter-chip--category data-field',
          'data-filter-category': cat,
          'aria-pressed': 'false',
          dir: 'auto',
        },
        cat,
      ) as HTMLButtonElement;
      categoryButtons.push(btn);
    }

    categoryRow = h(
      'div',
      {
        class: 'filter-chips',
        role: 'group',
        'aria-label': 'Filter by category',
      },
      categoryButtons,
    );
  }

  const countEl = h(
    'p',
    { class: 'filter-count', 'aria-live': 'polite' },
    formatResultCount(projects.length, projects.length),
  );

  const syncPressedStates = () => {
    for (const btn of statusButtons) {
      const key = btn.getAttribute('data-filter-status') ?? 'all';
      btn.setAttribute('aria-pressed', key === activeStatus ? 'true' : 'false');
    }
    for (const btn of heroStatusButtons) {
      const key = btn.getAttribute('data-status-key') ?? '';
      btn.setAttribute('aria-pressed', key === activeStatus ? 'true' : 'false');
    }
    for (const btn of categoryButtons) {
      const cat = btn.getAttribute('data-filter-category') ?? 'all';
      btn.setAttribute('aria-pressed', cat === activeCategory ? 'true' : 'false');
    }
  };

  const resetFilters = (focusSearch = false) => {
    searchQuery = '';
    searchInput.value = '';
    activeStatus = 'all';
    activeCategory = 'all';
    applyFilters();
    if (focusSearch) {
      searchInput.focus();
    }
  };

  const applyFilters = () => {
    syncPressedStates();
    const q = searchQuery.trim().toLowerCase();
    const filtered = projects.filter((project) => {
      if (activeStatus !== 'all' && project.status !== activeStatus) {
        return false;
      }
      if (activeCategory !== 'all' && project.category !== activeCategory) {
        return false;
      }
      return matchesQuery(project, q);
    });

    countEl.textContent = formatResultCount(filtered.length, projects.length);

    if (filtered.length > 0) {
      groupsContainer.replaceChildren(...renderProjectGroups(data, filtered));
    } else {
      groupsContainer.replaceChildren(
        h(
          'div',
          { class: 'empty-state' },
          h('p', { class: 'empty-state__text' }, 'No projects match your filters.'),
          h(
            'button',
            {
              type: 'button',
              class: 'btn-secondary',
              onClick: () => resetFilters(true),
            },
            'Clear',
          ),
        ),
      );
    }
  };

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    applyFilters();
  });

  for (const btn of statusButtons) {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-filter-status') ?? 'all';
      if (key === 'all') {
        activeStatus = 'all';
      } else {
        activeStatus = activeStatus === key ? 'all' : key;
      }
      applyFilters();
    });
  }

  for (const btn of categoryButtons) {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-filter-category') ?? 'all';
      if (cat === 'all') {
        activeCategory = 'all';
      } else {
        activeCategory = activeCategory === cat ? 'all' : cat;
      }
      applyFilters();
    });
  }

  for (const btn of heroStatusButtons) {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-status-key') ?? 'all';
      activeStatus = activeStatus === key ? 'all' : key;
      applyFilters();
      scrollToProjects(projectsSection);
    });
  }

  const filterBar = h(
    'div',
    { class: 'filter-bar' },
    h('div', { class: 'filter-bar__top' }, searchWrap, countEl),
    statusRow,
    categoryRow,
  );

  controlsContainer.replaceChildren(filterBar);
}
