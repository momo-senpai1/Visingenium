import { Hint } from '@/components/workbench/controls';
import { useEffect, useState } from 'react';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';
import { clockNow, useAnimClock, type BgMode } from '@/store/animClock';

const WINDOW = 60; // the time slider covers 0 … 60 s (the scenes repeat within that)

/** Animation settings: time slider, speed and where the animated backgrounds run (shown in the site menu). */
export function AnimSettingsPanel() {
  const c = useAnimClock();
  const [now, setNow] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setNow(clockNow(useAnimClock.getState())), 100);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="space-y-3 text-[11px] text-plant-300">
      <label className="block">
        <span className="flex justify-between">
          {t('Time')} <span className="font-mono text-plant-100">{(now % WINDOW).toFixed(1)} s</span>
        </span>
        <input
          aria-label={t('Time')}
          type="range"
          min={0}
          max={WINDOW}
          step={0.05}
          value={now % WINDOW}
          onChange={(e) => {
            if (c.playing) c.pause();
            c.seek(Number(e.target.value));
            setNow(Number(e.target.value));
          }}
          className="mt-1 w-full accent-[rgb(var(--sig-liquid))]"
        />
      </label>
      <div className="flex items-center gap-1">
        <span className="mr-1">{t('Speed')}</span>
        {[0.25, 0.5, 1, 2].map((s) => (
          <button key={s} type="button" aria-pressed={c.speed === s} onClick={() => c.setSpeed(s)} className={cn('rounded-full px-2 py-0.5', c.speed === s ? 'bg-signal-liquid/15 text-signal-liquid' : 'hover:bg-white/[0.05]')}>
            {s}×
          </button>
        ))}
      </div>
      <div>
        <p className="mb-1">{t('Animated backgrounds')}</p>
        <div className="flex gap-1">
          {(
            [
              ['all', 'Everywhere'],
              ['home', 'Start page only'],
              ['off', 'Off'],
            ] as [BgMode, string][]
          ).map(([m, l]) => (
            <button key={m} type="button" aria-pressed={c.mode === m} onClick={() => c.setMode(m)} className={cn('rounded-full px-2 py-0.5', c.mode === m ? 'bg-signal-liquid/15 text-signal-liquid' : 'hover:bg-white/[0.05]')}>
              {t(l)}
            </button>
          ))}
        </div>
      </div>
      <Hint label="Explanation">{t('Move the mouse (or touch) over a background: the load follows it on the beam, the heat source in the temperature field, the cut-off frequency in the filter.')}</Hint>
    </div>
  );
}
