import type { AnchorHTMLAttributes } from 'react';
import { hrefOf, navigate, type Route } from '@/lib/route';

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  route: Route;
  query?: Record<string, string | number>;
}

/**
 * A real link to a page of this site: crawlers can follow it and visitors can open it in a new tab.
 * A plain click changes the page without a reload.
 */
export function Link({ route, query, onClick, ...rest }: Props) {
  return (
    <a
      {...rest}
      href={hrefOf(route, query)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(route, query);
      }}
    />
  );
}
