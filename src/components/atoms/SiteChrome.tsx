'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

// Routes that render as standalone, full-screen experiences without the commercial site shell.
const standaloneRoutePrefixes = ['/christmas'];

export function isStandaloneRoute(pathname: string | null) {
  return standaloneRoutePrefixes.some((prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`));
}

type SiteChromeProps = {
  children: ReactNode;
};

export function SiteChrome({ children }: SiteChromeProps) {
  const pathname = usePathname();

  if (isStandaloneRoute(pathname)) {
    return null;
  }

  return children;
}
