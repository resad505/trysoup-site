import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const zipPath = path.join(rootDir, 'dist.zip');

if (!fs.existsSync(distDir) || !fs.statSync(distDir).isDirectory()) {
  console.error('dist/ directory does not exist. Run "npm run build" first.');
  process.exit(1);
}

if (fs.existsSync(zipPath)) {
  fs.rmSync(zipPath, { force: true });
}

const pyCode = [
  'import os, sys, zipfile',
  'dist_dir, out_zip = sys.argv[1], sys.argv[2]',
  'with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:',
  '    for root, dirs, files in os.walk(dist_dir):',
  '        dirs.sort()',
  '        for name in sorted(files):',
  '            full = os.path.join(root, name)',
  '            rel = os.path.relpath(full, dist_dir).replace(os.sep, "/")',
  '            zf.write(full, arcname=rel)',
].join('\n');

const candidates = process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
let lastError = null;
let ok = false;

for (const cmd of candidates) {
  const res = spawnSync(cmd, ['-c', pyCode, distDir, zipPath], {
    cwd: rootDir,
    stdio: 'inherit',
  });
  if (res.error) {
    lastError = res.error;
    continue;
  }
  if (res.status === 0) {
    ok = true;
    break;
  }
  process.exit(res.status ?? 1);
}

if (!ok) {
  console.error('Failed to run Python zipfile:', lastError);
  process.exit(1);
}

const size = fs.statSync(zipPath).size;
console.log(`Created dist.zip (${size} bytes)`);
