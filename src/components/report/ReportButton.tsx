import { FileDown, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { t } from '@/i18n';
import type { ReportSpec } from './exportReport';

/** "PDF report" button of a topic page. */
export function ReportButton({ report }: { report: () => ReportSpec }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      const { exportReport } = await import('./exportReport');
      await exportReport(report());
    } catch (e) {
      setErr(String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center justify-end gap-2">
      {err && (
        <p role="alert" className="text-[11px] text-signal-alarm">
          {t('Export failed')}: {err}
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={run}
        className="flex items-center gap-1.5 rounded border border-white/[0.1] bg-plant-900 px-2 py-1 text-[11px] text-plant-200 hover:text-signal-vapor disabled:opacity-70"
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <FileDown className="h-3 w-3" />} {t('PDF report')}
      </button>
    </div>
  );
}
