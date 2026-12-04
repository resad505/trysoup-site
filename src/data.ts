export type Link = {
  kind?: string;
  label: string;
  url?: string;
};

export type Highlight = {
  value: string;
  label?: string;
};

export type Feature = {
  title?: string;
  text?: string;
};

export type ResolvedImage = {
  url: string;
  sameOrigin: boolean;
};

export type Project = {
  id: string;
  name: string;
  status: string;
  tagline?: string;
  summary?: string;
  description?: string[];
  audience?: string;
  status_note?: string;
  category?: string;
  tags?: string[];
  license?: string;
  install?: string;
  links?: Link[];
  highlights?: Highlight[];
  features?: Feature[];
  image?: ResolvedImage;
  parent?: string;
  featured: boolean;
  updated?: string;
};

export type Company = {
  name: string;
  tagline?: string;
  about?: string[];
  contactEmail?: string;
  links?: Link[];
};

export type SiteData = {
  company: Company;
  projects: Project[];
  byId: Map<string, Project>;
};

export type SafeUrl = {
  href: string;
  protocol: 'http:' | 'https:' | 'mailto:';
  external: boolean;
};

export type StatusTone =
  | 'released'
  | 'beta'
  | 'in_development'
  | 'unknown'
  | 'archived';

export type StatusMeta = {
  key: string;
  label: string;
  hint?: string;
  rank: number;
  tone: StatusTone;
};

export const STATUS_META: Record<string, StatusMeta> = {
  released: {
    key: 'released',
    label: 'Ready to use',
    hint: 'Available today',
    rank: 0,
    tone: 'released',
  },
  beta: {
    key: 'beta',
    label: 'Beta',
    hint: 'Usable now, still changing',
    rank: 1,
    tone: 'beta',
  },
  in_development: {
    key: 'in_development',
    label: 'In development',
    hint: 'Not available yet',
    rank: 2,
    tone: 'in_development',
  },
  archived: {
    key: 'archived',
    label: 'Archived',
    hint: 'No longer maintained',
    rank: 4,
    tone: 'archived',
  },
};

export function statusMeta(status: string): StatusMeta {
  const known = STATUS_META[status];
  if (known) return known;
  return {
    key: status,
    label: status,
    rank: 3,
    tone: 'unknown',
  };
}

export function str(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const trimmed = v.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function splitParagraphs(v: unknown): string[] | undefined {
  const s = str(v);
  if (!s) return undefined;
  const parts = s
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  return parts.length > 0 ? parts : undefined;
}

export function safeUrl(raw: string | undefined): SafeUrl | undefined {
  const trimmed = str(raw);
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed, location.href);
    if (
      parsed.protocol !== 'http:' &&
      parsed.protocol !== 'https:' &&
      parsed.protocol !== 'mailto:'
    ) {
      return undefined;
    }
    const external = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    return {
      href: parsed.href,
      protocol: parsed.protocol,
      external,
    };
  } catch {
    return undefined;
  }
}

export function safeMailto(raw: string | undefined): SafeUrl | undefined {
  const trimmed = str(raw);
  if (!trimmed) return undefined;
  const stripped = trimmed.replace(/^mailto:/i, '').trim();
  if (!stripped || /\s/.test(stripped) || !stripped.includes('@')) {
    return undefined;
  }
  return safeUrl(`mailto:${stripped}`);
}

export function resolveImage(path: unknown): ResolvedImage | undefined {
  const raw = str(path);
  if (!raw) return undefined;
  try {
    const base = new URL('./site.json', location.href);
    const resolved = new URL(raw, base);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return undefined;
    }
    return {
      url: resolved.href,
      sameOrigin: resolved.origin === location.origin,
    };
  } catch {
    return undefined;
  }
}

function formatUpdated(v: unknown): string | undefined {
  const s = str(v);
  if (!s) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    ) {
      return new Intl.DateTimeFormat('en', {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }).format(dt);
    }
  }
  return s;
}

function normalizeLinks(v: unknown): Link[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: Link[] = [];
  for (const item of v) {
    if (!isPlainObject(item)) continue;
    const url = str(item.url);
    const label = str(item.label) ?? url;
    if (!label) continue;
    const kind = str(item.kind);
    out.push({ kind, label, url });
  }
  return out.length > 0 ? out : undefined;
}

function normalizeTags(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of v) {
    const tag = str(item);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    out.push(tag);
  }
  return out.length > 0 ? out : undefined;
}

function normalizeHighlights(v: unknown): Highlight[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: Highlight[] = [];
  for (const item of v) {
    if (!isPlainObject(item)) continue;
    const value = str(item.value);
    if (!value) continue;
    const label = str(item.label);
    out.push({ value, label });
  }
  return out.length > 0 ? out : undefined;
}

function normalizeFeatures(v: unknown): Feature[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: Feature[] = [];
  for (const item of v) {
    if (!isPlainObject(item)) continue;
    const title = str(item.title);
    const text = str(item.text);
    if (!title && !text) continue;
    out.push({ title, text });
  }
  return out.length > 0 ? out : undefined;
}

export function normalize(raw: unknown): SiteData {
  if (!isPlainObject(raw) || !Array.isArray(raw.projects)) {
    throw new Error('Invalid site data: missing projects array');
  }

  const rawCompany = isPlainObject(raw.company) ? raw.company : {};
  const rawContact = isPlainObject(rawCompany.contact)
    ? rawCompany.contact
    : {};

  const company: Company = {
    name: str(rawCompany.name) ?? '',
    tagline: str(rawCompany.tagline),
    about: splitParagraphs(rawCompany.about),
    contactEmail: str(rawContact.email),
    links: normalizeLinks(rawCompany.links),
  };

  const projects: Project[] = [];
  const byId = new Map<string, Project>();

  for (const entry of raw.projects) {
    if (!isPlainObject(entry)) continue;
    const id = str(entry.id);
    if (!id || byId.has(id)) continue;

    const project: Project = {
      id,
      name: str(entry.name) ?? id,
      status: str(entry.status) ?? 'unknown',
      tagline: str(entry.tagline),
      summary: str(entry.summary),
      description: splitParagraphs(entry.description),
      audience: str(entry.audience),
      status_note: str(entry.status_note),
      category: str(entry.category),
      tags: normalizeTags(entry.tags),
      license: str(entry.license),
      install: str(entry.install),
      links: normalizeLinks(entry.links),
      highlights: normalizeHighlights(entry.highlights),
      features: normalizeFeatures(entry.features),
      image: resolveImage(entry.image),
      parent: str(entry.parent),
      featured: entry.featured === true,
      updated: formatUpdated(entry.updated),
    };

    byId.set(id, project);
    projects.push(project);
  }

  return { company, projects, byId };
}

export type ParentResult =
  | { kind: 'resolved'; project: Project }
  | { kind: 'raw'; id: string };

export function parentProject(
  data: SiteData,
  project: Project,
): ParentResult | undefined {
  if (!project.parent) return undefined;
  if (project.parent !== project.id) {
    const resolved = data.byId.get(project.parent);
    if (resolved) {
      return { kind: 'resolved', project: resolved };
    }
  }
  return { kind: 'raw', id: project.parent };
}

export function childrenOf(data: SiteData, id: string): Project[] {
  return data.projects.filter((p) => p.parent === id && p.id !== id);
}

export type ProjectGroup = {
  meta: StatusMeta;
  projects: Project[];
};

export function groupProjects(projects: Project[]): ProjectGroup[] {
  const buckets = new Map<string, { meta: StatusMeta; projects: Project[] }>();

  for (const project of projects) {
    const meta = statusMeta(project.status);
    const groupKey = `${meta.rank}:${meta.key}`;
    let bucket = buckets.get(groupKey);
    if (!bucket) {
      bucket = { meta, projects: [] };
      buckets.set(groupKey, bucket);
    }
    bucket.projects.push(project);
  }

  const groups = Array.from(buckets.values());
  groups.sort((a, b) => {
    if (a.meta.rank !== b.meta.rank) {
      return a.meta.rank - b.meta.rank;
    }
    return a.meta.key.localeCompare(b.meta.key);
  });

  for (const group of groups) {
    group.projects.sort((a, b) => {
      if (a.featured !== b.featured) {
        return a.featured ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  }

  return groups;
}
