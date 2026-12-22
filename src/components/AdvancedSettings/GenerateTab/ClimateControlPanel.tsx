import BlurCard from 'src/components/BlurCard';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import useI18n from 'src/hooks/useI18n';
import { TClimateControl } from 'src/types/global';
import { TMessages } from 'src/types/i18n';
import CommitSlider from '../CommitSlider';

type TGenerateText = keyof TMessages['generate'];

type TSliderDef = {
  key: keyof TClimateControl;
  label: TGenerateText;
  min: number;
  max: number;
  low: TGenerateText;
  high: TGenerateText;
};

const SLIDERS: TSliderDef[] = [
  {
    key: 'temperatureOffset',
    label: 'warmth',
    min: -0.45,
    max: 0.45,
    low: 'colder',
    high: 'warmer',
  },
  {
    key: 'temperatureContrast',
    label: 'contrast',
    min: 0.35,
    max: 1.9,
    low: 'mild',
    high: 'poles',
  },
  {
    key: 'precipitationScale',
    label: 'rainStrength',
    min: 0.3,
    max: 2.2,
    low: 'weaker',
    high: 'stronger',
  },
  {
    key: 'precipitationOffset',
    label: 'wetness',
    min: -0.45,
    max: 0.45,
    low: 'drier',
    high: 'wetter',
  },
  { key: 'humanImpact', label: 'humanImpact', min: 0, max: 1, low: 'wild', high: 'settled' },
];

export default function ClimateControlPanel() {
  const climateControl = useMapExplorerStore((s) => s.climateControl);
  const setClimateControl = useMapExplorerStore((s) => s.setClimateControl);
  const resetCounter = useMapExplorerStore((s) => s.resetCounter);
  const { t } = useI18n();

  return (
    <BlurCard title={t.generate.climate}>
      <div className="space-y-3">
        {SLIDERS.map((slider) => (
          <CommitSlider
            key={slider.key}
            label={t.generate[slider.label]}
            value={climateControl[slider.key]}
            min={slider.min}
            max={slider.max}
            step={0.01}
            lowLabel={t.generate[slider.low]}
            highLabel={t.generate[slider.high]}
            format={(value) => value.toFixed(2)}
            resetKey={resetCounter}
            onCommit={(value) => setClimateControl({ ...climateControl, [slider.key]: value })}
          />
        ))}
      </div>
    </BlurCard>
  );
}
