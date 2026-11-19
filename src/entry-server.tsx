/* oxlint-disable react/only-export-components -- Build-only server entry, not a Fast Refresh module. */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { LanguageProvider } from './context/LanguageContext';
import { SiteContentProvider } from './context/SiteContentContext';
import type { SiteContent } from './lib/content';
import { localeForPath } from './lib/locales';
export { pages, schemaFor, SITE_URL, DEFAULT_IMAGE, business, canonicalUrl, notFoundSeo } from './lib/seo';
export function render(path: string, content: SiteContent = {}) {
  const language = localeForPath(path);
  return renderToString(<LanguageProvider initialLanguage={language}><SiteContentProvider content={content}>
    <StaticRouter location={path} basename={language === 'es' ? '/es' : undefined}><App /></StaticRouter>
  </SiteContentProvider></LanguageProvider>);
}
