'use client';

import { TMapStyleId } from 'src/configs/map/mapStyles';
import { detectLocale, isLocale } from 'src/services/utils/i18n';
import { TLocale } from 'src/types/i18n';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type TConfigPanel =
  | 'generation'
  | 'display'
  | 'palette'
  | 'nations'
  | 'ethnic'
  | 'export'
  | 'terrain';

const CONFIG_PANELS: readonly TConfigPanel[] = [
  'generation',
  'display',
  'palette',
  'nations',
  'ethnic',
  'export',
  'terrain',
];

export type TTheme = 'dark' | 'parchment';

type TToolbarPosition = { x: number; y: number };

type TUiState = {
  configOpen: boolean;
  configPanel: TConfigPanel;
  toolbarCollapsed: boolean;
  /** nation/ethnic side panel; not persisted */
  detailOpen: boolean;
  detailNationId: number | null;
  detailEthnicId: number | null;
  /** the welcome screen was dismissed once */
  introSeen: boolean;
  /** phone: the detail sheet shows its body, not just the header; not persisted */
  detailExpanded: boolean;
  /** reopened on demand (the ? button) after it was already seen; not persisted */
  introReopened: boolean;
  /** phone toolbar: the tools sheet is open; not persisted */
  toolsOpen: boolean;
  /** colour theme of the interface */
  theme: TTheme;
  /** how the flat map is drawn */
  mapStyle: TMapStyleId;
  /** language on screen: the visitor's choice, else the browser's */
  locale: TLocale;
  /** language the visitor picked; null = follow the browser */
  chosenLocale: TLocale | null;
  /** map legend expanded */
  legendOpen: boolean;
  /** world summary card expanded */
  summaryOpen: boolean;
  /** technology field the technology map shows; null = the era */
  techField: number | null;
  /** pixels inside the map area; null = default (centered at the top) */
  toolbarPosition: TToolbarPosition | null;
};

type TUiActions = {
  setConfigOpen: (open: boolean) => void;
  setConfigPanel: (panel: TConfigPanel) => void;
  openConfig: (panel?: TConfigPanel) => void;
  setToolbarCollapsed: (collapsed: boolean) => void;
  openDetail: (nationId: number | null, ethnicId: number | null) => void;
  closeDetail: () => void;
  setDetailExpanded: (expanded: boolean) => void;
  showIntro: () => void;
  dismissIntro: () => void;
  setToolbarPosition: (position: TToolbarPosition | null) => void;
  setLegendOpen: (open: boolean) => void;
  setToolsOpen: (open: boolean) => void;
  setSummaryOpen: (open: boolean) => void;
  setTechField: (field: number | null) => void;
  setTheme: (theme: TTheme) => void;
  setMapStyle: (mapStyle: TMapStyleId) => void;
  setLocale: (locale: TLocale) => void;
};

function browserLocale(): TLocale {
  return typeof navigator === 'undefined' ? 'en' : detectLocale(navigator.languages ?? []);
}

export const useUiStore = create<TUiState & TUiActions>()(
  persist(
    (set) => ({
      configOpen: false,
      configPanel: 'generation',
      toolbarCollapsed: false,
      detailOpen: false,
      detailNationId: null,
      detailEthnicId: null,
      detailExpanded: false,
      introSeen: false,
      introReopened: false,
      legendOpen: true,
      toolsOpen: false,
      theme: 'dark',
      mapStyle: 'antique',
      locale: browserLocale(),
      chosenLocale: null,
      summaryOpen: false,
      techField: null,
      toolbarPosition: null,
      setTheme(theme) {
        set({ theme });
      },
      setMapStyle(mapStyle) {
        set({ mapStyle });
      },
      setLocale(locale) {
        set({ locale, chosenLocale: locale });
      },
      setConfigOpen(configOpen) {
        set({ configOpen });
      },
      setConfigPanel(configPanel) {
        set({ configPanel });
      },
      openConfig(panel) {
        set((state) => ({
          configOpen: true,
          toolbarCollapsed: false,
          configPanel: panel ?? state.configPanel,
        }));
      },
      openDetail(detailNationId, detailEthnicId) {
        set({ detailOpen: true, detailNationId, detailEthnicId, detailExpanded: false });
      },
      setDetailExpanded(detailExpanded) {
        set({ detailExpanded });
      },
      closeDetail() {
        set({ detailOpen: false });
      },
      showIntro() {
        set({ introReopened: true });
      },
      dismissIntro() {
        set({ introSeen: true, introReopened: false });
      },
      setToolbarCollapsed(toolbarCollapsed) {
        set({ toolbarCollapsed });
      },
      setToolbarPosition(toolbarPosition) {
        set({ toolbarPosition });
      },
      setToolsOpen(toolsOpen) {
        set({ toolsOpen });
      },
      setLegendOpen(legendOpen) {
        set({ legendOpen });
      },
      setSummaryOpen(summaryOpen) {
        set({ summaryOpen });
      },
      setTechField(techField) {
        set({ techField });
      },
    }),
    {
      name: 'ui-state',
      partialize: (state) => ({
        configPanel: state.configPanel,
        toolbarCollapsed: state.toolbarCollapsed,
        introSeen: state.introSeen,
        legendOpen: state.legendOpen,
        summaryOpen: state.summaryOpen,
        theme: state.theme,
        mapStyle: state.mapStyle,
        chosenLocale: state.chosenLocale,
        toolbarPosition: state.toolbarPosition,
      }),
      version: 3,
      merge: (persisted, current) => {
        const stored = persisted as Partial<TUiState> | undefined;
        const position = stored?.toolbarPosition;
        const validPosition =
          position && Number.isFinite(position.x) && Number.isFinite(position.y)
            ? { x: position.x, y: position.y }
            : null;
        return {
          ...current,
          configPanel:
            stored?.configPanel && CONFIG_PANELS.includes(stored.configPanel)
              ? stored.configPanel
              : current.configPanel,
          toolbarCollapsed: stored?.toolbarCollapsed === true,
          introSeen: stored?.introSeen === true,
          legendOpen: stored?.legendOpen !== false,
          summaryOpen: stored?.summaryOpen === true,
          theme: stored?.theme === 'parchment' ? 'parchment' : 'dark',
          // Anyone with saved state from before this setting keeps the look they know
          mapStyle: !stored || stored.mapStyle === 'antique' ? 'antique' : 'modern',
          chosenLocale: isLocale(stored?.chosenLocale) ? stored.chosenLocale : null,
          locale: isLocale(stored?.chosenLocale) ? stored.chosenLocale : current.locale,
          toolbarPosition: validPosition,
        };
      },
    }
  )
);
