import { DEFAULT_IMAGE, alternateUrls, canonicalUrl, schemaFor, type PageSeo } from './seo';
import { localizedPath, localeForPath } from './locales';

export function applySeo(path: string, seo: PageSeo) {
  const language = seo.language || localeForPath(window.location.pathname);
  path = localizedPath(path, language);
  document.title = seo.title;
  const setMeta = (key: string, content: string, property = false) => {
    const attribute = property ? 'property' : 'name';
    let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
    if (!element) { element = document.createElement('meta'); element.setAttribute(attribute, key); document.head.appendChild(element); }
    element.content = content;
  };
  setMeta('description', seo.description);
  setMeta('robots', seo.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large');
  for (const [key, value] of Object.entries({ type: seo.article ? 'article' : 'website', site_name: 'VITA Luxury Realty', title: seo.title, description: seo.description, url: canonicalUrl(path), locale: language === 'es' ? 'es_US' : 'en_US', image: seo.image || DEFAULT_IMAGE, 'image:alt': seo.image ? seo.title : 'VITA Luxury Realty' })) setMeta('og:' + key, value, true);
  for (const [key, value] of Object.entries({ card: 'summary_large_image', title: seo.title, description: seo.description, image: seo.image || DEFAULT_IMAGE, 'image:alt': seo.image ? seo.title : 'VITA Luxury Realty' })) setMeta('twitter:' + key, value);
  document.head.querySelectorAll('link[hreflang]').forEach(link => link.remove());
  if (!seo.noindex) for (const alternate of alternateUrls(path)) {
    const link = document.createElement('link'); link.rel = 'alternate'; link.hreflang = alternate.language; link.href = alternate.url; document.head.appendChild(link);
  }
  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
  canonical.href = canonicalUrl(path);
  let schema = document.getElementById('seo-schema');
  if (!schema) { schema = document.createElement('script'); schema.id = 'seo-schema'; schema.setAttribute('type', 'application/ld+json'); document.head.appendChild(schema); }
  schema.textContent = JSON.stringify(schemaFor(path, seo)).replace(/</g, '\\u003c');
}
