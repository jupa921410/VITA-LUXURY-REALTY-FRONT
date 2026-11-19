import { build } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

await build({ build: { ssr: 'src/entry-server.tsx', outDir: 'node_modules/.tmp/seo', emptyOutDir: true } });
const { render, pages, SITE_URL, DEFAULT_IMAGE, business } = await import(pathToFileURL(resolve('node_modules/.tmp/seo/entry-server.js')).href);
const template = (await readFile('dist/index.html', 'utf8'))
  .replace(/<title>[\s\S]*?<\/title>/g, '')
  .replace(/<meta\s+(?:name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g, '')
  .replace(/<link rel="canonical"[^>]*>/g, '')
  .replace('</head>', '<!--VITA_HEAD--><!--/VITA_HEAD--></head>')
  .replace('</body>', '<!--VITA_CONTENT--></body>');
const content = { runtimeTemplate: true, properties: [], posts: [], agents: [], featuredProperties: [] };
for (const language of ['en', 'es']) {
  const directory = join('dist/.seo-templates', language);
  await mkdir(directory, { recursive: true });
  const routes = Object.keys(pages).filter(path => (path === '/es' || path.startsWith('/es/')) === (language === 'es'));
  routes.push(language === 'es' ? '/es/404' : '/404', language === 'es' ? '/es/properties/__template__' : '/properties/__template__', language === 'es' ? '/es/insights/__template__' : '/insights/__template__');
  for (const path of routes) {
    const base = path.replace(/^\/es(?=\/|$)/, '') || '/';
    const name = base.startsWith('/properties/') ? 'property' : base.startsWith('/insights/') ? 'article' : base === '/' ? 'home' : base.slice(1);
    const body = render(path, content).replace(/<main[\s\S]*?<\/main>/, main => '<!--VITA_MAIN-->' + main + '<!--/VITA_MAIN-->');
    const html = template.replace('<html lang="en-US">', `<html lang="${language === 'es' ? 'es' : 'en-US'}">`)
      .replace('<div id="root"></div>', () => '<div id="root">' + body + '</div>');
    await writeFile(join(directory, name + '.html'), html);
  }
}
await writeFile('dist/.seo-templates/config.json', JSON.stringify({ siteUrl: SITE_URL, defaultImage: DEFAULT_IMAGE, business, pages }));
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + SITE_URL + '/sitemap.xml\n');
console.log('SEO: 24 bilingual templates; PHP serves live API content, metadata, status codes and sitemap.');
