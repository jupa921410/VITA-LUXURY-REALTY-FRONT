import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createServer as portServer } from 'node:net';
import { spawn } from 'node:child_process';
import { readFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { phpBinary } from './php.mjs';

const property = { id: 9001, slug: 'current-api-home', title: 'Current API Home', titleEs: 'Casa actual de la API', price: '450000', location: '100 Example Street, Tampa, FL 33604', type: 'house', status: 'active', featured: true, beds: 3, baths: 2, sqft: 1400, image: 'https://images.example.test/home.jpg', gallery: [], descriptionEn: 'A real-time API residence with current pricing.', descriptionEs: 'Una vivienda de la API con precio actualizado.', featuresEn: ['Pool'], featuresEs: ['Piscina'] };
const article = { id: 9002, slug: 'current-api-article', title: 'Current API Article', titleEs: 'Articulo actual de la API', excerptEn: 'Current market information.', excerptEs: 'Informacion actual del mercado.', contentEn: 'Original published article content from the API.', contentEs: 'Contenido original publicado desde la API.', featuredImage: 'https://images.example.test/article.jpg', category: 'Market', publishedAt: '2026-09-11' };
const agent = { id: 1, name: 'Public Test Advisor', title: 'Broker', bio: 'Public advisor biography.', photo_url: 'https://images.example.test/advisor.jpg', contact: { phone: '+18135550100', email: 'advisor@example.test', whatsapp: null } };
let properties = [property]; let offline = false; let apiRequests = 0;
const api = createServer((request, response) => {
  apiRequests++; response.setHeader('Content-Type', 'application/json');
  if (offline) { response.writeHead(500); response.end('{"message":"Temporary upstream error"}'); return; }
  const url = new URL(request.url, 'http://localhost'); const path = url.pathname.replace(/^\/api/, '');
  let data;
  if (path === '/properties') data = properties;
  else if (path.startsWith('/properties/')) data = properties.find(item => item.slug === path.split('/').at(-1));
  else if (path === '/posts') data = [article];
  else if (path === '/posts/' + article.slug) data = article;
  else if (path === '/posts/gone') { response.writeHead(410); response.end('{}'); return; }
  else if (path === '/real-estate-agents') data = { data: [agent] };
  else if (path === '/testimonios-media') data = [];
  if (data === undefined) { response.writeHead(404); response.end('{}'); return; }
  response.end(JSON.stringify(data));
});
await new Promise(resolve => api.listen(0, '127.0.0.1', resolve));
const available = portServer(); await new Promise(resolve => available.listen(0, '127.0.0.1', resolve));
const port = available.address().port; await new Promise(resolve => available.close(resolve));
const origin = `http://127.0.0.1:${port}`;
let logs = '';
const php = spawn(phpBinary(), ['-d', 'display_errors=0', '-S', `127.0.0.1:${port}`, '-t', resolve('dist'), resolve('dist/index.php')], { windowsHide: true, env: { ...process.env, VITA_API_URL: `http://127.0.0.1:${api.address().port}/api`, VITA_CACHE_TTL: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
php.stderr.on('data', data => { logs = (logs + data).slice(-6000); });
php.stdout.on('data', data => { logs = (logs + data).slice(-6000); });
const get = async path => { const response = await fetch(origin + path); return { response, html: await response.text() }; };
const config = JSON.parse(await readFile('dist/.seo-templates/config.json', 'utf8'));
let checked = 0;
function checkPage(path, html, status = 200) {
  for (const pattern of [/<title>/g, /<meta name="description"/g, /<link rel="canonical"/g, /<meta property="og:url"/g, /<h1[ >]/g, /id="seo-schema"/g, /id="site-content"/g]) assert.equal([...html.matchAll(pattern)].length, 1, path + ': ' + pattern);
  assert(html.includes('href="' + config.siteUrl + path + '"'), path + ': canonical');
  assert(!html.includes('<template data-vita-slot='), path + ': unfilled live-content slot');
  assert(html.includes('<main'), path + ': readable initial main');
  const schema = JSON.parse(html.match(/<script id="seo-schema" type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert(schema['@graph'].some(node => node['@type'] === 'RealEstateAgent'));
  assert.equal(schema['@graph'].find(node => node['@type'] === 'WebPage').url, config.siteUrl + path);
  const snapshot = JSON.parse(html.match(/<script id="site-content" type="application\/json">(.*?)<\/script>/s)[1]);
  assert(!snapshot.runtimeTemplate, 'Template mode must not reach the browser');
  assert(!html.includes('villa-sole-di-mare'), 'No demo property fallback');
  if (status === 200) {
    assert(!html.includes('noindex'), path + ': unexpected noindex');
    for (const language of ['en-US', 'es', 'x-default']) assert(html.includes('hreflang="' + language + '"'));
  }
  checked++; return schema;
}
try {
  for (let attempt = 0; attempt < 100; attempt++) {
    try { await fetch(origin + '/robots.txt'); break; } catch { await new Promise(resolve => setTimeout(resolve, 100)); }
    if (attempt === 99) throw new Error('PHP preview failed to start: ' + logs);
  }
  const uniqueTitles = new Set();
  for (const path of Object.keys(config.pages)) {
    const { response, html } = await get(path); assert.equal(response.status, 200, path + ': HTTP status\n' + logs);
    checkPage(path, html);
    const title = html.match(/<title>(.*?)<\/title>/s)[1]; assert(!uniqueTitles.has(title), path + ': duplicate title'); uniqueTitles.add(title);
    assert(html.includes(path === '/es' || path.startsWith('/es/') ? '<html lang="es">' : '<html lang="en-US">'));
    for (const match of html.matchAll(/(?:src|href|poster)="(\/assets\/[^"?]+)[^"]*"/g)) await access('dist' + decodeURIComponent(match[1]));
    if (path === '/' || path.endsWith('/properties')) assert(html.includes(property.slug), path + ': actual API cards');
    if (path.endsWith('/agents')) assert(html.includes(agent.name));
    if (path.endsWith('/insights')) assert(html.includes(article.slug));
  }
  for (const prefix of ['', '/es']) {
    const path = prefix + '/properties/' + property.slug; const { response, html } = await get(path); assert.equal(response.status, 200);
    const schema = checkPage(path, html); const listing = schema['@graph'].find(node => node['@type'] === 'RealEstateListing'); assert.equal(listing.offers.price, 450000);
    assert(html.includes(prefix ? property.descriptionEs : property.descriptionEn));
    const postPath = prefix + '/insights/' + article.slug; const page = await get(postPath); assert.equal(page.response.status, 200);
    const postSchema = checkPage(postPath, page.html); const blog = postSchema['@graph'].find(node => node['@type'] === 'BlogPosting'); assert.equal(blog.datePublished, article.publishedAt);
    assert(page.html.includes(prefix ? article.contentEs : article.contentEn));
    const crumbs = postSchema['@graph'].find(node => node['@type'] === 'BreadcrumbList').itemListElement;
    assert.equal(crumbs.length, 3); assert.equal(crumbs[1].item, config.siteUrl + prefix + '/insights');
  }
  const sitemap = await get('/sitemap.xml'); assert.equal(sitemap.response.status, 200); assert(sitemap.response.headers.get('content-type').includes('application/xml'));
  assert.equal([...sitemap.html.matchAll(/<loc>/g)].length, Object.keys(config.pages).length + 4);
  assert(!sitemap.html.includes('/404')); assert(sitemap.html.includes('/es/properties/' + property.slug));
  assert(!sitemap.html.includes('<lastmod>2026-11-13'), 'Never invent a modification date');
  properties = [...properties, { ...property, id: 9003, slug: 'new-without-rebuild', title: 'Added After Build', titleEs: 'Agregada despues del build', price: '725000' }];
  assert((await get('/sitemap.xml')).html.includes('new-without-rebuild'), 'New listings enter sitemap without a build');
  const added = await get('/properties/new-without-rebuild'); assert.equal(added.response.status, 200); assert(added.html.includes('Added After Build')); assert(added.html.includes('725,000'));
  properties[1].title = 'Updated Without Rebuild'; assert((await get('/properties/new-without-rebuild')).html.includes('Updated Without Rebuild'));
  properties[1].title = 'API text </script><img src=x onerror=alert(1)>';
  const escaped = await get('/properties/new-without-rebuild');
  assert.equal(escaped.response.status, 200); assert(!escaped.html.includes('</script><img src=x'), 'API text must not escape JSON/HTML');
  assert(JSON.parse(escaped.html.match(/<script id="site-content" type="application\/json">(.*?)<\/script>/s)[1]).properties[0].title.includes('</script>'), 'Escaping must preserve the actual data');
  properties = [property]; assert.equal((await get('/properties/new-without-rebuild')).response.status, 404); assert(!(await get('/sitemap.xml')).html.includes('new-without-rebuild'));
  for (const path of ['/missing-page', '/properties/missing', '/insights/missing', '/es/properties/missing', '/.seo-templates/config.json']) {
    const { response, html } = await get(path); assert.equal(response.status, 404, path); assert(html.includes('noindex, follow')); assert(!html.includes('hreflang='));
  }
  assert.equal((await get('/insights/gone')).response.status, 410);
  const filtered = await get('/properties?location=Tampa'); assert.equal(filtered.response.status, 200); assert(filtered.html.includes('href="' + config.siteUrl + '/properties"'));
  for (const [path, location] of [['/buy/', '/buy'], ['/es/buy/index.html', '/es/buy'], ['/index.html', '/']]) {
    const response = await fetch(origin + path, { redirect: 'manual' }); assert.equal(response.status, 301, path); assert.equal(response.headers.get('location'), location);
  }
  const image = await fetch(origin + '/social/vita-share.png'); assert.equal(image.status, 200, 'Social card asset must exist');
  offline = true;
  for (const path of ['/properties', '/properties/' + property.slug, '/insights/' + article.slug, '/sitemap.xml']) {
    const { response, html } = await get(path); assert.equal(response.status, 503, path + ': API failures must be transient'); assert.equal(response.headers.get('retry-after'), '60'); assert(!html.includes('noindex'));
  }
  offline = false;
  assert.equal((await get('/properties')).response.status, 200, 'Recovery after API outage');
  assert(apiRequests > 30, 'Routes must actually consult the API');
  console.log(`PASS: ${checked} bilingual pages; live API HTML, metadata, schema, assets, sitemap, add/update/delete without rebuild, 301/404/410/503, private templates, and outage recovery.`);
} catch (error) { console.error(logs); throw error; }
finally { php.kill(); await new Promise(resolve => api.close(resolve)); }
