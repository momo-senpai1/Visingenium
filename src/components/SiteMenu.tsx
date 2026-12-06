import { ChevronDown, Info, Mail, Menu, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AnimSettingsPanel } from '@/components/bg/AnimControls';
import { navigate } from '@/lib/route';
import { cn } from '@/lib/utils';
import { useAnimClock } from '@/store/animClock';
import { t } from '@/i18n';

/** ☰ menu in the header: About, Contact and the animation controls. */
export function SiteMenu() {
  const [open, setOpen] = useState(false);
  const [anim, setAnim] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const playing = useAnimClock((s) => s.playing);
  const toggle = useAnimClock((s) => s.toggle);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as globalThis.Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  const item = 'flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-[12px] text-plant-200 hover:bg-white/[0.05]';
  const go = (f: () => void) => () => {
    setOpen(false);
    f();
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={t('Menu')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid h-7 w-7 place-items-center rounded border border-white/[0.08] text-plant-300 transition-colors hover:border-signal-liquid/40 hover:text-signal-liquid"
      >
        <Menu className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div role="menu" className="glass absolute right-0 top-full z-50 mt-2 w-72 !bg-plant-900/95 p-1 shadow-lg">
          <button type="button" role="menuitem" onClick={go(() => navigate('about'))} className={item}>
            <Info className="h-3.5 w-3.5 text-plant-400" /> {t('About')}
          </button>
          <button type="button" role="menuitem" onClick={go(() => navigate('contact'))} className={item}>
            <Mail className="h-3.5 w-3.5 text-plant-400" /> {t('Contact')}
          </button>
          <div className="my-1 border-t border-white/[0.07]" />
          <button type="button" role="menuitem" onClick={toggle} className={item}>
            {playing ? <Pause className="h-3.5 w-3.5 text-plant-400" /> : <Play className="h-3.5 w-3.5 text-plant-400" />}
            {playing ? t('Pause animations') : t('Play animations')}
          </button>
          <button type="button" role="menuitem" aria-expanded={anim} onClick={() => setAnim((a) => !a)} className={item}>
            <ChevronDown className={cn('h-3.5 w-3.5 text-plant-400 transition-transform', anim && 'rotate-180')} />
            {t('Animation settings')}
          </button>
          {anim && (
            <div className="px-2.5 pb-2 pt-1">
              <AnimSettingsPanel />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
