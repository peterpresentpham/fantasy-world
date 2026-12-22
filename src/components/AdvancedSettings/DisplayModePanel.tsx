import { ReactNode } from 'react';
import { Input } from 'src/components/ui/input';
import useI18n from 'src/hooks/useI18n';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';

type TLayerToggleProps = {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

function LayerToggle({ label, checked, disabled = false, onChange }: TLayerToggleProps) {
  return (
    <label className="fantasy-glass flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2">
      <span className={disabled ? 'fantasy-text-muted' : 'text-sm'}>{label}</span>
      <Input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="accent-accent size-4 disabled:cursor-not-allowed disabled:opacity-50"
      />
    </label>
  );
}

type TGroupProps = {
  legend: string;
  children: ReactNode;
};

function ToggleGroup({ legend, children }: TGroupProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="fantasy-text-muted mb-1 text-xs font-semibold tracking-wide uppercase">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

export default function DisplayModePanel() {
  const { displaySettings, setDisplayLayer } = useMapExplorerStore();
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <ToggleGroup legend={t.display.terrainView}>
        <LayerToggle
          label={t.display.landform}
          checked={displaySettings.landform}
          onChange={(checked) => setDisplayLayer('landform', checked)}
        />
        <LayerToggle
          label={t.display.landformRelief}
          checked={displaySettings.landformRelief}
          onChange={(checked) => setDisplayLayer('landformRelief', checked)}
        />
        <LayerToggle
          label={t.display.biome}
          checked={displaySettings.biome}
          onChange={(checked) => setDisplayLayer('biome', checked)}
        />
        <LayerToggle
          label={t.display.biomeRelief}
          checked={displaySettings.biomeRelief}
          onChange={(checked) => setDisplayLayer('biomeRelief', checked)}
        />
        <LayerToggle
          label={t.display.isometric}
          checked={displaySettings.isometric}
          onChange={(checked) => setDisplayLayer('isometric', checked)}
        />
        <LayerToggle
          label={t.display.threeDim}
          checked={displaySettings.threeDim}
          onChange={(checked) => setDisplayLayer('threeDim', checked)}
        />
      </ToggleGroup>

      <ToggleGroup legend={t.display.climateData}>
        <LayerToggle
          label={t.display.population}
          checked={displaySettings.population}
          onChange={(checked) => setDisplayLayer('population', checked)}
        />
        <LayerToggle
          label={t.display.temperature}
          checked={displaySettings.temperature}
          onChange={(checked) => setDisplayLayer('temperature', checked)}
        />
        <LayerToggle
          label={t.display.precipitation}
          checked={displaySettings.precipitation}
          onChange={(checked) => setDisplayLayer('precipitation', checked)}
        />
        <LayerToggle
          label={t.display.rainShadow}
          checked={displaySettings.rainShadow}
          onChange={(checked) => setDisplayLayer('rainShadow', checked)}
        />
        <LayerToggle
          label={t.display.economy}
          checked={displaySettings.economy}
          onChange={(checked) => setDisplayLayer('economy', checked)}
        />
        <LayerToggle
          label={t.display.rivers}
          checked={displaySettings.rivers}
          onChange={(checked) => setDisplayLayer('rivers', checked)}
        />
      </ToggleGroup>

      <ToggleGroup legend={t.display.political}>
        <LayerToggle
          label={t.display.nationBorders}
          checked={displaySettings.nationBorders}
          onChange={(checked) => setDisplayLayer('nationBorders', checked)}
        />
        <LayerToggle
          label={t.display.nationFill}
          checked={displaySettings.nationFill}
          onChange={(checked) => setDisplayLayer('nationFill', checked)}
        />
        <LayerToggle
          label={t.display.provinceBorders}
          checked={displaySettings.provinceBorders}
          disabled={!displaySettings.nationBorders}
          onChange={(checked) => setDisplayLayer('provinceBorders', checked)}
        />
        <LayerToggle
          label={t.display.ethnicBorders}
          checked={displaySettings.ethnicBorders}
          onChange={(checked) => setDisplayLayer('ethnicBorders', checked)}
        />
        <LayerToggle
          label={t.display.ethnicFill}
          checked={displaySettings.ethnicFill}
          onChange={(checked) => setDisplayLayer('ethnicFill', checked)}
        />
        <LayerToggle
          label={t.display.ethnicLabels}
          checked={displaySettings.ethnicLabels}
          onChange={(checked) => setDisplayLayer('ethnicLabels', checked)}
        />
      </ToggleGroup>

      <ToggleGroup legend={t.display.overlays}>
        <LayerToggle
          label={t.display.labels}
          checked={displaySettings.labels}
          onChange={(checked) => setDisplayLayer('labels', checked)}
        />
        <LayerToggle
          label={t.display.cellData}
          checked={displaySettings.cellData}
          onChange={(checked) => setDisplayLayer('cellData', checked)}
        />
      </ToggleGroup>
    </div>
  );
}
