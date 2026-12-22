'use client';

import {
  CircleHelp,
  GripVertical,
  PanelTopClose,
  PanelTopOpen,
  Pencil,
  SlidersHorizontal,
} from 'lucide-react';
import { useRef } from 'react';
import AdvancedSettings from 'src/components/AdvancedSettings';
import DailyChallenge from 'src/components/DailyChallenge';
import { Button } from 'src/components/ui/button';
import useDragPosition from 'src/hooks/useDragPosition';
import useApplyTheme from 'src/hooks/useApplyTheme';
import useDocumentLocale from 'src/hooks/useDocumentLocale';
import useHasMounted from 'src/hooks/useHasMounted';
import useIsMobile from 'src/hooks/useIsMobile';
import useMapHotkeys from 'src/hooks/useMapHotkeys';
import useWorldUrlSync from 'src/hooks/useWorldUrlSync';
import { cn } from 'src/lib/utils';
import { useDailyStore } from 'src/store/dailyStore';
import { useUiStore } from 'src/store/uiStore';
import DailyButton from './DailyButton';
import LanguageToggle from './LanguageToggle';
import HistoryButton from './HistoryButton';
import LayerQuickToggles from './LayerQuickToggles';
import MapStyleToggle from './MapStyleToggle';
import MobileToolbar from './MobileToolbar';
import RouteButton from './RouteButton';
import SampleWorldsSelect from './SampleWorldsSelect';
import SeedQuickControl from './SeedQuickControl';
import TopographyQuickSelect from './TopographyQuickSelect';
import ShareButtons from './ShareButtons';
import ThemeToggle from './ThemeToggle';
import ViewModeSwitch from './ViewModeSwitch';
import useI18n from 'src/hooks/useI18n';

export default function MapToolbar() {
  const { t } = useI18n();
  const mounted = useHasMounted();
  const isMobile = useIsMobile();
  useMapHotkeys();
  useApplyTheme();
  useWorldUrlSync();
  useDocumentLocale();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const openConfig = useUiStore((s) => s.openConfig);
  const configOpen = useUiStore((s) => s.configOpen);
  const setConfigOpen = useUiStore((s) => s.setConfigOpen);
  const showIntro = useUiStore((s) => s.showIntro);
  const collapsed = useUiStore((s) => s.toolbarCollapsed);
  const setCollapsed = useUiStore((s) => s.setToolbarCollapsed);
  const position = useUiStore((s) => s.toolbarPosition);
  const setPosition = useUiStore((s) => s.setToolbarPosition);
  const isPlayingDaily = useDailyStore((s) => s.world !== null);
  const dragHandlers = useDragPosition({ elementRef: rootRef, position, onChange: setPosition });
  if (!mounted) return null;
  if (isPlayingDaily) return <DailyChallenge />;
  if (isMobile) return <MobileToolbar />;

  const advancedOpen = configOpen && !collapsed;

  return (
    <div
      ref={rootRef}
      className={cn(
        'fantasy-glass-strong absolute z-30 flex max-w-[calc(100%-1.5rem)] flex-col gap-2 rounded-xl px-2 py-2 shadow-lg',
        !position && 'top-3 left-1/2 -translate-x-1/2'
      )}
      style={position ? { left: position.x, top: position.y } : undefined}
    >
      <div
        role="toolbar"
        aria-label={t.toolbar.mapTools}
        className="flex min-w-0 items-start gap-2"
      >
        <button
          type="button"
          aria-label={t.toolbar.moveToolbar}
          title={t.toolbar.dragToMove}
          className="text-muted-foreground hover:text-foreground flex h-8 w-5 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
          {...dragHandlers}
        >
          <GripVertical className="size-4" />
        </button>

        {!collapsed && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <SeedQuickControl />
            <TopographyQuickSelect />
            <SampleWorldsSelect />
            <LayerQuickToggles />
            <ViewModeSwitch />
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
            <Button
              type="button"
              variant={advancedOpen ? 'default' : 'secondary'}
              size="sm"
              aria-label={t.toolbar.advancedSettings}
              aria-expanded={advancedOpen}
              aria-controls="advanced-settings"
              title={t.toolbar.advancedSettings}
              onClick={() => setConfigOpen(!configOpen)}
            >
              <SlidersHorizontal /> {t.toolbar.advanced}
            </Button>
          </div>
        )}

        {!collapsed && <ShareButtons />}
        {!collapsed && <MapStyleToggle />}
        {!collapsed && <ThemeToggle />}
        {!collapsed && <LanguageToggle />}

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

        <Button
          type="button"
          variant={collapsed ? 'secondary' : 'ghost'}
          size="icon"
          aria-label={collapsed ? t.toolbar.expandToolbar : t.toolbar.collapseToolbar}
          aria-expanded={!collapsed}
          title={collapsed ? t.toolbar.showToolbar : t.toolbar.hideToolbar}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <PanelTopOpen /> : <PanelTopClose />}
        </Button>
      </div>

      {advancedOpen && <AdvancedSettings />}
    </div>
  );
}
