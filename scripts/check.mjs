import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCatalog } from '../domain.js';

const root = fileURLToPath(new URL('..', import.meta.url));
for (const directory of ['', 'scripts/']) {
    for (const file of readdirSync(new URL(`../${directory}`, import.meta.url))) {
        if (/\.(m?js)$/.test(file)) execFileSync(process.execPath, ['--check', directory + file], { cwd: root, stdio: 'inherit' });
    }
}
const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url)));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
if (manifest.version !== pkg.version) throw new Error('Manifest and package versions differ.');
const catalog = parseCatalog(JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url))));
if (!catalog.models.length || new Set(catalog.models.map(model => model.id)).size !== catalog.models.length) throw new Error('Catalog must contain unique model IDs.');
console.log(`Checked extension ${manifest.version}.`);
