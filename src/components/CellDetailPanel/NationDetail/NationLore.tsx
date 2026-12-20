'use client';

import BlurCard from 'src/components/BlurCard';
import EventList from 'src/components/HistoryTimeline/EventList';
import { PRESENT_YEAR } from 'src/configs/map/lore';
import useFocusNation from 'src/hooks/useFocusNation';
import { applyViewMode } from 'src/services/utils/viewPreset';
import { useHistoryStore } from 'src/store/historyStore';
import { useMapExplorerStore } from 'src/store/mapExplorerStore';
import { useUiStore } from 'src/store/uiStore';
import { THistoryEvent, TNationLore } from 'src/types/lore';

type TProps = {
  lore: TNationLore;
  /** what this nation lived through, oldest first */
  events: THistoryEvent[];
};

/** Who rules a nation, what it believes, whom it fights and what it remembers. */
export default function NationLore({ lore, events }: TProps) {
  const openDetail = useUiStore((s) => s.openDetail);
  const openTimeline = useHistoryStore((s) => s.openTimeline);
  const focusNation = useFocusNation();
  const { ruler, religion, rival, ruins } = lore;

  function showYear(year: number) {
    const { displaySettings, setDisplaySettings } = useMapExplorerStore.getState();
    setDisplaySettings(applyViewMode(displaySettings, '2d'));
    openTimeline(year);
  }

  return (
    <section aria-label="Lore" className="space-y-3">
      <p className="font-heading text-base">{lore.legend}</p>
      <div className="grid grid-cols-1 gap-3 @md:grid-cols-2">
        <BlurCard title="Ruler">
          <p className="text-base font-medium">
            {ruler.title} {ruler.name}
          </p>
          <p className="text-muted-foreground text-xs">{ruler.epithet}</p>
        </BlurCard>
        <BlurCard title="Faith">
          <p className="text-base font-medium first-letter:uppercase">{religion.name}</p>
          <p className="text-muted-foreground text-xs">
            Worships {religion.deity}. “{religion.tenet}”
          </p>
        </BlurCard>
        <BlurCard title="Rival">
          {rival ? (
            <>
              <button
                type="button"
                className="text-base font-medium underline-offset-4 hover:underline"
                onClick={() => {
                  openDetail(rival.nationId, null);
                  focusNation(rival.nationId);
                }}
              >
                {rival.name}
              </button>
              <p className="text-muted-foreground text-xs">{rival.reason}</p>
            </>
          ) : (
            <p className="text-muted-foreground text-xs">
              None. The sea keeps every other nation away.
            </p>
          )}
        </BlurCard>
        <BlurCard title="Ruins">
          {ruins.length > 0 ? (
            <ul className="space-y-1.5">
              {ruins.map((ruin) => (
                <li key={ruin.cellId}>
                  <p className="text-sm font-medium">{ruin.name}</p>
                  <p className="text-muted-foreground text-xs">{ruin.story}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-xs">No ruins are known here.</p>
          )}
        </BlurCard>
      </div>
      <BlurCard title={`History, years ${lore.foundedYear} to ${PRESENT_YEAR}`}>
        <EventList events={events} year={PRESENT_YEAR} onPick={showYear} />
      </BlurCard>
    </section>
  );
}
