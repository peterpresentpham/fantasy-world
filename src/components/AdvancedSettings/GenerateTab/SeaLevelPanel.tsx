import BlurCard from 'src/components/BlurCard';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import CommitSlider from '../CommitSlider';
import useI18n from 'src/hooks/useI18n';

export default function SeaLevelPanel() {
  const { t } = useI18n();
  const seaLevel = useMapExplorerStore((s) => s.seaLevel);
  const setSeaLevel = useMapExplorerStore((s) => s.setSeaLevel);
  const resetCounter = useMapExplorerStore((s) => s.resetCounter);

  return (
    <BlurCard title={t.generate.seaLevelTitle}>
      <CommitSlider
        label={t.generate.seaLevel}
        value={seaLevel}
        min={0.1}
        max={0.9}
        step={0.01}
        lowLabel={t.generate.moreLand}
        highLabel={t.generate.moreOcean}
        format={(value) => value.toFixed(2)}
        resetKey={resetCounter}
        onCommit={setSeaLevel}
      />
    </BlurCard>
  );
}
