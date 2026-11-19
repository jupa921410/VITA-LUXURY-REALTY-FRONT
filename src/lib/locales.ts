export type Locale = 'en' | 'es';
export function localeForPath(path: string): Locale { return /^\/es(?:\/|$)/.test(path) ? 'es' : 'en'; }
export function basePath(path: string) { return path.replace(/^\/es(?=\/|$)/, '').replace(/\/+$/, '') || '/'; }
export function localizedPath(path: string, language: Locale) {
  const base = basePath(path);
  return language === 'es' ? '/es' + (base === '/' ? '' : base) : base;
}
