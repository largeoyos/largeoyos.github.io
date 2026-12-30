import { readFileSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repository = resolve(project, '../..');
const output = resolve(process.argv[2] || resolve(project, 'public'));
const manifest = JSON.parse(readFileSync(resolve(project, 'static/stack-site/migration.json'), 'utf8'));
const failures = [];
const pages = new Map();
const sources = walk(resolve(project, 'content')).filter(file => file.endsWith('.html'));
for (const source of [...sources, resolve(project, 'generated-content/site/workspace.html')]) {
  const html = readFileSync(source, 'utf8');
  const split = html.indexOf('\n\n');
  const { url } = JSON.parse(html.slice(0, split));
  if (pages.has(url)) failures.push('Duplicate page: ' + url);
  pages.set(url, html.slice(split + 2).trim());
}
if (pages.size !== manifest.pages.length || manifest.pages.some(page => !pages.has(page.url))) failures.push('Page count differs from manifest');
for (const page of manifest.pages) {
  const destination = resolve(output, page.url === '/' ? 'index.html' : page.url.slice(1));
  if (!existsSync(destination)) { failures.push(`Missing page: ${page.url}`); continue; }
  const rendered = readFileSync(destination, 'utf8');
  if (!rendered.includes('data-stack-app') || !rendered.includes('stack-site/interface.css')) failures.push(`Missing Stack interface: ${page.url}`);
  if (/<nav\b[^>]*class=["'][^"']*global-nav/.test(rendered)) failures.push(`Old navigation: ${page.url}`);
  const content = pages.get(page.url);
  if (!content || !rendered.includes(content)) failures.push(`Changed application body: ${page.url}`);
}
function walk(path) { return readdirSync(path, { withFileTypes: true }).flatMap(entry => { const full = resolve(path, entry.name); return entry.isDirectory() ? walk(full) : [full]; }); }
let pdfs = 0;
for (const source of walk(resolve(repository, 'tutorials')).filter(path => extname(path).toLowerCase() === '.pdf')) {
  const destination = resolve(output, relative(repository, source));
  if (!existsSync(destination) || !readFileSync(source).equals(readFileSync(destination))) failures.push(`Changed or missing PDF: ${relative(repository, source)}`);
  pdfs++;
}
let preservedResources = 0;
for (const directory of ['blog', 'ai-tutorials', 'tutorials', 'games', 'tools', 'markets', 'quant-lab']) {
  for (const source of walk(resolve(repository, directory))) {
    if (!['.md', '.json', '.pdf', '.png', '.jpg', '.jpeg', '.svg', '.webp', '.zip', '.woff', '.woff2', '.ttf', '.csv', '.ipynb'].includes(extname(source).toLowerCase())) continue;
    const destination = resolve(output, relative(repository, source));
    if (!existsSync(destination) || !readFileSync(source).equals(readFileSync(destination))) failures.push(`Changed or missing resource: ${relative(repository, source)}`);
    preservedResources++;
  }
}
const home = readFileSync(resolve(output, 'index.html'), 'utf8');
for (const expected of ['快速随机', '掷六面骰子', 'stack-site/quick-random.js', '🏠 工作主页', '📝 博客大厅', '📚 AI 教学', '🎮 游戏大厅', '🔧 工具箱', '📈 全球行情', '🧪 量化实验室', '🔗 快捷导航', 'layout-toggle-btn', 'calendar-section', 'projects-section']) if (!home.includes(expected)) failures.push(`Missing homepage item: ${expected}`);
if (!existsSync(resolve(output, '.nojekyll'))) failures.push('Missing .nojekyll');
const report = { totals: manifest.totals, verifiedPages: manifest.pages.length, verifiedPDFs: pdfs, preservedResources, failures };
writeFileSync(resolve(project, 'verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (failures.length) process.exitCode = 1;
