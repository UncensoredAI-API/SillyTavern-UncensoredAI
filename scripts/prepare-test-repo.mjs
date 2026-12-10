import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = join(root, '.test-output/extension-source');
const bare = join(root, '.test-output/repo-server/SillyTavern-UncensoredAI.git');
const files = ['manifest.json', 'index.js', 'provider.js', 'domain.js', 'api.js', 'connection.js', 'ui.js', 'catalog.json', 'style.css', 'LICENSE', 'NOTICE', 'README.md', 'docs/compatibility.md'];
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

mkdirSync(source, { recursive: true });
for (const file of files) {
    const target = join(source, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(root, file), target);
}
if (!existsSync(join(source, '.git'))) git('init', '--initial-branch=main');
if (git('rev-parse', '--show-toplevel') !== source) throw new Error('Test source must have its own Git repository.');
git('add', '--', ...files);
if (spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: source }).status !== 0) {
    git('-c', 'user.name=UncensoredAI extension QA', '-c', 'user.email=qa@localhost', 'commit', '-m', 'Update local extension integration fixture');
}
mkdirSync(dirname(bare), { recursive: true });
if (existsSync(bare)) git('push', bare, 'main');
else git('clone', '--bare', source, bare);
console.log(`Prepared ${files.length} public extension files at ${bare}`);
console.log('Start npm run test:git, then install http://127.0.0.1:18423/SillyTavern-UncensoredAI.git in SillyTavern.');
