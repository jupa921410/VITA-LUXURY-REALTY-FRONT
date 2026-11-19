import { applySeo } from '../lib/apply-seo';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { normalizePath, pages, notFoundSeo } from '../lib/seo';
import { useLanguage } from '../context/LanguageContext';
import { localizedPath } from '../lib/locales';

export default function SeoManager() {
  const { pathname } = useLocation();
  const { language } = useLanguage();
  useEffect(() => {
    const path = normalizePath(localizedPath(pathname, language));
    // PropertyDetail owns metadata after resolving the requested listing.
    if (!pathname.startsWith('/properties/') && !pathname.startsWith('/insights/')) applySeo(path, pages[path] || notFoundSeo);
  }, [pathname, language]);
  return null;
}
