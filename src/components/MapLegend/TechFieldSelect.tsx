'use client';

import { TECH_FIELDS } from 'src/configs/map/culture';
import useI18n from 'src/hooks/useI18n';
import { useUiStore } from 'src/store/uiStore';

/** Picks what the technology map shows: the era, or the level of one field. */
export default function TechFieldSelect() {
  const { t } = useI18n();
  const techField = useUiStore((s) => s.techField);
  const setTechField = useUiStore((s) => s.setTechField);
  return (
    <select
      aria-label={t.culture.fieldPick}
      className="border-border bg-background/60 mb-2 w-full rounded border px-1 py-0.5 text-xs"
      value={techField ?? ''}
      onChange={(event) =>
        setTechField(event.target.value === '' ? null : Number(event.target.value))
      }
    >
      <option value="">{t.culture.allFields}</option>
      {TECH_FIELDS.map((field, index) => (
        <option key={field} value={index}>
          {t.culture.fields[field]}
        </option>
      ))}
    </select>
  );
}
