import { Segmented } from '@/components/ui/segmented';
import { t } from '@/i18n';
import { useGlyphMode, type GlyphMode } from '@/lib/glyph';

/** Switch between the textbook symbol of each block and its real step response. */
export function GlyphModeSwitch({ className = 'w-56' }: { className?: string }) {
  const { mode, setMode } = useGlyphMode();
  return (
    <div className={className}>
      <Segmented<GlyphMode>
        value={mode}
        onChange={setMode}
        options={[
          { value: 'norm', label: t('Standard symbol'), hint: t('textbook picture of the step response of each block type') },
          { value: 'live', label: t('Real response'), hint: t('step response of the block with its parameters') },
        ]}
      />
    </div>
  );
}
