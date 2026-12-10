import { Children, isValidElement, useSyncExternalStore, type ReactNode } from 'react';
import { Pane } from '@/components/Pane';
import { t } from '@/i18n';

const WIDE = '(min-width: 1280px)';
const subscribe = (cb: () => void) => {
  const m = window.matchMedia?.(WIDE);
  m?.addEventListener('change', cb);
  return () => m?.removeEventListener('change', cb);
};
const isWide = () => window.matchMedia?.(WIDE).matches ?? true;

/** true on screens wide enough for panels beside each other (Tailwind `xl`) */
export function useWide() {
  return useSyncExternalStore(subscribe, isWide, () => true);
}

/**
 * Page layout of every topic: an `<aside>` with the inputs and the content.
 * Wide screens get the workbench look of the flowsheet: the inputs sit in a panel
 * that can be dragged wider or narrower and folded into a tab at the edge, and both
 * sides scroll on their own. Narrow screens stack them.
 *
 * Children: one `<aside>` element (left if it comes first, right if last) and the content.
 */
export function TopicLayout({ children, size = 320, label = 'Parameters' }: { children: ReactNode; size?: number; label?: string }) {
  const wide = useWide();
  const items = Children.toArray(children);
  const at = items.findIndex((c) => isValidElement(c) && c.type === 'aside');
  if (!wide || at < 0) return <div className="grid gap-2">{children}</div>;
  const side = at === 0 ? 'left' : 'right';
  const aside = items[at];
  const main = items.filter((_, i) => i !== at);
  const pane = (
    <Pane id={`topic-${side}`} side={side} label={t(label)} size={size} min={220} max={720}>
      <div className="overflow-y-auto overscroll-contain pr-0.5">{aside}</div>
    </Pane>
  );
  return (
    <div className="flex h-full min-h-0 flex-1 gap-2">
      {side === 'left' && pane}
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">{main}</div>
      {side === 'right' && pane}
    </div>
  );
}
