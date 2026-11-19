import { useSiteContent } from '../context/SiteContentContext';
import type { ReactNode } from 'react';

export default function RuntimeSlot({ name, children }: { name: string; children?: ReactNode }) {
  return useSiteContent().runtimeTemplate ? <template data-vita-slot={name} /> : <>{children}</>;
}
