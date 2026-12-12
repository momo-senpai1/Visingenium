import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { MathText } from '@/components/MathText';
import { MODULE_TEXT } from '@/content/modules';
import type { Route } from '@/lib/route';
import { cn } from '@/lib/utils';
import { t } from '@/i18n';

const GAP = 4;
const EDGE = 8;

/** Marks the popup, so that menus do not take a click inside it for a click outside of them. */
const MARK = 'data-info-popup';
export const inInfoPopup = (target: EventTarget | null) => target instanceof Element && target.closest(`[${MARK}]`) !== null;

/**
 * Where the popup goes: right of the button, else left of it, else (phones) below or above.
 * Always kept inside the window.
 */
export function placePopup(a: { left: number; right: number; top: number; bottom: number }, w: number, h: number, vw: number, vh: number) {
  const clamp = (v: number, max: number) => Math.max(EDGE, Math.min(v, max - EDGE));
  const top = clamp(a.top - GAP, vh - h);
  if (a.right + GAP + w + EDGE <= vw) return { left: a.right + GAP, top };
  if (a.left - GAP - w >= EDGE) return { left: a.left - GAP - w, top };
  const below = a.bottom + GAP + h + EDGE <= vh;
  return { left: clamp(a.left, vw - w), top: clamp(below ? a.bottom + GAP : a.top - GAP - h, vh - h) };
}

/** An “i” that opens its text in a small popup beside it. Closes on a click elsewhere or Escape. */
export function InfoPopup({ children, label, name, className }: { children: ReactNode; /** text shown after the symbol */ label?: string; /** accessible name if there is no visible label */ name?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const id = useId();

  // placed before the first paint; follows the button while something scrolls
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const b = button.current;
      const p = popup.current;
      if (!b || !p) return;
      const { left, top } = placePopup(b.getBoundingClientRect(), p.offsetWidth, p.offsetHeight, window.innerWidth, window.innerHeight);
      p.style.left = `${left}px`;
      p.style.top = `${top}px`;
    };
    place();
    popup.current?.focus({ preventScroll: true });
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!button.current?.contains(e.target as Node) && !popup.current?.contains(e.target as Node)) setOpen(false);
    };
    // capture: Escape closes only the popup, not the menu it was opened from
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label ? undefined : name}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        className={cn('inline-flex shrink-0 items-center gap-1.5 text-[10px] transition-colors hover:text-signal-liquid', label ? 'text-left' : 'h-6 w-6 justify-center rounded-full', open ? 'text-signal-liquid' : 'text-plant-500', className)}
      >
        <span className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border border-current font-mono text-[8px]">
          i
        </span>
        {label}
      </button>
      {open &&
        createPortal(
          <div
            ref={popup}
            id={id}
            role="dialog"
            aria-label={label ?? name}
            tabIndex={-1}
            {...{ [MARK]: '' }}
            className="fixed left-0 top-0 z-[100] max-h-[60vh] w-max max-w-[min(300px,calc(100vw-16px))] space-y-2 overflow-y-auto overscroll-contain rounded-lg border border-white/[0.14] bg-plant-900 px-3 py-2.5 text-left text-[12px] leading-relaxed text-plant-200 shadow-xl outline-none"
          >
            <MathText>{children}</MathText>
          </div>,
          document.body,
        )}
    </>
  );
}

/** The “i” of a topic: what it does, in two or three sentences. */
export function TopicInfo({ route, label, className }: { route: Route; label: string; className?: string }) {
  const info = MODULE_TEXT[route]?.info;
  if (!info) return null;
  return (
    <InfoPopup name={`${t('About this topic')}: ${t(label)}`} className={className}>
      {t(info)}
    </InfoPopup>
  );
}
