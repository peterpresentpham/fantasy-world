'use client';

import { CircleHelp, Pencil, SlidersHorizontal, XIcon } from 'lucide-react';
import AdvancedSettings from 'src/components/AdvancedSettings';
import SummaryBody from 'src/components/WorldSummary/SummaryBody';
import { Button } from 'src/components/ui/button';
import useFocusNation from 'src/hooks/useFocusNation';
import useWorldSummary from 'src/hooks/useWorldSummary';
import { useUiStore } from 'src/store/uiStore';
import DailyButton from './DailyButton';
import LanguageToggle from './LanguageToggle';
import HistoryButton from './HistoryButton';
import MapStyleToggle from './MapStyleToggle';
import RouteButton from './RouteButton';
import SampleWorldsSelect from './SampleWorldsSelect';
import ShareButtons from './ShareButtons';
import ThemeToggle from './ThemeToggle';
import TopographyQuickSelect from './TopographyQuickSelect';
import ViewModeSwitch from './ViewModeSwitch';
import useI18n from 'src/hooks/useI18n';

/** Everything that does not fit the slim phone toolbar, as a sheet sliding up from the bottom. */
export default function ToolsSheet() {
  const { t } = useI18n();
  const focusNation = useFocusNation();
  const configOpen = useUiStore((s) => s.configOpen);
  const setConfigOpen = useUiStore((s) => s.setConfigOpen);
  const openConfig = useUiStore((s) => s.openConfig);
  const setToolsOpen = useUiStore((s) => s.setToolsOpen);
  const showIntro = useUiStore((s) => s.showIntro);
  const openDetail = useUiStore((s) => s.openDetail);
  const summary = useWorldSummary();

  return (
    <>
      <button
        type="button"
        aria-label={t.toolbar.closeTools}
        className="fixed inset-0 z-30 bg-black/40"
        onClick={() => setToolsOpen(false)}
      />
      <div className="fantasy-glass-strong animate-in slide-in-from-bottom fixed inset-x-0 bottom-0 z-40 flex max-h-[75dvh] flex-col gap-3 overflow-y-auto rounded-t-2xl border-t p-4 duration-200">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg">{t.toolbar.mapTools}</h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t.toolbar.hideTools}
            onClick={() => setToolsOpen(false)}
          >
            <XIcon />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TopographyQuickSelect />
          <SampleWorldsSelect />
        </div>
        <ViewModeSwitch />
        <div className="flex flex-wrap items-center gap-2">
          <RouteButton />
          <HistoryButton />
          <DailyButton />
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label={t.toolbar.editTerrain}
            title={t.toolbar.editTerrain}
            onClick={() => openConfig('terrain')}
          >
            <Pencil />
          </Button>
          <ShareButtons />
          <MapStyleToggle />
          <ThemeToggle />
          <LanguageToggle />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t.toolbar.about}
            title={t.toolbar.about}
            onClick={showIntro}
          >
            <CircleHelp />
          </Button>
        </div>
        <section
          aria-label={t.toolbar.worldSummary}
          className="border-border rounded-lg border p-3"
        >
          <h3 className="font-heading mb-2 text-base">{summary.name}</h3>
          <SummaryBody
            summary={summary}
            onPickNation={(id) => {
              setToolsOpen(false);
              openDetail(id, null);
              focusNation(id);
            }}
          />
        </section>
        <Button
          type="button"
          variant={configOpen ? 'default' : 'secondary'}
          size="sm"
          className="self-start"
          aria-label={t.toolbar.advancedSettings}
          aria-expanded={configOpen}
          aria-controls="advanced-settings"
          onClick={() => setConfigOpen(!configOpen)}
        >
          <SlidersHorizontal /> {t.toolbar.advanced}
        </Button>
        {configOpen && <AdvancedSettings />}
      </div>
    </>
  );
}
