import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const sourcePath = path.join(rootDir, 'frontend-kit', 'site.stress.json');
const outputPath = path.join(rootDir, 'stress40.json');

const FORBIDDEN_RE = /soup|meplay|trysoup/i;

const raw = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
if (!raw || !Array.isArray(raw.projects)) {
  throw new Error('frontend-kit/site.stress.json is missing projects array');
}

const originalProjects = raw.projects;
if (originalProjects.length !== 18) {
  throw new Error(`Expected 18 projects in site.stress.json, got ${originalProjects.length}`);
}

const templateIds = [
  'acme-01',
  'acme-02',
  'acme-03',
  'acme-04',
  'acme-05',
  'acme-06',
  'acme-07',
  'acme-08',
  'acme-long',
  'acme-child',
  'acme-status',
];

const templates = templateIds.map((id) => {
  const found = originalProjects.find((p) => p && p.id === id);
  if (!found) {
    throw new Error(`Template project "${id}" not found in site.stress.json`);
  }
  return found;
});

const neutralAdjectives = [
  'Atlas',
  'Beacon',
  'Cipher',
  'Delta',
  'Echo',
  'Forge',
  'Granite',
  'Harbor',
  'Iris',
  'Jasper',
  'Kestrel',
  'Lantern',
  'Meridian',
  'Northstar',
  'Onyx',
  'Pebble',
  'Quartz',
  'Ridge',
  'Summit',
  'Timber',
  'Umber',
  'Vertex',
];

const neutralNouns = [
  'Router',
  'Ledger',
  'Worker',
  'Vault',
  'Planner',
  'Index',
  'Bridge',
  'Monitor',
  'Gateway',
  'Scheduler',
  'Archive',
  'Compiler',
  'Scanner',
  'Profiler',
  'Tracer',
  'Relay',
  'Broker',
  'Validator',
  'Mirror',
  'Buffer',
  'Adapter',
  'Runner',
];

const projects = originalProjects.map((p) => structuredClone(p));
const existingIds = new Set(projects.map((p) => p.id));

for (let n = 19; n <= 40; n += 1) {
  const idx = n - 19;
  const base = templates[idx % templates.length];
  const clone = structuredClone(base);
  const newId = `stress-${n}`;
  if (existingIds.has(newId)) {
    throw new Error(`Duplicate generated id: ${newId}`);
  }
  existingIds.add(newId);

  const adj = neutralAdjectives[idx % neutralAdjectives.length];
  const noun = neutralNouns[idx % neutralNouns.length];
  const newName = `${adj} ${noun} ${n}`;

  if (FORBIDDEN_RE.test(newName) || FORBIDDEN_RE.test(newId)) {
    throw new Error(`Generated project contains forbidden term: ${newId} / ${newName}`);
  }

  clone.id = newId;
  clone.name = newName;
  projects.push(clone);
}

if (projects.length !== 40) {
  throw new Error(`Expected 40 projects, got ${projects.length}`);
}

const out = {
  ...raw,
  projects,
};

const jsonText = JSON.stringify(out, null, 2) + '\n';
if (FORBIDDEN_RE.test(jsonText)) {
  throw new Error('stress40.json contains forbidden term');
}

fs.writeFileSync(outputPath, jsonText, 'utf8');
console.log(`Generated ${outputPath} with ${projects.length} projects.`);
