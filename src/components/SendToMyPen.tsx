import { Undo2 } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/i18n';
import { myPenLink, useMyPenTicket, type MyPenResult } from '@/lib/toMyPen';

/** Puts the result back on the page in myPen. Shown only when the simulator was opened from there. */
export function SendToMyPen({ result }: { result: () => MyPenResult | null }) {
  const ticket = useMyPenTicket(window.location.pathname);
  const [empty, setEmpty] = useState(false);
  if (!ticket) return null;
  return (
    <div className="flex items-center justify-end gap-3">
      {empty && <span className="text-[11px] text-signal-alarm">{t('There is no result yet.')}</span>}
      <button
        type="button"
        onClick={async () => {
          const r = result();
          setEmpty(!r);
          if (r) window.location.href = await myPenLink(ticket, r);
        }}
        className="flex items-center gap-1.5 rounded-md border border-signal-liquid/40 bg-signal-liquid/10 px-3 py-1.5 text-xs text-signal-liquid hover:bg-signal-liquid/20"
      >
        <Undo2 className="h-3.5 w-3.5" /> {t('Send to myPen')}
      </button>
    </div>
  );
}
