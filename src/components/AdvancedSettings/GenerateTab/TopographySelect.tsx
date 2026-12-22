import BlurCard from 'src/components/BlurCard';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from 'src/components/ui/select';
import { TOPOGRAPHY_OPTIONS } from 'src/configs/constance';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import { TTopography } from 'src/types/global';
import useI18n from 'src/hooks/useI18n';

export default function TopographySelect() {
  const { t } = useI18n();
  const { topography, setTopography } = useMapExplorerStore();

  return (
    <BlurCard title={t.generate.topography}>
      <Select value={topography} onValueChange={(value) => setTopography(value as TTopography)}>
        <SelectTrigger aria-label={t.generate.topographyPreset}>
          <SelectValue placeholder={t.generate.topography} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {TOPOGRAPHY_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {t.topography[option.value]}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </BlurCard>
  );
}
