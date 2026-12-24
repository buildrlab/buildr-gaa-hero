// Puts the built game on the gh-pages branch, which GitHub Pages serves. Run with: npm run publish:pages
import { execSync } from 'node:child_process'; import { cpSync, mkdtempSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const run = (c, cwd = process.cwd()) => execSync(c, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
run('npm run build'); const url = run('git remote get-url origin'), sha = run('git rev-parse --short HEAD'), d = mkdtempSync(join(tmpdir(), 'pages-')); cpSync('dist', d, { recursive: true }); writeFileSync(join(d, '.nojekyll'), '');
run('git init -q -b gh-pages', d); run(`git config user.name "${run('git config user.name')}"`, d); run(`git config user.email "${run('git config user.email')}"`, d); run('git add -A', d); run(`git commit -qm "Site built from ${sha}"`, d); run(`git push -qf "${url}" gh-pages`, d); console.log(`Published ${sha}. Pages takes a minute or two to catch up.`);
