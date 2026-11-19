import assert from 'node:assert/strict';

const origin = 'https://vitaluxuryrealty.com';
const request = async (path, options = {}) => {
  const response = await fetch(origin + path, { signal: AbortSignal.timeout(30000), ...options });
  return { response, html: await response.text() };
};
const { html: configText } = await request('/config.json');
const { apiUrl } = JSON.parse(configText);
const apiCollection = async path => {
  const response = await fetch(apiUrl.replace(/\/+$/, '') + path, { signal: AbortSignal.timeout(30000), headers: { Accept: 'application/json' } });
  assert.equal(response.status, 200, path + ': API must be available');
  const json = await response.json(); return Array.isArray(json) ? json : json.data;
};
const [properties, posts] = await Promise.all([apiCollection('/properties'), apiCollection('/posts')]);
const paths = ['/', '/properties', '/agents', '/insights', '/es', '/es/properties'];
if (properties[0]) paths.push('/properties/' + properties[0].slug, '/es/properties/' + properties[0].slug);
if (posts[0]) paths.push('/insights/' + posts[0].slug, '/es/insights/' + posts[0].slug);
for (const path of paths) {
  const { response, html } = await request(path);
  assert.equal(response.status, 200, path + ': HTTP status');
  assert(html.includes('id="site-content"'), 'El nuevo build PHP no está publicado correctamente: ' + path);
  assert(html.includes('<main'), path + ': initial HTML must contain the page');
  assert.equal([...html.matchAll(/<h1[ >]/g)].length, 1, path + ': one H1');
  assert(html.includes('href="' + origin + path + '"'), path + ': self canonical');
  assert(!html.includes('noindex'), path + ': indexing unexpectedly blocked');
  assert(html.includes('hreflang="es"') && html.includes('hreflang="en-US"'));
  JSON.parse(html.match(/<script id="seo-schema" type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert(!html.includes('villa-sole-di-mare'), path + ': demo content remains');
  console.log('PASS', path);
}
const { response: sitemapResponse, html: sitemap } = await request('/sitemap.xml');
assert.equal(sitemapResponse.status, 200);
for (const property of properties) for (const prefix of ['', '/es']) assert(sitemap.includes('<loc>' + origin + prefix + '/properties/' + property.slug + '</loc>'), 'Missing live listing in sitemap: ' + property.slug);
for (const post of posts) for (const prefix of ['', '/es']) assert(sitemap.includes('<loc>' + origin + prefix + '/insights/' + post.slug + '</loc>'), 'Missing live article in sitemap: ' + post.slug);
const missing = await request('/seo-verification-nonexistent-page'); assert.equal(missing.response.status, 404); assert(missing.html.includes('noindex, follow'));
const hidden = await request('/.seo-templates/config.json'); assert([403, 404].includes(hidden.response.status), 'Private templates must be inaccessible');
const www = await fetch('https://www.vitaluxuryrealty.com/buy?utm_source=seo-check', { redirect: 'manual', signal: AbortSignal.timeout(30000) });
assert.equal(www.status, 301, 'www must redirect with HTTP 301'); assert.equal(www.headers.get('location'), origin + '/buy?utm_source=seo-check');
console.log(`PASS: production metadata, ${properties.length} live properties, ${posts.length} articles, bilingual sitemap, 404, private templates and www redirect.`);
