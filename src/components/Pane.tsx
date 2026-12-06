import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { useEffect, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { PANE_SHOW_EVENT } from '@/lib/pane';
import { cn } from '@/lib/utils';
import { t } from '@/i18n';

interface Props {
  id: string;
  /** which edge of the page the panel sits on */
  side: 'left' | 'right' | 'bottom';
  label: string;
  size: number;
  min: number;
  max: number;
  startHidden?: boolean;
  children: ReactNode;
}

/** A panel that can be dragged wider/narrower (or taller/shorter), hidden and reopened. Remembers both. */
export function Pane({ id, side, label, size: initial, min, max, startHidden: hiddenByDefault = false, children }: Props) {
  // on a phone there is no room beside the canvas: side panels start as tabs
  const startHidden = hiddenByDefault || (side !== 'bottom' && typeof window !== 'undefined' && window.innerWidth < 768);
  const key = `ts-pane:${id}`;
  const load = () => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? 'null') as { size?: unknown; hidden?: unknown } | null;
      return { size: typeof v?.size === 'number' ? v.size : initial, hidden: typeof v?.hidden === 'boolean' ? v.hidden : startHidden };
    } catch {
      return { size: initial, hidden: startHidden };
    }
  };
  const [state, setState] = useState(load);

  const update = (patch: Partial<typeof state>) =>
    setState((s) => {
      const next = { ...s, ...patch };
      next.size = Math.min(max, Math.max(min, next.size));
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });

  useEffect(() => {
    const on = (e: Event) => (e as CustomEvent<string>).detail === id && update({ hidden: false });
    window.addEventListener(PANE_SHOW_EVENT, on);
    return () => window.removeEventListener(PANE_SHOW_EVENT, on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const vertical = side === 'bottom';
  const grow = side === 'left' ? 1 : -1;

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const start = vertical ? e.clientY : e.clientX;
    const from = state.size;
    const move = (ev: globalThis.PointerEvent) => update({ size: from + grow * ((vertical ? ev.clientY : ev.clientX) - start) });
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const keys = (e: KeyboardEvent) => {
    const dir = e.key === (vertical ? 'ArrowDown' : 'ArrowRight') ? 1 : e.key === (vertical ? 'ArrowUp' : 'ArrowLeft') ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    update({ size: state.size + grow * dir * 20 });
  };

  const Hide = side === 'left' ? ChevronLeft : side === 'right' ? ChevronRight : ChevronDown;
  const Show = side === 'left' ? ChevronRight : side === 'right' ? ChevronLeft : ChevronUp;

  const handle = (
    <div className={cn('relative z-10 flex shrink-0 items-center justify-center', vertical ? '-my-1 h-4 w-full' : 'w-4 flex-col', side === 'left' && '-ml-1 -mr-1', side === 'right' && '-ml-1 -mr-1')}>
      <div
        role="separator"
        tabIndex={0}
        aria-label={t('Resize {name}', { name: label })}
        aria-orientation={vertical ? 'horizontal' : 'vertical'}
        aria-valuenow={state.size}
        aria-valuemin={min}
        aria-valuemax={max}
        onPointerDown={drag}
        onKeyDown={keys}
        className={cn('absolute inset-0 touch-none after:absolute after:rounded-full after:bg-plant-500/30 hover:after:bg-signal-liquid focus-visible:after:bg-signal-liquid', vertical ? 'cursor-row-resize after:inset-x-1/3 after:top-1.5 after:h-1' : 'cursor-col-resize after:inset-y-1/3 after:left-1.5 after:w-1')}
      />
      <button
        type="button"
        onClick={() => update({ hidden: true })}
        aria-label={t('Hide {name}', { name: label })}
        title={t('Hide {name}', { name: label })}
        className={cn('absolute z-10 grid place-items-center rounded border border-white/[0.12] bg-plant-900 text-plant-300 hover:text-signal-liquid', vertical ? 'right-6 h-4 w-8' : 'top-2 h-8 w-4')}
      >
        <Hide className="h-3 w-3" />
      </button>
    </div>
  );

  return (
    <div className={cn('pane flex min-h-0 shrink-0', vertical ? 'w-full flex-col' : 'h-full')}>
      {state.hidden ? (
        <button
          type="button"
          onClick={() => update({ hidden: false })}
          aria-label={t('Show {name}', { name: label })}
          className={cn('pane-tab glass flex shrink-0 items-center justify-center gap-2 text-[11px] text-plant-300 hover:text-signal-liquid', vertical ? 'h-7 w-full' : 'h-full w-7 flex-col')}
        >
          <Show className="h-3.5 w-3.5" />
          <span className={vertical ? undefined : '[writing-mode:vertical-rl]'}>{label}</span>
        </button>
      ) : null}
      {/* the content stays mounted while hidden, so nothing typed or selected is lost */}
      {!state.hidden && side !== 'left' && handle}
      <div
        className={cn('pane-body min-h-0 min-w-0 [&>*]:!h-full [&>*]:!min-h-0 [&>*]:!w-full', state.hidden && 'hidden')}
        style={vertical ? { height: state.size, maxHeight: '60vh' } : { width: state.size }}
      >
        {children}
      </div>
      {!state.hidden && side === 'left' && handle}
    </div>
  );
}
