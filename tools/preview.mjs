// Puts a built copy beside the live game, at preview/<name>/, so that it can be tried on a real machine before it goes live.
// Run with: node tools/preview.mjs <name> [folder with the built game].
import { execFileSync } from 'node:child_process'; import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [name, from = 'dist'] = process.argv.slice(2); if (!/^[a-z0-9-]+$/.test(name ?? '')) throw new Error('Give the preview a short name in small letters.'); if (!existsSync(join(from, 'index.html'))) throw new Error(`There is no built game in ${from}.`);
const git = (args, cwd = process.cwd()) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
const d = mkdtempSync(join(tmpdir(), 'preview-')), who = ['user.name', 'user.email'].map(k => [k, git(['config', k])]); git(['clone', '-q', '--depth', '1', '-b', 'gh-pages', git(['remote', 'get-url', 'origin']), d]); for (const [k, v] of who) git(['config', k, v], d);
const to = join(d, 'preview', name); rmSync(to, { recursive: true, force: true }); cpSync(from, to, { recursive: true }); git(['add', '-A'], d); git(['commit', '-qm', `Preview: ${name}`], d); git(['push', '-q', 'origin', 'gh-pages'], d); rmSync(d, { recursive: true, force: true }); console.log(`Preview ready at preview/${name}/ in a minute or two.`);
