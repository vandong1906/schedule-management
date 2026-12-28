import { useSyncExternalStore } from 'react';

const TABLET = '(min-width: 768px)';
const DESKTOP = '(min-width: 1024px)';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

export function useBreakpoint(): Breakpoint {
  const tablet = useMediaQuery(TABLET);
  const desktop = useMediaQuery(DESKTOP);
  if (desktop) return 'desktop';
  return tablet ? 'tablet' : 'mobile';
}

export function useIsMobile(): boolean {
  return useBreakpoint() === 'mobile';
}
