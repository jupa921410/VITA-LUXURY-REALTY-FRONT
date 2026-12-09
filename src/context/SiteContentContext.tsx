/* oxlint-disable react/only-export-components -- Shared prerender data provider and hook. */
import { createContext, useContext, type ReactNode } from 'react';
import type { SiteContent } from '../lib/content';

const SiteContentContext = createContext<SiteContent>({});

export function SiteContentProvider({ content, children }: { content: SiteContent; children: ReactNode }) {
  return <SiteContentContext.Provider value={content}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() { return useContext(SiteContentContext); }

// The embedded snapshot belongs to the URL the document was served for. The PHP
// controller fetched it from the API moments ago, so pages rendered at that same
// URL can skip refetching it (one less request to the API host per page view).
const initialDocumentPath = typeof window === 'undefined' ? null : window.location.pathname;
export function isInitialDocumentPath(): boolean {
  return typeof window !== 'undefined' && window.location.pathname === initialDocumentPath;
}

export function readSiteContent(): SiteContent {
  const element = document.getElementById('site-content');
  if (!element?.textContent) return {};
  try { return JSON.parse(element.textContent) as SiteContent; }
  catch { return {}; }
}
