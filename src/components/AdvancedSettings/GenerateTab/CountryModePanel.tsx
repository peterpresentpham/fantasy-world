import BlurCard from 'src/components/BlurCard';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import CommitSlider from '../CommitSlider';
import useI18n from 'src/hooks/useI18n';

export default function CountryModePanel() {
  const { t } = useI18n();
  const nationCount = useMapExplorerStore((s) => s.nationCount);
  const setNationCount = useMapExplorerStore((s) => s.setNationCount);
  const resetCounter = useMapExplorerStore((s) => s.resetCounter);

  return (
    <BlurCard title={t.generate.nations}>
      <CommitSlider
        label={t.generate.nationCount}
        value={nationCount}
        min={2}
        max={40}
        step={1}
        lowLabel={t.generate.fewLarge}
        highLabel={t.generate.manySmall}
        resetKey={resetCounter}
        onCommit={setNationCount}
      />
    </BlurCard>
  );
}
