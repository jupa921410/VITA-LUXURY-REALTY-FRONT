/* oxlint-disable react/only-export-components -- Shared prerender data provider and hook. */
import { createContext, useContext, type ReactNode } from 'react';
import type { SiteContent } from '../lib/content';

const SiteContentContext = createContext<SiteContent>({});

export function SiteContentProvider({ content, children }: { content: SiteContent; children: ReactNode }) {
  return <SiteContentContext.Provider value={content}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() { return useContext(SiteContentContext); }

export function readSiteContent(): SiteContent {
  const element = document.getElementById('site-content');
  if (!element?.textContent) return {};
  try { return JSON.parse(element.textContent) as SiteContent; }
  catch { return {}; }
}
